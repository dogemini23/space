"use client";
import { useState, useCallback } from "react";
import UploadPanel from "../../components/UploadPanel";
import CanvasEditor from "../../components/CanvasEditor";
import AlbumCover from "../../components/AlbumCover";
import TitleText from "../../components/TitleText";
import ArtistText from "../../components/ArtistText";
import LyricsDisplay from "../../components/LyricsDisplay";
import AudioVisualizer from "../../components/AudioVisualizer";
import PropertyPanel from "../../components/PropertyPanel";
import Timeline from "../../components/Timeline";
import RenderPanel from "../../components/RenderPanel";

type Tab = "upload" | "timing" | "theme" | "render";

const STEPS: { key: Tab; num: number; label: string; icon: string }[] = [
  { key: "upload", num: 1, label: "Upload", icon: "↑" },
  { key: "timing", num: 2, label: "Timing", icon: "◷" },
  { key: "theme", num: 3, label: "Theme", icon: "◈" },
  { key: "render", num: 4, label: "Render", icon: "↓" },
];

export default function EditorPage() {
  const [tab, setTab] = useState<Tab>("upload");
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const handleAnalyser = useCallback((node: AnalyserNode) => setAnalyser(node), []);
  const stepIdx = STEPS.findIndex((s) => s.key === tab);

  return (
    <div className="h-screen flex flex-col bg-[#0e0e10]">
      {/* Step Navigation */}
      <nav className="flex items-center justify-center gap-2 px-6 py-3 bg-[#0e0e10] border-b border-[#1e1e24]">
        <div className="flex items-center gap-1 bg-[#16161a] rounded-xl p-1.5">
          {STEPS.map((step, i) => {
            const isActive = step.key === tab;
            const isDone = i < stepIdx;
            return (
              <button
                key={step.key}
                onClick={() => setTab(step.key)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? "bg-[#3b82f6] text-white shadow-lg shadow-blue-500/20"
                    : isDone
                      ? "text-blue-400 hover:bg-[#1e1e24]"
                      : "text-[#555] hover:bg-[#1e1e24]"
                }`}
              >
                <span className="text-base">{step.icon}</span>
                <span>{step.num}. {step.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel */}
        {tab !== "upload" && tab !== "render" && <PropertyPanel />}

        {/* Main Area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {tab === "upload" ? (
            <UploadPanel onNext={() => setTab("timing")} />
          ) : tab === "render" ? (
            <RenderPanel onBack={() => setTab("theme")} />
          ) : (
            <>
              <div className="flex-1 flex overflow-hidden">
                <CanvasEditor>
                  <AlbumCover />
                  <TitleText />
                  <ArtistText />
                  <LyricsDisplay />
                  <AudioVisualizer analyser={analyser} />
                </CanvasEditor>
              </div>
              {tab === "timing" && <Timeline onAnalyser={handleAnalyser} />}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
