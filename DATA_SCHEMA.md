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
updated: "2026-12-05"
---

(선택) 본문 — Markdown 정리 글. 공개 기록이면 웹사이트 상세 페이지에 표시
```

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
```

## 프로필 (`content/profile.yaml`)

`name`, `nameEn`, `headline`, `bio`, `university`, `major`, `grade`, `enrolled`, `location`, `photo`, `interests[]`, `links[]`, `contact.email`, `academics { visibility, scale, terms[] }`, `languages[]`.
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

웹 주소: `https://tovic-chai.github.io/Portfolio/ai/...`, 저장소 원본: `ai/...`.
각 기록의 `file` 필드 = 근거 파일 경로.
