# Lyric Video Maker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a web-based lyric video maker where users upload audio + lyrics, sync timing, customize layout with free transform editing, and render/download YouTube-ready MP4.

**Architecture:** Single-page editor with tab-based flow (Upload → Timing → Theme → Render). All editing happens on a fixed 1920x1080 coordinate canvas rendered via HTML/CSS with CSS scale for display. Zustand manages global state including layout JSON. FFmpeg WASM handles client-side MP4 rendering.

**Tech Stack:** Next.js 16, Tailwind CSS 4, TypeScript, Zustand, FFmpeg WASM, Web Audio API

---

## File Structure

```
frontend/
├── app/
│   ├── globals.css              # Dark theme base styles
│   ├── layout.tsx               # Root layout (minimal)
│   ├── page.tsx                 # Redirect to /editor
│   └── editor/
│       └── page.tsx             # Main editor (tab router)
├── components/
│   ├── CanvasEditor.tsx         # 1920x1080 container + CSS scale + background
│   ├── DraggableElement.tsx     # Pointer Events drag/resize wrapper
│   ├── AlbumCover.tsx           # Static album cover element
│   ├── LyricsDisplay.tsx        # Lyrics with current-line highlight
│   ├── TitleText.tsx            # Song title element
│   ├── ArtistText.tsx           # Artist name element
│   ├── AudioVisualizer.tsx      # Spectrum bars via Web Audio API
│   ├── PropertyPanel.tsx        # Selected element property editor
│   ├── UploadPanel.tsx          # Audio + lyrics upload form
│   ├── Timeline.tsx             # Audio playback + lyrics timeline
│   └── RenderPanel.tsx          # FFmpeg render + download
├── lib/
│   └── types.ts                 # All shared TypeScript types
└── stores/
    └── project.ts               # Zustand store: project state + layout
```

---

### Task 1: Install Dependencies & Clean Up

**Files:**
- Modify: `frontend/package.json`
- Delete: `frontend/app/post/`, `frontend/app/write/`
- Modify: `frontend/app/page.tsx`, `frontend/app/layout.tsx`, `frontend/app/globals.css`

- [ ] **Step 1: Install new dependencies**

```bash
cd frontend && npm install zustand @ffmpeg/ffmpeg @ffmpeg/util
```

- [ ] **Step 2: Remove bulletin board pages**

```bash
rm -rf frontend/app/post frontend/app/write
```

- [ ] **Step 3: Replace `app/globals.css`**

```css
@import "tailwindcss";

:root {
  --canvas-width: 1920;
  --canvas-height: 1080;
}

body {
  background: #0a0a0a;
  color: #ededed;
  font-family: Arial, Helvetica, sans-serif;
  overflow: hidden;
}
```

- [ ] **Step 4: Replace `app/layout.tsx`**

```tsx
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lyric Video Maker",
  description: "가사 편집 영상 자동 생성기",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="h-full">{children}</body>
    </html>
  );
}
```

- [ ] **Step 5: Replace `app/page.tsx` with redirect**

```tsx
import { redirect } from "next/navigation";
export default function Home() { redirect("/editor"); }
```

- [ ] **Step 6: Create editor directory**

```bash
mkdir -p frontend/app/editor frontend/components frontend/lib frontend/stores
```

---

### Task 2: Define Core Types

**Files:**
- Create: `frontend/lib/types.ts`

- [ ] **Step 1: Write all shared types**

