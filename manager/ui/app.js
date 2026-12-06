// 기록 관리 프로그램 화면
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

let S = null; // 서버 상태
let current = null; // 편집 중인 기록 (null = 새 기록)
let picked = null; // 선택한 사진 경로
let coll = null; // 지금 보고 있는 묶음 (ideas | writings | creative | books)
let centry = null; // 편집 중인 묶음 기록 (null = 새 기록)

async function api(path, body) {
  const res = await fetch(path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return res.json();
}

function toast(msg, bad = false) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = `toast${bad ? ' bad' : ''}`;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.hidden = true), 2600);
}

function show(view) {
  $$('[data-panel]').forEach((p) => (p.hidden = p.dataset.panel !== view));
  $$('.nav button').forEach((b) => {
    const same = b.dataset.coll ? (view === 'coll' || view === 'coll-edit') && b.dataset.coll === coll : b.dataset.view === view;
    b.classList.toggle('active', same || (view === 'edit' && b.dataset.view === 'list'));
  });
  if (view === 'publish') refreshGit();
  if (view === 'backup') refreshBackups();
}

async function load() {
  S = await api('/api/state');
  const catOptions = S.categories.map((c) => `<option value="${c.id}">${esc(c.label)}</option>`).join('');
  $('#f-cat').innerHTML = `<option value="">전체 카테고리</option>${catOptions}`;
  $('[name="category"]').innerHTML = catOptions;
  $('#imp-cat').innerHTML = catOptions;
  $('#tag-list').innerHTML = Object.keys(S.tags).map((t) => `<option value="${esc(t)}">`).join('');
  renderList();
  renderTaxonomy();
  if (S.loadErrors?.length) toast(`형식 오류로 건너뛴 기록 ${S.loadErrors.length}건: ${S.loadErrors.join(' / ')}`, true);
  $('#profile-yaml').value = S.profileYaml;
  $('#courses-yaml').value = S.coursesYaml;
  if (coll) renderColl();
}

// ---------- 목록 ----------

function period(p) {
  if (!p.start) return '';
  return p.end && p.end !== p.start ? `${p.start} – ${p.end}` : p.start;
}

function renderList() {
  const q = $('#q').value.trim().toLowerCase();
  const cat = $('#f-cat').value;
  const vis = $('#f-vis').value;
  const label = Object.fromEntries(S.categories.map((c) => [c.id, c.label]));
  const list = S.experiences.filter(
    (e) =>
      (!cat || e.category === cat) &&
      (!vis || e.visibility === vis) &&
      (!q || [e.title, e.subtitle, e.tags.join(' '), Object.values(e.record).join(' '), e.raw].join(' ').toLowerCase().includes(q)),
  );
  $('#count').textContent = `${list.length} / ${S.experiences.length}`;
  $('#rows').innerHTML = list
    .map(
      (e) => `<tr data-id="${e.id}">
        <td><strong>${esc(e.title)}</strong><div class="muted small">${esc(e.tags.join(', '))}</div></td>
        <td>${esc(label[e.category] ?? e.category)}</td>
        <td class="nowrap">${esc(period(e.period))}</td>
        <td><span class="pill ${e.visibility}">${e.visibility === 'public' ? '공개' : '비공개'}</span></td>
        <td>${e.featured ? '★' : ''}</td>
      </tr>`,
    )
    .join('');
}

// ---------- 편집 ----------

function stageRow(s = {}) {
  const d = document.createElement('div');
  d.className = 'sub-row';
  d.innerHTML = `<input placeholder="단계 (예: 1차 예선)" data-k="name" value="${esc(s.name)}">
    <input placeholder="시작" data-k="start" value="${esc(s.start)}">
    <input placeholder="종료" data-k="end" value="${esc(s.end)}">
    <input placeholder="메모" data-k="note" value="${esc(s.note)}">
    <button type="button" class="x" title="삭제">×</button>`;
  $('.x', d).onclick = () => d.remove();
  $('#stages').append(d);
}

