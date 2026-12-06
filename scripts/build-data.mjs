// content/ → ai/ (AI용 데이터), public/ai/ (웹 공개본), llms.txt 생성
// 사용: node scripts/build-data.mjs            공개 기록만 → ai/, public/ai/, llms.txt
//       node scripts/build-data.mjs --private  비공개 포함 전체 → private/ai-export/ (GitHub에 올라가지 않음)

import fs from 'node:fs';
import path from 'node:path';
import {
  ROOT,
  PRIVATE_DIR,
  RECORD_FIELDS,
  loadSite,
  loadProfile,
  loadCategories,
  loadExperiences,
  loadRaw,
  validateExperience,
  toPublicRecord,
  formatPeriod,
  percentile,
  copyDir,
} from '../lib/archive.mjs';
import {
  COLLECTIONS,
  IDEA_DOMAINS,
  IDEA_STAGES,
  CREATIVE_MEDIUMS,
  CREATIVE_STATUS,
  BOOK_STATUS,
  loadCollection,
  loadCourses,
  validateEntry,
} from '../lib/collections.mjs';

const includePrivate = process.argv.includes('--private');
const site = loadSite();
const profile = loadProfile();
const categories = loadCategories();
const experiences = loadExperiences({ includePrivate });

// ---- 검증: 오류가 있으면 중단 (비공개 기록 유출 방지 포함) ----
let failed = false;
for (const e of experiences) {
  const errors = validateExperience(e, categories);
  if (errors.length) {
    failed = true;
    console.error(`✗ ${e.id || e._dir}\n  - ${errors.join('\n  - ')}`);
  }
}
const ids = experiences.map((e) => e.id);
const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
if (dup.length) {
  failed = true;
  console.error(`✗ 중복 id: ${[...new Set(dup)].join(', ')}`);
}
const collections = Object.fromEntries(Object.keys(COLLECTIONS).map((c) => [c, loadCollection(c, { includePrivate })]));
for (const [c, items] of Object.entries(collections)) {
  for (const e of items) {
    const errors = validateEntry(e);
    if (errors.length) {
      failed = true;
      console.error(`✗ ${c}/${e.id || e._dir}\n  - ${errors.join('\n  - ')}`);
    }
  }
}
const allIds = [...ids, ...Object.values(collections).flat().map((e) => e.id)];
const dupAll = allIds.filter((id, i) => allIds.indexOf(id) !== i);
if (dupAll.length && !dup.length) {
  failed = true;
  console.error(`✗ 묶음 사이 중복 id: ${[...new Set(dupAll)].join(', ')}`);
}
const courses = loadCourses({ includePrivate });
if (failed) process.exit(1);

const outDir = includePrivate ? path.join(PRIVATE_DIR, 'ai-export') : path.join(ROOT, 'ai');
const today = new Date().toISOString().slice(0, 10);

function write(rel, data) {
  const file = path.join(outDir, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, typeof data === 'string' ? data : `${JSON.stringify(data, null, 2)}\n`);
}

fs.rmSync(outDir, { recursive: true, force: true });

// ---- profile.json ----
const publicProfile = { ...profile };
if (profile.academics?.visibility !== 'public' && !includePrivate) delete publicProfile.academics;
if (publicProfile.academics) {
  const terms = publicProfile.academics.terms.filter((t) => t.gpa != null && t.credits);
  const credits = terms.reduce((s, t) => s + t.credits, 0);
  const avg = terms.reduce((s, t) => s + t.gpa * t.credits, 0) / (credits || 1);
  publicProfile.academics = {
    ...publicProfile.academics,
    totalCredits: credits,
    cumulativeGpa: Math.round(avg * 100) / 100,
    note: 'totalCredits, cumulativeGpa 는 terms 로부터 계산한 값',
  };
}
write('profile.json', { generated: today, ...publicProfile });

