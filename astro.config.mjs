// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// GitHub Pages: https://tovic-chai.github.io/Portfolio/
// 저장소 이름이 바뀌면 base 도 같이 변경 (SITE_BASE 환경 변수로 덮어쓰기 가능)
export default defineConfig({
  site: 'https://tovic-chai.github.io',
  base: process.env.SITE_BASE ?? '/Portfolio',
  trailingSlash: 'ignore',
  prefetch: { prefetchAll: true },
  vite: {
    plugins: [tailwindcss()],
    server: { fs: { allow: ['..'] } },
    optimizeDeps: { include: ['leaflet', 'gsap', 'gsap/ScrollTrigger', 'gsap/SplitText', 'gsap/DrawSVGPlugin', 'gsap/MotionPathPlugin'] },
  },
});