function linkRow(l = {}) {
  const d = document.createElement('div');
  d.className = 'sub-row';
  d.innerHTML = `<input placeholder="이름 (예: GitHub)" data-k="label" value="${esc(l.label)}">
    <input placeholder="https://" data-k="url" value="${esc(l.url)}" class="grow">
    <button type="button" class="x" title="삭제">×</button>`;
  $('.x', d).onclick = () => d.remove();
  $('#links').append(d);
}

function renderMedia(e) {
  const box = $('#media');
  if (!e) {
    box.innerHTML = '<p class="muted">저장 후 사진 추가 가능</p>';
    $('#pick').disabled = true;
    return;
  }
  $('#pick').disabled = false;
  const pub = e.media.map(
    (m) => `<figure><img src="/api/media/public?id=${encodeURIComponent(e.id)}&file=${encodeURIComponent(m.file)}" alt="">
      <figcaption><span class="pill public">공개</span> ${esc(m.alt || m.file)}</figcaption>
      <button type="button" data-file="${esc(m.file)}">웹에서 제거</button></figure>`,
  );
  const priv = (e.privateMedia || [])
    .filter((m) => !m.publishedAs)
    .map(
      (m) => `<figure><img src="/api/fs/image?path=${encodeURIComponent(m.path)}" alt="">
      <figcaption><span class="pill private">비공개</span> ${esc(m.alt || m.path.split(/[\\/]/).pop())}</figcaption>
      <button type="button" data-source="${esc(m.path)}">연결 해제</button></figure>`,
    );
  box.innerHTML = `<div class="media">${[...pub, ...priv].join('') || '<p class="muted">사진 없음</p>'}</div>`;
  $$('button', box).forEach(
    (b) =>
      (b.onclick = async () => {
        await api('/api/media/remove', { id: e.id, file: b.dataset.file, source: b.dataset.source });
        await reopen(e.id);
      }),
  );
}

function openEditor(e) {
  current = e;
  const f = $('#form');
  f.reset();
  $('#errors').hidden = true;
  $('#edit-title').textContent = e ? e.title : '새 기록';
  $('#del').hidden = !e;
  const v = e ?? { period: {}, result: {}, record: {}, tags: [], skills: [], stages: [], links: [], status: 'done', visibility: 'private' };
  const set = (name, val) => {
    const el = f.elements[name];
    if (!el) return;
    if (el.type === 'checkbox') el.checked = Boolean(val);
    else el.value = val ?? '';
  };
  set('title', v.title);
  set('subtitle', v.subtitle);
  set('category', v.category || S.categories[0]?.id);
  set('status', v.status);
  set('period.start', v.period.start);
  set('period.end', v.period.end);
  set('period.dateSource', v.period.dateSource || 'user');
  set('organization', v.organization);
  set('team', v.team);
  set('tags', v.tags.join(', '));
  set('skills', v.skills.join(', '));
  set('featured', v.featured);
  set('public', v.visibility === 'public');
  set('id', v.id);
  set('result.summary', v.result.summary);
  set('result.rank', v.result.rank);
  set('result.total', v.result.total);
  set('result.award', v.result.award);
  set('raw', v.raw);
  set('body', v.body);
  $('#record-fields').innerHTML = S.recordFields
    .map(([k, label]) => `<label class="wide">${esc(label)}<textarea name="record.${k}" rows="2">${esc(v.record[k] ?? '')}</textarea></label>`)
    .join('');
  $('#stages').innerHTML = '';
  (v.stages || []).forEach(stageRow);
  $('#links').innerHTML = '';
  (v.links || []).forEach(linkRow);
  renderMedia(e);
  $('#ai-box').hidden = !e?.ai;
  $('#ai').textContent = e?.ai ? JSON.stringify(e.ai, null, 2) : '';
  show('edit');
  window.scrollTo(0, 0);
}

