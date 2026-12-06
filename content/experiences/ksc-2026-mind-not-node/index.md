---
id: ksc-2026-mind-not-node
title: KSC2026 학부생 논문 — 감정은 노드로 이루어지는가?
category: research
tags:
  - AI
  - 그래프
  - 감정 모델링
  - 논문
  - 학술대회
period:
  start: 2026-10-26
  end: 2026-12-23
  dateSource: web
stages:
  - name: 논문 접수
    start: ""
    end: 2026-10-26
    note: ""
  - name: 심사 결과
    start: 2026-11-16
    end: ""
    note: ""
  - name: 최종본 제출
    start: 2026-11-25
    end: ""
    note: ""
  - name: 포스터 발표 (P7.6-02)
    start: 2026-12-23
    end: ""
    note: 11:00~12:30, 경주 HICO
organization: 한국정보과학회
team: 개인 (연구실 없이 단독)
status: ongoing
featured: true
visibility: public
result:
  summary: 1차 통과, 포스터 발표 예정 (P7.6-02)
  rank: null
  total: null
  award: ""
skills: []
record:
  when: ""
  what: 인공지능 이론 분야 학부생 논문. 감정은 노드가 아니라 결핍 그래프들이 시간에 따라 상호작용하며 생기는 국소 창발 패턴이라는 가설 검증
  why: '"복합적인 감정은 기본 감정들의 조합만으로 충분히 표현할 수 있는가?" → 감정이라는 결과보다 원인(결핍)을 먼저 보는 방향으로 전환'
  myRole: 연구실 소속 없이 단독 연구·논문 작성
  difficulty: ""
  solution: ""
  outcome: 1차 통과
  learned: 아직 감정이 창발했다고 하기는 이름
  extra: |-
    관련 실험 (라오콘 발표 기준): 행동 정확도 0.888
    패턴 판별: 노드 1개 약 60%, 노드 2개 81.6%, 그래프 전체 85.0%, 그래프+시간 97.8%
    edge 제거 시 관계 문제 100% → 26.8%, 시간 제거 시 결핍 문제 0.920 → 0.418
media: []
links: []
sources:
  - label: KSC2026
    url: https://www.kiise.or.kr/conference/main/index.do?CC=ksc&CS=2026
    note: 일정 출처
  - label: KSC2026 논문 목록
    url: http://sub.kiise.or.kr/conference/2026/KSC/paper_index.asp
    note: 논문 제목·발표 번호
updated: 2026-12-05
related:
  - laocoon-club
  - kcc-2026-cign
  - complex-handwriting
places:
  - name: 경주화백컨벤션센터(HICO)
    lat: 35.8386
    lng: 129.2867
    note: KSC2026 포스터 발표 (예정)
research:
  topic: 감정은 노드인가 — 결핍 그래프들이 시간에 따라 상호작용하며 생기는 국소 창발 패턴
  motivation: '"복합적인 감정은 기본 감정들의 조합만으로 충분히 표현할 수 있는가?" → 감정이라는 결과보다 원인(결핍)을 먼저 보는 방향으로 전환'
  proposal: 감정을 하나의 노드가 아니라 결핍 그래프들의 시간적 상호작용에서 생기는 국소 창발 패턴으로 보는 가설
  results: |-
    노드 하나보다 그래프 전체, 그래프 전체보다 그래프+시간에서 패턴 판별 정확도가 높음
    edge·시간 정보를 제거하면 관계·결핍 문제 성능이 크게 떨어짐
  metrics:
    - title: 패턴 판별 정확도
      unit: "%"
      note: 라오콘 발표 「MIND is not NODE」 기준
      rows:
        - label: 노드 1개
          value: 60
          note: 약
        - label: 노드 2개
          value: 81.6
        - label: 그래프 전체
          value: 85
        - label: 그래프 + 시간
          value: 97.8
    - title: 요소 제거 실험
      kind: beforeAfter
      note: 라오콘 발표 기준
      rows:
        - label: 관계 문제 (edge 제거)
          before: 100
          after: 26.8
          unit: "%"
        - label: 결핍 문제 (시간 제거)
          before: 0.92
          after: 0.418
  papers:
    - title: "[학부생논문] 감정은 노드로 이루어지는가?"
      venue: KSC2026 · 포스터 P7.6-02
      date: 2026-12-23
      url: http://sub.kiise.or.kr/conference/2026/KSC/paper_index.asp
  progress: 1차 통과, 2026-12-23 포스터 발표 예정 (경주 HICO)
  claims:
    - type: hypothesis
      text: 감정은 노드가 아니라 결핍 그래프들의 시간적 상호작용에서 생기는 국소 창발 패턴
    - type: experiment
      text: 그래프 + 시간 97.8% > 그래프 전체 85.0% > 노드 2개 81.6% > 노드 1개 약 60%
    - type: experiment
      text: edge 제거 시 관계 문제 100% → 26.8%, 시간 제거 시 결핍 문제 0.920 → 0.418
    - type: limit
      text: 아직 감정이 창발했다고 하기는 이름 (본인 평가)
---
