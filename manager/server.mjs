// 기록 관리 프로그램 — 로컬 서버
// 실행: 기록관리.bat 더블클릭 (또는 npm run manager) → 브라우저 http://127.0.0.1:4400
// 이 컴퓨터(127.0.0.1)에서만 접속 가능. 인터넷에 열리지 않음.

import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import YAML from 'yaml';
import {
  ROOT,
  CONTENT_DIR,
  PUBLIC_EXP_DIR,
  PRIVATE_DIR,
  PRIVATE_EXP_DIR,
  RAW_DIR,
  RECORD_FIELDS,
  loadProfile,
  loadCategories,
  loadExperiences,
  loadRaw,
  normalize,
  validateExperience,
  stringifyFrontmatter,
  parseFrontmatter,
  copyDir,
} from '../lib/archive.mjs';
import { parseNotionCsv, parseNotionMarkdown } from './importers.mjs';
import { COLLECTIONS, loadCollection, IDEA_DOMAINS, IDEA_STAGES, CREATIVE_MEDIUMS, CREATIVE_STATUS, BOOK_STATUS } from '../lib/collections.mjs';

const PORT = Number(process.env.MANAGER_PORT || 4400);
const UI_DIR = path.join(ROOT, 'manager', 'ui');
const MEDIA_INDEX = path.join(PRIVATE_DIR, 'media-index.json'); // 비공개 사진 원본 경로 목록
const BACKUP_DIR = path.join(PRIVATE_DIR, 'backups');
const TRASH_DIR = path.join(PRIVATE_DIR, 'trash');
const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif', '.heic', '.bmp']);
const execFileP = promisify(execFile);
const isWin = process.platform === 'win32';

fs.mkdirSync(PRIVATE_EXP_DIR, { recursive: true });
fs.mkdirSync(RAW_DIR, { recursive: true });

// ---------- 공통 ----------

function send(res, status, data, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(type.startsWith('application/json') ? JSON.stringify(data) : data);
}

async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const text = Buffer.concat(chunks).toString('utf8');
  return text ? JSON.parse(text) : {};
}

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function stamp() {
  return new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
}

function expDir(id, visibility) {
  return path.join(visibility === 'public' ? PUBLIC_EXP_DIR : PRIVATE_EXP_DIR, id);
}

function findExpDir(id) {
  for (const base of [PUBLIC_EXP_DIR, PRIVATE_EXP_DIR]) {
    const d = path.join(base, id);
    if (fs.existsSync(path.join(d, 'index.md'))) return d;
  }
  return null;
}

// ---------- 아이디어·글·창작·서재 ----------

function entryDir(collection, id, visibility) {
  return path.join(visibility === 'public' ? CONTENT_DIR : PRIVATE_DIR, collection, id);
}

function findEntryDir(collection, id) {
  for (const v of ['public', 'private']) {
    const d = entryDir(collection, id, v);
    if (fs.existsSync(path.join(d, 'index.md'))) return d;
  }
  return null;
}

// 경험과 모든 묶음에서 id 로 폴더 찾기 (사진 연결용)
function findAnyDir(id) {
  return findExpDir(id) ?? Object.keys(COLLECTIONS).map((c) => findEntryDir(c, id)).find(Boolean) ?? null;
}

// 저장 시 파일에 쓰는 키 순서
const ENTRY_KEYS = {
  ideas: ['id', 'title', 'created', 'updated', 'domain', 'stage', 'summary', 'tags', 'related', 'references', 'visibility', 'media', 'links'],
  writings: ['id', 'title', 'date', 'style', 'tags', 'related', 'visibility', 'media'],
  creative: ['id', 'title', 'medium', 'status', 'period', 'tools', 'tags', 'related', 'thoughts', 'process', 'versions', 'visibility', 'media', 'links'],
  books: ['id', 'title', 'author', 'status', 'period', 'field', 'cover', 'tags', 'related', 'summary', 'quotes', 'thoughts', 'review', 'visibility', 'media', 'links'],
};