async function reopen(id) {
  await load();
  openEditor(S.experiences.find((x) => x.id === id));
}

function collect() {
  const f = $('#form').elements;
  const list = (s) => s.split(/[,，]/).map((t) => t.trim()).filter(Boolean);
  const num = (s) => (s ? Number(s) : null);
  const record = {};
  for (const [k] of S.recordFields) record[k] = f[`record.${k}`].value;
  return {
    prevId: current?.id,
    id: f.id.value.trim(),
    title: f.title.value.trim(),
    subtitle: f.subtitle.value.trim(),
    category: f.category.value,
    status: f.status.value,
    period: { start: f['period.start'].value.trim(), end: f['period.end'].value.trim(), dateSource: f['period.dateSource'].value },
    organization: f.organization.value.trim(),
    team: f.team.value.trim(),
    tags: list(f.tags.value),
    skills: list(f.skills.value),
    featured: f.featured.checked,
    visibility: f.public.checked ? 'public' : 'private',
    result: { summary: f['result.summary'].value.trim(), rank: num(f['result.rank'].value), total: num(f['result.total'].value), award: f['result.award'].value.trim() },
    stages: $$('#stages .sub-row')
      .map((r) => Object.fromEntries($$('input', r).map((i) => [i.dataset.k, i.value.trim()])))
      .filter((s) => s.name),
    links: $$('#links .sub-row')
      .map((r) => Object.fromEntries($$('input', r).map((i) => [i.dataset.k, i.value.trim()])))
      .filter((l) => l.url),
    record,
    media: current?.media ?? [],
    places: current?.places ?? [],
    sources: current?.sources ?? [],
    raw: f.raw.value,
    body: f.body.value,
  };
}

async function save() {
  const data = collect();
  if (!data.title) return toast('경험 이름 입력 필요', true);
  const r = await api('/api/experience', data);
  if (!r.ok) {
    $('#errors').hidden = false;
    $('#errors').innerHTML = r.errors.map(esc).join('<br>');
    return;
  }
  toast('저장 완료');
  await reopen(r.id);
}

// ---------- 사진 선택 ----------

async function browse(dir) {
  const r = await api(`/api/fs/list?dir=${encodeURIComponent(dir)}`);
  if (r.error || r.errors) return toast('폴더를 열 수 없음', true);
  $('#pk-path').textContent = r.dir;
  $('#pk-up').onclick = () => r.parent && browse(r.parent);
  $('#pk-dirs').innerHTML = r.dirs.map((d) => `<button data-p="${esc(d.path)}">${esc(d.name)}</button>`).join('');
  $$('#pk-dirs button').forEach((b) => (b.onclick = () => browse(b.dataset.p)));
  $('#pk-grid').innerHTML = r.images.length
    ? r.images.map((i) => `<button class="thumb" data-p="${esc(i.path)}" title="${esc(i.name)}"><img loading="lazy" src="/api/fs/image?w=240&path=${encodeURIComponent(i.path)}" alt=""><span>${esc(i.name)}</span></button>`).join('')
    : '<p class="muted">이 폴더에 사진 없음</p>';
  $$('#pk-grid .thumb').forEach(
    (b) =>
      (b.onclick = () => {
        $$('#pk-grid .thumb').forEach((x) => x.classList.remove('sel'));
        b.classList.add('sel');
        picked = b.dataset.p;
        $('#pk-add').disabled = false;
      }),
  );
}

// 사진 선택 대상: 경험 또는 아이디어·글·창작·서재 기록
let pickTarget = null; // { id, visibility, done() }
async function openPicker(target) {
  pickTarget = target ?? { id: current.id, visibility: current.visibility, done: () => reopen(current.id) };
  picked = null;
  $('#pk-add').disabled = true;
  $('#pk-public').checked = pickTarget.visibility === 'public';
  $('#pk-public').disabled = pickTarget.visibility !== 'public';
  const roots = await api('/api/fs/roots');
  $('#pk-roots').innerHTML = roots.map((r) => `<button data-p="${esc(r.path)}">${esc(r.label)}</button>`).join('');
  $$('#pk-roots button').forEach((b) => (b.onclick = () => browse(b.dataset.p)));
  $('#picker').showModal();
  if (roots[0]) browse(roots[0].path);
}

