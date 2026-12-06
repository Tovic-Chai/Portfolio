---
name: 채정호 아카이브 — 레트로 에디토리얼 + 블루 모노톤 모션
colors:
  paper: "#F3ECDD"
  paper-2: "#E9DFCA"
  forest: "#2D4A37"
  forest-deep: "#1F3528"
  mustard: "#D8A849"
  flame: "#C4623D"
  ink: "#1A1A17"
  moss: "#557A46"
  ochre: "#8B5E34"
  sienna: "#B4532A"
  dark-bg: "#121A15"
  dark-surface: "#1A251E"
  dark-fg: "#EFE7D6"
typography:
  display-ko: { fontFamily: "Gowun Batang", fontWeight: 700, lineHeight: 1.05, letterSpacing: "-0.02em" }
  display-en: { fontFamily: "Fraunces Variable", fontWeight: 800, fontVariation: "opsz 144", lineHeight: 0.85 }
  outline: { fontFamily: "Fraunces Variable", fontWeight: 300, stroke: "1.5px {colors.mustard}" }
  body: { fontFamily: "Pretendard Variable", fontSize: 17px, lineHeight: 1.7, wordBreak: keep-all }
  number: { fontFamily: "Fraunces Variable", fontWeight: 700, fontFeature: "lnum tnum" }
  data-label: { fontFamily: "Space Grotesk Variable", fontSize: 12px }
rounded:
  card: 16px
  media: 12px
  pill: 999px
spacing:
  section-y: "80px (mobile) / 112px (desktop)"
  gutter: "16px (mobile) / 32px (desktop)"
  max-width: 1216px
motion:
  reveal: { duration: 0.7s, timingFunction: "power3.out", stagger: 0.07s }
  split-lines: { duration: 1s, timingFunction: "expo.out", stagger: 0.08s }
  draw-line: { duration: 1.4s, timingFunction: "power2.inOut" }
  scene: { clipPath: "inset(6% 5% 0 5% round 28px) → inset(0)", scrub: 1 }
  page-wipe: { duration: 0.45s/0.55s, timingFunction: "cubic-bezier(0.16,1,0.3,1)" }
---

# DESIGN.md — 디자인 규칙

## Overview

결정: **시안 A + B 혼합** (2026-12-05 사용자 선택). 시안 비교 페이지: `docs/design-proposals.html`, 확장 방향 비교: `docs/design-directions.html`.

