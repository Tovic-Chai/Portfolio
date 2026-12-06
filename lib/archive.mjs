// 경험 아카이브 공용 데이터 모듈
// 웹사이트(Astro), 데이터 생성 스크립트, 기록 관리 프로그램이 모두 이 파일을 사용한다.
// 형식 설명: DATA_SCHEMA.md

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

// 저장소 루트. Astro 빌드 시 이 파일이 dist/ 안으로 묶이므로 content/ 가 없으면 실행 위치 사용
const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const ROOT = process.env.ARCHIVE_ROOT
  ? path.resolve(process.env.ARCHIVE_ROOT)
  : fs.existsSync(path.join(HERE, 'content', 'categories.yaml'))
    ? HERE
    : process.cwd();
export const CONTENT_DIR = path.join(ROOT, 'content');
export const PUBLIC_EXP_DIR = path.join(CONTENT_DIR, 'experiences');
export const PRIVATE_DIR = path.join(ROOT, 'private');
export const PRIVATE_EXP_DIR = path.join(PRIVATE_DIR, 'experiences');
export const RAW_DIR = path.join(PRIVATE_DIR, 'raw');

export const VISIBILITY = ['public', 'private'];
export const STATUS = ['done', 'ongoing', 'planned'];
export const DATE_SOURCE = ['user', 'notion', 'web', 'unknown'];

// 경험 기록 양식 (순서 = 화면 표시 순서)
export const RECORD_FIELDS = [
  ['when', '언제'],
  ['what', '무엇을 했는지'],
  ['why', '왜 했는지'],
  ['myRole', '내가 직접 한 일'],
  ['difficulty', '어려웠던 점'],
  ['solution', '해결 방법'],
  ['outcome', '결과'],
  ['learned', '느낀 점·배운 점'],
  ['extra', '추가 메모'],
];

export const DATE_RE = /^\d{4}(-\d{2}(-\d{2})?)?$/;
export const ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// ---------- 파일 읽기 ----------

export function readYaml(file, fallback = null) {
  if (!fs.existsSync(file)) return fallback;
  return YAML.parse(fs.readFileSync(file, 'utf8')) ?? fallback;
}

export function parseFrontmatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!m) return { data: {}, body: text };
  return { data: YAML.parse(m[1]) ?? {}, body: m[2].replace(/^\r?\n/, '') };
}

export function stringifyFrontmatter(data, body = '') {
  const yaml = YAML.stringify(data, { lineWidth: 0, defaultStringType: 'PLAIN', defaultKeyType: 'PLAIN' });
  return `---\n${yaml}---\n${body ? `\n${body.trim()}\n` : ''}`;
}

export function loadSite() {
  return readYaml(path.join(CONTENT_DIR, 'site.yaml'), {});
}

export function loadProfile() {
  return readYaml(path.join(CONTENT_DIR, 'profile.yaml'), {});
}

export function loadCategories() {
  const list = readYaml(path.join(CONTENT_DIR, 'categories.yaml'), []);
  return [...list].sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
}

function readExperienceDir(dir, location, onError) {
  const file = path.join(dir, 'index.md');
  if (!fs.existsSync(file)) return null;
  try {
    const { data, body } = parseFrontmatter(fs.readFileSync(file, 'utf8'));
    const ai = readYaml(path.join(dir, 'ai.yaml'), null);
    return normalize({ ...data, body, ai, _dir: dir, _location: location });
  } catch (err) {
    const msg = `${path.relative(ROOT, file)}: ${err.message.split(/\r?\n/)[0]}`;
    if (onError) {
      onError(msg);
      return null;
    }
    throw new Error(`기록 파일 형식 오류 — ${msg}`);
  }
}

export function listDirs(base) {
  if (!fs.existsSync(base)) return [];
  return fs
    .readdirSync(base, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('.') && !d.name.startsWith('_'))
    .map((d) => path.join(base, d.name));
}

/**
 * 경험 목록을 읽는다.
 * @param {{ includePrivate?: boolean, onError?: (msg: string) => void }} opts
 *   includePrivate=false 이면 공개 기록만 (웹사이트·공개 AI 데이터용)
 *   onError 가 있으면 형식 오류 파일을 건너뛰고 알림 (없으면 오류 발생)
 */
