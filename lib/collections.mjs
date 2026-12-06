// 경험 외 기록 묶음: 아이디어, 글, 창작, 서재(책), 수강 과목
// 폴더 구조는 경험과 같음: content/<묶음>/<id>/index.md (공개), private/<묶음>/<id>/index.md (비공개)
// 형식 설명: DATA_SCHEMA.md

import fs from 'node:fs';
import path from 'node:path';
import {
  ROOT,
  CONTENT_DIR,
  PRIVATE_DIR,
  VISIBILITY,
  DATE_RE,
  ID_RE,
  str,
  readYaml,
  listDirs,
  parseFrontmatter,
  normalizeMedia,
  loadExperiences,
  loadCategories,
  dateValue,
} from './archive.mjs';

export const COLLECTIONS = {
  ideas: { label: '아이디어', path: 'ideas' },
  writings: { label: '글', path: 'writing' },
  creative: { label: '창작', path: 'creative' },
  books: { label: '서재', path: 'library' },
};

// 아이디어 분야 (domain)
export const IDEA_DOMAINS = {
  ai: '인공지능',
  system: '시스템·아키텍처',
  science: '과학·공학',
  thought: '수학·철학',
  program: '만들고 싶은 프로그램',
  service: '창업·서비스',
  society: '사회·미래',
  fiction: '소설·세계관',
  tech: '탐색 중인 기술',
  rough: '아직 구체화되지 않은 생각',
};
// 아이디어 단계
export const IDEA_STAGES = { note: '메모', developing: '발전 중', organized: '정리됨', paused: '보류' };
// 창작 분야
export const CREATIVE_MEDIUMS = {
  illustration: '그림·일러스트',
  model3d: '3D 모델링',
  character: '캐릭터',
  game: '게임',
  video: '영상',
  music: '음악·보컬로이드',
  photo: '사진',
  fiction: '소설·세계관',
  other: '기타',
};
export const CREATIVE_STATUS = { done: '완성', wip: '제작 중', practice: '연습', draft: '시안' };
export const BOOK_STATUS = { read: '읽음', reading: '읽는 중', want: '읽고 싶음' };

const list = (v) => (Array.isArray(v) ? v : []);
const strList = (v) => list(v).map(str).filter(Boolean);

function base(d, dir, location) {
  return {
    ...d,
    id: str(d.id),
    title: str(d.title),
    tags: strList(d.tags),
    related: strList(d.related),
    visibility: VISIBILITY.includes(d.visibility) ? d.visibility : 'private',
    media: normalizeMedia(d.media),
    links: list(d.links).map((l) => ({ label: str(l.label), url: str(l.url) })),
    updated: str(d.updated),
    body: str(d.body),
    _dir: dir,
    _location: location,
  };
}

const NORMALIZE = {
  ideas(d, dir, location) {
    // versions/<YYYY-MM-DD>.md : 이전 버전 원문 (최신 = index.md 본문)
    const vdir = path.join(dir, 'versions');
    const versions = fs.existsSync(vdir)
      ? fs
          .readdirSync(vdir)
          .filter((f) => f.endsWith('.md'))
          .sort()
          .map((f) => {
            const { data, body } = parseFrontmatter(fs.readFileSync(path.join(vdir, f), 'utf8'));
            return { date: str(data.date) || f.replace(/\.md$/, ''), note: str(data.note), body };
          })
      : [];
    return {
      ...base(d, dir, location),
      created: str(d.created),
      updated: str(d.updated),
      domain: str(d.domain) || 'rough',
      stage: str(d.stage) || 'note',
      summary: str(d.summary),
      references: list(d.references).map((r) => ({ label: str(r.label), url: str(r.url), note: str(r.note) })),
      versions,
    };
  },
  writings(d, dir, location, rawBody) {
    return {
      ...base(d, dir, location),
      date: str(d.date),
      style: str(d.style) || 'plain', // plain | photo | letter | fragment
      body: rawBody, // 원문 그대로 (공백·줄바꿈 포함 수정 금지)
    };
  },
  creative(d, dir, location) {
    return {
      ...base(d, dir, location),
      medium: str(d.medium) || 'other',
      status: str(d.status) || 'done',
      period: { start: str(d.period?.start), end: str(d.period?.end) },
      tools: strList(d.tools),
      process: list(d.process).map((p) => ({ date: str(p.date), note: str(p.note), file: str(p.file) })),
      versions: list(d.versions).map((v) => ({ label: str(v.label), date: str(v.date), file: str(v.file), note: str(v.note) })),
      thoughts: str(d.thoughts),
    };
  },
  books(d, dir, location) {
    return {
      ...base(d, dir, location),
      author: str(d.author),
      cover: str(d.cover),
      status: str(d.status) || 'want',
      period: { start: str(d.period?.start), end: str(d.period?.end) },
      field: str(d.field),
      summary: str(d.summary),
      quotes: list(d.quotes).map((q) => ({ text: str(q.text), page: str(q.page), note: str(q.note) })),
      thoughts: str(d.thoughts),
      review: str(d.review),
    };
  },
};

function readEntry(collection, dir, location, onError) {
  const file = path.join(dir, 'index.md');
  if (!fs.existsSync(file)) return null;
  try {
    const text = fs.readFileSync(file, 'utf8');
    const { data, body } = parseFrontmatter(text);
    const rawBody = (/^---\r?\n[\s\S]*?\r?\n---\r?\n?([\s\S]*)$/.exec(text)?.[1] ?? text).replace(/^\r?\n/, '');
    const ai = readYaml(path.join(dir, 'ai.yaml'), null);
    const e = NORMALIZE[collection]({ ...data, body }, dir, location, rawBody);
    return { ...e, ai, collection };
  } catch (err) {
    const msg = `${path.relative(ROOT, file)}: ${err.message.split(/\r?\n/)[0]}`;
    if (onError) {
      onError(msg);
      return null;
    }
    throw new Error(`기록 파일 형식 오류 — ${msg}`);
  }
}