// ---- experiences.json ----
const records = experiences.map((e) => {
  const r = toPublicRecord(e);
  if (includePrivate) {
    r.visibility = e.visibility;
    r.raw = loadRaw(e.id) || undefined;
  }
  return r;
});
const meta = {
  generated: today,
  scope: includePrivate ? 'all (private 포함, 외부 공개 금지)' : 'public',
  count: records.length,
  categories: categories.map(({ id, label, description }) => ({ id, label, description })),
  rules: [
    '사용자가 작성한 사실은 record, result, period, stages, skills 필드',
    'ai 필드는 AI가 생성·추론한 내용으로 사실 근거로 사용 금지',
    '기록에 없는 성과·수치·역할을 만들어내지 않음',
    '답변에는 근거 기록의 id 와 file 경로를 함께 표기',
  ],
};
write('experiences.json', { ...meta, experiences: records });

// ---- 조회용 분할 파일 ----
for (const r of records) write(`by-id/${r.id}.json`, r);
for (const c of categories) {
  write(`by-category/${c.id}.json`, { category: c, experiences: records.filter((r) => r.category === c.id) });
}
const years = {};
for (const r of records) {
  const y = (r.period.end || r.period.start).slice(0, 4) || 'unknown';
  (years[y] ??= []).push(r);
}
for (const [y, list] of Object.entries(years)) write(`by-year/${y}.json`, { year: y, experiences: list });
const tags = {};
for (const r of records) for (const t of r.tags) (tags[t] ??= []).push(r.id);
write('tags.json', tags);
write('index.json', {
  ...meta,
  files: {
    profile: 'profile.json',
    all: 'experiences.json',
    markdown: 'archive.md',
    byId: 'by-id/{id}.json',
    byCategory: 'by-category/{category}.json',
    byYear: 'by-year/{yyyy}.json',
    tags: 'tags.json',
    ideas: 'ideas.json',
    writings: 'writings.json',
    creative: 'creative.json',
    books: 'books.json',
    courses: 'courses.json',
    questions: 'questions.md',
  },
  experiences: records.map((r) => ({
    id: r.id,
    title: r.title,
    category: r.category,
    period: formatPeriod(r.period),
    tags: r.tags,
    featured: r.featured,
    file: r.file,
  })),
});

// ---- archive.md (전체를 한 번에 읽는 용도) ----
const catLabel = Object.fromEntries(categories.map((c) => [c.id, c.label]));
const md = [];
md.push(`# ${profile.name} 경험 아카이브`, '');
md.push(`생성일 ${today} · 기록 ${records.length}건 · 범위 ${meta.scope}`, '');
md.push('> 이 파일은 `npm run data` 로 자동 생성. 직접 수정 금지 — 원본은 `content/`.');
md.push('> "AI 추론" 표시가 있는 항목은 AI가 생성한 내용으로, 사실 근거가 아님.', '');
md.push('## 프로필', '');
for (const [k, label] of [
  ['name', '이름'],
  ['university', '학교'],
  ['major', '전공'],
  ['grade', '학년'],
  ['enrolled', '입학'],
  ['headline', '한 줄 소개'],
  ['bio', '자기소개'],
]) {
  if (publicProfile[k]) md.push(`- ${label}: ${publicProfile[k]}`);
}
if (publicProfile.academics) {
  const a = publicProfile.academics;
  md.push(`- 성적: 누적 ${a.cumulativeGpa} / ${a.scale} (${a.totalCredits}학점)`);
  for (const t of a.terms) if (t.gpa != null) md.push(`  - ${t.label}: ${t.credits}학점, ${t.gpa}`);
}
md.push('');
for (const c of categories) {
  const list = records.filter((r) => r.category === c.id);
  if (!list.length) continue;
  md.push(`## ${c.label}`, '');
  for (const r of list) {
    md.push(`### ${r.title}`, '');
    md.push(`- id: \`${r.id}\` · 파일: \`${r.file}\``);
    md.push(`- 기간: ${formatPeriod(r.period) || '미기재'}${r.period.dateSource !== 'user' ? ` (날짜 출처: ${r.period.dateSource})` : ''}`);
    if (r.organization) md.push(`- 주최·소속: ${r.organization}`);
    if (r.team) md.push(`- 참여 형태: ${r.team}`);
    if (r.result?.summary) {
      const p = percentile(r.result);
      md.push(`- 결과: ${r.result.summary}${p ? ` (상위 ${p}%)` : ''}`);
    }
    if (r.tags.length) md.push(`- 태그: ${r.tags.join(', ')}`);
    if (r.skills.length) md.push(`- 역량(사용자 작성): ${r.skills.join(', ')}`);
    if (r.stages?.length) {
      md.push('- 일정:');
      for (const s of r.stages) md.push(`  - ${s.name}: ${formatPeriod(s)}${s.note ? ` — ${s.note}` : ''}`);
    }
    for (const [k, label] of RECORD_FIELDS) if (r.record[k]) md.push(`- ${label}: ${r.record[k].replace(/\n+/g, ' / ')}`);
    if (r.body) md.push('', r.body.trim());
    if (r.links.length) md.push(`- 링크: ${r.links.map((l) => `[${l.label}](${l.url})`).join(', ')}`);
    if (r.related?.length) md.push(`- 관련 기록 id: ${r.related.join(', ')}`);
    if (r.ai?.inferredSkills?.length) md.push(`- AI 추론 역량 (사실 아님): ${r.ai.inferredSkills.join(', ')}`);
    if (r.raw) md.push('', '<details><summary>원본 기록</summary>', '', r.raw.trim(), '', '</details>');
    md.push('');
  }
}
// ---- 아이디어·글·창작·서재·수강 과목 ----
const rel = (e) => (e._dir ? path.relative(ROOT, e._dir).replaceAll('\\', '/') : '');
const pub = (e) => {
  const { _dir, _location, ai, body, ...rest } = e;
  const r = rel(e);
  return {
    ...rest,
    body: body || undefined,
    media: e.media.map((m) => ({ ...m, file: m.file ? `${r}/${m.file}` : undefined })),
    visibility: includePrivate ? e.visibility : undefined,
    ai: ai ? { note: 'AI가 생성·추론한 내용. 사용자가 작성한 사실이 아님.', ...ai } : undefined,
    file: r ? `${r}/index.md` : undefined,
  };
};
for (const [c, items] of Object.entries(collections)) {
  write(`${c}.json`, { generated: today, collection: c, label: COLLECTIONS[c].label, count: items.length, items: items.map(pub) });
  for (const e of items) write(`by-id/${e.id}.json`, pub(e));
}
write('courses.json', { generated: today, courses });