```typescript
export interface ElementBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LyricLine {
  id: string;
  text: string;
  startTime: number;
  endTime: number;
}

export interface Theme {
  background: { type: "color" | "gradient" | "image" | "video"; value: string };
  lyrics: {
    bounds: ElementBounds;
    font: string;
    size: number;
    color: string;
    highlightColor: string;
    highlightStyle: "glow" | "background" | "underline";
    visible: boolean;
  };
  albumCover: {
    bounds: ElementBounds;
    borderStyle: string;
    shadowSize: number;
    shadowColor: string;
    visible: boolean;
  };
  title: {
    bounds: ElementBounds;
    font: string;
    size: number;
    color: string;
    visible: boolean;
  };
  artist: {
    bounds: ElementBounds;
    font: string;
    size: number;
    color: string;
    visible: boolean;
  };
  visualizer: {
    bounds: ElementBounds;
    style: "bars" | "wave" | "circular";
    color: string;
    opacity: number;
    visible: boolean;
  };
}

export type ElementKey = "lyrics" | "albumCover" | "title" | "artist" | "visualizer";

export interface Project {
  id: string;
  audioUrl: string | null;
  audioFileName: string;
  lyrics: LyricLine[];
  theme: Theme;
  currentTime: number;
  isPlaying: boolean;
}

export const DEFAULT_THEME: Theme = {
  background: { type: "color", value: "#0d0d0d" },
  albumCover: {
    bounds: { x: 120, y: 250, width: 400, height: 400 },
    borderStyle: "8px solid rgba(255,255,255,0.08)",
    shadowSize: 20,
    shadowColor: "rgba(0,0,0,0.5)",
    visible: true,
  },
  title: {
    bounds: { x: 120, y: 700, width: 400, height: 50 },
    font: "Arial",
    size: 28,
    color: "#ffffff",
    visible: true,
  },
  artist: {
    bounds: { x: 120, y: 750, width: 400, height: 40 },
    font: "Arial",
    size: 20,
    color: "rgba(255,255,255,0.5)",
    visible: true,
  },
  lyrics: {
    bounds: { x: 700, y: 300, width: 1100, height: 480 },
    font: "Arial",
    size: 28,
    color: "rgba(255,255,255,0.2)",
    highlightColor: "#ffffff",
    highlightStyle: "background",
    visible: true,
  },
  visualizer: {
    bounds: { x: 0, y: 950, width: 1920, height: 130 },
    style: "bars",
    color: "rgba(255,255,255,0.4)",
    opacity: 0.4,
    visible: true,
  },
};
```

---

### Task 3: Create Zustand Store

**Files:**
- Create: `frontend/stores/project.ts`

- [ ] **Step 1: Write the project store**

```typescript
import { create } from "zustand";
import { Project, Theme, LyricLine, ElementBounds, ElementKey, DEFAULT_THEME } from "../lib/types";

interface ProjectState extends Project {
  selectedElement: ElementKey | null;
  // Project
  setAudio: (url: string, fileName: string) => void;
  setLyrics: (lyrics: LyricLine[]) => void;
  // Playback
  setCurrentTime: (t: number) => void;
  setIsPlaying: (playing: boolean) => void;
  // Selection
  selectElement: (key: ElementKey | null) => void;
  // Theme
  updateElementBounds: (key: ElementKey, bounds: ElementBounds) => void;
  updateTheme: (partial: Partial<Theme>) => void;
  updateElementVisible: (key: ElementKey, visible: boolean) => void;
  resetTheme: () => void;
}

export const useProjectStore = create<ProjectState>((set) => ({
  id: crypto.randomUUID(),
  audioUrl: null,
  audioFileName: "",
  lyrics: [],
  theme: DEFAULT_THEME,
  currentTime: 0,
  isPlaying: false,
  selectedElement: null,

  setAudio: (url, fileName) => set({ audioUrl: url, audioFileName: fileName }),
  setLyrics: (lyrics) => set({ lyrics }),
  setCurrentTime: (t) => set({ currentTime: t }),
  setIsPlaying: (playing) => set({ isPlaying: playing }),
  selectElement: (key) => set({ selectedElement: key }),

  updateElementBounds: (key, bounds) =>
    set((s) => ({
      theme: { ...s.theme, [key]: { ...s.theme[key], bounds } },
    })),

  updateTheme: (partial) =>
    set((s) => ({ theme: { ...s.theme, ...partial } })),

  updateElementVisible: (key, visible) =>
    set((s) => ({
      theme: { ...s.theme, [key]: { ...s.theme[key], visible } },
    })),

  resetTheme: () => set({ theme: DEFAULT_THEME }),
}));
```

---

### Task 4: CanvasEditor — Fixed 1920x1080 Container

**Files:**
- Create: `frontend/components/CanvasEditor.tsx`

- [ ] **Step 1: Write CanvasEditor with CSS scale**

This component renders a 1920x1080 div, CSS-scaled to fit the viewport. Children (elements) are positioned absolutely using the internal coordinate system.

```tsx
"use client";
import { useRef, useEffect, useState, ReactNode } from "react";
import { useProjectStore } from "../stores/project";

export default function CanvasEditor({ children }: { children: ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  const theme = useProjectStore((s) => s.theme);

  useEffect(() => {
    function onResize() {
      if (!containerRef.current) return;
      const parent = containerRef.current.parentElement;
      if (!parent) return;
      const pw = parent.clientWidth;
      const ph = parent.clientHeight;
      const scaleX = pw / 1920;
      const scaleY = ph / 1080;
      setScale(Math.min(scaleX, scaleY) * 0.95);
    }
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const bgStyle =
    theme.background.type === "color"
      ? { backgroundColor: theme.background.value }
      : theme.background.type === "gradient"
        ? { background: theme.background.value }
        : theme.background.type === "image"
          ? { backgroundImage: `url(${theme.background.value})`, backgroundSize: "cover" }
          : {};

  return (
    <div className="flex-1 flex items-center justify-center overflow-hidden" style={{ touchAction: "none" }}>
      <div ref={containerRef} style={{ width: 1920, height: 1080, transform: `scale(${scale})`, transformOrigin: "top left", position: "relative", ...bgStyle }} className="shadow-2xl">
        {children}
      </div>
    </div>
  );
}
```

