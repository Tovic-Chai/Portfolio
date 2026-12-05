// @ts-check
import path from 'node:path';
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// 미리보기(dev) 중 content/ 파일이 바뀌면 데이터 모듈을 다시 읽고 화면 새로고침
// (기록 관리 프로그램에서 저장 → 미리보기에 바로 반영)
function watchContent() {
  const dir = path.resolve('content');
  return {
    name: 'watch-content',
    /** @param {import('vite').ViteDevServer} server */
    configureServer(server) {
      server.watcher.add(dir);
      const onChange = (/** @type {string} */ file) => {
        if (!path.resolve(file).startsWith(dir)) return;
        server.moduleGraph.invalidateAll();
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.on('change', onChange);
      server.watcher.on('add', onChange);
      server.watcher.on('unlink', onChange);
    },
  };
}

// GitHub Pages: https://tovic-chai.github.io/Portfolio/
// 저장소 이름이 바뀌면 base 도 같이 변경 (SITE_BASE 환경 변수로 덮어쓰기 가능)
export default defineConfig({
  site: 'https://tovic-chai.github.io',
  base: process.env.SITE_BASE ?? '/Portfolio',
  trailingSlash: 'ignore',
  prefetch: { prefetchAll: true },
  vite: {
    plugins: [tailwindcss(), watchContent()],
    server: { fs: { allow: ['..'] } },
    optimizeDeps: { include: ['leaflet', 'gsap', 'gsap/ScrollTrigger', 'gsap/SplitText', 'gsap/DrawSVGPlugin', 'gsap/MotionPathPlugin'] },
  },
});
