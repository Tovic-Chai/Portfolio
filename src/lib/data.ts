// Astro 페이지에서 쓰는 데이터 접근 함수. 실제 파일 읽기는 lib/archive.mjs
import type { ImageMetadata } from 'astro';
import {
  loadSite,
  loadProfile,
  loadCategories,
  loadExperiences,
  formatPeriod,
  formatDate,
  percentile,
  dateValue,
  RECORD_FIELDS,
} from '../../lib/archive.mjs';

export { formatPeriod, formatDate, percentile, dateValue, RECORD_FIELDS };

export type Stage = { name: string; start: string; end: string; note: string };
export type Media = { file: string; alt: string; caption: string; cover: boolean };
export type Experience = {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  tags: string[];
  skills: string[];
  period: { start: string; end: string; dateSource: string };
  stages: Stage[];
  organization: string;
  team: string;
  featured: boolean;
  visibility: 'public' | 'private';
  status: 'done' | 'ongoing' | 'planned';
  result: { summary: string; rank: number | null; total: number | null; award: string };
  record: Record<string, string>;
  media: Media[];
  links: { label: string; url: string }[];
  places: { name: string; lat: number | null; lng: number | null; note: string }[];
  sources: { label: string; url: string; note: string }[];
  updated: string;
  body: string;
  ai: { inferredSkills?: string[]; summary?: string; generatedBy?: string; questions?: string[] } | null;
  related: string[];
  layout: string;
  research: Record<string, any> | null;
  project: Record<string, any> | null;
  travel: Record<string, any> | null;
};
export type Category = { id: string; label: string; path: string; layout: string; description: string; order: number };

// 웹사이트에는 공개 기록만 (includePrivate: false)
export const site = loadSite() as Record<string, any>;
export const profile = loadProfile() as Record<string, any>;
export const categories = loadCategories() as Category[];
export const experiences = loadExperiences({ includePrivate: false }) as Experience[];

export const catById = Object.fromEntries(categories.map((c) => [c.id, c])) as Record<string, Category>;

export function byCategory(id: string) {
  return experiences.filter((e) => e.category === id);
}

export const STATUS_LABEL: Record<string, string> = { done: '완료', ongoing: '진행 중', planned: '예정' };

// ---- 경로 (GitHub Pages base 경로 포함) ----
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export function url(p = '/') {
  return `${BASE}${p.startsWith('/') ? p : `/${p}`}`;
}
export function expUrl(e: Pick<Experience, 'id'>) {
  return url(`/experiences/${e.id}/`);
}
export function catUrl(c: Category) {
  return url(`/${c.path}/`);
}

// ---- 사진: content/experiences/<id>/media/* 를 Astro 이미지로 ----
const images = import.meta.glob<{ default: ImageMetadata }>('/content/experiences/*/media/*.{jpg,jpeg,png,webp,avif,gif}', { eager: true });
export function mediaImage(e: Experience, m: Media): ImageMetadata | null {
  return images[`/content/experiences/${e.id}/${m.file}`]?.default ?? null;
}
export function cover(e: Experience) {
  const m = e.media.find((x) => x.cover) ?? e.media[0];
  return m ? { media: m, image: mediaImage(e, m) } : null;
}
export const allPhotos = experiences.flatMap((e) =>
  e.media.map((m) => ({ e, m, image: mediaImage(e, m) })).filter((x) => x.image),
);

// ---- 정렬·통계 ----
export const featured = experiences.filter((e) => e.featured);
export const ranked = experiences
  .filter((e) => e.result.rank && e.result.total)
  .map((e) => ({ e, top: percentile(e.result) as number }))
  .sort((a, b) => a.top - b.top);

export function startOf(e: Experience) {
  return e.period.start || e.stages.find((s) => s.start)?.start || '';
}
export function yearOf(e: Experience) {
  return (e.period.end || e.period.start || '').slice(0, 4);
}

export const academics = profile.academics?.visibility === 'public' ? profile.academics : null;
export const cumulativeGpa = (() => {
  if (!academics) return null;
  const t = academics.terms.filter((x: any) => x.gpa != null && x.credits);
  const c = t.reduce((s: number, x: any) => s + x.credits, 0);
  return { gpa: Math.round((t.reduce((s: number, x: any) => s + x.gpa * x.credits, 0) / c) * 100) / 100, credits: c };
})();

