---
id: dacon-web-minigame
title: "월간 해커톤: 10분 안에 중독시켜라 — 웹 미니게임 챌린지"
category: competition
tags:
  - 게임
  - 웹
  - Phaser
  - 해커톤
  - 데이콘
period:
  start: 2026-05-04
  end: 2026-06-08
  dateSource: web
stages:
  - name: 접수·기획서 제출
    start: 2026-05-04
    end: 2026-05-26
    note: ""
  - name: 최종 제출
    start: ""
    end: 2026-06-08
    note: 노션 기록
  - name: 1차 대중투표
    start: ""
    end: ""
    note: ""
  - name: 2차 내부평가
    start: 2026-06-12
    end: 2026-06-19
    note: ""
organization: DACON
status: done
featured: false
visibility: public
result:
  summary: 15위 / 280
  rank: 15
  total: 280
  award: ""
skills: []
record:
  when: ""
  what: |-
    Phaser 3 기반 960×640 픽셀아트 탄막 생존 게임 "SPACE GUARDER — 우주 탄막 서바이벌" 기획·개발
    핵심 아이디어: 미니보스 3종 처치 시 스킬 흡수, 메인 보스 1종
  why: 뱀파이어 서바이벌 바탕 + 우주 배경 슈팅 게임 아이디어, 10분 도달 시 클리어
  myRole: ""
  difficulty: ""
  solution: ""
  outcome: 15위 / 280
  learned: ""
  extra: |-
    조작: WASD 이동, Shift 저속 회피, Q/E/C 스킬, 자동 기본 공격, 레벨업 시 강화 카드(노말·레어·에픽·레전드) 선택
    무기 8종, 미니보스 3종(처치 시 스킬 흡수), 3페이즈 메인 보스(시간 슬로우, 블랙홀, 분신)
    기능명세서 v0.1 (2026-05-13), 저장소 2026-05-17 ~ 2026-06-08, 본인 커밋 35개
media:
  - file: media/space-guarder.webp
    alt: SPACE GUARDER 시작 화면. 조작 방법과 게임 설명
    caption: 시작 화면 — SPACE GUARDER, 우주 탄막 서바이벌
    cover: true
links:
  - label: 게임 플레이
    url: https://tovic-chai.github.io/Web_mini_game/
  - label: GitHub
    url: https://github.com/Tovic-Chai/Web_mini_game
sources:
  - label: 대회 안내
    url: https://daker.ai/public/hackathons/monthly-hackathon-web-minigame-challenge
    note: 일정 출처
updated: 2026-12-05
subtitle: 우주 탄막 서바이벌 — Phaser 3 브라우저 게임
team: 팀 (기획 2명, GitHub 기여자 3명)
layout: game
project:
  world: 우주 배경 탄막 생존 게임. 10분 버티면 클리어
  numbers:
    - label: 화면
      value: 960 × 640 픽셀아트
    - label: 무기
      value: 8종
    - label: 미니보스
      value: 3종 · 처치 시 스킬 흡수
    - label: 메인 보스
      value: 3페이즈
  systems:
    - name: 성장
      text: 기본 공격 자동 발사, 레벨업 때 강화 카드(노말·레어·에픽·레전드) 선택
    - name: 스킬 흡수
      text: 미니보스를 잡을 때마다 Q·E·C 스킬 획득
    - name: 메인 보스
      text: 시간 슬로우, 블랙홀, 분신 패턴
  stack:
    - name: Phaser 3
    - name: Vite
  service: https://tovic-chai.github.io/Web_mini_game/
  repo: https://github.com/Tovic-Chai/Web_mini_game
---
