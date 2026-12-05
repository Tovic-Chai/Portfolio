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
  ai: { inferredSkills?: string[]; summary?: string; generatedBy?: string } | null;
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