// ---------- 카테고리·태그 ----------

function catRow(c = {}) {
  const tr = document.createElement('tr');
  tr.innerHTML = ['id', 'label', 'path', 'layout', 'order']
    .map((k) => `<td><input data-k="${k}" value="${esc(c[k] ?? '')}"></td>`)
    .join('') + '<td><button class="x">×</button></td>';
  tr.dataset.description = c.description ?? '';
  $('.x', tr).onclick = () => tr.remove();
  $('#cats').append(tr);
}

function renderTaxonomy() {
  $('#cats').innerHTML = '';
  S.categories.forEach(catRow);
  $('#tags').innerHTML = Object.entries(S.tags)
    .sort((a, b) => b[1] - a[1])
    .map(([t, n]) => `<button data-t="${esc(t)}">${esc(t)} <span class="muted">${n}</span></button>`)
    .join('');
  $$('#tags button').forEach(
    (b) =>
      (b.onclick = async () => {
        const to = prompt(`"${b.dataset.t}" 태그 이름 변경 (비우면 삭제)`, b.dataset.t);
        if (to === null || to === b.dataset.t) return;
        const r = await api('/api/tags/rename', { from: b.dataset.t, to: to.trim() });
        toast(`${r.changed}건 변경`);
        load();
      }),
  );
}

// ---------- 배포·백업 ----------

async function refreshGit() {
  const r = await api('/api/git/status');
  $('#git-status').textContent = r.ok
    ? `브랜치 ${r.branch} · 변경 ${r.changes.length}건${r.changes.length ? `\n${r.changes.slice(0, 30).join('\n')}` : ''}`
    : r.error;
  if (S?.preview) {
    $('#pv-link').href = S.preview.url;
    $('#pv-link').textContent = S.preview.url;
  }
}

async function refreshBackups() {
  const list = await api('/api/backups');
  $('#bk-rows').innerHTML = list.length
    ? list.map((b) => `<tr><td>${esc(b.file)}</td><td>${(b.size / 1024).toFixed(0)} KB</td><td><button data-f="${esc(b.file)}">복원</button></td></tr>`).join('')
    : '<tr><td colspan="3" class="muted">백업 없음</td></tr>';
  $$('#bk-rows button').forEach(
    (b) =>
      (b.onclick = async () => {
        if (!confirm(`${b.dataset.f} 시점으로 복원. 현재 상태는 자동 백업 후 덮어씀. 진행?`)) return;
        const r = await api('/api/restore', { file: b.dataset.f });
        toast(r.ok ? '복원 완료' : r.errors.join(' '), !r.ok);
        load();
        refreshBackups();
      }),
  );
}

// ---------- 아이디어·글·창작·서재 ----------