/** 아이디어·글·창작·서재 묶음 읽기. 기본은 공개만 */
export function loadCollection(collection, { includePrivate = false, onError } = {}) {
  if (!NORMALIZE[collection]) throw new Error(`알 수 없는 묶음: ${collection}`);
  const items = listDirs(path.join(CONTENT_DIR, collection)).map((d) => readEntry(collection, d, 'public', onError));
  if (includePrivate) items.push(...listDirs(path.join(PRIVATE_DIR, collection)).map((d) => readEntry(collection, d, 'private', onError)));
  return items
    .filter(Boolean)
    .filter((e) => includePrivate || e.visibility === 'public')
    .sort((a, b) => (entryDate(b) || '').localeCompare(entryDate(a) || ''));
}

/** 수강 과목 (content/courses.yaml). 과목 단위 공개 여부 */
export function loadCourses({ includePrivate = false } = {}) {
  const rows = readYaml(path.join(CONTENT_DIR, 'courses.yaml'), []) ?? [];
  return rows
    .map((c) => ({
      id: str(c.id),
      term: str(c.term),
      name: str(c.name),
      type: str(c.type), // 전공 | 교양 | 기타
      field: str(c.field),
      notes: str(c.notes),
      related: strList(c.related),
      visibility: VISIBILITY.includes(c.visibility) ? c.visibility : 'public',
    }))
    .filter((c) => c.name && (includePrivate || c.visibility === 'public'));
}

export function validateEntry(e) {
  const errors = [];
  if (!ID_RE.test(e.id)) errors.push(`id 형식 오류: "${e.id}"`);
  if (!e.title && e.collection !== 'writings') errors.push('title 없음');
  if (e._location === 'public' && e.visibility !== 'public') errors.push(`비공개 기록이 공개 폴더(content/${e.collection})에 있음`);
  if (e._dir && path.basename(e._dir) !== e.id) errors.push(`폴더 이름과 id 불일치: ${path.basename(e._dir)}`);
  for (const k of ['created', 'updated', 'date']) if (e[k] && !DATE_RE.test(e[k])) errors.push(`${k} 형식 오류: "${e[k]}"`);
  for (const m of e.media) if (e._dir && m.file && !fs.existsSync(path.join(e._dir, m.file))) errors.push(`media 파일 없음: ${m.file}`);
  for (const r of e.related) if (!ID_RE.test(r)) errors.push(`related id 형식 오류: "${r}"`);
  return errors;
}

// ---------- 묶음 통합 (타임라인·관계도·히트맵·연도별 회고용) ----------

/** 기록의 대표 날짜 (시작일 기준) */
export function entryDate(e) {
  switch (e.collection) {
    case 'ideas':
      return e.created || e.updated;
    case 'writings':
      return e.date;
    case 'creative':
    case 'books':
      return e.period?.start || e.period?.end || '';
    default:
      return e.period?.start || e.stages?.find((s) => s.start)?.start || e.period?.end || '';
  }
}

/**
 * 모든 묶음을 한 목록으로. kind = 화면에서 쓰는 분류 (경험은 카테고리, 그 외는 묶음 이름)
 * 각 항목: { collection, kind, id, title, date, end, tags, related, visibility, src }
 */
export function loadAll({ includePrivate = false } = {}) {
  const out = [];
  for (const e of loadExperiences({ includePrivate })) {
    out.push({ collection: 'experiences', kind: e.category, id: e.id, title: e.title, date: entryDate(e), end: e.period.end, tags: e.tags, related: e.related, visibility: e.visibility, src: e });
  }
  for (const c of Object.keys(COLLECTIONS)) {
    for (const e of loadCollection(c, { includePrivate })) {
      out.push({ collection: c, kind: c, id: e.id, title: e.title || (e.body.split('\n')[0] ?? '').slice(0, 30), date: entryDate(e), end: e.period?.end || '', tags: e.tags, related: e.related, visibility: e.visibility, src: e });
    }
  }
  return out;
}

/** 관계: related 로 직접 연결 + 같은 태그 (양방향) */
export function buildLinks(items) {
  const ids = new Set(items.map((i) => i.id));
  const links = [];
  const seen = new Set();
  const add = (a, b, type) => {
    const k = [a, b].sort().join('|') + type;
    if (a === b || seen.has(k)) return;
    seen.add(k);
    links.push({ source: a, target: b, type });
  };
  for (const i of items) for (const r of i.related) if (ids.has(r)) add(i.id, r, 'related');
  return links;
}

/** 날짜별 활동 수 (히트맵용): 시작·종료·1차·2차 등 모든 날짜 */
export function activityDays(items) {
  const days = {};
  const bump = (d, id) => {
    if (!d || d.length < 10) return;
    (days[d] ??= []).push(id);
  };
  for (const i of items) {
    const e = i.src;
    bump(i.date, i.id);
    if (i.end && i.end !== i.date) bump(i.end, i.id);
    for (const s of e.stages ?? []) {
      bump(s.start, i.id);
      if (s.end) bump(s.end, i.id);
    }
    for (const v of e.versions ?? []) bump(v.date, i.id);
  }
  return days;
}

export function yearsOf(items) {
  return [...new Set(items.map((i) => (i.date || i.end || '').slice(0, 4)).filter((y) => /^\d{4}$/.test(y)))].sort();
}

export { dateValue, loadCategories };