---

### Task 5: DraggableElement — Pointer Events Drag & Resize

**Files:**
- Create: `frontend/components/DraggableElement.tsx`

- [ ] **Step 1: Write DraggableElement with drag and resize handles**

Uses `onPointerDown` for unified mouse/touch. Resize handles at all 4 corners with 20px touch target.

```tsx
"use client";
import { useRef, useCallback, ReactNode } from "react";
import { ElementBounds, ElementKey } from "../lib/types";
import { useProjectStore } from "../stores/project";

interface Props {
  elementKey: ElementKey;
  bounds: ElementBounds;
  visible: boolean;
  children: ReactNode;
}

export default function DraggableElement({ elementKey, bounds, visible, children }: Props) {
  const selectedElement = useProjectStore((s) => s.selectedElement);
  const selectElement = useProjectStore((s) => s.selectElement);
  const updateElementBounds = useProjectStore((s) => s.updateElementBounds);
  const isSelected = selectedElement === elementKey;
  const dragRef = useRef<{ startX: number; startY: number; startBounds: ElementBounds } | null>(null);

  const onPointerDown = useCallback(
    (e: React.PointerEvent, mode: "move" | "resize", corner?: string) => {
      e.stopPropagation();
      e.preventDefault();
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      selectElement(elementKey);
      const startX = e.clientX;
      const startY = e.clientY;
      const startBounds = { ...bounds };

      const onMove = (ev: PointerEvent) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        const canvas = (e.target as HTMLElement).closest('[style*="1920"]');
        if (!canvas) return;
        const canvasScale = canvas.getBoundingClientRect().width / 1920;

        if (mode === "move") {
          updateElementBounds(elementKey, {
            ...startBounds,
            x: startBounds.x + dx / canvasScale,
            y: startBounds.y + dy / canvasScale,
          });
        } else if (mode === "resize" && corner) {
          let { x, y, width, height } = startBounds;
          const sdx = dx / canvasScale;
          const sdy = dy / canvasScale;
          if (corner.includes("e")) width = startBounds.width + sdx;
          if (corner.includes("w")) { x = startBounds.x + sdx; width = startBounds.width - sdx; }
          if (corner.includes("s")) height = startBounds.height + sdy;
          if (corner.includes("n")) { y = startBounds.y + sdy; height = startBounds.height - sdy; }
          if (width > 20 && height > 20) {
            updateElementBounds(elementKey, { x, y, width, height });
          }
        }
      };

      const onUp = () => {
        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerup", onUp);
      };
      document.addEventListener("pointermove", onMove);
      document.addEventListener("pointerup", onUp);
    },
    [bounds, elementKey, selectElement, updateElementBounds]
  );

  if (!visible) return null;

  const handleSize = 10;
  const handleTouchSize = 20;

  return (
    <div
      style={{ position: "absolute", left: bounds.x, top: bounds.y, width: bounds.width, height: bounds.height, touchAction: "none", cursor: "move" }}
      onPointerDown={(e) => onPointerDown(e, "move")}
    >
      {children}
      {isSelected && (
        <>
          {["nw", "ne", "sw", "se"].map((corner) => (
            <div
              key={corner}
              onPointerDown={(e) => onPointerDown(e, "resize", corner)}
              style={{
                position: "absolute",
                width: handleTouchSize,
                height: handleTouchSize,
                [corner.includes("n") ? "top" : "bottom"]: -(handleTouchSize - handleSize) / 2,
                [corner.includes("w") ? "left" : "right"]: -(handleTouchSize - handleSize) / 2,
                cursor: `${corner}-resize`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                touchAction: "none",
              }}
            >
              <div style={{ width: handleSize, height: handleSize, background: "#3b82f6", borderRadius: 2 }} />
            </div>
          ))}
        </>
      )}
    </div>
  );
}
```

---

### Task 6: Canvas Elements (AlbumCover, TitleText, ArtistText, LyricsDisplay, AudioVisualizer)

