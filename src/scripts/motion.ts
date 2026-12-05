// 모션 모듈. HTML 에 data-* 속성만 붙이면 동작 (디자인 교체 시 속성만 유지하면 재사용 가능)
//   data-split        제목 줄 단위 등장
//   data-reveal       요소 등장 (목록은 data-reveal-group 부모에 지정)
//   data-draw         SVG 선 그리기 (data-draw="scrub" 이면 스크롤 연동)
//   data-grow         막대 늘어나기 (data-grow="y" 세로)
//   data-count        숫자 세기 (data-count="47")
//   data-drift        외곽선 글자 가로 이동 (값 = 이동 거리 %)
//   data-scene        섹션 장면 전환 (모서리 둥근 창 → 전체 화면)
//   data-dot-path     점이 SVG 경로를 따라 이동 (부모에 path[data-track], .dot)
//   data-stack        카드가 위에서 떨어져 쌓임
//   data-sticker      스티커 회전 등장
// 동작 줄이기(prefers-reduced-motion) 설정 시 모두 최종 상태로 표시

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';

gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin, MotionPathPlugin);

let mm: gsap.MatchMedia | null = null;

// 배치 기준 위치 (등장 애니메이션의 transform 영향 없음)
function offsetIn(el: HTMLElement, scope: HTMLElement) {
  let x = 0;
  let y = 0;
  let n: HTMLElement | null = el;
  while (n && n !== scope) {
    x += n.offsetLeft;
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  return { x, y };
}

function layoutPath(scope: HTMLElement, path: SVGPathElement) {
  const svg = path.ownerSVGElement!;
  if (getComputedStyle(scope).position === 'static') scope.style.position = 'relative';
  svg.setAttribute('viewBox', `0 0 ${scope.offsetWidth} ${scope.offsetHeight}`);
  const pts = [...scope.querySelectorAll<HTMLElement>('[data-anchor]')].map((a) => {
    const o = offsetIn(a, scope);
    return { x: o.x + a.offsetWidth / 2, y: o.y + a.offsetHeight / 2 };
  });
  if (pts.length < 2) return;
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1];
    const q = pts[i];
    const my = (p.y + q.y) / 2;
    d += ` C${p.x},${my} ${q.x},${my} ${q.x},${q.y}`;
  }
  path.setAttribute('d', d);
}