function saveEntry(input) {
  const { collection, prevId } = input;
  if (!ENTRY_KEYS[collection]) return { ok: false, errors: [`알 수 없는 묶음: ${collection}`] };
  const id = input.id || uniqueId(slugify(input.title || collection));
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) return { ok: false, errors: [`id 형식 오류: "${id}" (영문 소문자·숫자·하이픈)`] };
  const visibility = input.visibility === 'public' ? 'public' : 'private';
  const oldDir = prevId ? findEntryDir(collection, prevId) : null;
  const newDir = entryDir(collection, id, visibility);
  if (!oldDir && fs.existsSync(newDir)) return { ok: false, errors: [`이미 같은 id가 있음: ${id}`] };
  if (oldDir && path.resolve(oldDir) !== path.resolve(newDir)) {
    if (fs.existsSync(newDir)) return { ok: false, errors: [`이미 같은 id가 있음: ${id}`] };
    fs.mkdirSync(path.dirname(newDir), { recursive: true });
    moveDir(oldDir, newDir);
  }
  fs.mkdirSync(newDir, { recursive: true });
  const file = path.join(newDir, 'index.md');
  const prev = fs.existsSync(file) ? parseFrontmatter(fs.readFileSync(file, 'utf8')) : null;
  const body = collection === 'writings' ? String(input.body ?? '') : String(input.body ?? '').trim();

  // 아이디어: 본문이 바뀌면 이전 본문을 versions/<날짜>.md 로 보관 (생각의 변화 기록)
  if (collection === 'ideas' && prev && prev.body.trim() && prev.body.trim() !== body && input.keepVersion !== false) {
    const vdir = path.join(newDir, 'versions');
    fs.mkdirSync(vdir, { recursive: true });
    const date = String(prev.data.updated || prev.data.created || today());
    let name = `${date}.md`;
    for (let n = 2; fs.existsSync(path.join(vdir, name)); n++) name = `${date}-${n}.md`;
    fs.writeFileSync(path.join(vdir, name), stringifyFrontmatter({ date, note: input.versionNote || '' }, prev.body));
  }

  const data = {};
  for (const k of ENTRY_KEYS[collection]) {
    const v = k === 'id' ? id : k === 'visibility' ? visibility : input[k];
    if (v === undefined || v === '' || (Array.isArray(v) && !v.length)) continue;
    data[k] = v;
  }
  if (collection === 'ideas') {
    data.created ||= today();
    data.updated = today();
  }
  if (prev?.data.media && !input.media) data.media = prev.data.media;
  // 글은 본문을 그대로 저장 (앞뒤 공백·줄바꿈 포함)
  const text = collection === 'writings' ? `${stringifyFrontmatter(data, '')}\n${body}` : stringifyFrontmatter(data, body);
  fs.writeFileSync(file, text);
  return { ok: true, id };
}

function deleteEntry(collection, id) {
  const dir = findEntryDir(collection, id);
  if (!dir) return { ok: false, errors: ['기록 없음'] };
  const dest = path.join(TRASH_DIR, `${collection}-${id}-${stamp()}`);
  fs.mkdirSync(dest, { recursive: true });
  moveDir(dir, path.join(dest, 'record'));
  return { ok: true, trash: path.relative(ROOT, dest) };
}

function readMediaIndex() {
  return fs.existsSync(MEDIA_INDEX) ? JSON.parse(fs.readFileSync(MEDIA_INDEX, 'utf8')) : {};
}

function writeMediaIndex(idx) {
  fs.writeFileSync(MEDIA_INDEX, JSON.stringify(idx, null, 2));
}

function slugify(s) {
  const ascii = s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return ascii || `exp-${Date.now().toString(36)}`;
}

function uniqueId(base) {
  let id = base;
  let n = 2;
  while (findAnyDir(id)) id = `${base}-${n++}`;
  return id;
}

// ---------- 경험 저장 ----------