export function loadExperiences({ includePrivate = false, onError } = {}) {
  const items = listDirs(PUBLIC_EXP_DIR).map((d) => readExperienceDir(d, 'public', onError));
  if (includePrivate) items.push(...listDirs(PRIVATE_EXP_DIR).map((d) => readExperienceDir(d, 'private', onError)));
  return items
    .filter(Boolean)
    .filter((e) => includePrivate || e.visibility === 'public')
    .sort(compareByDateDesc);
}

export function loadRaw(id) {
  const file = path.join(RAW_DIR, `${id}.md`);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
}

// ---------- 정규화·검증 ----------

export function str(v) {
  return v === null || v === undefined ? '' : String(v);
}

// 사진·영상·PDF·3D 모델. type 을 비우면 확장자로 판단
const MEDIA_TYPES = { image: /\.(jpe?g|png|webp|avif|gif)$/i, video: /\.(mp4|webm|mov)$/i, pdf: /\.pdf$/i, model: /\.(glb|gltf)$/i };
export function mediaType(m) {
  if (m.type) return m.type;
  const f = m.file || m.url || '';
  return Object.entries(MEDIA_TYPES).find(([, re]) => re.test(f))?.[0] ?? 'image';
}
export function normalizeMedia(list) {
  if (!Array.isArray(list)) return [];
  return list.map((m) => {
    const out = { file: str(m.file), alt: str(m.alt), caption: str(m.caption), cover: Boolean(m.cover) };
    if (m.url) out.url = str(m.url); // 외부 영상(YouTube 등)
    out.type = mediaType(m);
    if (m.poster) out.poster = str(m.poster);
    return out;
  });
}

export function normalize(e) {
  const record = {};
  for (const [k] of RECORD_FIELDS) record[k] = str(e.record?.[k]).trim();
  return {
    ...e,
    id: str(e.id),
    title: str(e.title),
    subtitle: str(e.subtitle),
    category: str(e.category),
    tags: Array.isArray(e.tags) ? e.tags.map(str) : [],
    skills: Array.isArray(e.skills) ? e.skills.map(str) : [],
    period: {
      start: str(e.period?.start),
      end: str(e.period?.end),
      dateSource: str(e.period?.dateSource) || 'unknown',
    },
    stages: Array.isArray(e.stages)
      ? e.stages.map((s) => ({ name: str(s.name), start: str(s.start), end: str(s.end), note: str(s.note) }))
      : [],
    organization: str(e.organization),
    team: str(e.team),
    featured: Boolean(e.featured),
    visibility: VISIBILITY.includes(e.visibility) ? e.visibility : 'private',
    status: STATUS.includes(e.status) ? e.status : 'done',
    result: {
      summary: str(e.result?.summary),
      rank: e.result?.rank ?? null,
      total: e.result?.total ?? null,
      award: str(e.result?.award),
    },
    record,
    media: normalizeMedia(e.media),
    related: Array.isArray(e.related) ? e.related.map(str).filter(Boolean) : [],
    layout: str(e.layout), // 상세 페이지 표현 방식 지정 (비우면 카테고리 기본값)
    research: e.research && typeof e.research === 'object' ? e.research : null,
    project: e.project && typeof e.project === 'object' ? e.project : null,
    travel: e.travel && typeof e.travel === 'object' ? e.travel : null,
    links: Array.isArray(e.links) ? e.links.map((l) => ({ label: str(l.label), url: str(l.url) })) : [],
    places: Array.isArray(e.places)
      ? e.places.map((p) => ({ name: str(p.name), lat: p.lat ?? null, lng: p.lng ?? null, note: str(p.note) }))
      : [],
    sources: Array.isArray(e.sources)
      ? e.sources.map((s) => ({ label: str(s.label), url: str(s.url), note: str(s.note) }))
      : [],
    updated: str(e.updated),
    body: str(e.body),
  };
}

