# Lyric Video Maker — Design Spec

## Overview

웹 기반 가사 편집 영상 자동 생성기. 음원과 가사를 입력하면 AI가 타이밍을 매칭하고, 사용자가 테마를 커스터마이징하여 YouTube 업로드용 가사 영상을 만든다.

## Core User Flow

1. **업로드** — 음원 파일(mp3/wav) + 가사 텍스트(또는 LRC 파일) 입력
2. **타이밍 에디터** — Whisper AI가 각 가사 줄에 타임스탬프 자동 매칭 → 사용자가 드래그/재생으로 조정
3. **테마 에디터** — Free Transform 편집기에서 모든 요소를 드래그/리사이즈 + 속성 패널에서 커스터마이징
4. **렌더 & 다운로드** — FFmpeg WASM으로 브라우저에서 MP4 렌더링 → 다운로드

## Output Spec

- **해상도**: 1920x1080 (16:9), YouTube 가로형
- **포맷**: MP4 (H.264)
- **프레임레이트**: 30fps

## Default Layout

Moonlight 스타일 — 어둡고 미니멀한 무드, 정적 앨범 커버.

```
┌─────────────────────── 1920 × 1080 ───────────────────────┐
│  ┌────────────┐           │                                │
│  │  Album     │           │     이전 가사 (흐림, 25%)      │
│  │  Cover     │           │                                │
│  │  (정적)    │           │  ▓▓▓▓ 현재 가사 (강조, 100%) ▓▓│
│  └────────────┘           │                                │
│   ARTIST NAME             │     다음 가사 (흐림, 20%)      │
│   Song Title              │     그 이후 가사 (12%)          │
│                           │                                │
│  ▐█▐█▐█▐█▐█▐█▐█▐█▐█▐█▐█▐█ Audio Visualizer (하단)       │
└───────────────────────────────────────────────────────────┘
```

- 왼쪽 1/3: 정적 앨범 커버 (장식 테두리) + 아티스트명 + 곡명
- 오른쪽 2/3: 현재 가사 줄만 반투명 배경으로 강조, 나머지 흐림
- 하단 전체: 은은한 오디오 스펙트럼 비주얼라이저

## Free Transform Editing System

핵심 편집 시스템. Canvas(고정 1920x1080) 안에서 모든 요소를 자유 배치.

### 드래그 앤 드롭
- 곡 제목, 아티스트명, 앨범 커버, 가사창, 비주얼라이저 등 모든 요소를 클릭해서 자유 이동
- **Pointer Events** 사용 (`onPointerDown` 등) — 마우스와 터치를 동시에 지원
- 모바일 터치 제스처 매끄러운 반응 필수 (앱 출시 고려)

### 리사이징
- 각 요소의 모서리를 잡고 크기 조절 (resize handles)
- react-rnd 또는 커스텀 Pointer Events 구현
- 모바일에서 리사이즈 핸들의 터치 영역을 더 넓게 설정 (최소 20px)

### 레이아웃 데이터화
- 현재 배치된 모든 요소의 좌표(x, y)와 크기(w, h)를 JSON 객체로 실시간 관리
- 이 JSON 데이터를 저장/불러오기 가능 → 나중에 사용자가 커스텀 레이아웃을 디폴트로 설정 가능
- Zustand에서 전역 상태로 관리

### 터치/모바일 고려사항
- `touch-action: none` CSS로 드래그 중 화면 스크롤/줌 방지
- 모바일 리사이즈 핸들 터치 영역 20px 이상
- Pointer Events로 마우스/터치/펜 통합 처리

## Element Customization

모든 요소는 드래그 이동, 크기 조절, 표시/숨기기 가능:

### 앨범 커버
- 정적 이미지 (LP 회전 없음)
- 테두리 스타일, 그림자 효과 조절
- 위치, 크기, 표시 여부

### 가사 영역
- 폰트, 크기, 색상, 강조 색상
- 현재 줄 배경 스타일 (반투명, 글로우 등)
- 위치, 크기, 표시 여부

### 곡 제목 / 아티스트명
- 폰트, 크기, 색상
- 위치, 크기, 표시 여부

### 오디오 비주얼라이저
- 스펙트럼 바 (기본), 파형, 원형 (옵션)
- 색상, 투명도
- 위치, 크기, 표시 여부

### 배경
- 색상, 그라데이션, 업로드된 이미지/영상

## Audio Visualizer

