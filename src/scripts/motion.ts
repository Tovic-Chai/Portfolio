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

// 꺾은선을 둥근 모서리 경로로
function roundedPath(pts: { x: number; y: number }[], r: number) {
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]];
    const r1 = Math.min(r, Math.hypot(b.x - a.x, b.y - a.y) / 2, Math.hypot(c.x - b.x, c.y - b.y) / 2);
    const u = (p: { x: number; y: number }) => {
      const len = Math.hypot(p.x - b.x, p.y - b.y) || 1;
      return { x: b.x + ((p.x - b.x) / len) * r1, y: b.y + ((p.y - b.y) / len) * r1 };
    };
    const s = u(a);
    const e = u(c);
    d += ` L${s.x},${s.y} Q${b.x},${b.y} ${e.x},${e.y}`;
  }
  const last = pts[pts.length - 1];
  return `${d} L${last.x},${last.y}`;
}

// 카드 사이 이동 경로: 글자 위를 지나지 않도록 카드 바깥 빈 줄로만 이동 (지그재그, 겹침 없음)
// 점(data-anchor) → 세로로 빈 줄 → 가로로 다음 점의 x → 세로로 다음 점
// 같은 행: 위에서 들어온 점은 아래 빈 줄로, 아래에서 들어온 점(또는 첫 점)은 위 빈 줄로 나감
function layoutPath(scope: HTMLElement, path: SVGPathElement) {
  const svg = path.ownerSVGElement!;
  if (getComputedStyle(scope).position === 'static') scope.style.position = 'relative';
  svg.setAttribute('viewBox', `0 0 ${scope.offsetWidth} ${scope.offsetHeight}`);
  const nodes = [...scope.querySelectorAll<HTMLElement>('[data-anchor]')].map((a) => {
    const o = offsetIn(a, scope);
    const card = (a.closest('li') ?? a) as HTMLElement;
    const c = offsetIn(card, scope);
    return { x: o.x + a.offsetWidth / 2, y: o.y + a.offsetHeight / 2, top: c.y, bottom: c.y + card.offsetHeight };
  });
  if (nodes.length < 2) return;
  const pts: { x: number; y: number }[] = [{ x: nodes[0].x, y: nodes[0].y }];
  let entered: 'above' | 'below' | null = null;
  for (let i = 1; i < nodes.length; i++) {
    const p = nodes[i - 1];
    const q = nodes[i];
    if (Math.abs(p.x - q.x) < 1) {
      pts.push({ x: q.x, y: q.y }); // 같은 세로줄 (휴대폰 1열)
      entered = q.y > p.y ? 'above' : 'below';
      continue;
    }
    let lane: number;
    if (q.top >= p.bottom) {
      lane = (p.bottom + q.top) / 2; // 아래 행: 두 행 사이
      entered = 'above';
    } else if (p.top >= q.bottom) {
      lane = (q.bottom + p.top) / 2; // 위 행
      entered = 'below';
    } else if (entered === 'above') {
      lane = Math.max(p.bottom, q.bottom) + 8; // 같은 행, 아래 빈 줄
      entered = 'below';
    } else {
      lane = Math.min(p.top, q.top) - 8; // 같은 행, 위 빈 줄
      entered = 'above';
    }
    pts.push({ x: p.x, y: lane }, { x: q.x, y: lane }, { x: q.x, y: q.y });
  }
  path.setAttribute('d', roundedPath(pts, 14));
}

function init() {
  mm?.revert();
  mm = gsap.matchMedia();
  mm.add({ motion: '(prefers-reduced-motion: no-preference)', reduce: '(prefers-reduced-motion: reduce)' }, (ctx) => {
    const { reduce } = ctx.conditions as { reduce: boolean };
    const cleanups: (() => void)[] = [];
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
      // 창 크기·글꼴이 바뀌면 경로를 다시 계산하고 두 애니메이션도 새 경로로 다시 기록
      const relayout = () => layoutPath(scope, path);
      ScrollTrigger.addEventListener('refreshInit', relayout);
      cleanups.push(() => ScrollTrigger.removeEventListener('refreshInit', relayout));
      const st = { trigger: scope, start: 'top 60%', end: 'bottom 70%', scrub: 1, invalidateOnRefresh: true };
      gsap.fromTo(path, { drawSVG: '0%' }, { drawSVG: '100%', ease: 'none', scrollTrigger: { ...st } });
      gsap.to(dot, {
        motionPath: { path, align: path, alignOrigin: [0.5, 0.5] },
        ease: 'none',
        scrollTrigger: { ...st },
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

    return () => cleanups.forEach((f) => f());
  });

  // 폰트·이미지 로드 후 위치 재계산
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}

document.addEventListener('astro:page-load', init);
document.addEventListener('astro:before-swap', () => {
  mm?.revert();
  mm = null;
});
