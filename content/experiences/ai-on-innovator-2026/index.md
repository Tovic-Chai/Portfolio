---
id: ai-on-innovator-2026
title: 제1회 WISIAN AI ON! 공모전 — AI 이노베이터 부문 출품
subtitle: 수능 AI 커닝 차단 시스템 — AI 안경·초소형 카메라를 교문에서 거르는 4중 검문
category: competition
tags:
  - AI
  - 데이터 분석
  - 임베딩
  - 공공 안전
period:
  start: 2026-10-01
  end: 2026-11-20
  dateSource: web
organization: 동국대 WISE 교양융합교육원
status: done
featured: false
visibility: public
result:
  summary: 출품
  rank: null
  total: null
  award: ""
skills: []
record:
  when: ""
  what: AI 안경·초소형 카메라를 시험장 교문에서 거르는 4중 검문(EMP, 전파 탐지, 금속 탐지, 무선 감시) 제안 및 분석 결과 페이지 제작
  why: ""
  myRole: ""
  difficulty: ""
  solution: |-
    AI 기사 메타데이터 103,482건을 로컬 임베딩(RTX 5090, 74초)으로 선별 후 재순위 모델과 사람이 확인
    기사 선별 정밀도: 키워드 방식 30%(13/44) → 로컬 AI 방식 55%(11/20)
    빈 방 무선 측정 헛경보 48건 → 첫 75초를 기준선으로 학습해 0건
  outcome: 결과 페이지 공개 (2026-11-20)
  learned: ""
  extra: |-
    근거 수치: 2020~2024학년도 수능 부정행위 적발 1,174건 중 무선기기 이용 1건, 2027 수능 당일 전자기기 관련 적발 98명
    비용 추정: 시험장 1곳당 80~120만 원, 전국 1,312곳 10.5~15.7억 원
    도구: ChatGPT, Claude Code, snowflake-arctic-embed-l-v2.0-ko, Qwen3-Reranker-0.6B, pandas, matplotlib
    이노베이터 부문 접수 165편
media:
  - file: media/suneung-guard.webp
    alt: 수능 AI 커닝 차단 시스템 결과 페이지 첫 화면. 4중 검문과 핵심 수치
    caption: 결과 페이지 — 수능 AI 커닝 차단 시스템
    cover: true
links:
  - label: 결과 페이지
    url: https://tovic-chai.github.io/suneung-guard/
  - label: GitHub
    url: https://github.com/Tovic-Chai/suneung-guard
sources:
  - label: GitHub suneung-guard
    url: https://github.com/Tovic-Chai/suneung-guard
    note: 내용·날짜 출처 (저장소 생성일)
  - label: 공모전 공지
    url: http://wise.dongguk.ac.kr/article/generalnotice/detail/520718
    note: 접수 기간
updated: 2026-12-05
stages:
  - name: 접수
    start: 2026-10-01
    end: 2026-11-20
    note: ""
  - name: 시상식·성과공유회
    start: 2026-12-03
    end: ""
    note: ""
related:
  - ai-on-creator-2026
---