필수 기능. Web Audio API로 음원 주파수 분석 → Canvas로 실시간 렌더링:
- 스펙트럼 바 (기본) — 하단 배치, 음원 반응형
- 파형 (옵션)
- 원형 이펙트 (옵션)
- 모든 스타일 위치/크기/색상 커스터마이징 가능

## Canvas Architecture

반응형이 아닌 **고정 해상도 Canvas** 방식:
- 편집 캔버스는 항상 1920x1080 내부 좌표계 사용
- 브라우저 창 크기에 맞춰 Canvas를 CSS로 축소/확대 표시 (scale transform)
- 내부 좌표계는 항상 동일 → 렌더링 결과가 일관됨
- 앱 출시 시에도 동일한 레이아웃 보장

## Tech Stack

- **Frontend**: Next.js 16 + Tailwind CSS 4 + TypeScript
- **Audio Analysis**: Web Audio API (클라이언트)
- **Lyrics Timing**: Whisper API (초기 자동 매칭) → 사용자 수동 조정
- **Video Rendering**: FFmpeg WASM (브라우저에서 MP4 생성)
- **State Management**: Zustand
- **Drag/Resize**: react-rnd 또는 커스텀 Pointer Events
- **Auth/Storage**: Supabase (v2)

### Why FFmpeg WASM

v1에서 서버 렌더링 인프라 없이 브라우저에서 전부 처리:
- 서버 비용 없음
- 사용자 파일이 서버에 업로드되지 않음 (프라이버시)
- 배포가 정적 호스팅 수준으로 단순

## Architecture

```
frontend/
├── app/
│   ├── page.tsx              # 랜딩/대시보드
│   ├── project/new/page.tsx  # 업로드 화면
│   └── project/[id]/
│       ├── page.tsx           # 프로젝트 에디터 (탭 전환)
│       ├── timing/page.tsx    # 타이밍 에디터
│       ├── theme/page.tsx     # 테마 에디터 (Free Transform)
│       └── render/page.tsx    # 렌더 & 다운로드
├── components/
│   ├── CanvasEditor.tsx       # 1920x1080 Canvas 컨테이너 + scale
│   ├── DraggableElement.tsx   # Pointer Events 기반 드래그/리사이즈
│   ├── Visualizer.tsx         # 오디오 비주얼라이저
│   ├── LyricsDisplay.tsx      # 가사 렌더링 (현재 줄 강조)
│   ├── Timeline.tsx           # 오디오 파형 + 가사 타임라인
│   ├── PropertyPanel.tsx      # 선택 요소 속성 편집 패널
│   └── RenderProgress.tsx     # 렌더 진행률
├── lib/
│   ├── audio.ts               # Web Audio API 분석
│   ├── whisper.ts             # Whisper API 타이밍 매칭
│   ├── renderer.ts            # FFmpeg WASM 렌더링 파이프라인
│   └── types.ts               # 공유 타입
└── stores/
    └── project.ts             # Zustand: 프로젝트 상태 + 레이아웃 JSON
```

## Data Model

```typescript
interface Project {
  id: string
  audioFile: File
  lyrics: LyricLine[]
  theme: Theme
}

interface LyricLine {
  id: string
  text: string
  startTime: number  // seconds
  endTime: number    // seconds
}

interface ElementBounds {
  x: number; y: number; width: number; height: number
}

interface Theme {
  background: { type: 'color' | 'gradient' | 'image' | 'video'; value: string }
  lyrics: {
    bounds: ElementBounds
    font: string; size: number; color: string; highlightColor: string
    highlightStyle: 'glow' | 'background' | 'underline'
    visible: boolean
  }
  albumCover: {
    bounds: ElementBounds
    borderStyle: string; shadowSize: number; shadowColor: string
    visible: boolean
  }
  title: {
    bounds: ElementBounds
    font: string; size: number; color: string
    visible: boolean
  }
  artist: {
    bounds: ElementBounds
    font: string; size: number; color: string
    visible: boolean
  }
  visualizer: {
    bounds: ElementBounds
    style: 'bars' | 'wave' | 'circular'
    color: string; opacity: number
    visible: boolean
  }
}
```

## Phasing

**v1 (지금)**: 업로드 → 타이밍 에디터 → Free Transform 테마 에디터 → FFmpeg WASM 렌더링 → 다운로드. 인증 없음, 로컬 상태.

**v2**: Supabase 인증, 클라우드 저장, 프로젝트 관리

**v3**: 서버사이드 렌더링 옵션, 공유 기능, 앱 래핑