// 저장 시 파일에 쓰는 키 순서 (사람이 읽기 쉬운 순서)
function toFileData(e) {
  const record = {};
  for (const [k] of RECORD_FIELDS) record[k] = e.record?.[k] ?? '';
  const out = {
    id: e.id,
    title: e.title,
    subtitle: e.subtitle || undefined,
    category: e.category,
    tags: e.tags,
    period: e.period,
    stages: e.stages?.length ? e.stages : undefined,
    organization: e.organization || undefined,
    team: e.team || undefined,
    status: e.status,
    featured: e.featured,
    visibility: e.visibility,
    result: e.result,
    skills: e.skills,
    record,
    media: e.media,
    links: e.links,
    places: e.places?.length ? e.places : undefined,
    sources: e.sources?.length ? e.sources : undefined,
    updated: today(),
  };
  return JSON.parse(JSON.stringify(out)); // undefined 제거
}

function saveExperience(input) {
  const prevId = input.prevId || input.id;
  const e = normalize({ ...input, body: input.body ?? '' });
  if (!e.id) e.id = uniqueId(slugify(input.title || 'record'));
  const errors = validateExperience({ ...e, _dir: null, _location: null });
  if (errors.length) return { ok: false, errors };

  const oldDir = prevId ? findExpDir(prevId) : null;
  const newDir = expDir(e.id, e.visibility);
  if (oldDir && path.resolve(oldDir) !== path.resolve(newDir)) {
    if (fs.existsSync(newDir)) return { ok: false, errors: [`이미 같은 id가 있음: ${e.id}`] };
    fs.mkdirSync(path.dirname(newDir), { recursive: true });
    moveDir(oldDir, newDir); // 공개 ↔ 비공개 이동 또는 id 변경
  } else if (!oldDir && fs.existsSync(newDir)) {
    return { ok: false, errors: [`이미 같은 id가 있음: ${e.id}`] };
  }
  fs.mkdirSync(newDir, { recursive: true });
  fs.writeFileSync(path.join(newDir, 'index.md'), stringifyFrontmatter(toFileData(e), e.body));

  // 원본 기록은 항상 private/raw 에 (GitHub에 올라가지 않음)
  if (typeof input.raw === 'string') {
    const rawFile = path.join(RAW_DIR, `${e.id}.md`);
    if (input.raw.trim()) fs.writeFileSync(rawFile, input.raw);
    else fs.rmSync(rawFile, { force: true });
  }
  if (prevId && prevId !== e.id) {
    const oldRaw = path.join(RAW_DIR, `${prevId}.md`);
    if (fs.existsSync(oldRaw)) {
      // 새 id 로 원본이 이미 저장됐으면 옛 파일 삭제, 아니면 이름 변경
      if (fs.existsSync(path.join(RAW_DIR, `${e.id}.md`))) fs.rmSync(oldRaw);
      else fs.renameSync(oldRaw, path.join(RAW_DIR, `${e.id}.md`));
    }
    const idx = readMediaIndex();
    if (idx[prevId]) {
      idx[e.id] = idx[prevId];
      delete idx[prevId];
      writeMediaIndex(idx);
    }
  }
  return { ok: true, id: e.id };
}