// 필드 정의: [키, 이름, 종류, 선택지]
// 종류: text | date | select | list(쉼표) | pairs(한 줄에 "이름 | 주소") | quotes(한 줄에 "문장 | 쪽") | area | raw(원문 그대로)
function collSchema() {
  const M = S.meta;
  const common = [
    ['tags', '태그 (쉼표)', 'list'],
    ['related', '관련 기록 id (쉼표) — 연구·프로젝트·경험·아이디어 연결', 'list'],
  ];
  return {
    ideas: {
      help: '원문은 수정 없이 보관. 본문을 고쳐 저장하면 이전 본문이 날짜별 버전으로 남음. 가져온 아이디어는 비공개로 시작.',
      fields: [
        ['title', '제목', 'text'],
        ['created', '처음 쓴 날', 'date'],
        ['domain', '분야', 'select', M.IDEA_DOMAINS],
        ['stage', '단계', 'select', M.IDEA_STAGES],
        ['summary', '한 줄 요약 (직접 작성)', 'text'],
        ...common,
        ['references', '참고 자료 — 한 줄에 "이름 | 주소"', 'pairs'],
        ['body', '아이디어 원문', 'area'],
        ['versionNote', '이번 수정 메모 (이전 버전에 함께 저장)', 'text'],
      ],
    },
    writings: {
      help: '글은 입력한 그대로 저장 (띄어쓰기·줄바꿈 포함). 제목·형식 분류는 선택.',
      fields: [
        ['title', '제목 (선택)', 'text'],
        ['date', '날짜', 'date'],
        ['style', '보여주는 방식', 'select', { plain: '기본', photo: '사진과 함께', letter: '편지', fragment: '짧은 메모' }],
        ...common,
        ['body', '원문', 'raw'],
      ],
    },
    creative: {
      help: '완성작뿐 아니라 제작 중·연습·시안도 기록. 이전 버전 비교용 사진은 아래에서 추가.',
      fields: [
        ['title', '제목', 'text'],
        ['medium', '분야', 'select', M.CREATIVE_MEDIUMS],
        ['status', '상태', 'select', M.CREATIVE_STATUS],
        ['period.start', '시작', 'date'],
        ['period.end', '끝', 'date'],
        ['tools', '사용한 도구 (쉼표)', 'list'],
        ...common,
        ['body', '설명·제작 과정', 'area'],
        ['thoughts', '작업하며 느낀 점', 'area'],
      ],
    },
    books: {
      help: '표지는 아래 사진 선택으로 추가 (첫 사진 = 표지).',
      fields: [
        ['title', '책 제목', 'text'],
        ['author', '저자', 'text'],
        ['status', '상태', 'select', M.BOOK_STATUS],
        ['period.start', '읽기 시작', 'date'],
        ['period.end', '다 읽음', 'date'],
        ['field', '분야', 'text'],
        ...common,
        ['summary', '주요 내용', 'area'],
        ['quotes', '인상 깊었던 부분 — 한 줄에 "문장 | 쪽"', 'quotes'],
        ['thoughts', '읽으며 떠오른 생각', 'area'],
        ['review', '소감', 'area'],
      ],
    },
  };
}

function entryDateOf(e) {
  return e.created || e.date || e.period?.start || '';
}

function renderColl() {
  if (!S || !coll) return;
  const list = S.collections[coll] ?? [];
  const sc = collSchema()[coll];
  const q = $('#coll-q').value.trim().toLowerCase();
  const shown = list.filter((e) => !q || [e.title, e.body, e.tags.join(' ')].join(' ').toLowerCase().includes(q));
  $('#coll-title').firstChild.textContent = `${S.meta.COLLECTIONS[coll].label} `;
  $('#coll-count').textContent = `${shown.length} / ${list.length}`;
  $('#coll-help').textContent = sc.help;
  const kind = (e) => ({ ideas: S.meta.IDEA_DOMAINS[e.domain], creative: S.meta.CREATIVE_MEDIUMS[e.medium], books: S.meta.BOOK_STATUS[e.status], writings: '' })[coll] ?? '';
  $('#coll-rows').innerHTML = shown.length
    ? shown
        .map(
          (e) => `<tr data-id="${e.id}"><td><strong>${esc(e.title || e.body.split('\n')[0].slice(0, 40) || e.id)}</strong><div class="muted small">${esc(e.tags.join(', '))}</div></td>
        <td>${esc(kind(e) || '')}</td><td class="nowrap">${esc(entryDateOf(e))}</td>
        <td><span class="pill ${e.visibility}">${e.visibility === 'public' ? '공개' : '비공개'}</span></td></tr>`,
        )
        .join('')
    : '<tr><td colspan="4" class="muted">기록 없음 — "새로 쓰기"로 추가</td></tr>';
}

