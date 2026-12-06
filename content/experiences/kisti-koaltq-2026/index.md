---
id: kisti-koaltq-2026
title: 2026 DATA·AI 분석 경진대회 — 한국어 웹 대체텍스트 품질 판정
subtitle: 이미지·문맥 정보를 활용한 한국어 웹 대체텍스트 품질 판정 AI 모델 개발
category: competition
tags:
  - AI
  - VLM
  - 멀티모달
  - 웹 접근성
  - 팀 프로젝트
period:
  start: 2026-09-15
  end: 2026-11-13
  dateSource: web
stages:
  - note: ""
    name: 문제 해결 (리더보드)
    start: 2026-09-15
    end: 2026-11-06
  - note: ""
    name: 후보 선정 (서류평가)
    start: 2026-11-09
    end: 2026-11-13
  - note: ""
    name: 최종 발표평가·시상
    start: 2026-11-25
    end: ""
organization: KISTI (DataON)
team: 팀 D-LAB (팀장)
status: done
featured: true
visibility: public
result:
  summary: 예선 1위, 본선 진출 실패
  rank: null
  total: null
  award: ""
skills: []
record:
  when: ""
  what: "웹 이미지 대체텍스트를 7개 범주로 판정하는 AI 모델 개발 (평가: 0.5×이진 F1 + 0.5×macro-F1)"
  why: 웹 이미지 대체텍스트 제공률 32%, 그중 8.5%가 무의미한 텍스트. 자동 검사 도구는 대체텍스트 존재 여부만 판정 → 품질 판정을 AI로 자동화하는 방법을 찾고 싶음
  myRole: 팀장. 공용 코드 구축 (EDA, 검증 분할, 규칙 기준선, 제로샷 VLM 추론), 발표
  difficulty: ""
  solution: ""
  outcome: |-
    리더보드 10/30 1위 → 11/2 2위 → 11/4 4위
    예선 1위, 본선 진출 실패
  learned: 최신 VLM 파인튜닝으로 라벨을 다시 정하거나 특화 VLM을 만드는 방향, 또는 VLM + SLM + 하네스로 재검증하는 방향이 맞다는 결론
  extra: |-
    배경: 대체텍스트 제공률 32%, 무의미한 대체텍스트 8.5%
    VLM 라벨과 전문가 라벨 불일치 300건 중 78건 (26%)
    목표: 제로샷 VLM 기준 점수 넘기기
media: []
links: []
sources:
  - label: KISTI AIDA 대회 안내
    url: https://aida.kisti.re.kr/competition/main/competition/COMP_000000000000050/detail.do
    note: 일정 출처
updated: 2026-12-05
related:
  - ceo-club
---
