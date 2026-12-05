// 공개 범위 검증: 비공개 기록의 id·제목·원본 메모가 공개 결과물에 들어갔는지 검사
// 사용: npm run check   (빌드 후 실행하면 dist/ 까지 검사)
// 비공개 기록(private/)이 없는 환경(GitHub Actions)에서는 공개 기록 형식만 검사

import fs from 'node:fs';
import path from 'node:path';
import { ROOT, PUBLIC_EXP_DIR, loadExperiences, loadCategories, validateExperience, loadRaw } from '../lib/archive.mjs';

let failed = false;
const fail = (msg) => {
  failed = true;
  console.error(`✗ ${msg}`);
};

// 1) 공개 폴더 기록 형식
const categories = loadCategories();
for (const e of loadExperiences({ includePrivate: false })) {
  for (const err of validateExperience(e, categories)) fail(`${e.id}: ${err}`);
}
// 공개 폴더 안의 비공개 표시 기록 (loadExperiences 가 걸러내므로 직접 확인)
if (fs.existsSync(PUBLIC_EXP_DIR)) {
  for (const d of fs.readdirSync(PUBLIC_EXP_DIR)) {
    const f = path.join(PUBLIC_EXP_DIR, d, 'index.md');
    if (fs.existsSync(f) && /^visibility:\s*private/m.test(fs.readFileSync(f, 'utf8'))) fail(`비공개 기록이 공개 폴더에 있음: content/experiences/${d}`);
  }
}

// 2) 비공개 기록의 흔적 검사
const all = loadExperiences({ includePrivate: true });
const priv = all.filter((e) => e.visibility !== 'public');
const needles = [];
for (const e of priv) {
  needles.push({ what: `비공개 기록 id "${e.id}"`, s: `/${e.id}` }, { what: `비공개 기록 id "${e.id}"`, s: `"${e.id}"` });
  if (e.title.length >= 4) needles.push({ what: `비공개 기록 제목 "${e.title}"`, s: e.title });
}
// 원본 메모(private/raw)는 공개 기록이라도 비공개 → 긴 줄이 그대로 들어갔는지 검사
for (const e of all) {
  for (const line of loadRaw(e.id).split('\n')) {
    const t = line.trim();
    if (t.length >= 25) needles.push({ what: `원본 메모 (${e.id})`, s: t });
  }
}

const targets = ['ai', 'public', 'dist', 'llms.txt'].map((p) => path.join(ROOT, p)).filter((p) => fs.existsSync(p));
const exts = new Set(['.html', '.json', '.md', '.txt', '.js', '.xml']);
function* files(p) {
  const st = fs.statSync(p);
  if (st.isFile()) yield p;
  else for (const d of fs.readdirSync(p)) yield* files(path.join(p, d));
}
let scanned = 0;
for (const t of targets) {
  for (const f of files(t)) {
    if (!exts.has(path.extname(f))) continue;
    const text = fs.readFileSync(f, 'utf8');
    scanned++;
    for (const n of needles) if (text.includes(n.s)) fail(`${n.what} → ${path.relative(ROOT, f)}`);
  }
}

// 3) 비공개 폴더가 git 에 올라가지 않는지
const gi = fs.existsSync(path.join(ROOT, '.gitignore')) ? fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8') : '';
if (!/^private\/?$/m.test(gi)) fail('.gitignore 에 private/ 없음');

if (failed) process.exit(1);
console.log(`✓ 공개 범위 검사 통과 (비공개 ${priv.length}건, 파일 ${scanned}개 검사)`);
