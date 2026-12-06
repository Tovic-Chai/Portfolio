# GEMINI.md

이 저장소의 작업 규칙과 구조는 [AGENTS.md](AGENTS.md) 참고. 데이터 형식은 [DATA_SCHEMA.md](DATA_SCHEMA.md), 디자인 규칙은 [DESIGN.md](DESIGN.md).

핵심 규칙 요약
- 기록에 없는 성과·수치·역할 생성 금지. 근거 기록 id 와 파일 경로 표기
- `ai.yaml`·`ai` 필드는 AI 추론 → 사실 근거로 사용 금지
- `private/` 내용을 공개 파일에 복사 금지
- 수정 후 `npm run build` → `npm run check`
- 글(`content/writings/`) 본문은 원문 그대로. 수정·해석 금지
- 가져온 원문과 AI 분석 분리 (AI 분석은 `ai.yaml`)