const sec = (title, items, line) => {
  if (!items.length) return;
  md.push(`## ${title}`, '');
  for (const e of items) md.push(...line(e), '');
};
sec('아이디어', collections.ideas, (e) => [
  `### ${e.title}`,
  `- id: \`${e.id}\` · 파일: \`${rel(e)}/index.md\``,
  `- 분야: ${IDEA_DOMAINS[e.domain] ?? e.domain} · 단계: ${IDEA_STAGES[e.stage] ?? e.stage} · 작성 ${e.created || '미기재'}${e.updated ? ` · 수정 ${e.updated}` : ''}`,
  ...(e.versions.length ? [`- 이전 버전: ${e.versions.map((v) => v.date).join(', ')}`] : []),
  ...(e.related.length ? [`- 관련 기록 id: ${e.related.join(', ')}`] : []),
  '',
  e.body.trim(),
]);
sec('글', collections.writings, (e) => [`### ${e.title || e.date || e.id}`, `- id: \`${e.id}\` · 날짜 ${e.date || '미기재'} · 원문 그대로`, '', e.body.trim()]);
sec('창작', collections.creative, (e) => [
  `### ${e.title}`,
  `- id: \`${e.id}\` · 분야: ${CREATIVE_MEDIUMS[e.medium] ?? e.medium} · 상태: ${CREATIVE_STATUS[e.status] ?? e.status} · 기간 ${formatPeriod(e.period) || '미기재'}`,
  ...(e.tools.length ? [`- 도구: ${e.tools.join(', ')}`] : []),
  ...(e.thoughts ? [`- 느낀 점: ${e.thoughts}`] : []),
]);
sec('서재', collections.books, (e) => [
  `### ${e.title}${e.author ? ` — ${e.author}` : ''}`,
  `- id: \`${e.id}\` · ${BOOK_STATUS[e.status] ?? e.status} · ${formatPeriod(e.period) || '기간 미기재'}`,
  ...(e.summary ? [`- 주요 내용: ${e.summary}`] : []),
  ...e.quotes.map((q) => `- 인상 깊은 부분: "${q.text}"${q.page ? ` (p.${q.page})` : ''}`),
  ...(e.thoughts ? [`- 생각: ${e.thoughts}`] : []),
]);
if (courses.length) {
  md.push('## 수강 과목', '');
  for (const c of courses) md.push(`- ${c.term} ${c.name}${c.type ? ` (${c.type})` : ''}${c.notes ? ` — ${c.notes}` : ''}`);
  md.push('');
}