function getPath(o, k) {
  return k.split('.').reduce((v, p) => (v == null ? v : v[p]), o);
}

function fieldHtml([k, label, type, options], v) {
  const name = `f.${k}`;
  if (type === 'select') {
    return `<label>${esc(label)}<select name="${name}">${Object.entries(options)
      .map(([ov, ol]) => `<option value="${ov}" ${ov === v ? 'selected' : ''}>${esc(ol)}</option>`)
      .join('')}</select></label>`;
  }
  if (type === 'area' || type === 'raw' || type === 'pairs' || type === 'quotes') {
    let text = v ?? '';
    if (type === 'pairs') text = (v ?? []).map((r) => [r.label, r.url].filter(Boolean).join(' | ')).join('\n');
    if (type === 'quotes') text = (v ?? []).map((r) => [r.text, r.page].filter(Boolean).join(' | ')).join('\n');
    const rows = type === 'raw' || k === 'body' ? 14 : 4;
    return `<label class="wide">${esc(label)}<textarea name="${name}" rows="${rows}" ${type === 'raw' ? 'spellcheck="false"' : ''}>${esc(text)}</textarea></label>`;
  }
  if (type === 'list') return `<label class="wide">${esc(label)}<input name="${name}" value="${esc((v ?? []).join(', '))}" list="tag-list"></label>`;
  return `<label class="${k === 'title' || k === 'summary' || k === 'versionNote' ? 'wide' : ''}">${esc(label)}<input name="${name}" value="${esc(v ?? '')}" ${type === 'date' ? 'placeholder="2026-12-06"' : ''}></label>`;
}

function openColl(e) {
  centry = e;
  const sc = collSchema()[coll];
  $('#ce-errors').hidden = true;
  $('#ce-title').textContent = e ? e.title || e.id : `새 ${S.meta.COLLECTIONS[coll].label}`;
  $('#ce-del').hidden = !e;
  const v = e ?? { tags: [], related: [], visibility: 'private' };
  $('#ce-fields').innerHTML =
    '<legend>내용</legend>' +
    sc.fields.map((f) => fieldHtml(f, getPath(v, f[0]))).join('') +
    `<label class="check vis"><input type="checkbox" name="f.public" ${v.visibility === 'public' ? 'checked' : ''}> 웹사이트 공개</label>
     <label class="wide">ID<input name="f.id" value="${esc(v.id ?? '')}" placeholder="비워두면 자동 생성 (영문 소문자·숫자·하이픈)"></label>`;
  // 아이디어 이전 버전
  const versions = e?.versions ?? [];
  $('#ce-versions').hidden = coll !== 'ideas' || !versions.length;
  $('#ce-vlist').innerHTML = versions
    .map((x) => `<details><summary>${esc(x.date)} ${esc(x.note)}</summary><pre class="out">${esc(x.body)}</pre></details>`)
    .join('');
  // 사진
  $('#ce-pick').disabled = !e;
  $('#ce-media').innerHTML = !e
    ? '<p class="muted">저장 후 추가 가능</p>'
    : `<div class="media">${
        e.media.map((m) => `<figure><img src="/api/media/public?id=${encodeURIComponent(e.id)}&file=${encodeURIComponent(m.file)}" alt=""><figcaption>${esc(m.alt || m.file)}</figcaption><button type="button" data-file="${esc(m.file)}">웹에서 제거</button></figure>`).join('') ||
        '<p class="muted">없음</p>'
      }</div>`;
  $$('#ce-media button').forEach(
    (b) =>
      (b.onclick = async () => {
        await api('/api/media/remove', { id: e.id, file: b.dataset.file });
        await reopenColl(e.id);
      }),
  );
  $('#ce-ai').hidden = !e?.ai;
  $('#ce-ai-text').textContent = e?.ai ? JSON.stringify(e.ai, null, 2) : '';
  show('coll-edit');
  window.scrollTo(0, 0);
}