export function filled(e: Experience) {
  return RECORD_FIELDS.filter(([k]: [string, string]) => e.record[k]).length;
}

// ---- 아이디어·글·창작·서재·수강 과목 (lib/collections.mjs) ----
import {
  COLLECTIONS,
  IDEA_DOMAINS,
  IDEA_STAGES,
  CREATIVE_MEDIUMS,
  CREATIVE_STATUS,
  BOOK_STATUS,
  loadCollection,
  loadCourses,
  loadAll,
  buildLinks,
  activityDays,
  yearsOf,
  entryDate,
} from '../../lib/collections.mjs';
export { COLLECTIONS, IDEA_DOMAINS, IDEA_STAGES, CREATIVE_MEDIUMS, CREATIVE_STATUS, BOOK_STATUS, entryDate };

export type Entry = Record<string, any> & {
  collection: string;
  id: string;
  title: string;
  tags: string[];
  related: string[];
  media: Media[];
  body: string;
};
export const ideas = loadCollection('ideas') as Entry[];
export const writings = loadCollection('writings') as Entry[];
export const creative = loadCollection('creative') as Entry[];
export const books = loadCollection('books') as Entry[];
export const courses = loadCourses() as any[];

/** 모든 공개 기록을 한 목록으로 (타임라인·관계도·히트맵·연도별 회고) */
export const everything = loadAll() as {
  collection: string;
  kind: string;
  id: string;
  title: string;
  date: string;
  end: string;
  tags: string[];
  related: string[];
  src: any;
}[];
export const relatedLinks = buildLinks(everything) as { source: string; target: string; type: string }[];
export const activity = activityDays(everything) as Record<string, string[]>;
export const years = yearsOf(everything) as string[];

/** 기록 id → 상세 주소 */
export function entryUrl(collection: string, id: string) {
  const p = collection === 'experiences' ? 'experiences' : COLLECTIONS[collection as keyof typeof COLLECTIONS]?.path;
  return url(`/${p}/${id}/`);
}
const byId = new Map(everything.map((i) => [i.id, i]));
export function findEntry(id: string) {
  return byId.get(id) ?? null;
}
/** 이 기록을 가리키는 다른 기록 (역링크) */
export function backlinks(id: string) {
  return everything.filter((i) => i.id !== id && (i.related.includes(id) || String(i.src.body ?? '').includes(`[[${id}`)));
}
/** related + 역링크를 합친 연결 기록 */
export function connections(id: string) {
  const me = byId.get(id);
  const out = new Map<string, (typeof everything)[number]>();
  for (const r of me?.related ?? []) {
    const x = byId.get(r);
    if (x) out.set(x.id, x);
  }
  for (const b of backlinks(id)) out.set(b.id, b);
  return [...out.values()];
}

/** 화면 표시용 분류 이름 */
export function kindLabel(kind: string) {
  return catById[kind]?.label ?? COLLECTIONS[kind as keyof typeof COLLECTIONS]?.label ?? kind;
}

// 묶음 사진 (content/<묶음>/<id>/media/*)
const collImages = import.meta.glob<{ default: ImageMetadata }>('/content/{ideas,writings,creative,books}/*/media/*.{jpg,jpeg,png,webp,avif,gif}', { eager: true });
export function entryImage(e: Entry, file: string): ImageMetadata | null {
  return collImages[`/content/${e.collection}/${e.id}/${file}`]?.default ?? null;
}
// 사진 외 파일 (3D 모델·영상·PDF): 빌드 시 주소만 받음
const collAssets = import.meta.glob<string>('/content/{ideas,writings,creative,books}/*/media/*.{glb,gltf,mp4,webm,pdf}', { eager: true, query: '?url', import: 'default' });
export function entryAsset(e: Entry, file: string): string | null {
  return collAssets[`/content/${e.collection}/${e.id}/${file}`] ?? null;
}

/** 날짜 → 학기 (profile academics.terms 의 start~end) */
export function termOf(d: string) {
  if (!d || !academics) return null;
  const v = dateValue(d) as number;
  return academics.terms.find((t: any) => t.start && t.end && v >= (dateValue(t.start) as number) && v <= (dateValue(t.end, true) as number)) ?? null;
}
