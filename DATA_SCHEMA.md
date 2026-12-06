# DATA_SCHEMA — 데이터 형식

모든 기록은 사람이 직접 읽을 수 있는 Markdown + YAML 파일. 웹사이트·AI 데이터·검색 데이터는 이 파일들로부터 자동 생성.

## 폴더

| 경로 | 내용 | GitHub 업로드 |
| --- | --- | --- |
| `content/profile.yaml` | 프로필 (이름, 학교, 전공, 성적 등) | O |
| `content/categories.yaml` | 카테고리 정의 → 카테고리 페이지 자동 생성 | O |
| `content/site.yaml` | 사이트 설정 (제목, 주소, 타임라인 범위, 빈 칸 표시) | O |
| `content/experiences/<id>/index.md` | **공개** 경험 기록 1건 | O |
| `content/experiences/<id>/ai.yaml` | AI가 생성·추론한 내용 (사실 아님) | O |
| `content/experiences/<id>/media/` | 웹용으로 줄인 **공개** 사진 | O |
| `content/ideas/<id>/index.md` (+ `versions/<날짜>.md`) | 아이디어 | O |
| `content/writings/<id>/index.md` | 글 (원문 그대로) | O |
| `content/creative/<id>/index.md` (+ `media/`) | 창작 | O |
| `content/books/<id>/index.md` (+ `media/`) | 서재 (책) | O |
| `content/courses.yaml` | 수강 과목 (과목마다 공개 여부) | O |
| `private/<ideas·writings·creative·books>/<id>/` | 비공개 아이디어·글·창작·책 | X |
| `private/experiences/<id>/` | **비공개** 경험 기록 (형식 동일) | X |
| `private/raw/<id>.md` | 원본 기록 — 정리하지 않은 메모 그대로 | X |
| `private/media-index.json` | 사진 원본 위치 (컴퓨터 경로) | X |
| `private/backups/` | 백업 파일 | X |
| `ai/` | 자동 생성 AI용 데이터 (공개 기록만) | O |
| `private/ai-export/` | 자동 생성 AI용 데이터 (비공개 포함, 개인 보관용) | X |

`private/` 는 `.gitignore` 로 제외. 공개 범위 검사: `npm run check`.

## 경험 기록 (`index.md`)