async function reopenColl(id) {
  await load();
  openColl(S.collections[coll].find((x) => x.id === id));
}

function collectColl() {
  const f = $('#ce-form').elements;
  const out = { collection: coll, prevId: centry?.id, id: f['f.id'].value.trim(), visibility: f['f.public'].checked ? 'public' : 'private' };
  if (centry?.media) out.media = centry.media;
  for (const [k, , type] of collSchema()[coll].fields) {
    const el = f[`f.${k}`];
    let val = type === 'raw' ? el.value : el.value.trim();
    if (type === 'list') val = val.split(/[,，]/).map((t) => t.trim()).filter(Boolean);
    if (type === 'pairs')
      val = val.split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((r) => r[0]).map(([label, url]) => ({ label, url: url ?? '' }));
    if (type === 'quotes')
      val = val.split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((r) => r[0]).map(([text, page]) => ({ text, page: page ?? '' }));
    if (k.includes('.')) {
      const [a, b] = k.split('.');
      (out[a] ??= {})[b] = val;
    } else out[k] = val;
  }
  // 창작·서재의 과정·버전·인용 등 화면에 없는 값은 유지
  for (const k of ['process', 'versions']) if (centry?.[k] && coll === 'creative') out[k] = centry[k];
  return out;
}

$('#coll-q').addEventListener('input', renderColl);
$('#coll-new').onclick = () => openColl(null);
$('#coll-rows').onclick = (ev) => {
  const tr = ev.target.closest('tr[data-id]');
  if (tr) openColl(S.collections[coll].find((e) => e.id === tr.dataset.id));
};
$('#ce-back').onclick = () => show('coll');
$('#ce-save').onclick = async () => {
  const data = collectColl();
  if (!data.title && coll !== 'writings') return toast('제목 입력 필요', true);
  const r = await api('/api/entry', data);
  if (!r.ok) {
    $('#ce-errors').hidden = false;
    $('#ce-errors').innerHTML = r.errors.map(esc).join('<br>');
    return;
  }
  toast('저장 완료');
  await reopenColl(r.id);
};
$('#ce-del').onclick = async () => {
  if (!confirm(`삭제. private/trash 로 이동 (복구 가능). 진행?`)) return;
  const r = await api('/api/entry/delete', { collection: coll, id: centry.id });
  toast(r.ok ? `삭제 — ${r.trash}` : r.errors.join(' '), !r.ok);
  await load();
  show('coll');
};
$('#ce-pick').onclick = () => openPicker({ id: centry.id, visibility: centry.visibility, done: () => reopenColl(centry.id) });

// ---------- 이벤트 ----------

