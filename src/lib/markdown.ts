// Markdown → HTML (빌드 시). 수식(KaTeX), 다이어그램(```mermaid), 기록 사이 링크([[id]] / [[id|보이는 글]])
import { Marked } from 'marked';
import markedKatex from 'marked-katex-extension';
import { renderMermaidSVG } from 'beautiful-mermaid';
import { findEntry, entryUrl } from './data';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** 다이어그램 SVG: 외부 글꼴 제거, 사이트 색 변수 사용 */
export function mermaidSvg(code: string) {
  try {
    const svg = String(renderMermaidSVG(code));
    return svg
      .replace(/@import url\([^)]*\);?/g, '')
      .replace(/font-family:[^;}]*/g, 'font-family: inherit')
      .replace(/--bg:#[0-9a-fA-F]{3,8}/, '--bg:transparent')
      .replace(/--fg:#[0-9a-fA-F]{3,8}/, '--fg:currentColor');
  } catch (err) {
    return `<pre class="diagram-error">다이어그램 형식 오류: ${esc(String((err as Error).message))}\n${esc(code)}</pre>`;
  }
}

const wikiLink = {
  name: 'wikiLink',
  level: 'inline' as const,
  start(src: string) {
    return src.indexOf('[[');
  },
  tokenizer(src: string) {
    const m = /^\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/.exec(src);
    if (m) return { type: 'wikiLink', raw: m[0], id: m[1], label: m[2] };
  },
  renderer(t: any) {
    const e = findEntry(t.id);
    if (!e) return `<span class="wiki-missing" title="없는 기록: ${esc(t.id)}">${esc(t.label ?? t.id)}</span>`;
    return `<a class="wiki-link" href="${entryUrl(e.collection, e.id)}">${esc(t.label ?? e.title)}</a>`;
  },
};

const md = new Marked();
md.use(markedKatex({ throwOnError: false, nonStandard: true }));
md.use({ extensions: [wikiLink] });
md.use({
  renderer: {
    code({ text, lang }) {
      if (lang === 'mermaid') return `<figure class="diagram">${mermaidSvg(text)}</figure>`;
      return false;
    },
  },
});

export function renderMarkdown(src: string) {
  return src ? (md.parse(src) as string) : '';
}