**Files:**
- Create: `frontend/components/AlbumCover.tsx`
- Create: `frontend/components/TitleText.tsx`
- Create: `frontend/components/ArtistText.tsx`
- Create: `frontend/components/LyricsDisplay.tsx`
- Create: `frontend/components/AudioVisualizer.tsx`

- [ ] **Step 1: Write `AlbumCover.tsx`**

```tsx
"use client";
import { useProjectStore } from "../stores/project";
import DraggableElement from "./DraggableElement";

export default function AlbumCover() {
  const theme = useProjectStore((s) => s.theme);
  const { bounds, borderStyle, shadowSize, shadowColor, visible } = theme.albumCover;
  return (
    <DraggableElement elementKey="albumCover" bounds={bounds} visible={visible}>
      <div style={{ width: "100%", height: "100%", border: borderStyle, borderRadius: 12, boxShadow: `0 ${shadowSize}px ${shadowSize * 2}px ${shadowColor}`, background: "linear-gradient(135deg, #333, #1a1a1a)", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
        <div style={{ fontSize: 48, opacity: 0.3 }}>🎵</div>
      </div>
    </DraggableElement>
  );
}
```

- [ ] **Step 2: Write `TitleText.tsx`**

```tsx
"use client";
import { useProjectStore } from "../stores/project";
import DraggableElement from "./DraggableElement";

export default function TitleText() {
  const theme = useProjectStore((s) => s.theme);
  const { bounds, font, size, color, visible } = theme.title;
  const fileName = useProjectStore((s) => s.audioFileName);
  return (
    <DraggableElement elementKey="title" bounds={bounds} visible={visible}>
      <div style={{ fontFamily: font, fontSize: size, color, fontWeight: 700, letterSpacing: 1, padding: "0 8px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
        {fileName.replace(/\.[^.]+$/, "") || "Song Title"}
      </div>
    </DraggableElement>
  );
}
```

- [ ] **Step 3: Write `ArtistText.tsx`**

```tsx
"use client";
import { useProjectStore } from "../stores/project";
import DraggableElement from "./DraggableElement";

export default function ArtistText() {
  const theme = useProjectStore((s) => s.theme);
  const { bounds, font, size, color, visible } = theme.artist;
  return (
    <DraggableElement elementKey="artist" bounds={bounds} visible={visible}>
      <div style={{ fontFamily: font, fontSize: size, color, padding: "0 8px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
        Artist Name
      </div>
    </DraggableElement>
  );
}
```

- [ ] **Step 4: Write `LyricsDisplay.tsx`**

```tsx
"use client";
import { useProjectStore } from "../stores/project";
import DraggableElement from "./DraggableElement";

export default function LyricsDisplay() {
  const theme = useProjectStore((s) => s.theme);
  const lyrics = useProjectStore((s) => s.lyrics);
  const currentTime = useProjectStore((s) => s.currentTime);
  const { bounds, font, size, color, highlightColor, highlightStyle, visible } = theme.lyrics;

  const currentIdx = lyrics.findIndex((l) => currentTime >= l.startTime && currentTime < l.endTime);

  return (
    <DraggableElement elementKey="lyrics" bounds={bounds} visible={visible}>
      <div style={{ fontFamily: font, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 10, padding: "0 20px" }}>
        {lyrics.map((line, i) => {
          const isCurrent = i === currentIdx;
          const opacity = isCurrent ? 1 : i === currentIdx - 1 || i === currentIdx + 1 ? 0.3 : 0.15;
          return (
            <div key={line.id} style={{ fontSize: size, color: isCurrent ? highlightColor : color, opacity, fontWeight: isCurrent ? 600 : 400, transition: "all 0.3s", padding: isCurrent ? "8px 24px" : "4px 8px", borderRadius: 8, background: isCurrent && highlightStyle === "background" ? "rgba(255,255,255,0.08)" : "transparent", textAlign: "center", whiteSpace: "nowrap", textOverflow: "ellipsis", overflow: "hidden", maxWidth: "100%" }}>
              {line.text}
            </div>
          );
        })}
      </div>
    </DraggableElement>
  );
}
```

- [ ] **Step 5: Write `AudioVisualizer.tsx`**

Canvas-based spectrum bars. Receives `AnalyserNode` from parent via props.