export function validateExperience(e, categories = loadCategories()) {
  const errors = [];
  if (!ID_RE.test(e.id)) errors.push(`id 형식 오류: "${e.id}" (영문 소문자·숫자·하이픈)`);
  if (!e.title) errors.push('title 없음');
  if (!categories.some((c) => c.id === e.category)) errors.push(`정의되지 않은 category: "${e.category}"`);
  for (const k of ['start', 'end']) {
    if (e.period[k] && !DATE_RE.test(e.period[k])) errors.push(`period.${k} 형식 오류: "${e.period[k]}"`);
  }
  for (const s of e.stages) {
    for (const k of ['start', 'end']) if (s[k] && !DATE_RE.test(s[k])) errors.push(`stages "${s.name}" ${k} 형식 오류`);
  }
  if (e._location === 'public' && e.visibility !== 'public') {
    errors.push('비공개 기록이 공개 폴더(content/experiences)에 있음 → private/experiences 로 이동 필요');
  }
  if (e._dir && path.basename(e._dir) !== e.id) errors.push(`폴더 이름과 id 불일치: ${path.basename(e._dir)}`);
  for (const m of e.media) {
    if (e._dir && m.file && !fs.existsSync(path.join(e._dir, m.file))) errors.push(`media 파일 없음: ${m.file}`);
  }
  for (const r of e.related ?? []) if (!ID_RE.test(r)) errors.push(`related id 형식 오류: "${r}"`);
  return errors;
}

// fs.cpSync 는 Windows 한글 경로에서 Node가 비정상 종료되는 경우가 있어 직접 구현
export function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const d of fs.readdirSync(src, { withFileTypes: true })) {
    const a = path.join(src, d.name);
    const b = path.join(dest, d.name);
    if (d.isDirectory()) copyDir(a, b);
    else fs.copyFileSync(a, b);
  }
}

// ---------- 날짜 ----------

export function dateValue(d, end = false) {
  if (!d) return null;
  const [y, m, day] = d.split('-').map(Number);
  if (end) {
    if (!m) return Date.UTC(y, 11, 31);
    if (!day) return Date.UTC(y, m, 0);
  }
  return Date.UTC(y, (m || 1) - 1, day || 1);
}

// 정렬 기준일: 종료일(없으면 시작일). 연도만 있으면 그 해 1월 1일로 보고 뒤로
function sortValue(e) {
  const d = e.period.end || e.period.start;
  return d ? dateValue(d, d.length > 4) : 0;
}

export function compareByDateDesc(a, b) {
  const av = sortValue(a);
  const bv = sortValue(b);
  return bv - av || a.title.localeCompare(b.title, 'ko');
}

export function formatDate(d) {
  if (!d) return '';
  return d.replaceAll('-', '.');
}

export function formatPeriod(p) {
  if (!p.start && !p.end) return '';
  if (!p.end || p.end === p.start) return formatDate(p.start);
  if (!p.start) return `~ ${formatDate(p.end)}`;
  return `${formatDate(p.start)} – ${formatDate(p.end)}`;
}

export function percentile(result) {
  if (!result?.rank || !result?.total) return null;
  return Math.round((result.rank / result.total) * 1000) / 10;
}

// ---------- 공개용 변환 (웹·AI 데이터) ----------

/** 내부 필드(_dir 등)를 제거한 공개용 객체. 파일 경로는 저장소 기준 상대 경로. */
export function toPublicRecord(e) {
  const rel = e._dir ? path.relative(ROOT, e._dir).replaceAll('\\', '/') : '';
  return {
    id: e.id,
    title: e.title,
    subtitle: e.subtitle || undefined,
    category: e.category,
    tags: e.tags,
    period: e.period,
    stages: e.stages.length ? e.stages : undefined,
    organization: e.organization || undefined,
    team: e.team || undefined,
    status: e.status,
    featured: e.featured,
    result: e.result.summary || e.result.rank ? { ...e.result, topPercent: percentile(e.result) ?? undefined } : undefined,
    skills: e.skills,
    record: Object.fromEntries(Object.entries(e.record).filter(([, v]) => v)),
    body: e.body || undefined,
    links: e.links,
    related: e.related.length ? e.related : undefined,
    research: e.research ?? undefined,
    project: e.project ?? undefined,
    travel: e.travel ?? undefined,
    places: e.places.length ? e.places : undefined,
    media: e.media.map((m) => ({ ...m, file: m.file ? `${rel}/${m.file}` : undefined })),
    sources: e.sources.length ? e.sources : undefined,
    ai: e.ai
      ? { note: 'AI가 생성·추론한 내용. 사용자가 작성한 사실이 아님.', ...e.ai }
      : undefined,
    file: rel ? `${rel}/index.md` : undefined,
    updated: e.updated || undefined,
  };
}
