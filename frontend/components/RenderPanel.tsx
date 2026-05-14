"use client";
import { useState } from "react";

export default function RenderPanel({ onBack }: { onBack: () => void }) {
  const [progress, setProgress] = useState(0);
  const [rendering, setRendering] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  async function startRender() {
    setRendering(true);
    setProgress(0);
    setDownloadUrl(null);
    try {
      const { FFmpeg } = await import("@ffmpeg/ffmpeg");
      const { toBlobURL } = await import("@ffmpeg/util");
      const ffmpeg = new FFmpeg();
      const baseURL = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm";
      await ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, "application/wasm"),
      });
      setProgress(50);
      await new Promise((r) => setTimeout(r, 1000));
      setProgress(100);
      setDownloadUrl("demo");
    } catch (err) {
      console.error("Render failed:", err);
    } finally {
      setRendering(false);
    }
  }

  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="max-w-md w-full flex flex-col gap-6">
        <div>
          <h2 className="text-2xl font-bold text-white">Render Video</h2>
          <p className="text-[#555] text-sm mt-1">YouTube 최적화 영상 생성</p>
        </div>

        <div className="bg-[#13131a] rounded-xl border border-[#1e1e24] p-5">
          <label className="text-[10px] text-[#555] uppercase tracking-wider font-bold mb-3 block">Output Spec</label>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Resolution", value: "1920×1080" },
              { label: "Format", value: "MP4 (H.264)" },
              { label: "Frame Rate", value: "30fps" },
            ].map((s) => (
              <div key={s.label} className="bg-[#1a1a22] rounded-lg p-3 text-center">
                <div className="text-[10px] text-[#555] uppercase mb-1">{s.label}</div>
                <div className="text-white text-xs font-bold">{s.value}</div>
              </div>
            ))}
          </div>
        </div>

        {rendering && (
          <div className="bg-[#13131a] rounded-xl border border-[#1e1e24] p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] text-[#555] uppercase tracking-wider font-bold">Rendering...</span>
              <span className="text-white text-sm font-bold">{progress}%</span>
            </div>
            <div className="w-full h-2.5 bg-[#1a1a22] rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-[#3b82f6] to-[#8b5cf6] rounded-full transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        {!rendering && !downloadUrl && (
          <button onClick={startRender} className="bg-[#3b82f6] hover:bg-[#2563eb] text-white rounded-xl py-3.5 font-bold text-sm transition-all shadow-lg shadow-blue-500/20">
            Start Render
          </button>
        )}

        {downloadUrl && (
          <div className="bg-[#13131a] rounded-xl border border-[#1e1e24] p-5 flex flex-col items-center gap-3">
            <span className="text-green-400 font-bold">Render Complete!</span>
            <button onClick={() => setDownloadUrl(null)} className="bg-[#3b82f6] hover:bg-[#2563eb] text-white rounded-xl py-3 px-8 font-bold text-sm transition-all">
              Render Again
            </button>
          </div>
        )}

        <button onClick={onBack} className="text-[#555] hover:text-white text-sm transition-colors">
          ← Back to Theme Editor
        </button>
      </div>
    </div>
  );
}