같은 날 수정 이력
- 메인이 너무 길고 색 블록 대비 내용이 비어 보임 → 메인을 짧게 (주요 성과 상위 6건만)
- 전체 베이지 바탕만 쓰는 안, 화이트 + 블루 안 → 둘 다 사용자 거절
- 짧은 목록형 메인 → 사용자: 첫 디자인보다 표현이 약함. 파랑 강조색 → 사용자: 혼자 튐
- 머스터드·주황이 너무 쨍함 → 채도 낮춤 (Mustard #D8A849, Flame #C4623D), 대회 순위 블록은 노랑 대신 베이지(Paper-2)
- 큰 색 면 카드(주황 위에 "예선 1위"만)가 초록과 어울리지 않고 칸을 많이 차지 → 카테고리 색은 점·선·글자에만, 넓은 면은 초록·종이·검정만
- 최종: **첫 디자인의 색·표현 방식 그대로, 메인 항목 수만 축소 (대표 경험 4건, 타임라인·성적·최근 기록은 각 페이지로)**
- 모바일 메뉴: 초록 위 초록으로 묻히는 문제 → 종이색 패널 + 어두운 배경 덮개

- B (레트로 에디토리얼)의 **레이아웃·타이포**: 잡지 지면 같은 이력서, 큰 세리프 제목, 외곽선 반복 글자, 스티커형 배지, 색 블록 섹션, 별 불릿 목록
- A (블루 모노톤 모션그래픽)의 **모션**: 장면 단위 전환, SVG 선 그리기, 노란 점이 경험 사이를 이동, 아이소메트릭 카드 쌓기
- 레퍼런스: 사용자 첨부 이미지 1 (MetaBrite 설명 애니메이션 스토리보드), 이미지 2 (Han Nguyen 포트폴리오), itsnicethat.com, apple.com/kr (스크롤 장면)

콘텐츠 종류마다 표현을 다르게: 대회 = 순위 그래프와 큰 숫자, 연구 = 논문 목록과 일정 트랙, 프로젝트 = 사례 연구형 큰 블록, 여행 = 지도, 독서 = 서재, 학습 = 성적 선 그래프.

2026-12-06 확장 (방향 비교: `docs/design-directions.html`, 사용자 선택: A 에디토리얼 아카이브 + 기존 색 유지)
- 바탕은 지금 색·구성 그대로 (Forest·Paper·Ink, 고운바탕 제목)
- **노트형**: 연구·아이디어 — 여백 메모(sidenote), 역링크·연결 목록, 관계도, 주장 구분 표시
- **어두운 숲색**: 창작 갤러리·연도별 회고 — 같은 팔레트의 어두운 판 (`Base dark`, #141A15)
- **목록형(카탈로그)**: 서재(책장 ↔ 목록), 창작 목록
- **조용한 읽기**: 글 — 머리 블록 없이 좁은 한 단, 고운바탕 본문, 원문 줄바꿈 그대로
- 빈 칸은 칸마다 상자를 만들지 않고 "미작성 칸: A · B · C" 한 줄로 (`.empty-slot.is-line`). 사진 없는 자리는 낮은 띠

## Colors

- **Paper (#F3ECDD)** 기본 배경. 종이 질감의 따뜻한 바탕
- **Forest (#2D4A37)** 색 블록 섹션 (첫 화면, 페이지 머리, 대표 경험)
- **Mustard (#D8A849)** 강조 1순위: 외곽선 글자, 스티커, 주요 버튼, 이동하는 점
- **Flame (#C4623D)** 별 아이콘, 오늘 표시선, 대회 강조색, 링크 hover
- **Ink (#1A1A17)** 본문 글자, 검정 띠, 바닥글

카테고리 강조색 (`[data-cat]` → `--cat`, 그 위 글자색 `--cat-ink`): 대회·특별한 경험 Flame, 연구 Moss #557A46, 프로젝트 Mustard, 학습·과제·독서 Ochre #8B5E34, 여행 Sienna #B4532A, 활동 Ink. **파랑 사용 안 함** (사용자: 혼자 튐)
경험 외 묶음: 아이디어 #B8913A, 글 #7D6B55, 창작 #46705A, 서재 #8B5E34. 어두운 구역(`data-theme="dark"` 가 붙은 요소 안)에서는 밝은 톤으로 자동 전환.

주장 구분 (연구 노트 `claims`): 확인 정도에 따라 왼쪽 선 모양·색 — 아이디어 점선 #9A8F6A, 가설 끊은선 #B8913A, 실험 결과 실선 #557A46, 확인된 사실 실선 #2D4A37, 한계 #C4623D.

다크 모드: 배경 #121A15 (짙은 초록 검정), 글자 #EFE7D6, 색 블록 #1F3528. Mustard·Flame 유지, 파랑·초록은 밝은 톤으로 대체.

## Typography

- 한글 제목: **고운바탕** 700 — 세리프 잡지 느낌
- 영문 큰 글자·숫자: **Fraunces** (opsz 144) — 첫 화면 ARCHIVE, 순위 숫자, 연도
- 외곽선: Fraunces 300 + Mustard 1.5px 테두리, 2줄 반복, 스크롤에 따라 좌우 이동
- 본문: **Pretendard** 17px / 1.7, `word-break: keep-all`
- 그래프 축·라벨: Space Grotesk 12px
- 한 줄 길이 38rem 이하. 모든 대문자 라벨, 고정폭 글꼴 라벨 사용 안 함

## Layout

- 최대 폭 1216px, 좌우 여백 16px(모바일) / 32px(데스크톱)
- 섹션 = 색 블록 단위 (Forest → Paper → Mustard → Ink). 한 화면에 블록 색 하나
- 비대칭 2단: 사진·숫자 블록과 글이 좌우 교차
- 상세 페이지: 왼쪽 고정 요약(sticky) + 오른쪽 본문
- 모바일: 1단, 타임라인 그래프는 가로 스크롤

```
메인 (첫 디자인 색·구성, 칸은 작게)
[ Forest: 사진 자리(데스크톱만, 사진 없을 때) | ARCHIVE + 외곽선 + 이름·학교·한 줄 소개 ]
[ Ink 얇은 띠 ]
[ Paper: 소개 + 자기소개 + 관심 분야, 개인 관심사 | 숫자 4줄 (범위 포함, 본문 크기) ]
[ Paper: 진행 중 4건 (점 + 제목 + 진행 상황) | 활동 히트맵 (최근 1년) ]
[ Forest: 대표 경험 4건 — 2열 작은 카드(초록 위 반투명 검정 면, 왼쪽 정사각 썸네일 또는 결과 글자), 노란 점이 카드 사이 이동 ]
[ Paper-2: 대회 순위 막대 (쌓인 카드 그림은 대회·수상 페이지에만) ]
[ Ink: 분류별 기록 2~4열 작은 칸 (경험 분류 + 아이디어·글·창작·서재) — 색 점 + 이름 + 개수 + 한 줄, 비어 있으면 "기록 자리" ] → 바닥글과 이어짐

카테고리 페이지: Forest 머리(제목 + 외곽선 영문 2줄) → 카테고리별 표현
연구 (/research/): 진행 흐름(기간 막대 + 일정 점 + 오늘 선) → 연구 노트 목록 (날짜 | 제목·주제·주장 2개 | 여백 메모: 주장 수·논문 수·연결 기록) → 주제 관계도
기록 상세: 왼쪽 고정 요약 + 목차 | 일정 → 연구 노트 / 프로젝트(서비스: 바로 써 보기 띠 + 검증 막대, 게임: 어두운 머리 + 숫자 줄 + 시스템 사진 교차) / 여행 기록 → 경험 기록 → 본문 → 사진 → 지도 → 연결된 기록(3건 이상이면 작은 관계도)
아이디어: 분야 거르기 + 단계 기호(○ ◐ ● ◌) 2열 목록 → 관계도 / 한 편: 읽기 단 44rem + 오른쪽 여백(연결·참고) + 버전 기록(펼쳐 보기) + AI 분석 상자(점선, "원문 아님")
여행: 지도(여행 = 주황 점, 행사 장소 = 겨자 점, 같은 기록 안의 장소만 점선 연결) → 여행 기록 카드(사진 없으면 도시 이름 글자) → 다녀온 곳
타임라인: 활동 잔디(최근 1년·연도 선택) → 기간 막대 → 날짜순 일정 (월·학기·연 묶기, 분류 끄기)
연도별 회고: 어두운 숲색, 큰 연도 숫자 → 숫자 4개 → 달마다 막대 → 분류 비율 → 결과 → 학기 → 잔디 → 그해 기록
전체 메뉴(작대기 3개): Paper 패널 + Ink 45% 덮개. 주요 페이지, 모아 보기, 경험 분류 세 묶음을 같은 폭의 3열 목록으로 (휴대폰은 묶음마다 2열). 별 장식, 상자 칸, 노란 단추 없음. 바닥글도 같은 세 묶음
```

- 메인 "대표 경험" 카드 수: `content/site.yaml` 의 `home.highlights` (최신 성과 + 사진 있는 대표 프로젝트 1건)

## Elevation & Depth

그림자 거의 없음. 깊이는 색 블록 대비와 아이소메트릭 카드(오프셋 단색 그림자 `-16px 16px 0 Forest`)로만.

## Shapes

카드 16px, 사진 12px, 버튼·태그 999px(알약형), 스티커 원형. 별(✦ 네 갈래) = 불릿·로고·포인트.

## Motion & Micro-interaction

원칙: 한 페이지에 주된 모션 하나. 나머지는 절제. `prefers-reduced-motion` 시 모두 최종 상태.

| 속성 | 동작 | 사용 위치 |
| --- | --- | --- |
| `data-split` | 제목 줄 단위로 아래에서 올라옴 | 섹션 제목 |
| `data-drift` | 외곽선 글자가 스크롤에 따라 좌우 이동 | 페이지 머리 |
| `data-dot-path` | 선이 그려지고 노란 점이 카드 사이를 이동. 선은 카드 바깥 빈 줄로만 지그재그 (글자 위를 지나지 않음), 창 크기가 바뀌면 다시 계산 | 메인 대표 경험 |
| `data-draw` | SVG 선 그리기 | 타임라인 일정 범위, 성적 그래프, 일정 트랙 |
| `data-grow` | 막대가 0에서 늘어남 | 타임라인 기간, 순위 막대, 학점 막대 |
| `data-scene` | 둥근 창 → 전체 화면으로 펼쳐지는 장면 전환 | 색 블록 섹션 |
| `data-stack` | 카드가 위에서 떨어져 쌓임 | 순위 아이소메트릭 카드 |
| `data-sticker` | 스티커 회전하며 등장 | 현재 사용 안 함 (큰 숫자·배지 강조 금지) |
| `data-count` | 숫자 세기 | 현재 사용 안 함 (큰 숫자 카드 금지) |
| 페이지 전환 | 장면이 위로 걷히는 와이프 (View Transitions) | 모든 페이지 |

GSAP 3.15 (ScrollTrigger, SplitText, DrawSVG, MotionPath). transform·opacity·clip-path 만 애니메이션.

## Voice & Content Strategy

화면 글은 번역 사전(translation-dictionary)의 `55_documents_ko.md` 를 따름. 특히 끝맺음(W-001~W-006), 사족(W-010~W-017), 부호(W-021), 숫자(W-024), 화면에 보이는 글(W-050~W-054). 2026-12-06 이 기준으로 사이트 전체 점검·수정.
- 메뉴·구역 제목 = 흔한 분류 이름 하나 ("진행 중", "창작", "방문 장소", "월별"). "지금 ~", "만든 것들", "~한 곳" 금지
- 제목에 군더더기 수식어 금지: "전체 경험 아카이브" 대신 "아카이브", "전체 활동 타임라인" 대신 "타임라인". 페이지 이름을 구역 제목마다 되풀이하지 않음 (연구 페이지의 "기간", "목록", "관계도")
- 제목 위 작은 라벨, 개수 스티커, 큰 숫자 카드, 결과 글자만 크게 한 썸네일 금지. 숫자는 범위와 함께 본문 크기로 ("대회 참가 11건 (수상 1건)", "907명 중 17위")
- 사용법 풀이 금지 ("가리키면", "끌어서", "누르면", "아래로 스크롤"). 기호 뜻만 "실선: 직접 연결" 형식으로
- 방문자에게 관리 프로그램 안내를 보이지 않음. 빈 화면은 "기록 없음"
- 줄표(—)·화살표(→)·가운뎃점 나열 대신 쉼표, 괄호, "과/와"
- 예외 (사용자 결정, 2026-12-06): 영어 외곽선 글자(첫 디자인 요소)와 빈 칸 표시("미작성 칸", "사진 자리")는 유지. 빈 칸은 `content/site.yaml` 의 `showEmptySlots: false` 로 한꺼번에 숨김 가능

- 명사형 끝맺음 선호: "~여행", "~개발", "1차 통과", "미작성"
- 일반적인 단어 사용 (예: "한눈에" 대신 "요약"). 새 용어 만들지 않음
- 사실만. 꾸밈말·과장 금지. 비어 있으면 "미작성", "사진 자리"로 표시

## Components

- `PageHero` 페이지 머리 (Forest 블록 + 외곽선 반복). 제목 위 작은 라벨, 개수 스티커 없음
- `ExpCard` 경험 카드: `row`(별 불릿 목록) · `tile`(사진, 없으면 빈 색 띠) · `rank`(결과 한 줄 + 상위 %)
- `TimelineGraph` 카테고리별 줄 × 월 축, 기간 막대 + 단계 점 + 학기 구간 + 오늘 선, 필터·정보 패널
- `RankChart` 상위 % 막대 + 아이소메트릭 카드
- `GpaChart` 학기별 평점 선 + 학점 막대
- `StageTrack` 접수 → 1차 → 2차 → 시상 트랙 (지난 일정 = 채운 원)
- `RecordFields` 경험 기록 양식 9칸 (채운 칸만 펼침, 빈 칸은 "미작성 칸: …" 한 줄)
- `TravelMap` Leaflet + OpenStreetMap, 세피아 필터, 노란 핀 + 점선 경로
- `detail/ResearchBlock` · `detail/ProjectBlock` · `detail/JournalBlock` 기록 상세의 연구 노트·프로젝트·여행 블록
- `viz/ClaimList` 주장 구분 · `viz/MetricChart` 정량 비교 막대(가장 좋은 값 Flame) · `viz/PeriodChart` 기간 막대(간트형)
- `viz/ForceGraph` 관계도 (빌드 때 d3-force 로 자리 계산, 화면 맞춤, 가리키면 이웃 강조, 분류 끄기, 끌어 옮기기)
- `viz/Heatmap` 활동 잔디 (초록 5단계) · `viz/Embed` 누르면 불러오는 웹앱·PDF·영상 · `viz/ModelViewer` 3D(가까워질 때만 불러옴) · `viz/Prose` 본문(수식·다이어그램·[[id]])

## Do's and Don'ts

- Do: 카테고리마다 다른 표현. 넓은 면은 Forest·Paper·Ink 세 가지만, 카테고리 색은 점·선·테두리·글자에만. 실제 데이터로만 그래프
- Don't: 사진 없는 칸을 카테고리 색으로 크게 채우기 (내용 대비 칸이 너무 큼)
- Do: 키보드 초점 표시, 대비 4.5:1 이상, 동작 줄이기 설정 존중
- Don't: 모든 섹션에 같은 등장 효과. 모든 카드에 hover 효과
- Don't: 전체 베이지만 쓰는 바탕, 흰 바탕 + 블루 전환 (사용자 거절), 보라색 그라디언트, 모두 대문자 라벨, 고정폭 글꼴 데이터 라벨
- Don't: 기록에 없는 숫자·문구를 장식으로 사용
- Don't: 큰 숫자 카드, 낱말·숫자 하나만 크게 (번역 사전 W-053), 제목 되풀이 라벨·장식 기호 (W-054)
