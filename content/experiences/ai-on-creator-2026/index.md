---
id: ai-on-creator-2026
title: 제1회 WISIAN AI ON! 공모전 — AI 크리에이터 부문 최우수상
subtitle: 경주 붐빔 예보
category: competition
tags:
  - AI
  - 공공데이터
  - 생성형 AI
  - 관광
  - 웹
  - 시계열 예측
  - Leaflet
period:
  start: 2026-10-01
  end: 2026-12-03
  dateSource: web
stages:
  - name: 접수
    start: 2026-10-01
    end: 2026-11-20
    note: ""
  - name: 수상 발표
    start: 2026-11-30
    end: ""
    note: 사용자 기록
  - name: 시상식·성과공유회
    start: 2026-12-03
    end: ""
    note: 백주년기념관
organization: 동국대 WISE 교양융합교육원
status: done
featured: true
visibility: public
result:
  summary: 최우수상 (총장상, 부문 1명)
  rank: null
  total: null
  award: 최우수상
skills: []
record:
  when: ""
  what: 공공데이터와 생성형 AI로 경주 관광 혼잡도를 예측하는 서비스 "경주 붐빔 예보" 제작
  why: ""
  myRole: ""
  difficulty: ""
  solution: |-
    자료: 관광공사 지역별 방문자 수(2019~), 관광지 집중률 예측, 기상청 단·중기예보, 천문연 특일 정보, HICO 일정, OpenStreetMap
    모델 입력: 요일, 공휴일, 계절, 작년 값, 최근 추세
  outcome: |-
    AI 크리에이터 부문 최우수상 (총장상, 상금 40만원) — 전체 접수 276편(크리에이터 111편) 중 수상 48편
    백테스트 (2025-10-20 ~ 2026-10-19, 10,950건): 오차(MAPE) 8.4%, 단계 정확 73.2%, ±1단계 이내 100%, 붐빈 날 포착 77.8%
    기준 모델 "작년 같은 요일 값" MAPE 15.1%, 포착 69.3%
  learned: ""
  extra: |-
    경주 9곳(황리단길, 불국사, 석굴암, 동궁과 월지, 보문단지·HICO 주변 등)의 한 달 붐빔을 5단계(여유 ~ 매우 붐빔)로 표시하는 모바일 웹앱
    지도·막대그래프, 비 예보와 HICO 행사를 붐빔 이유로 표시
    2026-11-19 공개, Claude와 함께 제작
media:
  - file: media/gyeongju-crowd.webp
    alt: 경주 붐빔 예보 첫 화면. 경주 전체 붐빔 단계와 장소별 7일 예보
    caption: 경주 붐빔 예보 웹앱 화면
    cover: true
links:
  - label: 경주 붐빔 예보
    url: https://tovic-chai.github.io/gyeongju-crowd/
  - label: GitHub
    url: https://github.com/Tovic-Chai/gyeongju-crowd
  - label: 동국대 WISE 뉴스
    url: https://web.dongguk.ac.kr/article/wisenews/detail/521465
sources:
  - label: 동국대 WISE 뉴스
    url: https://web.dongguk.ac.kr/article/wisenews/detail/521465
    note: 시상식 날짜·수상 규모
  - label: 공모전 공지
    url: http://wise.dongguk.ac.kr/article/generalnotice/detail/520718
    note: 접수 기간·시상 내역
updated: 2026-12-05
related:
  - ai-on-innovator-2026
layout: service
project:
  problem: 지역 관광객 불편 해소 (학교 뉴스 표현) — 경주 장소별 다음 한 달 붐빔 예측
  features:
    - 경주 전체·장소 9곳의 한 달 붐빔을 5단계(여유 ~ 매우 붐빔)로 표시
    - 오늘·지도·달력·장소 화면
    - 비 예보와 HICO 행사를 붐빔 이유로 표시
  data:
    - 한국관광공사 지역별 방문자 수 (2019~)
    - 관광지 집중률 예측
    - 기상청 단·중기예보
    - 천문연 특일 정보
    - HICO 일정
    - OpenStreetMap
  stack:
    - name: JavaScript
    - name: Leaflet
      reason: 지도 화면
  validation: 백테스트 2025-10-20 ~ 2026-10-19, 10,950건. 미리 정한 채택 기준 통과
  metrics:
    - title: 오차 (MAPE)
      unit: "%"
      lowerBetter: true
      rows:
        - label: 붐빔 예보 모델
          value: 8.4
        - label: 작년 같은 요일 값
          value: 15.1
        - label: 작년 값 × 최근 추세
          value: 16.4
    - title: 붐빈 날 포착
      unit: "%"
      rows:
        - label: 붐빔 예보 모델
          value: 77.8
        - label: 작년 같은 요일 값
          value: 69.3
        - label: 작년 값 × 최근 추세
          value: 82.3
    - title: 단계 예측
      unit: "%"
      rows:
        - label: 단계 정확
          value: 73.2
        - label: ±1단계 이내
          value: 100
  award: WISIAN AI ON! AI 크리에이터 부문 최우수상 (총장상)
  service: https://tovic-chai.github.io/gyeongju-crowd/
  repo: https://github.com/Tovic-Chai/gyeongju-crowd
  embed: https://tovic-chai.github.io/gyeongju-crowd/
---