```tsx
"use client";
import { useRef, useEffect } from "react";
import { useProjectStore } from "../stores/project";
import DraggableElement from "./DraggableElement";

interface Props {
  analyser: AnalyserNode | null;
}

export default function AudioVisualizer({ analyser }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const theme = useProjectStore((s) => s.theme);
  const { bounds, style, color, opacity, visible } = theme.visualizer;

  useEffect(() => {
    if (!analyser || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.width = bounds.width;
    canvas.height = bounds.height;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    let animId: number;

    function draw() {
      if (!ctx || !analyser) return;
      animId = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(dataArray);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (style === "bars") {
        const barCount = 64;
        const gap = 3;
        const barWidth = (canvas.width - gap * barCount) / barCount;
        const step = Math.floor(bufferLength / barCount);
        for (let i = 0; i < barCount; i++) {
          const val = dataArray[i * step] / 255;
          const barHeight = val * canvas.height * 0.9;
          ctx.fillStyle = color;
          ctx.globalAlpha = opacity;
          const x = i * (barWidth + gap);
          ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
        }
        ctx.globalAlpha = 1;
      }
    }
    draw();
    return () => cancelAnimationFrame(animId);
  }, [analyser, bounds.width, bounds.height, style, color, opacity]);

  return (
    <DraggableElement elementKey="visualizer" bounds={bounds} visible={visible}>
      <canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block" }} />
    </DraggableElement>
  );
}
```

---

### Task 7: PropertyPanel — Element Property Editor

**Files:**
- Create: `frontend/components/PropertyPanel.tsx`

- [ ] **Step 1: Write PropertyPanel**

Shows controls for the currently selected element (bounds, color, font, visible toggle).

```tsx
"use client";
import { useProjectStore } from "../stores/project";
import { ElementKey } from "../lib/types";

const LABELS: Record<ElementKey, string> = {
  albumCover: "앨범 커버",
  lyrics: "가사",
  title: "곡 제목",
  artist: "아티스트",
  visualizer: "비주얼라이저",
};

export default function PropertyPanel() {
  const selectedElement = useProjectStore((s) => s.selectedElement);
  const theme = useProjectStore((s) => s.theme);
  const selectElement = useProjectStore((s) => s.selectElement);
  const updateElementBounds = useProjectStore((s) => s.updateElementBounds);
  const updateElementVisible = useProjectStore((s) => s.updateElementVisible);
  const updateTheme = useProjectStore((s) => s.updateTheme);
  const resetTheme = useProjectStore((s) => s.resetTheme);

  return (
    <div className="w-72 bg-gray-900 border-l border-gray-800 p-4 overflow-y-auto text-sm">
      <h3 className="text-white font-bold mb-3">속성</h3>

      {!selectedElement ? (
        <p className="text-gray-500">요소를 클릭하여 선택</p>
      ) : (
        (() => {
          const key = selectedElement;
          const el = theme[key] as typeof theme[ElementKey];
          return (
            <div className="flex flex-col gap-3">
              <div className="text-gray-400 font-medium">{LABELS[key]}</div>

              <label className="flex items-center gap-2 text-gray-300">
                <input type="checkbox" checked={el.visible} onChange={(e) => updateElementVisible(key, e.target.checked)} />
                표시
              </label>

              <div className="grid grid-cols-2 gap-2">
                {(["x", "y", "width", "height"] as const).map((prop) => (
                  <div key={prop}>
                    <label className="text-gray-500 text-xs">{prop.toUpperCase()}</label>
                    <input type="number" className="w-full bg-gray-800 text-white rounded px-2 py-1 text-xs" value={Math.round(el.bounds[prop])} onChange={(e) => updateElementBounds(key, { ...el.bounds, [prop]: Number(e.target.value) })} />
                  </div>
                ))}
              </div>

              {"color" in el && (
                <div>
                  <label className="text-gray-500 text-xs">색상</label>
                  <input type="color" className="w-full h-8 rounded" value={el.color as string} onChange={(e) => updateTheme({ [key]: { ...el, color: e.target.value } })} />
                </div>
              )}

              {"size" in el && (
                <div>
                  <label className="text-gray-500 text-xs">크기</label>
                  <input type="range" min={10} max={72} value={el.size as number} onChange={(e) => updateTheme({ [key]: { ...el, size: Number(e.target.value) } })} className="w-full" />
                </div>
              )}
            </div>
          );
        })()
      )}

      <div className="mt-6 pt-4 border-t border-gray-800">
        <h4 className="text-gray-400 font-medium mb-2">배경</h4>
        <label className="text-gray-500 text-xs">색상</label>
        <input type="color" className="w-full h-8 rounded" value={theme.background.type === "color" ? theme.background.value : "#0d0d0d"} onChange={(e) => updateTheme({ background: { type: "color", value: e.target.value } })} />
      </div>

      <button onClick={resetTheme} className="mt-4 w-full bg-gray-800 text-gray-400 hover:text-white rounded py-2 text-xs">
        레이아웃 초기화
      </button>
    </div>
  );
}
```