```yaml
---
id: scpc-2026-ai-harness        # 고유 ID. 영문 소문자·숫자·하이픈. 폴더 이름과 동일
title: 2026 SCPC AI 챌린지 — AI 하네스 제작   # " — " 앞 = 짧은 제목, 뒤 = 설명
subtitle: Trellis, 외부 LLM API 없는 결정론적 하네스   # 선택
category: competition           # content/categories.yaml 의 id
tags: [AI, LLM]                 # 자유 태그
period:
  start: "2026-07-06"           # YYYY | YYYY-MM | YYYY-MM-DD (따옴표 권장)
  end: "2026-07-12"             # 없으면 ""
  dateSource: web               # user(직접) | notion | web(검색) | unknown
stages:                         # 선택. 1차·2차 등 단계 일정
  - { name: 1차 예선, start: "2026-07-06", end: "2026-07-12", note: "" }
organization: 삼성전자          # 주최·소속 (선택)
team: 개인                      # 참여 형태 (선택)
status: done                    # done | ongoing | planned
featured: true                  # 대표 경험 → 메인 페이지 표시
visibility: public              # public | private  (private 는 private/experiences 에 위치)
result:
  summary: 히든 테스트 47위 / 1,845명
  rank: 47                      # 숫자 (선택) → 순위 그래프
  total: 1845                   # 숫자 (선택) → 상위 % 계산
  award: ""                     # 수상명 (선택)
skills: []                      # 관련 역량 — 사용자가 직접 작성한 것만
record:                         # 경험 기록 양식 (해당 없으면 "")
  when: ""                      # 언제
  what: ""                      # 무엇을 했는지
  why: ""                       # 왜 했는지
  myRole: ""                    # 내가 직접 한 일
  difficulty: ""                # 어려웠던 점
  solution: ""                  # 해결 방법
  outcome: ""                   # 결과
  learned: ""                   # 느낀 점·배운 점
  extra: ""                     # 추가 메모
media:                          # 공개 사진 (media/ 폴더 기준 상대 경로)
  - { file: media/01_title.webp, alt: 대체 텍스트, caption: 캡션, cover: true }
links:
  - { label: GitHub, url: "https://..." }
places:                         # 선택. 여행 지도용
  - { name: 후쿠오카 타워, lat: 33.5933, lng: 130.3515, note: "" }
sources:                        # 선택. 날짜·사실의 외부 출처
  - { label: SCPC 공식, url: "https://...", note: 일정 출처 }
related: [ksc-2026-mind-not-node] # 선택. 직접 연결된 기록 id (경험·아이디어·글·창작·책) → 관계도 실선
layout: ""                      # 선택. 상세 페이지 형식: game(어두운 게임 소개) | service | journal | 비우면 기본
research: {}                    # 선택. 연구 노트 블록 (아래)
project: {}                     # 선택. 프로젝트 블록 (아래)
travel: {}                      # 선택. 여행 기록 블록 (아래)
updated: "2026-12-05"
---

(선택) 본문 — Markdown 정리 글. 공개 기록이면 웹사이트 상세 페이지에 표시
수식 `$...$`·`$$...$$`, 다이어그램 ```` ```mermaid ````, 다른 기록 연결 `[[기록 id]]`·`[[기록 id|보이는 글자]]` 사용 가능
```

`media` 항목은 사진 외 형식도 가능: `{ file: media/model.glb }`(3D, 창작에서 회전 보기), `{ file: media/a.pdf }`(PDF), `{ url: "https://youtu.be/..." }`(영상), `poster:`(미리보기 사진).
빈 칸은 화면에서 "미작성 칸: …" 한 줄로 모아 표시 (`content/site.yaml` 의 `showEmptySlots: false` 면 숨김).

### 연구 노트 블록 (`research`)

```yaml
research:
  topic: 한 줄 연구 주제
  motivation: ""        # 시작한 계기
  background: ""        # 연구 배경
  prior: ""             # 기존 연구·접근
  proposal: ""          # 제안한 아이디어
  method: ""            # 연구 방법
  architecture: ""      # 시스템·모델 구조. "flowchart LR ..." 로 쓰면 다이어그램으로 그림
  experiments: ""       # 실험 설계
  results: ""           # 실험 결과
  metrics:              # 정량 비교 막대 (가장 좋은 값 강조)
    - title: 정보 파괴 실험
      unit: "%"
      note: 정확도
      lowerBetter: false            # 낮을수록 좋은 지표면 true
      rows: [{ label: 원본, value: 100 }]   # 전후 비교: kind: beforeAfter + rows: [{label, before, after}]
  papers: [{ title: "", venue: "", date: "", url: "" }]
  materials: [{ label: 포스터, url: "" }]   # .pdf 주소면 페이지 안 미리보기
  code: [{ label: 소스코드, url: "" }]
  progress: 현재 진행 상황
  next: 이후 탐색하고 싶은 방향
  claims:               # 문장별 확인 정도 → 색·선 모양으로 구분
    - { type: fact, text: "" }        # idea(아이디어) | hypothesis(가설) | experiment(실험 결과) | fact(확인된 사실) | limit(한계)
```

### 프로젝트 블록 (`project`)

```yaml
layout: service            # service: 실제 화면 + 검증 결과 / game: 게임 소개 / 비우면 사례형
project:
  embed: "https://..."     # service: 페이지 안에서 바로 써 보기 (누르면 불러옴)
  world: ""                # game: 세계관 한 단락
  numbers: [{ label: 세계 크기, value: "2,880 × 2,160칸" }]   # game: 숫자 줄
  systems: [{ name: 공성, text: "", image: media/08_battle.webp }]   # game: 시스템 소개
  video: ""                # game: 플레이 영상 주소
  features: []             # 구현한 기능
  data: []                 # 사용한 데이터
  stack: [{ name: Leaflet, reason: 지도 화면 }]
  decisions: [{ title: "", why: "" }]   # 기술적인 결정·개선
  process: [{ date: "", note: "" }]     # 개발 과정
  validation: ""           # 실험·검증 설명
  metrics: []              # 연구 노트와 같은 형식
  origin: ""  problem: ""  role: ""  architecture: ""  result: ""  learned: ""   # 글 칸
  award: ""  service: ""  repo: ""
```

### 여행 기록 블록 (`travel`)

```yaml
travel:
  countries: [일본]
  cities: [후쿠오카]
  companions: ""
  itinerary:               # 날짜별 일정. source 로 출처 표시 (예: 공식 일정(안))
    - { day: 1, date: "2025-12-21", note: "", source: "", photo: "" }
  visited: []              # 직접 적은 방문 장소
  memories: ""  food: ""  thoughts: ""
