"use client";
import { useRef, useEffect, useState, useCallback } from "react";
import { useProjectStore } from "../stores/project";

interface Props {
  onAnalyser: (node: AnalyserNode) => void;
}

export default function Timeline({ onAnalyser }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioUrl = useProjectStore((s) => s.audioUrl);
  const lyrics = useProjectStore((s) => s.lyrics);
  const currentTime = useProjectStore((s) => s.currentTime);
  const isPlaying = useProjectStore((s) => s.isPlaying);
  const setCurrentTime = useProjectStore((s) => s.setCurrentTime);
  const setIsPlaying = useProjectStore((s) => s.setIsPlaying);
  const setLyrics = useProjectStore((s) => s.setLyrics);
  const [duration, setDuration] = useState(0);
  const [syncMode, setSyncMode] = useState(false);
  const [syncIdx, setSyncIdx] = useState(0);
  const syncIdxRef = useRef(0);

  useEffect(() => {
    if (!audioRef.current || !audioUrl) return;
    if (!audioCtxRef.current) {
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaElementSource(audioRef.current);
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

  // Tap current time as start of current lyric, advance to next
  function tapSync() {
    if (!audioRef.current) return;
    const t = audioRef.current.currentTime;
    const idx = syncIdxRef.current;

    if (idx >= lyrics.length) return;

    const updated = lyrics.map((l, i) => {
      if (i === idx) {
        // Set startTime to tapped time, endTime to next line's startTime or end of song
        const endTime = i < lyrics.length - 1 ? Math.max(l.endTime, t + 3) : duration || t + 3;
        return { ...l, startTime: t, endTime };
      }
      // Previous lines: set endTime to next line's startTime if needed
      if (i === idx - 1 && l.endTime > t) {
        return { ...l, endTime: t };
      }
      return l;
    });

    setLyrics(updated);
    const nextIdx = idx + 1;
    setSyncIdx(nextIdx);
    syncIdxRef.current = nextIdx;
  }

  // Keyboard shortcut: Space to tap
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.code === "Space" && syncMode && isPlaying) {
        e.preventDefault();
        tapSync();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function startSync() {
    setSyncMode(true);
    setSyncIdx(0);
    syncIdxRef.current = 0;
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play();
      setIsPlaying(true);
    }
  }

  function resetSync() {
    setSyncMode(false);
    setSyncIdx(0);
    syncIdxRef.current = 0;
    const reset = lyrics.map((l, i) => {
      const gap = (duration || 180) / (lyrics.length + 1);
      return { ...l, startTime: gap * (i + 0.5), endTime: gap * (i + 1.5) };
    });
    setLyrics(reset);
  }

  const currentLyricIdx = lyrics.findIndex((l) => currentTime >= l.startTime && currentTime < l.endTime);

  return (
    <div className="bg-[#13131a] border-t border-[#1e1e24] flex flex-col">
      <audio ref={audioRef} src={audioUrl ?? undefined} onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime ?? 0)} onLoadedMetadata={() => setDuration(audioRef.current?.duration ?? 0)} onEnded={() => setIsPlaying(false)} />

      {/* Controls */}
      <div className="flex items-center gap-3 px-4 py-2.5">
        <button onClick={togglePlay} className="bg-[#1a1a22] hover:bg-[#222] text-white rounded-lg px-3 py-1.5 text-sm border border-[#2a2a32] transition-colors">
          {isPlaying ? "⏸" : "▶"}
        </button>
        <span className="text-[11px] text-[#555] font-mono">{fmt(currentTime)} / {fmt(duration)}</span>
        <div className="flex-1 h-2 bg-[#1a1a22] rounded-full cursor-pointer" onClick={seekTo}>
          <div className="h-full bg-[#3b82f6] rounded-full transition-all" style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }} />
        </div>
        <div className="flex items-center gap-2">
          {!syncMode ? (
            <button onClick={startSync} className="bg-[#3b82f6] hover:bg-[#2563eb] text-white rounded-lg px-3 py-1.5 text-xs font-bold transition-colors">
              Tap Sync
            </button>
          ) : (
            <>
              <button onClick={tapSync} disabled={syncIdx >= lyrics.length} className="bg-green-600 hover:bg-green-700 disabled:opacity-30 text-white rounded-lg px-4 py-1.5 text-xs font-bold transition-colors">
                {syncIdx >= lyrics.length ? "Done!" : `Mark (${syncIdx + 1}/${lyrics.length})`}
              </button>
              <button onClick={resetSync} className="bg-[#1a1a22] text-[#888] hover:text-white rounded-lg px-2 py-1.5 text-xs border border-[#2a2a32] transition-colors">
                Reset
              </button>
            </>
          )}
        </div>
      </div>

      {/* Lyrics timeline */}
      {syncMode && syncIdx < lyrics.length && (
        <div className="px-4 pb-2.5">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[10px] text-[#555] uppercase tracking-wider font-bold">Now syncing</span>
            <span className="text-[10px] text-[#3b82f6]">Press SPACE or click Mark</span>
          </div>
          <div className="bg-[#1a1a22] rounded-lg p-3 flex items-center gap-3">
            <span className="text-[10px] text-[#555]">Before:</span>
            {syncIdx > 0 && <span className="text-[11px] text-[#444] truncate">{lyrics[syncIdx - 1].text}</span>}
            <span className="text-white text-sm font-bold truncate flex-1">{lyrics[syncIdx]?.text}</span>
            {syncIdx < lyrics.length - 1 && <span className="text-[11px] text-[#444] truncate">{lyrics[syncIdx + 1].text}</span>}
            <span className="text-[10px] text-[#555]">:After</span>
          </div>
        </div>
      )}

      {/* Visual lyrics strip */}
      {!syncMode && (
        <div className="px-4 pb-2.5">
          <div className="flex gap-1 overflow-x-auto">
            {lyrics.map((line, i) => {
              const isActive = i === currentLyricIdx;
              const isPast = currentTime >= line.endTime;
              return (
                <div key={line.id} className={`px-2.5 py-1 rounded-lg text-[11px] whitespace-nowrap transition-all ${
                  isActive ? "bg-[#3b82f6] text-white font-medium" : isPast ? "bg-[#1a1a22] text-[#555]" : "bg-[#1a1a22] text-[#333]"
                }`}>
                  {line.text}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function fmt(s: number) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}