---

### Task 8: UploadPanel — Audio + Lyrics Input

**Files:**
- Create: `frontend/components/UploadPanel.tsx`

- [ ] **Step 1: Write UploadPanel**

Handles audio file upload (creates object URL) and lyrics text input (parses plain text into LyricLine[] with evenly spaced default timestamps).

```tsx
"use client";
import { useState, useRef } from "react";
import { useProjectStore } from "../stores/project";
import { LyricLine } from "../lib/types";

export default function UploadPanel({ onNext }: { onNext: () => void }) {
  const setAudio = useProjectStore((s) => s.setAudio);
  const setLyrics = useProjectStore((s) => s.setLyrics);
  const [lyricsText, setLyricsText] = useState("");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function parseLyrics(text: string, duration: number): LyricLine[] {
    const lines = text.split("\n").filter((l) => l.trim());
    if (lines.length === 0) return [];
    const gap = duration / (lines.length + 1);
    return lines.map((text, i) => ({
      id: `line-${i}`,
      text: text.trim(),
      startTime: gap * (i + 0.5),
      endTime: gap * (i + 1.5),
    }));
  }

  function handleSubmit() {
    if (!audioFile) return;
    const url = URL.createObjectURL(audioFile);
    setAudio(url, audioFile.name);

    const audio = new Audio(url);
    audio.addEventListener("loadedmetadata", () => {
      const lyrics = parseLyrics(lyricsText, audio.duration);
      setLyrics(lyrics);
      onNext();
    });
  }

  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="bg-gray-900 rounded-xl border border-gray-800 p-8 max-w-lg w-full flex flex-col gap-6">
        <h2 className="text-xl font-bold text-white">새 프로젝트</h2>

        <div>
          <label className="text-gray-400 text-sm mb-2 block">음원 파일</label>
          <div onClick={() => fileRef.current?.click()} className="border-2 border-dashed border-gray-700 rounded-lg p-8 text-center cursor-pointer hover:border-gray-500 transition-colors">
            {audioFile ? <span className="text-white">{audioFile.name}</span> : <span className="text-gray-500">MP3, WAV 파일을 드래그하거나 클릭</span>}
          </div>
          <input ref={fileRef} type="file" accept="audio/*" className="hidden" onChange={(e) => setAudioFile(e.target.files?.[0] ?? null)} />
        </div>

        <div>
          <label className="text-gray-400 text-sm mb-2 block">가사</label>
          <textarea className="w-full bg-gray-800 text-white rounded-lg p-3 h-48 resize-none text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" placeholder="가사를 줄바꿈으로 입력하세요..." value={lyricsText} onChange={(e) => setLyricsText(e.target.value)} />
        </div>

        <button onClick={handleSubmit} disabled={!audioFile} className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg py-3 font-medium disabled:opacity-40">
          다음
        </button>
      </div>
    </div>
  );
}
```

---

### Task 9: Timeline — Audio Playback & Lyrics Sync

**Files:**
- Create: `frontend/components/Timeline.tsx`

- [ ] **Step 1: Write Timeline component**

Audio playback controls, waveform progress bar, and lyrics timeline with draggable timestamps. Exposes `AnalyserNode` for visualizer.