function init() {
  mm?.revert();
  mm = gsap.matchMedia();
  mm.add({ motion: '(prefers-reduced-motion: no-preference)', reduce: '(prefers-reduced-motion: reduce)' }, (ctx) => {
    const { reduce } = ctx.conditions as { reduce: boolean };
    document.documentElement.classList.add('motion-ready');
    if (reduce) {
      document.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => (el.textContent = el.dataset.count ?? el.textContent));
      return;
    }

    // 제목 줄 단위 등장
    document.querySelectorAll<HTMLElement>('[data-split]').forEach((el) => {
      SplitText.create(el, {
        type: 'lines',
        mask: 'lines',
        autoSplit: true,
        onSplit(self) {
          return gsap.from(self.lines, {
            yPercent: 110,
            duration: 1,
            ease: 'expo.out',
            stagger: 0.08,
            scrollTrigger: el.dataset.split === 'now' ? undefined : { trigger: el, start: 'top 88%', once: true },
          });
        },
      });
    });

    // 등장 (그룹은 순차)
    document.querySelectorAll<HTMLElement>('[data-reveal-group]').forEach((group) => {
      const items = group.querySelectorAll<HTMLElement>(':scope > *');
      gsap.set(items, { autoAlpha: 0, y: 28 });
      ScrollTrigger.batch(items, {
        start: 'top 92%',
        once: true,
        onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.07 }),
      });
    });
    document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
      gsap.from(el, { autoAlpha: 0, y: 24, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });

    // SVG 선 그리기
    document.querySelectorAll<SVGElement>('[data-draw]').forEach((el) => {
      const scrub = el.dataset.draw === 'scrub';
      gsap.fromTo(
        el,
        { drawSVG: '0%' },
        {
          drawSVG: '100%',
          ease: scrub ? 'none' : 'power2.inOut',
          duration: scrub ? undefined : 1.4,
          scrollTrigger: scrub
            ? { trigger: el.closest('[data-draw-scope]') ?? el, start: 'top 70%', end: 'bottom 60%', scrub: 1 }
            : { trigger: el, start: 'top 85%', once: true },
        },
      );
    });

    // 막대
    document.querySelectorAll<HTMLElement>('[data-grow-group]').forEach((group) => {
      const bars = group.querySelectorAll<SVGElement | HTMLElement>('[data-grow]');
      const vertical = (bars[0] as HTMLElement | undefined)?.dataset.grow === 'y';
      gsap.fromTo(
        bars,
        vertical ? { scaleY: 0 } : { scaleX: 0 },
        {
          ...(vertical ? { scaleY: 1 } : { scaleX: 1 }),
          transformOrigin: vertical ? '50% 100%' : '0% 50%',
          duration: 1,
          ease: 'expo.out',
          stagger: 0.05,
          scrollTrigger: { trigger: group, start: 'top 80%', once: true },
        },
      );
    });

    // 숫자 세기
    document.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
      const target = Number(el.dataset.count);
      if (!Number.isFinite(target)) return;
      const decimals = (el.dataset.count!.split('.')[1] ?? '').length;
      const obj = { v: 0 };
      gsap.to(obj, {
        v: target,
        duration: 1.4,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 90%', once: true },
        onUpdate: () => (el.textContent = obj.v.toLocaleString('ko-KR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })),
      });
    });

    // 외곽선 글자 이동 (스크롤 연동)
    document.querySelectorAll<HTMLElement>('[data-drift]').forEach((el) => {
      gsap.to(el, {
        xPercent: Number(el.dataset.drift) || -15,
        ease: 'none',
        scrollTrigger: { trigger: el.closest('section') ?? el, start: 'top bottom', end: 'bottom top', scrub: 1 },
      });
    });

    // 장면 전환
    document.querySelectorAll<HTMLElement>('[data-scene]').forEach((el) => {
      gsap.fromTo(
        el,
        { clipPath: 'inset(6% 5% 0% 5% round 28px)' },
        { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 25%', scrub: 1 } },
      );
    });

    // 점이 경로를 따라 이동 (data-anchor 요소들을 잇는 곡선을 실제 크기로 생성)
    document.querySelectorAll<HTMLElement>('[data-dot-path]').forEach((scope) => {
      const path = scope.querySelector<SVGPathElement>('path[data-track]');
      const dot = scope.querySelector<SVGElement>('.dot');
      if (!path || !dot) return;
      layoutPath(scope, path);
      gsap.fromTo(path, { drawSVG: '0%' }, { drawSVG: '100%', ease: 'none', scrollTrigger: { trigger: scope, start: 'top 60%', end: 'bottom 70%', scrub: 1 } });
      gsap.to(dot, {
        motionPath: { path, align: path, alignOrigin: [0.5, 0.5] },
        ease: 'none',
        scrollTrigger: { trigger: scope, start: 'top 60%', end: 'bottom 70%', scrub: 1 },
      });
    });

    // 카드 쌓기
    document.querySelectorAll<HTMLElement>('[data-stack]').forEach((scope) => {
      const cards = scope.querySelectorAll<HTMLElement>('[data-stack-card]');
      gsap.from(cards, {
        y: -140,
        autoAlpha: 0,
        duration: 0.9,
        ease: 'back.out(1.4)',
        stagger: { each: 0.14, from: 'end' },
        scrollTrigger: { trigger: scope, start: 'top 75%', once: true },
      });
    });

    // 스티커
    document.querySelectorAll<HTMLElement>('[data-sticker]').forEach((el) => {
      gsap.from(el, {
        rotation: -120,
        scale: 0.3,
        autoAlpha: 0,
        duration: 0.9,
        ease: 'back.out(2)',
        scrollTrigger: { trigger: el, start: 'top 92%', once: true },
      });
    });
  });

  // 폰트·이미지 로드 후 위치 재계산
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}

document.addEventListener('astro:page-load', init);
document.addEventListener('astro:before-swap', () => {
  mm?.revert();
  mm = null;
});