```

## 아이디어 (`content/ideas/<id>/index.md`)

```yaml
---
id: phase-memory
title: 제목
visibility: public         # private 이면 private/ideas/ 에
created: "2026-11-01"
updated: "2026-12-01"
domain: ai                 # ai | system | science | thought | program | service | society | fiction | tech | rough
stage: note                # note(메모) | developing(발전 중) | organized(정리됨) | paused(보류)
summary: 한 줄 요약
tags: []
related: []                # 관련 연구·프로젝트·아이디어 id
references: [{ label: "", url: "", note: "" }]
---
본문 (Markdown, [[기록 id]] 연결)
```

본문을 고치면 관리 프로그램이 이전 본문을 `versions/<날짜>.md` 로 저장 (버전 기록). 노션에서 가져온 원문과 AI 분석은 섞지 않음 — AI 분석은 `ai.yaml` 의 `summary`·`questions`.

## 글 (`content/writings/<id>/index.md`)

`id`, `title`(선택), `date`, `visibility`, `tags`, `related`, `media`. 본문은 **원문 그대로** (줄바꿈·공백·기호 수정 금지, Markdown 변환 없이 표시).

## 창작 (`content/creative/<id>/index.md`)

`id`, `title`, `medium`(illustration | model3d | character | game | video | music | photo | fiction | other), `status`(done | wip | practice | draft), `period`, `tools[]`, `media[]`(사진·3D·영상), `process[{date, note, file}]`(제작 과정), `versions[{label, date, file, note}]`, `thoughts`, `related`.

## 서재 (`content/books/<id>/index.md`)

`id`, `title`, `author`, `cover`(media/ 사진), `status`(read | reading | want), `period`, `field`, `summary`, `quotes[{text, page, note}]`, `thoughts`, `review`(Markdown), `related`(연결된 연구·아이디어).

## 수강 과목 (`content/courses.yaml`)

```yaml
- { id: ds-2025-2, term: "1-2", name: 자료구조, type: 전공, field: "", notes: "", related: [], visibility: public }
```

`term` = `profile.yaml` 의 `academics.terms[].term`. 대학 생활·학습 페이지에서 학기별로 표시.

### 사실과 AI 내용 구분

| 위치 | 작성자 | 사실 근거로 사용 |
| --- | --- | --- |
| `record`, `result`, `period`, `stages`, `skills`, 본문 | 사용자 | O |
| `period.dateSource: web`, `sources` | 웹 검색 (출처 URL 포함) | O (출처 확인) |
| `ai.yaml` (`inferredSkills` 등) | AI | **X** — 참고용 |
| `private/raw/<id>.md` | 사용자 원본 메모 | O (비공개) |

## AI 내용 (`ai.yaml`)

```yaml
generatedBy: claude-opus-5-5
generatedAt: "2026-12-05"
basedOn: [record, result]
inferredSkills: [에이전트 설계, 오류 분석]
questions:                       # 기록을 보충하면 좋을 질문 (사실 아님) → ai/questions.md
  - 직접 맡은 부분은?
```

## 프로필 (`content/profile.yaml`)

`name`, `nameEn`, `headline`, `bio`, `university`, `major`, `grade`, `enrolled`, `location`, `photo`, `interests[]`(관심 분야), `hobbies[]`(개인 관심사), `links[]`, `contact.email`, `academics { visibility, scale, terms[] }`, `languages[]`.
`academics.terms[]` = `{ term, label, start, end, credits, gpa }`. 비워둔 값("")은 사이트에 표시되지 않음. `academics.visibility: private` 이면 성적 비공개.

## 카테고리 (`content/categories.yaml`)

```yaml
- id: competition      # 기록의 category 값
  label: 대회·수상      # 화면 이름
  path: competitions   # 주소 → /Portfolio/competitions/
  layout: ranking      # ranking | paper | case | list | map | shelf | grid
  description: 경진대회, 해커톤, 공모전 기록
  order: 1
```

연구(`research`)·여행(`travel`)·독서(`reading`, 주소 `library`)·대학 생활(`study`)은 전용 페이지(`src/pages/research.astro`, `travel.astro`, `library/`, `study.astro`)가 있어 `layout` 값 대신 전용 화면 사용.

## 자동 생성 AI 데이터 (`ai/`)

| 파일 | 용도 |
| --- | --- |
| `archive.md` | 전체 공개 기록을 한 문서로 (한 번에 읽기) |
| `experiences.json` | 전체 공개 기록 JSON + 규칙 |
| `profile.json` | 프로필 (누적 평점 계산 포함) |
| `index.json` | 목록, 조회 경로 안내 |
| `by-id/<id>.json` | 기록 1건 |
| `by-category/<category>.json` | 카테고리별 |
| `by-year/<yyyy>.json` | 연도별 |
| `tags.json` | 태그 → 기록 id |
| `ideas.json` `writings.json` `creative.json` `books.json` `courses.json` | 경험 외 기록 묶음 |
| `questions.md` | 기록별 비어 있는 칸 + 보충 질문 (사실 아님) |

웹 주소: `https://tovic-chai.github.io/Portfolio/ai/...`, 저장소 원본: `ai/...`.
각 기록의 `file` 필드 = 근거 파일 경로.