$$('.nav button').forEach(
  (b) =>
    (b.onclick = () => {
      if (b.dataset.coll) {
        coll = b.dataset.coll;
        renderColl();
      }
      show(b.dataset.view);
    }),
);
['#q', '#f-cat', '#f-vis'].forEach((s) => $(s).addEventListener('input', renderList));
$('#rows').onclick = (ev) => {
  const tr = ev.target.closest('tr[data-id]');
  if (tr) openEditor(S.experiences.find((e) => e.id === tr.dataset.id));
};
$('#new').onclick = () => openEditor(null);
$('#back').onclick = () => show('list');
$('#save').onclick = save;
$('#form').onsubmit = (ev) => {
  ev.preventDefault();
  save();
};
$('#del').onclick = async () => {
  if (!confirm(`"${current.title}" 삭제. private/trash 로 이동 (복구 가능). 진행?`)) return;
  const r = await api('/api/experience/delete', { id: current.id });
  toast(r.ok ? `삭제 — ${r.trash}` : r.errors.join(' '), !r.ok);
  await load();
  show('list');
};
$('#add-stage').onclick = () => stageRow();
$('#add-link').onclick = () => linkRow();
$('#pick').onclick = () => openPicker();
$('#pk-close').onclick = () => $('#picker').close();
$('#pk-add').onclick = async () => {
  const r = await api('/api/media/attach', {
    id: pickTarget.id,
    source: picked,
    alt: $('#pk-alt').value.trim(),
    caption: $('#pk-cap').value.trim(),
    makePublic: $('#pk-public').checked,
  });
  if (!r.ok) return toast(r.errors.join(' '), true);
  $('#picker').close();
  $('#pk-alt').value = $('#pk-cap').value = '';
  toast(r.private ? '비공개 사진 연결' : '공개 사진 추가');
  pickTarget.done();
};
$('#save-courses').onclick = async () => {
  const r = await api('/api/courses', { yaml: $('#courses-yaml').value });
  toast(r.ok ? '수강 과목 저장' : r.errors.join(' '), !r.ok);
  if (r.ok) load();
};
$('#save-profile').onclick = async () => {
  const r = await api('/api/profile', { yaml: $('#profile-yaml').value });
  toast(r.ok ? '프로필 저장' : r.errors.join(' '), !r.ok);
  if (r.ok) load();
};
$('#add-cat').onclick = () => catRow({ layout: 'grid', order: S.categories.length + 1 });
$('#save-cats').onclick = async () => {
  const categories = $$('#cats tr').map((tr) => {
    const o = Object.fromEntries($$('input', tr).map((i) => [i.dataset.k, i.value.trim()]));
    return { ...o, order: Number(o.order) || 99, description: tr.dataset.description };
  });
  const r = await api('/api/categories', { categories });
  toast(r.ok ? '카테고리 저장' : r.errors.join(' '), !r.ok);
  load();
};
$('#imp-go').onclick = async () => {
  const files = await Promise.all([...$('#imp-files').files].map(async (f) => ({ name: f.name, text: await f.text() })));
  if (!files.length) return toast('파일 선택 필요', true);
  const r = await api('/api/import/notion', { files, category: $('#imp-cat').value, target: $('#imp-target').value });
  $('#imp-out').textContent = r.ok ? `비공개 초안 ${r.created.length}건 생성\n${r.created.join('\n')}` : r.errors.join('\n');
  load();
};
$('#exp-go').onclick = async () => {
  const scope = $('#exp-scope').value;
  const format = $('#exp-format').value;
  const r = await api('/api/export', { scope, format });
  if (!r.ok) return toast(r.errors.join(' '), true);
  $('#exp-path').textContent = `저장 위치: ${r.path}`;
  const blob = new Blob([r.content], { type: format === 'md' ? 'text/markdown' : 'application/json' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `archive-${scope}.${format}` });
  a.click();
};
$('#pv-start').onclick = async () => {
  const r = await api('/api/preview/start', {});
  $('#pv-link').href = r.url;
  $('#pv-link').textContent = r.url;
  toast('미리보기 준비 중 (10초 정도)');
  const poll = setInterval(async () => {
    const l = await api('/api/preview/log');
    $('#pv-log').textContent = l.log;
    if (/ready|Local/i.test(l.log)) clearInterval(poll);
  }, 1500);
};
$('#pv-stop').onclick = async () => {
  await api('/api/preview/stop', {});
  $('#pv-log').textContent = '중지';
};
$('#git-go').onclick = async () => {
  if (!confirm('공개 기록을 GitHub에 올리고 웹사이트에 반영. 진행?')) return;
  $('#git-out').textContent = '진행 중…';
  const r = await api('/api/git/publish', { message: $('#commit-msg').value.trim() });
  $('#git-out').textContent = r.steps.map((s) => `${s.ok ? '✓' : '✗'} ${s.step}\n${s.out ?? ''}`).join('\n\n');
  refreshGit();
};
$('#bk-go').onclick = async () => {
  const r = await api('/api/backup', {});
  toast(r.ok ? `백업 — ${r.file}` : r.errors.join(' '), !r.ok);
  refreshBackups();
};

load();