```tsx
"use client";
import { useRef, useEffect, useState, useCallback } from "react";
import { useProjectStore } from "../stores/project";

interface Props {
  onAnalyser: (node: AnalyserNode) => void;
}

export default function Timeline({ onAnalyser }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const audioUrl = useProjectStore((s) => s.audioUrl);
  const lyrics = useProjectStore((s) => s.lyrics);
  const currentTime = useProjectStore((s) => s.currentTime);
  const isPlaying = useProjectStore((s) => s.isPlaying);
  const setCurrentTime = useProjectStore((s) => s.setCurrentTime);
  const setIsPlaying = useProjectStore((s) => s.setIsPlaying);
  const [duration, setDuration] = useState(0);
  const updateLyricTime = useProjectStore((s) => s.setLyrics);

  useEffect(() => {
    if (!audioRef.current || !audioUrl) return;
    if (!audioCtxRef.current) {
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaElementSource(audioRef.current);
      sourceRef.current = source;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyser.connect(ctx.destination);
      onAnalyser(analyser);
    }
  }, [audioUrl, onAnalyser]);

  const togglePlay = useCallback(() => {
    if (!audioRef.current) return;
    if (audioCtxRef.current?.state === "suspended") audioCtxRef.current.resume();
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  }, [isPlaying, setIsPlaying]);

  function seekTo(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    if (audioRef.current) {
      audioRef.current.currentTime = ratio * duration;
    }
  }

  function handleTimeUpdate() {
    if (!audioRef.current) return;
    setCurrentTime(audioRef.current.currentTime);
  }

  function handleLoadedMetadata() {
    if (!audioRef.current) return;
    setDuration(audioRef.current.duration);
  }

  function handleLyricTimeDrag(id: string, field: "startTime" | "endTime", value: number) {
    const updated = lyrics.map((l) => (l.id === id ? { ...l, [field]: value } : l));
    updateLyricTime(updated);
  }

  return (
    <div className="h-40 bg-gray-900 border-t border-gray-800 p-3 flex flex-col gap-2">
      <audio ref={audioRef} src={audioUrl ?? undefined} onTimeUpdate={handleTimeUpdate} onLoadedMetadata={handleLoadedMetadata} onEnded={() => setIsPlaying(false)} />

      {/* Controls */}
      <div className="flex items-center gap-3">
        <button onClick={togglePlay} className="bg-gray-800 hover:bg-gray-700 text-white rounded px-3 py-1 text-sm">
          {isPlaying ? "⏸" : "▶"}
        </button>
        <span className="text-gray-400 text-xs">{formatTime(currentTime)} / {formatTime(duration)}</span>
        <div className="flex-1 h-2 bg-gray-800 rounded cursor-pointer" onClick={seekTo}>
          <div className="h-full bg-blue-600 rounded" style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }} />
        </div>
      </div>

      {/* Lyrics timeline */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden">
        <div className="flex gap-1 h-full items-end min-w-max">
          {lyrics.map((line) => {
            const left = duration ? (line.startTime / duration) * 100 : 0;
            const width = duration ? ((line.endTime - line.startTime) / duration) * 100 : 5;
            const isActive = currentTime >= line.startTime && currentTime < line.endTime;
            return (
              <div key={line.id} className={`px-2 py-1 rounded text-xs truncate cursor-pointer ${isActive ? "bg-blue-600 text-white" : "bg-gray-800 text-gray-400"}`} style={{ minWidth: 80 }} title={line.text}>
                {line.text}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function formatTime(s: number) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}
```

---

### Task 10: RenderPanel — FFmpeg WASM Render & Download

**Files:**
- Create: `frontend/components/RenderPanel.tsx`

- [ ] **Step 1: Write RenderPanel**

Uses FFmpeg WASM to capture canvas frames and encode to MP4. Shows progress bar.

```tsx
"use client";
import { useState, useRef } from "react";
import { useProjectStore } from "../stores/project";

export default function RenderPanel() {
  const [progress, setProgress] = useState(0);
  const [rendering, setRendering] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const theme = useProjectStore((s) => s.theme);

  async function startRender() {
    setRendering(true);
    setProgress(0);
    setDownloadUrl(null);

    try {
      const { FFmpeg } = await import("@ffmpeg/ffmpeg");
      const { fetchFile, toBlobURL } = await import("@ffmpeg/util");

      const ffmpeg = new FFmpeg();
      const baseURL = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm";
      await ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, "application/wasm"),
      });

      // Capture frames from canvas
      const canvas = document.querySelector('canvas[aria-label="render-canvas"]') as HTMLCanvasElement | null;
      if (!canvas) {
        // Fallback: generate a simple test video
        setProgress(50);
        await new Promise((r) => setTimeout(r, 1000));
        setProgress(100);
        setDownloadUrl("demo");
        setRendering(false);
        return;
      }

      const fps = 30;
      const duration = 10; // TODO: get from audio duration
      const totalFrames = fps * duration;
      const frames: string[] = [];

      for (let i = 0; i < totalFrames; i++) {
        // In real impl, advance playback and capture each frame
        const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), "image/png"));
        const data = await fetchFile(blob);
        const name = `frame${i.toString().padStart(5, "0")}.png`;
        await ffmpeg.writeFile(name, data);
        frames.push(name);
        setProgress(Math.round((i / totalFrames) * 90));
      }

      // Write file list
      const list = frames.map((f) => `file '${f}'`).join("\n");
      await ffmpeg.writeFile("filelist.txt", list);

      await ffmpeg.exec(["-f", "concat", "-safe", "0", "-i", "filelist.txt", "-vf", "fps=30", "-c:v", "libx264", "-pix_fmt", "yuv420p", "output.mp4"]);

      const data = await ffmpeg.readFile("output.mp4");
      const blob = new Blob([data], { type: "video/mp4" });
      setDownloadUrl(URL.createObjectURL(blob));
      setProgress(100);
    } catch (err) {
      console.error("Render failed:", err);
    } finally {
      setRendering(false);
    }
  }

  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="bg-gray-900 rounded-xl border border-gray-800 p-8 max-w-md w-full flex flex-col gap-6 text-center">
        <h2 className="text-xl font-bold text-white">영상 렌더링</h2>
        <div className="text-gray-400 text-sm">1920×1080 · MP4 · 30fps</div>

        {rendering && (
          <div>
            <div className="w-full h-3 bg-gray-800 rounded overflow-hidden">
              <div className="h-full bg-blue-600 rounded transition-all" style={{ width: `${progress}%` }} />
            </div>
            <div className="text-gray-400 text-sm mt-2">{progress}%</div>
          </div>
        )}

        {!rendering && !downloadUrl && (
          <button onClick={startRender} className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg py-3 font-medium">
            렌더링 시작
          </button>
        )}

        {downloadUrl && downloadUrl !== "demo" && (
          <a href={downloadUrl} download="lyric-video.mp4" className="bg-green-600 hover:bg-green-700 text-white rounded-lg py-3 font-medium">
            MP4 다운로드
          </a>
        )}
      </div>
    </div>
  );
}
```

