---
id: scpc-2026-ai-harness
title: 2026 SCPC AI 챌린지 — AI 하네스 제작
subtitle: Trellis, 외부 LLM API 없는 결정론적 하네스
category: competition
tags:
  - AI
  - LLM
  - AI 에이전트
  - 하네스
  - 삼성
period:
  start: 2026-07-06
  end: 2026-07-12
  dateSource: web
stages:
  - note: ""
    name: 접수
    start: 2026-06-11
    end: 2026-07-05
  - note: ""
    name: 1차 예선
    start: 2026-07-06
    end: 2026-07-12
  - note: ""
    name: 2차 진출자 발표
    start: 2026-07-27
    end: ""
  - note: ""
    name: 2차 예선
    start: 2026-07-29
    end: 2026-08-05
  - note: ""
    name: 본선 진출자 발표
    start: 2026-08-14
    end: ""
  - note: ""
    name: 본선
    start: 2026-08-21
    end: ""
  - note: ""
    name: 시상식
    start: 2026-08-28
    end: ""
organization: 삼성전자 · 삼성리서치
status: done
featured: true
visibility: public
result:
  summary: 히든 테스트 47위 / 1,845명 (퍼블릭 140위)
  rank: 47
  total: 1845
  award: ""
skills: []
record:
  when: ""
  what: AI 에이전트 하네스 제작 챌린지 참가. 외부 LLM API를 쓰지 않는 결정론적 하네스 Trellis 개발
  why: ""
  myRole: ""
  difficulty: |-
    0.9 돌파 실패
    여러 변경을 한 묶음으로 넣었을 때 그중 하나(upstream control 변화)가 크게 부정적이라 원인 분리가 어려움
  solution: |-
    변경 단위를 하나씩 기록·검증하는 방식(V2) 도입
    오류 18건 일괄 수정으로 점수 +0.0123
  outcome: |-
    히든 기준 47위 / 1,845명 (상위 150명 대상 범용성 테스트 기준), 퍼블릭 140위
    최고 실측 점수 0.8767 (1위 0.9079)
    개발 데이터 점수 0.9576
  learned: "0.9를 넘지 못한 1순위 원인 추정: 응답 대상과 확정 경로의 상태 분리 부족"
  extra: 어려웠던 점·해결 방법·개발 점수는 노션의 작업 정리 메모 기준
media: []
links: []
sources:
  - label: SCPC 공식
    url: https://research.samsung.com/scpc
    note: 일정 출처
updated: 2026-12-05
related:
  - arc-prize-2026
---
