// Notion 내보내기(Markdown / CSV) → 경험 기록 초안
// Notion: 페이지 ⋯ → 내보내기 → "Markdown & CSV" → 압축 해제 후 .md / .csv 파일 선택

const FIELD_ALIASES = {
  title: ['이름', '제목', 'name', 'title', '경험 이름', '경험'],
  date: ['날짜', '기간', 'date', '언제', '일시'],
  tags: ['태그', 'tags', 'tag', '분류'],
  when: ['언제'],
  what: ['무엇을 했는지', '내용', '무엇'],
  why: ['왜 했는지', '이유', '동기'],
  myRole: ['내가 직접 한 일', '역할', '내 역할'],
  difficulty: ['어려웠던 점', '어려움', '문제'],
  solution: ['해결 방법', '해결한 방법', '해결'],
  outcome: ['결과', '성과'],
  learned: ['느낀 점', '배운 점', '느낀 점이나 배운 점', '소감'],
  extra: ['추가', '메모', '추가 메모', '비고'],
};

function keyOf(label) {
  const l = label.trim().toLowerCase();
  for (const [k, names] of Object.entries(FIELD_ALIASES)) if (names.some((n) => n.toLowerCase() === l)) return k;
  return null;
}

// "2026년 7월 3일", "July 3, 2026", "2026/07/03 → 2026/08/01", "2026-07-03" → { start, end }
const MONTHS = { january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };
function parseOneDate(s) {
  s = s.trim();
  let m = /(\d{4})[.\-/년\s]+(\d{1,2})(?:[.\-/월\s]+(\d{1,2}))?/.exec(s);
  if (m) return [m[1], m[2].padStart(2, '0'), m[3]?.padStart(2, '0')].filter(Boolean).join('-');
  m = /([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})/.exec(s);
  if (m && MONTHS[m[1].toLowerCase()]) return `${m[3]}-${String(MONTHS[m[1].toLowerCase()]).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
  return '';
}
export function parseDateRange(s = '') {
  const [a, b] = s.split(/→|~|–| - /);
  return { start: parseOneDate(a ?? ''), end: b ? parseOneDate(b) : '', dateSource: 'notion' };
}

function toDraft(props, bodyText, title) {
  const record = {};
  const draft = { title: title || props.title || '제목 없음', tags: [], record, raw: bodyText };
  for (const [label, value] of Object.entries(props)) {
    const k = keyOf(label);
    if (!k || !value) continue;
    if (k === 'title') draft.title = value;
    else if (k === 'date') draft.period = parseDateRange(value);
    else if (k === 'tags') draft.tags = value.split(/[,，]/).map((t) => t.trim()).filter(Boolean);
    else record[k] = value;
  }
  // 본문 안의 "## 어려웠던 점" 같은 제목 아래 내용도 양식 칸으로
  let current = null;
  for (const line of bodyText.split(/\r?\n/)) {
    const h = /^#{1,4}\s+(.+)$/.exec(line);
    if (h) {
      current = keyOf(h[1]);
      continue;
    }
    if (current && current !== 'title' && current !== 'date' && current !== 'tags') {
      record[current] = `${record[current] ? `${record[current]}\n` : ''}${line}`.trim();
    }
  }
  draft.period ??= { start: '', end: '', dateSource: 'unknown' };
  return draft;
}

export function parseNotionMarkdown(text, filename = '') {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/);
  let title = '';
  let i = 0;
  if (/^#\s+/.test(lines[0] ?? '')) {
    title = lines[0].replace(/^#\s+/, '').trim();
    i = 1;
  }
  // Notion 속성 블록: 제목 바로 아래 "속성: 값" 줄들
  const props = {};
  while (i < lines.length && (lines[i].trim() === '' || /^[^:#\-*>]{1,30}:\s/.test(lines[i]))) {
    const m = /^([^:]{1,30}):\s*(.*)$/.exec(lines[i]);
    if (m) props[m[1].trim()] = m[2].trim();
    i++;
  }
  const body = lines.slice(i).join('\n').trim();
  return toDraft(props, body, title || filename.replace(/\s[0-9a-f]{32}\.md$/i, '').replace(/\.md$/i, ''));
}

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let q = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim()));
}

export function parseNotionCsv(text) {
  const [header, ...rows] = parseCsv(text);
  if (!header) return [];
  return rows.map((r) => {
    const props = Object.fromEntries(header.map((h, i) => [h.trim(), (r[i] ?? '').trim()]));
    const raw = header.map((h, i) => `${h}: ${r[i] ?? ''}`).join('\n');
    return { ...toDraft(props, '', props[header[0]]), raw };
  });
}
