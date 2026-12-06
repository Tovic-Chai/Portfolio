# AGENTS.md — AI 작업 안내

이 저장소를 읽거나 수정하는 모든 AI(Claude, GPT, Gemini 등)를 위한 규칙.

## 목적

채정호(동국대학교 WISE캠퍼스)의 경험 아카이브 + 포트폴리오 웹사이트.
1. 경험을 체계적으로 기록 (`content/`)
2. GitHub Pages 웹사이트로 공개 (`src/`)
3. AI가 자기소개서·면접·포트폴리오 작성에 쓰는 데이터 제공 (`ai/`)

## 절대 규칙

1. **기록에 없는 성과·수치·역할·활동 생성 금지.** 모르면 비워두고 "기록 없음" 표시.
2. 답변·문서에 근거 기록의 `id` 와 파일 경로(`content/experiences/<id>/index.md`) 표기.
3. `ai.yaml` 과 `ai` 필드 = AI 추론. 사실 근거로 사용 금지.
4. `private/` 내용을 공개 파일(`content/`, `ai/`, `public/`, `src/`, 커밋 메시지)에 복사 금지.
5. 원본 메모(`private/raw/`)는 수정하지 않음. 정리본은 `record` 필드에.
6. 기존 기록 삭제·덮어쓰기 전 사용자 확인. 삭제는 `private/trash/` 이동이 기본.
7. 날짜를 웹에서 찾았으면 `period.dateSource: web` + `sources` 에 URL.
8. 글(`content/writings/`) 본문은 원문 그대로. 문장·띄어쓰기·기호 수정이나 해석 추가 금지.
9. 노션 등에서 가져온 원문과 AI 분석은 섞지 않음. AI 분석은 `ai.yaml` (`summary`, `questions`).
10. 연구 노트의 `claims` 는 확인 정도를 정확히: 확인되지 않은 것을 `fact`·`experiment` 로 올리지 않음.
11. 화면 문구(제목, 라벨, 설명 줄)는 DESIGN.md 의 "Voice & Content Strategy" 규칙 (번역 사전 W-050~W-054 기준).

## 구조

```
content/            ← 데이터 원본 (사람이 수정)
  profile.yaml  categories.yaml  site.yaml
  experiences/<id>/index.md  ai.yaml  media/
  ideas/<id>/index.md  versions/   writings/<id>/   creative/<id>/   books/<id>/
  courses.yaml
private/            ← 비공개 (git 제외): raw/, experiences/, media-index.json, backups/
lib/archive.mjs     ← 경험 기록 읽기·검증 공용 모듈 (웹·스크립트·관리 프로그램 공용)
lib/collections.mjs ← 아이디어·글·창작·서재·수강 과목 읽기, 관계(related)·활동 날짜 계산
scripts/
  build-data.mjs    ← content → ai/, public/ai/, llms.txt
  validate.mjs      ← 공개 범위 검사 (비공개 유출 확인)
src/                ← 웹사이트 (Astro 7 + Tailwind 4 + GSAP)
  styles/global.css ← 디자인 토큰 (색·글꼴)
  scripts/motion.ts ← 모션 (data-* 속성 기반)
  lib/data.ts       ← 페이지에서 쓰는 데이터 (공개 기록만)
  lib/markdown.ts   ← 본문 변환 (수식 KaTeX, mermaid 다이어그램, [[id]] 연결)
  components/       ← 화면 부품
    detail/         ← 상세 페이지 블록: ResearchBlock(연구 노트) · ProjectBlock(서비스·게임·사례) · JournalBlock(여행)
    viz/            ← 시각화: ForceGraph(관계도) · Heatmap(잔디) · PeriodChart(기간 막대) · MetricChart(정량 비교)
                      ClaimList(주장 구분) · Embed(웹앱·PDF·영상) · ModelViewer(3D) · Prose(본문)
  pages/            ← 페이지. 경험 분류는 [category].astro 하나로 자동 생성,
                      연구·여행·서재·학습은 전용 페이지 (research.astro, travel.astro, library/, study.astro)
                      ideas/ writing/ creative/ library/ · timeline · graph · year/[year] · ai
manager/            ← 기록 관리 프로그램 (로컬 서버 + 화면)
ai/                 ← 자동 생성 AI 데이터 (직접 수정 금지)
DESIGN.md  DATA_SCHEMA.md  llms.txt
```

## 명령

```bash
npm install          # 처음 1회
npm run dev          # 로컬 미리보기 http://localhost:4321/Portfolio/
npm run build        # 데이터 생성 + 정적 빌드 → dist/
npm run check        # 공개 범위 검사 (build 후 실행 권장)
npm run data         # ai/ 만 다시 생성
npm run manager      # 기록 관리 프로그램 http://127.0.0.1:4400
```

Node 22.12 이상. Astro 는 7.3.8 고정 (7.4 이상은 Node 22.23.4+ 필요, 작성 시점 PC 의 Node 22.19). Windows 한글 경로에서 `fs.cpSync` 사용 금지 (Node 비정상 종료) → `lib/archive.mjs` 의 `copyDir` 사용.

## 자주 하는 수정

| 요청 | 수정 위치 |
| --- | --- |
| 경험 추가·수정 | `content/experiences/<id>/index.md` (형식: DATA_SCHEMA.md) |
| 프로필 변경 | `content/profile.yaml` |
| 카테고리 추가 | `content/categories.yaml` 에 항목 추가 → 페이지 자동 생성. 영문 외곽선 단어는 `src/pages/[category].astro` 의 `EN`, 강조색은 `src/styles/global.css` 의 `[data-cat=...]` |
| 디자인 전체 변경 | `DESIGN.md` 먼저 갱신 → `src/styles/global.css` 토큰 → `src/components`, `src/pages`. `content/` 는 건드리지 않음 |
| 애니메이션 변경 | `src/scripts/motion.ts` (HTML 의 `data-split`, `data-draw`, `data-grow`, `data-scene` 등 속성) |
| 새 페이지 | `src/pages/<이름>.astro`, 레이아웃 `src/layouts/Base.astro` (`dark` 속성 = 어두운 본문) |
| 아이디어·글·창작·책 추가 | `content/<ideas·writings·creative·books>/<id>/index.md` (형식: DATA_SCHEMA.md) |
| 연구 노트·게임 소개·여행 기록 | 기록의 `research` / `project` + `layout` / `travel` 블록 |
| 기록끼리 연결 | `related: [id]` 또는 본문 `[[id]]` → 관계도·연결된 기록·역링크 자동 |
| 특정 분야용 포트폴리오 | 새 페이지에서 `experiences` 를 태그·카테고리로 필터 (기록 수정 없이) |
| 자기소개서·면접 자료 | `ai/archive.md` 또는 `ai/experiences.json` 읽고 id 근거 표기 |

## 작업 후 확인

1. `npm run build` 성공
2. `npm run check` 통과
3. 비공개 기록 id 가 `dist/`, `ai/` 에 없음
4. 디자인 변경 시 DESIGN.md 갱신
