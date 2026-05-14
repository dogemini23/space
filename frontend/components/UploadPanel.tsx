"use client";
import { useState, useRef } from "react";
import { useProjectStore } from "../stores/project";
import { LyricLine } from "../lib/types";

export default function UploadPanel({ onNext }: { onNext: () => void }) {
  const setAudio = useProjectStore((s) => s.setAudio);
  const setLyrics = useProjectStore((s) => s.setLyrics);
  const [lyricsText, setLyricsText] = useState("");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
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
    const audio = new Audio();
    audio.preload = "metadata";
    audio.addEventListener("loadedmetadata", () => {
      const dur = audio.duration;
      if (dur && isFinite(dur)) {
        setLyrics(parseLyrics(lyricsText, dur));
      } else {
        audio.addEventListener("durationchange", function onDur() {
          audio.removeEventListener("durationchange", onDur);
          setLyrics(parseLyrics(lyricsText, audio.duration || 180));
        });
      }
      onNext();
    });
    audio.src = url;
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith("audio/")) {
      setAudioFile(file);
    }
  }

  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="max-w-xl w-full flex flex-col gap-6">
        <div>
          <h2 className="text-2xl font-bold text-white">New Project</h2>
          <p className="text-[#555] text-sm mt-1">음원과 가사를 업로드하여 시작하세요</p>
        </div>

        <div className="bg-[#13131a] rounded-xl border border-[#1e1e24] p-5">
          <label className="text-[10px] text-[#555] uppercase tracking-wider font-bold mb-3 block">Audio File</label>
          <div
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
              dragging ? "border-[#3b82f6] bg-[#3b82f6]/10"
              : audioFile ? "border-[#3b82f6] bg-[#3b82f6]/5"
              : "border-[#2a2a32] hover:border-[#3b82f6]/50 hover:bg-[#1a1a22]"
            }`}
          >
            {audioFile ? (
              <div className="flex flex-col items-center gap-2">
                <span className="text-2xl">&#9835;</span>
                <span className="text-white text-sm font-medium">{audioFile.name}</span>
                <span className="text-[10px] text-[#555]">{(audioFile.size / 1024 / 1024).toFixed(1)} MB</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <span className="text-2xl text-[#333]">&#8593;</span>
                <span className="text-[#555] text-sm">MP3, WAV 파일을 드래그하거나 클릭</span>
              </div>
            )}
          </div>
          <input ref={fileRef} type="file" accept="audio/*" className="hidden" onChange={(e) => setAudioFile(e.target.files?.[0] ?? null)} />
        </div>

        <div className="bg-[#13131a] rounded-xl border border-[#1e1e24] p-5">
          <label className="text-[10px] text-[#555] uppercase tracking-wider font-bold mb-3 block">Lyrics</label>
          <textarea
            className="w-full bg-[#1a1a22] text-white rounded-xl p-4 h-52 resize-none text-sm border border-[#2a2a32] focus:border-[#3b82f6] focus:outline-none transition-colors placeholder-[#333] leading-relaxed"
            placeholder="가사를 줄바꿈으로 입력하세요..."
            value={lyricsText}
            onChange={(e) => setLyricsText(e.target.value)}
          />
        </div>

        <button
          onClick={handleSubmit}
          disabled={!audioFile}
          className="bg-[#3b82f6] hover:bg-[#2563eb] text-white rounded-xl py-3.5 font-bold text-sm transition-all disabled:opacity-30 disabled:cursor-not-allowed shadow-lg shadow-blue-500/20"
        >
          Next &rarr;
        </button>
      </div>
    </div>
  );
}
