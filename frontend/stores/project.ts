import { create } from "zustand";
import { Project, Theme, LyricLine, ElementBounds, ElementKey, DEFAULT_THEME } from "../lib/types";

interface ProjectState extends Project {
  selectedElement: ElementKey | null;
  canvasScale: number;
  setAudio: (url: string, fileName: string) => void;
  setLyrics: (lyrics: LyricLine[]) => void;
  setCurrentTime: (t: number) => void;
  setIsPlaying: (playing: boolean) => void;
  selectElement: (key: ElementKey | null) => void;
  setCanvasScale: (scale: number) => void;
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
  canvasScale: 0.5,

  setAudio: (url, fileName) => set({ audioUrl: url, audioFileName: fileName }),
  setLyrics: (lyrics) => set({ lyrics }),
  setCurrentTime: (t) => set({ currentTime: t }),
  setIsPlaying: (playing) => set({ isPlaying: playing }),
  selectElement: (key) => set({ selectedElement: key }),
  setCanvasScale: (scale) => set({ canvasScale: scale }),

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
