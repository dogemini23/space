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
