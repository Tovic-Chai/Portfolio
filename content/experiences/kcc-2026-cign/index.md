---
id: kcc-2026-cign
title: KCC2026 학부생 논문 — 간섭 게이팅을 통한 복소수 그래프 신경망의 위상 우위 현상 해석
category: research
tags:
  - AI
  - 복소수 신경망
  - 논문
  - 학술대회
period:
  start: 2026-04-30
  end: 2026-06-26
  dateSource: web
stages:
  - name: 논문 접수
    start: ""
    end: 2026-04-30
    note: ""
  - name: 심사 결과
    start: 2026-05-22
    end: ""
    note: ""
  - name: 최종본 제출
    start: 2026-06-01
    end: ""
    note: ""
  - name: 포스터 발표 (P7.8-05)
    start: 2026-06-26
    end: ""
    note: 09:00~10:30, 제주 ICC
organization: 한국정보과학회
team: 개인 (연구실 없이 단독)
status: done
featured: true
visibility: public
result:
  summary: 1차 통과, 포스터 발표 (P7.8-05)
  rank: null
  total: null
  award: ""
skills: []
record:
  when: ""
  what: 인공지능 이론 분야 학부생 논문. 간섭 게이팅 기반 복소수 신경망(CIGN)의 위상 우위 현상 해석
  why: '"Phase Matters More" 현상(위상이 진폭보다 중요)을 아무도 설명하지 못함'
  myRole: |-
    연구실 소속 없이 단독 연구·논문 작성·포스터 발표
    위상 = 뼈대, 간섭 = 스위치, 진폭 = 세기로 나눈 삼중 인코딩과 파라미터 없는 cos 게이트 모델(CIGN) 설계
  difficulty: ""
  solution: ""
  outcome: |-
    1차 통과, 포스터 발표 (3시간 포스터 세션)
    위상 파괴 시 43.8%, 진폭 파괴 시 97.7%, 원본 100%
    DSBM 데이터에서 flow 0.75 이상이면 MagNet 등 모든 기준 모델보다 높음, 약한 신호(0.55~0.65)에서는 MagNet이 더 안정적
  learned: "한계: 합성 데이터만 사용, 유의성 검정·구성요소별 ablation 없음"
  extra: |-
    세션: P7.8 인공지능 이론, 단독 저자
    발표 대본 작성 2026-06-16 ~ 06-22
media: []
links: []
sources:
  - label: KCC2026
    url: https://www.kiise.or.kr/conference/main/index.do?CC=kcc&CS=2026
    note: 일정 출처
  - label: KCC2026 발표 논문집
    url: https://kcc2026.kiise.or.kr/Proceedings/data/PB.pdf
    note: 논문 제목·포스터 번호
updated: 2026-12-05
related:
  - laocoon-club
  - ksc-2026-mind-not-node
places:
  - name: 제주국제컨벤션센터(ICC 제주)
    lat: 33.2399
    lng: 126.4108
    note: KCC2026 포스터 발표
research:
  topic: 복소수 그래프 신경망에서 위상이 진폭보다 중요한 현상(Phase Matters More)의 원인 해석
  motivation: '"Phase Matters More" 현상(위상이 진폭보다 중요)을 아무도 설명하지 못함'
  proposal: 위상 = 뼈대, 간섭 = 스위치, 진폭 = 세기로 나눈 삼중 인코딩과 파라미터 없는 cos 게이트 모델 (CIGN)
  experiments: |-
    위상 무작위화·진폭 제거 실험으로 정보 파괴 영향 비교
    DSBM 합성 데이터에서 방향 신호 세기(flow)에 따른 기준 모델 비교
  results: |-
    DSBM에서 flow 0.75 이상이면 MagNet 등 모든 기준 모델보다 높음
    약한 신호(0.55~0.65)에서는 MagNet이 더 안정적
  metrics:
    - title: 정보 파괴 실험
      unit: "%"
      note: 정확도
      rows:
        - label: 원본
          value: 100
        - label: 진폭 파괴
          value: 97.7
        - label: 위상 파괴
          value: 43.8
  papers:
    - title: "[학부생논문] 간섭 게이팅을 통한 복소수 그래프 신경망의 위상 우위 현상 해석"
      venue: KCC2026 · 포스터 P7.8-05 (인공지능 이론)
      date: 2026-06-26
      url: https://kcc2026.kiise.or.kr/Proceedings/data/PB.pdf
  progress: 1차 통과, 포스터 발표 완료 (2026-06-26, 제주 ICC)
  claims:
    - type: hypothesis
      text: 위상은 뼈대, 간섭은 스위치, 진폭은 세기 역할
    - type: experiment
      text: 위상 파괴 시 정확도 43.8%, 진폭 파괴 시 97.7% (원본 100%)
    - type: experiment
      text: DSBM flow 0.75 이상에서 MagNet 등 기준 모델보다 높음
    - type: fact
      text: KCC2026 학부생 논문 1차 통과, 단독 저자 포스터 발표
    - type: limit
      text: 합성 데이터만 사용, 유의성 검정·구성요소별 ablation 없음
---