// Windows 에서 폴더 안 파일이 잠겨 있으면 rename 실패 → 복사 후 삭제
function moveDir(from, to) {
  try {
    fs.renameSync(from, to);
  } catch (err) {
    if (!['EPERM', 'EBUSY', 'EACCES', 'EXDEV'].includes(err.code)) throw err;
    copyDir(from, to);
    fs.rmSync(from, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

function deleteExperience(id) {
  const dir = findExpDir(id);
  if (!dir) return { ok: false, errors: ['기록 없음'] };
  const dest = path.join(TRASH_DIR, `${id}-${stamp()}`);
  fs.mkdirSync(dest, { recursive: true });
  moveDir(dir, path.join(dest, 'record'));
  const raw = path.join(RAW_DIR, `${id}.md`);
  if (fs.existsSync(raw)) fs.renameSync(raw, path.join(dest, 'raw.md'));
  const idx = readMediaIndex();
  if (idx[id]) {
    fs.writeFileSync(path.join(dest, 'media-index.json'), JSON.stringify(idx[id], null, 2));
    delete idx[id];
    writeMediaIndex(idx);
  }
  return { ok: true, trash: path.relative(ROOT, dest) };
}

// ---------- 사진 ----------

function fsRoots() {
  const home = os.homedir();
  const roots = [
    ['사진', path.join(home, 'Pictures')],
    ['바탕 화면', path.join(home, 'Desktop')],
    ['다운로드', path.join(home, 'Downloads')],
    ['홈', home],
  ];
  for (const d of fs.existsSync(home) ? fs.readdirSync(home) : []) {
    if (/^OneDrive/i.test(d)) {
      roots.push([d, path.join(home, d)]);
      const pics = ['Pictures', '사진'].map((p) => path.join(home, d, p)).find((p) => fs.existsSync(p));
      if (pics) roots.push([`${d} 사진`, pics]);
    }
  }
  if (isWin) for (const L of 'CDEFG') if (fs.existsSync(`${L}:\\`)) roots.push([`${L}: 드라이브`, `${L}:\\`]);
  return roots.filter(([, p]) => fs.existsSync(p)).map(([label, p]) => ({ label, path: p }));
}

function listDir(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const dirs = [];
  const images = [];
  for (const d of entries) {
    if (d.name.startsWith('.') || d.name.startsWith('$')) continue;
    const full = path.join(dir, d.name);
    if (d.isDirectory()) dirs.push({ name: d.name, path: full });
    else if (IMAGE_EXT.has(path.extname(d.name).toLowerCase())) {
      let size = 0;
      try {
        size = fs.statSync(full).size;
      } catch {}
      images.push({ name: d.name, path: full, size });
    }
  }
  dirs.sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  images.sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  return { dir, parent: path.dirname(dir) !== dir ? path.dirname(dir) : null, dirs, images };
}

async function serveImage(res, file, width) {
  if (!IMAGE_EXT.has(path.extname(file).toLowerCase()) || !fs.existsSync(file)) return send(res, 404, { error: 'not found' });
  try {
    const sharp = (await import('sharp')).default;
    sharp.cache(false); // 파일 잠금 방지
    const buf = await sharp(file).rotate().resize({ width: width || 360, withoutEnlargement: true }).webp({ quality: 70 }).toBuffer();
    return send(res, 200, buf, 'image/webp');
  } catch {
    res.writeHead(200, { 'Content-Type': 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  }
}

// 공개 사진: 웹용으로 줄여서 기록 폴더 media/ 에 복사. 비공개 사진: 원본 경로만 private/media-index.json 에 기록
async function attachMedia({ id, source, alt = '', caption = '', makePublic }) {
  const dir = findAnyDir(id);
  if (!dir) return { ok: false, errors: ['기록 없음'] };
  if (!fs.existsSync(source)) return { ok: false, errors: ['사진 파일 없음'] };
  const file = path.join(dir, 'index.md');
  const { data, body } = parseFrontmatter(fs.readFileSync(file, 'utf8'));

  if (makePublic && data.visibility !== 'public') {
    return { ok: false, errors: ['비공개 기록에는 공개 사진을 넣을 수 없음. 기록을 먼저 공개로 변경'] };
  }
  if (!makePublic) {
    const idx = readMediaIndex();
    (idx[id] ??= []).push({ path: source, alt, caption, added: today() });
    writeMediaIndex(idx);
    return { ok: true, private: true };
  }
  const mediaDir = path.join(dir, 'media');
  fs.mkdirSync(mediaDir, { recursive: true });
  const base = slugify(path.parse(source).name).slice(0, 40) || 'photo';
  let name = `${base}.webp`;
  for (let n = 2; fs.existsSync(path.join(mediaDir, name)); n++) name = `${base}-${n}.webp`;
  try {
    const sharp = (await import('sharp')).default;
    sharp.cache(false); // 파일 잠금 방지
    await sharp(source).rotate().resize({ width: 2400, withoutEnlargement: true }).webp({ quality: 82 }).toFile(path.join(mediaDir, name));
  } catch {
    name = `${base}${path.extname(source).toLowerCase()}`;
    fs.copyFileSync(source, path.join(mediaDir, name));
  }
  data.media = [...(data.media ?? []), { file: `media/${name}`, alt, caption, cover: !(data.media ?? []).length }];
  data.updated = today();
  fs.writeFileSync(file, stringifyFrontmatter(data, body));
  // 원본 위치도 기록 (복원·고해상도용, 비공개)
  const idx = readMediaIndex();
  (idx[id] ??= []).push({ path: source, alt, caption, publishedAs: `media/${name}`, added: today() });
  writeMediaIndex(idx);
  return { ok: true, file: `media/${name}` };
}

function removeMedia({ id, file, source }) {
  const dir = findAnyDir(id);
  if (!dir) return { ok: false, errors: ['기록 없음'] };
  if (file) {
    const f = path.join(dir, 'index.md');
    const { data, body } = parseFrontmatter(fs.readFileSync(f, 'utf8'));
    data.media = (data.media ?? []).filter((m) => m.file !== file);
    fs.writeFileSync(f, stringifyFrontmatter(data, body));
    fs.rmSync(path.join(dir, file), { force: true }); // 웹용 사본만 삭제. 원본 사진은 그대로
  }
  const idx = readMediaIndex();
  if (idx[id]) {
    idx[id] = idx[id].filter((m) => (source ? m.path !== source : m.publishedAs !== file));
    writeMediaIndex(idx);
  }
  return { ok: true };
}

// ---------- 내보내기·백업 ----------

async function run(cmd, args, opts = {}) {
  try {
    const { stdout, stderr } = await execFileP(cmd, args, { cwd: ROOT, maxBuffer: 20 * 1024 * 1024, windowsHide: true, ...opts });
    return { ok: true, out: `${stdout}${stderr}`.trim() };
  } catch (err) {
    return { ok: false, out: `${err.stdout ?? ''}${err.stderr ?? ''}${err.message}`.trim() };
  }
}

async function backup(label = 'manual') {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const name = `backup-${stamp()}-${label}.tar.gz`;
  // content/ 와 private/ (백업·휴지통 제외). 경로는 저장소 기준 상대 경로 (tar 의 C: 오인 방지)
  const r = await run('tar', [
    '-czf',
    `private/backups/${name}`,
    '--exclude=private/backups',
    '--exclude=private/trash',
    '--exclude=private/ai-export',
    'content',
    'private',
  ]);
  return r.ok ? { ok: true, file: name } : { ok: false, errors: [r.out] };
}

function listBackups() {
  if (!fs.existsSync(BACKUP_DIR)) return [];
  return fs
    .readdirSync(BACKUP_DIR)
    .filter((f) => f.endsWith('.tar.gz'))
    .map((f) => ({ file: f, size: fs.statSync(path.join(BACKUP_DIR, f)).size }))
    .sort((a, b) => b.file.localeCompare(a.file));
}

async function restore(file) {
  const full = path.join(BACKUP_DIR, path.basename(file));
  if (!fs.existsSync(full)) return { ok: false, errors: ['백업 파일 없음'] };
  const pre = await backup('before-restore'); // 복원 전 현재 상태 자동 백업
  if (!pre.ok) return pre;
  const tmpRel = `private/restore-${stamp()}`;
  const tmp = path.join(ROOT, tmpRel);
  fs.mkdirSync(tmp, { recursive: true });
  const r = await run('tar', ['-xzf', `private/backups/${path.basename(file)}`, '-C', tmpRel]);
  if (!r.ok) return { ok: false, errors: [r.out] };
  fs.rmSync(CONTENT_DIR, { recursive: true, force: true });
  copyDir(path.join(tmp, 'content'), CONTENT_DIR);
  for (const sub of ['experiences', 'raw']) {
    fs.rmSync(path.join(PRIVATE_DIR, sub), { recursive: true, force: true });
    if (fs.existsSync(path.join(tmp, 'private', sub))) copyDir(path.join(tmp, 'private', sub), path.join(PRIVATE_DIR, sub));
  }
  if (fs.existsSync(path.join(tmp, 'private', 'media-index.json'))) fs.copyFileSync(path.join(tmp, 'private', 'media-index.json'), MEDIA_INDEX);
  fs.rmSync(tmp, { recursive: true, force: true });
  return { ok: true, before: pre.file };
}

// ---------- 미리보기 (astro dev) ----------

let preview = null;
function startPreview() {
  if (preview) return { ok: true, url: preview.url, running: true };
  const child = spawn(isWin ? 'npm.cmd' : 'npm', ['run', 'dev', '--', '--port', '4321'], { cwd: ROOT, shell: isWin });
  preview = { child, url: 'http://localhost:4321/Portfolio/', log: '' };
  const onData = (d) => {
    if (preview) preview.log = (preview.log + d.toString()).slice(-4000);
  };
  child.stdout.on('data', onData);
  child.stderr.on('data', onData);
  child.on('exit', () => {
    preview = null;
  });
  return { ok: true, url: preview.url };
}

function stopPreview() {
  if (!preview) return { ok: true };
  if (isWin) spawn('taskkill', ['/pid', String(preview.child.pid), '/T', '/F']);
  else preview.child.kill();
  preview = null;
  return { ok: true };
}

// ---------- GitHub 반영 ----------

async function gitStatus() {
  const s = await run('git', ['status', '--porcelain']);
  const b = await run('git', ['rev-parse', '--abbrev-ref', 'HEAD']);
  return { ok: s.ok, branch: b.out, changes: s.ok ? s.out.split('\n').filter(Boolean) : [], error: s.ok ? null : s.out };
}

async function publish(message) {
  const steps = [];
  const data = await run('node', ['scripts/build-data.mjs']);
  steps.push({ step: '데이터 생성·검증', ...data });
  if (!data.ok) return { ok: false, steps };
  await run('git', ['add', '-A']);
  // 안전 확인: 비공개 기록 id 가 커밋 대상에 들어가지 않았는지
  const staged = await run('git', ['diff', '--cached', '--name-only']);
  const privateIds = loadExperiences({ includePrivate: true }).filter((e) => e.visibility !== 'public').map((e) => e.id);
  const leaked = staged.out.split('\n').filter((f) => f.startsWith('private/') || privateIds.some((id) => f.includes(`/${id}/`)));
  if (leaked.length) {
    await run('git', ['reset']);
    steps.push({ step: '공개 범위 확인', ok: false, out: `비공개 파일 감지, 중단:\n${leaked.join('\n')}` });
    return { ok: false, steps };
  }
  if (!staged.out.trim()) {
    steps.push({ step: '변경 사항', ok: true, out: '변경 없음' });
  } else {
    const c = await run('git', ['commit', '-m', message || `기록 업데이트 ${today()}`]);
    steps.push({ step: '커밋', ...c });
    if (!c.ok) return { ok: false, steps };
  }
  const p = await run('git', ['push', 'origin', 'HEAD']);
  steps.push({ step: 'GitHub 업로드 (배포는 GitHub Actions가 자동 진행)', ...p });
  return { ok: p.ok, steps };
}

// ---------- 내보내기 ----------

async function exportData(scope, format) {
  const args = ['scripts/build-data.mjs'];
  if (scope === 'all') args.push('--private');
  const r = await run('node', args);
  if (!r.ok) return { ok: false, errors: [r.out] };
  const dir = scope === 'all' ? path.join(PRIVATE_DIR, 'ai-export') : path.join(ROOT, 'ai');
  const file = format === 'md' ? 'archive.md' : 'experiences.json';
  return { ok: true, path: path.join(dir, file), content: fs.readFileSync(path.join(dir, file), 'utf8') };
}

// ---------- 라우터 ----------

function state() {
  const loadErrors = [];
  const experiences = loadExperiences({ includePrivate: true, onError: (m) => loadErrors.push(m) }).map((e) => ({
    ...e,
    _dir: undefined,
    raw: loadRaw(e.id),
    privateMedia: readMediaIndex()[e.id] ?? [],
  }));
  const collections = Object.fromEntries(
    Object.keys(COLLECTIONS).map((c) => [
      c,
      loadCollection(c, { includePrivate: true, onError: (m) => loadErrors.push(m) }).map((e) => ({ ...e, _dir: undefined })),
    ]),
  );
  const tags = {};
  for (const e of [...experiences, ...Object.values(collections).flat()]) for (const t of e.tags) tags[t] = (tags[t] ?? 0) + 1;
  const coursesFile = path.join(CONTENT_DIR, 'courses.yaml');
  return {
    profile: loadProfile(),
    profileYaml: fs.readFileSync(path.join(CONTENT_DIR, 'profile.yaml'), 'utf8'),
    collections,
    coursesYaml: fs.existsSync(coursesFile) ? fs.readFileSync(coursesFile, 'utf8') : '',
    categories: loadCategories(),
    experiences,
    tags,
    recordFields: RECORD_FIELDS,
    meta: { IDEA_DOMAINS, IDEA_STAGES, CREATIVE_MEDIUMS, CREATIVE_STATUS, BOOK_STATUS, COLLECTIONS },
    preview: preview ? { url: preview.url } : null,
    loadErrors,
  };
}

const routes = {
  'GET /api/state': () => state(),
  'POST /api/experience': (b) => saveExperience(b),
  'POST /api/experience/delete': (b) => deleteExperience(b.id),
  'POST /api/entry': (b) => saveEntry(b),
  'POST /api/entry/delete': (b) => deleteEntry(b.collection, b.id),
  'POST /api/courses': (b) => {
    try {
      const rows = YAML.parse(b.yaml) ?? [];
      if (!Array.isArray(rows)) return { ok: false, errors: ['목록(- 로 시작하는 항목) 형식 필요'] };
    } catch (err) {
      return { ok: false, errors: [`YAML 형식 오류: ${err.message}`] };
    }
    fs.writeFileSync(path.join(CONTENT_DIR, 'courses.yaml'), b.yaml);
    return { ok: true };
  },
  'POST /api/profile': (b) => {
    try {
      YAML.parse(b.yaml); // 형식 확인 후 주석 포함 그대로 저장
    } catch (err) {
      return { ok: false, errors: [`YAML 형식 오류: ${err.message}`] };
    }
    fs.writeFileSync(path.join(CONTENT_DIR, 'profile.yaml'), b.yaml);
    return { ok: true };
  },
  'POST /api/categories': (b) => {
    const ids = b.categories.map((c) => c.id);
    if (ids.some((id) => !/^[a-z0-9-]+$/.test(id))) return { ok: false, errors: ['카테고리 id는 영문 소문자·숫자·하이픈'] };
    if (new Set(ids).size !== ids.length) return { ok: false, errors: ['카테고리 id 중복'] };
    const used = new Set(loadExperiences({ includePrivate: true }).map((e) => e.category));
    const missing = [...used].filter((u) => !ids.includes(u));
    if (missing.length) return { ok: false, errors: [`사용 중인 카테고리는 삭제 불가: ${missing.join(', ')}`] };
    fs.writeFileSync(path.join(CONTENT_DIR, 'categories.yaml'), YAML.stringify(b.categories, { lineWidth: 0 }));
    return { ok: true };
  },
  'POST /api/tags/rename': (b) => {
    let n = 0;
    for (const e of loadExperiences({ includePrivate: true })) {
      if (!e.tags.includes(b.from)) continue;
      const f = path.join(e._dir, 'index.md');
      const { data, body } = parseFrontmatter(fs.readFileSync(f, 'utf8'));
      data.tags = [...new Set(data.tags.map((t) => (t === b.from ? b.to : t)).filter(Boolean))];
      fs.writeFileSync(f, stringifyFrontmatter(data, body));
      n++;
    }
    return { ok: true, changed: n };
  },
  'GET /api/fs/roots': () => fsRoots(),
  'GET /api/fs/list': (_, q) => listDir(q.get('dir')),
  'POST /api/media/attach': (b) => attachMedia(b),
  'POST /api/media/remove': (b) => removeMedia(b),
  'POST /api/import/notion': (b) => {
    const created = [];
    for (const f of b.files ?? []) {
      const items = f.name.toLowerCase().endsWith('.csv') ? parseNotionCsv(f.text) : [parseNotionMarkdown(f.text, f.name)];
      for (const it of items) {
        const id = uniqueId(slugify(it.title));
        // 아이디어·글로 가져오기: 원문(머리글 아래 전체)을 그대로 본문에 보관
        if (b.target === 'ideas' || b.target === 'writings') {
          const r = saveEntry({
            collection: b.target,
            id,
            title: it.title,
            [b.target === 'ideas' ? 'created' : 'date']: it.period?.start || today(),
            tags: it.tags,
            body: f.name.toLowerCase().endsWith('.csv') ? it.raw : f.text.replace(/^﻿/, ''),
            visibility: 'private',
          });
          if (r.ok) created.push(`${b.target}/${r.id}`);
          continue;
        }
        const r = saveExperience({
          ...it,
          id,
          category: b.category || 'activity',
          visibility: 'private', // 가져온 기록은 비공개로 시작 → 확인 후 공개
          raw: it.raw,
        });
        if (r.ok) created.push(r.id);
      }
    }
    return { ok: true, created };
  },
  'POST /api/export': (b) => exportData(b.scope, b.format),
  'POST /api/build-data': async () => {
    const r = await run('node', ['scripts/build-data.mjs']);
    return { ok: r.ok, out: r.out };
  },
  'POST /api/preview/start': () => startPreview(),
  'POST /api/preview/stop': () => stopPreview(),
  'GET /api/preview/log': () => ({ log: preview?.log ?? '' }),
  'GET /api/git/status': () => gitStatus(),
  'POST /api/git/publish': (b) => publish(b.message),
  'POST /api/backup': () => backup(),
  'GET /api/backups': () => listBackups(),
  'POST /api/restore': (b) => restore(b.file),
};

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  // 다른 사이트가 이 서버를 호출하지 못하도록 Origin 확인
  const origin = req.headers.origin;
  if (origin && !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin)) return send(res, 403, { error: 'forbidden' });
  try {
    if (url.pathname === '/api/fs/image') return serveImage(res, url.searchParams.get('path'), Number(url.searchParams.get('w')) || 360);
    if (url.pathname === '/api/media/public') {
      const dir = findAnyDir(url.searchParams.get('id'));
      const file = dir && path.join(dir, url.searchParams.get('file') || '');
      if (!file || !file.startsWith(dir)) return send(res, 404, { error: 'not found' });
      return serveImage(res, file, 480);
    }
    const handler = routes[`${req.method} ${url.pathname}`];
    if (handler) {
      const body = req.method === 'POST' ? await readBody(req) : {};
      return send(res, 200, await handler(body, url.searchParams));
    }
    const file = path.join(UI_DIR, url.pathname === '/' ? 'index.html' : url.pathname);
    if (file.startsWith(UI_DIR) && fs.existsSync(file) && fs.statSync(file).isFile()) {
      return send(res, 200, fs.readFileSync(file), MIME[path.extname(file)] ?? 'application/octet-stream');
    }
    send(res, 404, { error: 'not found' });
  } catch (err) {
    send(res, 500, { ok: false, errors: [err.message] });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  const url = `http://127.0.0.1:${PORT}`;
  console.log(`기록 관리 프로그램 실행 중: ${url}  (종료: 이 창 닫기 또는 Ctrl+C)`);
  if (!process.argv.includes('--no-open')) {
    const opener = isWin ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
    spawn(opener[0], opener[1], { stdio: 'ignore', detached: true }).unref();
  }
});

process.on('SIGINT', () => {
  stopPreview();
  process.exit(0);
});
