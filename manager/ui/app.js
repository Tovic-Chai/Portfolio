// 기록 관리 프로그램 화면
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

let S = null; // 서버 상태
let current = null; // 편집 중인 기록 (null = 새 기록)
let picked = null; // 선택한 사진 경로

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
  $$('.nav button').forEach((b) => b.classList.toggle('active', b.dataset.view === view || (view === 'edit' && b.dataset.view === 'list')));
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

async function openPicker() {
  picked = null;
  $('#pk-add').disabled = true;
  $('#pk-public').checked = current.visibility === 'public';
  $('#pk-public').disabled = current.visibility !== 'public';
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

// ---------- 이벤트 ----------

$$('.nav button').forEach((b) => (b.onclick = () => show(b.dataset.view)));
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
$('#pick').onclick = openPicker;
$('#pk-close').onclick = () => $('#picker').close();
$('#pk-add').onclick = async () => {
  const r = await api('/api/media/attach', {
    id: current.id,
    source: picked,
    alt: $('#pk-alt').value.trim(),
    caption: $('#pk-cap').value.trim(),
    makePublic: $('#pk-public').checked,
  });
  if (!r.ok) return toast(r.errors.join(' '), true);
  $('#picker').close();
  $('#pk-alt').value = $('#pk-cap').value = '';
  toast(r.private ? '비공개 사진 연결' : '공개 사진 추가');
  reopen(current.id);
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
  const r = await api('/api/import/notion', { files, category: $('#imp-cat').value });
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
