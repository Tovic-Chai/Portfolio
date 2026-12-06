---
id: dakku
title: DAKKU (다꾸)
subtitle: 디지털 다이어리 앱
category: project
tags:
  - 앱
  - Flutter
  - 손글씨 폰트
  - 배포
period:
  start: ""
  end: ""
  dateSource: unknown
status: done
featured: true
visibility: public
result:
  summary: ""
  rank: null
  total: null
  award: ""
skills: []
record:
  when: ""
  what: |-
    Flutter 기반 디지털 다이어리 앱 개발 및 배포
    기능: 다이어리·달력, 그리기 도구와 레이어, 디데이·일정, 빠른 기록, 손글씨 폰트 제작, 백업과 PC↔폰 동기화
  why: ""
  myRole: ""
  difficulty: ""
  solution: 캐시로 렌더링 속도 개선, 손글씨 입력 중 스크롤 충돌 수정, 불필요한 저장·동기화 충돌 제거, Flutter 자동 테스트
  outcome: 체험판 배포, 개발 화면 37장 정리
  learned: ""
  extra: "기술: Flutter, Dart, Drift(SQLite), Supabase, Android/Windows, Handfont Studio(Python)"
media: []
links: []
updated: 2026-12-05
related:
  - complex-handwriting
project:
  features:
    - 다이어리·달력
    - 그리기 도구와 레이어
    - 디데이·일정
    - 빠른 기록
    - 손글씨 폰트 제작
    - 백업과 PC↔폰 동기화
  stack:
    - name: Flutter · Dart
    - name: Drift (SQLite)
    - name: Supabase
    - name: Handfont Studio (Python)
  decisions:
    - title: 렌더링 캐시
      why: 바뀐 획과 보이는 영역 중심으로 캐시를 걸어 렌더링 속도 개선
    - title: 입력 충돌 수정
      why: 손글씨 입력 중 스크롤과 필기 충돌 해결
    - title: 저장·동기화 정리
      why: 불필요한 저장과 동기화 충돌 제거
    - title: 자동 테스트
      why: Flutter 자동 테스트와 정적 분석
  result: Android·Windows 체험판, 개발 화면 37장 정리
---
