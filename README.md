# 채정호 아카이브

경험 기록 + 포트폴리오 웹사이트 + AI용 데이터 저장소.

- 웹사이트: https://tovic-chai.github.io/Portfolio/
- AI용 전체 기록: https://tovic-chai.github.io/Portfolio/ai/archive.md · 안내 [llms.txt](llms.txt)

## 기록 관리 프로그램 (프로그래밍 지식 불필요)

1. [Node.js](https://nodejs.org/) 22 이상 설치 (1회)
2. 폴더의 **`기록관리.bat`** 더블클릭 → 브라우저에 관리 화면 (http://127.0.0.1:4400)

| 메뉴 | 기능 |
| --- | --- |
| 경험 기록 | 등록·수정·삭제·검색, 카테고리·태그, 공개 여부, 대표 경험, 1차·2차 일정, 원본 메모 |
| 사진 | 컴퓨터 폴더 탐색 → 선택. 공개 사진만 웹용으로 줄여 복사, 원본은 그대로 |
| 프로필 | 이름·학교·전공·소개·성적 |
| 카테고리·태그 | 카테고리 추가(페이지 자동 생성), 태그 이름 변경 |
| 가져오기·내보내기 | Notion Markdown/CSV 가져오기 (비공개 초안으로), Markdown/JSON 내보내기 |
| 미리보기·배포 | 로컬 미리보기, GitHub 반영 (검증 → 커밋 → 업로드 → 자동 배포) |
| 백업·복원 | `private/backups/` 에 전체 백업, 복원 전 자동 백업 |

## 공개 범위

- **공개 기록** `content/experiences/` → 웹사이트·AI 데이터·GitHub
- **비공개 기록** `private/experiences/` → 이 컴퓨터에만 (GitHub 제외)
- **원본 메모** `private/raw/` → 항상 비공개
- 사진 원본은 컴퓨터에 그대로, 공개 선택한 사진만 웹용 사본
- 업로드 전 자동 검사 `npm run check` — 비공개 내용이 공개 결과물에 있으면 중단

## 구조

| 경로 | 내용 |
| --- | --- |
| `content/` | 기록 원본 (YAML + Markdown) |
| `ai/` | AI용 데이터 (자동 생성) |
| `src/` | 웹사이트 (Astro 7, Tailwind CSS 4, GSAP) |
| `manager/` | 기록 관리 프로그램 |
| `lib/`, `scripts/` | 데이터 읽기·검증·생성 |
| `docs/design-proposals.html` | 디자인 시안 3종 비교 |

문서: [AGENTS.md](AGENTS.md) (AI 작업 규칙) · [DATA_SCHEMA.md](DATA_SCHEMA.md) (데이터 형식) · [DESIGN.md](DESIGN.md) (디자인 규칙)

## 개발 명령

```bash
npm install
npm run dev       # http://localhost:4321/Portfolio/
npm run build     # dist/
npm run check     # 공개 범위 검사
```

배포: `main` 브랜치 push → GitHub Actions (`.github/workflows/deploy.yml`) → GitHub Pages.
최초 1회: 저장소 Settings → Pages → Source = **GitHub Actions**.

## 사용 라이선스

GSAP (GSAP Standard License, 무료), Leaflet (BSD-2), 지도 © OpenStreetMap, 글꼴 Pretendard·고운바탕·Fraunces·Space Grotesk (SIL OFL 1.1).