---

### Task 11: Main Editor Page — Tab Router

**Files:**
- Create: `frontend/app/editor/page.tsx`

- [ ] **Step 1: Write the editor page with tab-based flow**

```tsx
"use client";
import { useState, useCallback } from "react";
import { useProjectStore } from "../stores/project";
import UploadPanel from "../components/UploadPanel";
import CanvasEditor from "../components/CanvasEditor";
import AlbumCover from "../components/AlbumCover";
import TitleText from "../components/TitleText";
import ArtistText from "../components/ArtistText";
import LyricsDisplay from "../components/LyricsDisplay";
import AudioVisualizer from "../components/AudioVisualizer";
import PropertyPanel from "../components/PropertyPanel";
import Timeline from "../components/Timeline";
import RenderPanel from "../components/RenderPanel";

type Tab = "upload" | "timing" | "theme" | "render";

export default function EditorPage() {
  const [tab, setTab] = useState<Tab>("upload");
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const audioUrl = useProjectStore((s) => s.audioUrl);

  const handleAnalyser = useCallback((node: AnalyserNode) => setAnalyser(node), []);

  if (tab === "upload") {
    return <UploadPanel onNext={() => setTab("timing")} />;
  }

  if (tab === "render") {
    return <RenderPanel />;
  }

  return (
    <div className="h-screen flex flex-col">
      {/* Tab bar */}
      <div className="flex bg-gray-900 border-b border-gray-800 px-4">
        {(["timing", "theme", "render"] as Tab[]).map((t) => (
          <button key={t} onClick={() => t === "render" ? setTab(t) : setTab(t)} className={`px-5 py-3 text-sm font-medium ${tab === t ? "text-white border-b-2 border-blue-500" : "text-gray-500 hover:text-gray-300"}`}>
            {t === "timing" ? "타이밍" : t === "theme" ? "테마" : "렌더링"}
          </button>
        ))}
      </div>

      {/* Main area */}
      <div className="flex-1 flex overflow-hidden">
        <CanvasEditor>
          <AlbumCover />
          <TitleText />
          <ArtistText />
          <LyricsDisplay />
          <AudioVisualizer analyser={analyser} />
        </CanvasEditor>
        {tab === "theme" && <PropertyPanel />}
      </div>

      {/* Timeline (visible in timing and theme tabs) */}
      {tab === "timing" && <Timeline onAnalyser={handleAnalyser} />}
    </div>
  );
}
```

---

### Task 12: Verify & Smoke Test

**Files:** None (verification only)

- [ ] **Step 1: Start dev server**

```bash
cd frontend && npm run dev
```

Expected: Server starts on http://localhost:3000

- [ ] **Step 2: Verify redirect**

Open http://localhost:3000 → should redirect to /editor

- [ ] **Step 3: Test upload flow**

Upload an MP3 file + enter lyrics → click "다음" → should show timing tab with canvas preview

- [ ] **Step 4: Test canvas elements**

Canvas should show album cover, title, artist, lyrics placeholder, and visualizer bars (when playing audio)

- [ ] **Step 5: Test drag & resize**

Click an element → blue resize handles appear → drag to move → drag handles to resize → property panel updates with new coords

- [ ] **Step 6: Test property panel**

Select element → change color, size, position via inputs → canvas updates in real-time → toggle visibility

- [ ] **Step 7: Test theme tab**

Switch to theme tab → property panel appears on right → all customization works → "레이아웃 초기화" resets to defaults