// ---- 기록별 질문 목록 (비어 있는 칸 + AI가 정리한 확인 질문) ----
const q = ['# 기록별 질문 목록', '', `생성일 ${today}. 답을 기록에 채우면 다음 생성 때 목록에서 빠짐. 질문은 AI가 만든 것으로 사실이 아님.`, ''];
const fieldLabel = Object.fromEntries(RECORD_FIELDS);
for (const e of experiences) {
  const empty = RECORD_FIELDS.map(([k]) => k).filter((k) => !e.record[k] && k !== 'extra');
  const extra = e.ai?.questions ?? [];
  if (!empty.length && !extra.length && e.media.length) continue;
  q.push(`## ${e.title}`, '', `- id: \`${e.id}\``);
  if (empty.length) q.push(`- 비어 있는 칸: ${empty.map((k) => fieldLabel[k]).join(', ')}`);
  if (!e.media.length) q.push('- 사진·자료 없음');
  for (const x of extra) q.push(`- ${x}`);
  q.push('');
}
write('questions.md', q.join('\n'));

write('archive.md', md.join('\n'));

// ---- llms.txt ----
if (!includePrivate) {
  const base = site.url?.replace(/\/$/, '') ?? '';
  const repoRaw = 'https://raw.githubusercontent.com/Tovic-Chai/Portfolio/main';
  const llms = [
    `# ${site.title}`,
    '',
    `> ${profile.name}(${profile.university}) 의 경험 기록 저장소. 자기소개서·면접·포트폴리오 작성 시 이 데이터만 근거로 사용.`,
    '',
    '규칙: 기록에 없는 성과·수치·역할 생성 금지. 답변에 근거 id 와 파일 경로 표기. `ai` 필드는 AI 추론으로 사실 아님.',
    '',
    '## 데이터',
    '',
    `- [전체 요약 (Markdown)](${base}/ai/archive.md): 모든 공개 기록을 한 문서로`,
    `- [전체 데이터 (JSON)](${base}/ai/experiences.json)`,
    `- [프로필](${base}/ai/profile.json)`,
    `- [목록·조회 방법](${base}/ai/index.json): id, 카테고리, 태그, 연도별 파일 경로`,
    `- [태그 → id](${base}/ai/tags.json)`,
    `- [기록별 질문 목록](${base}/ai/questions.md): 비어 있는 칸과 보충 질문 (사실 아님)`,
    '',
    '## 경험 외 기록',
    '',
    `- [아이디어](${base}/ai/ideas.json): 분야·단계·버전·연결 기록`,
    `- [글](${base}/ai/writings.json): 원문 그대로 (수정·해석 금지)`,
    `- [창작](${base}/ai/creative.json)`,
    `- [서재](${base}/ai/books.json)`,
    `- [수강 과목](${base}/ai/courses.json)`,
    '',
    '## 카테고리별',
    '',
    ...categories.map((c) => `- [${c.label}](${base}/ai/by-category/${c.id}.json): ${c.description}`),
    '',
    '## 저장소 문서',
    '',
    `- [README](${repoRaw}/README.md): 프로젝트 개요`,
    `- [AGENTS.md](${repoRaw}/AGENTS.md): AI 작업 규칙`,
    `- [DATA_SCHEMA.md](${repoRaw}/DATA_SCHEMA.md): 데이터 형식`,
    `- [DESIGN.md](${repoRaw}/DESIGN.md): 디자인 규칙`,
    '',
  ].join('\n');
  fs.writeFileSync(path.join(ROOT, 'llms.txt'), llms);

  // 웹 공개본 복사
  const pub = path.join(ROOT, 'public');
  fs.rmSync(path.join(pub, 'ai'), { recursive: true, force: true });
  fs.mkdirSync(pub, { recursive: true });
  copyDir(outDir, path.join(pub, 'ai'));
  fs.writeFileSync(path.join(pub, 'llms.txt'), llms);
}

console.log(`✓ ${records.length}건 → ${path.relative(ROOT, outDir)}/`);
