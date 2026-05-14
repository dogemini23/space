"use client";
import { useRef, useEffect, useState, ReactNode } from "react";
import { useProjectStore } from "../stores/project";

export default function CanvasEditor({ children }: { children: ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  const theme = useProjectStore((s) => s.theme);
  const setCanvasScale = useProjectStore((s) => s.setCanvasScale);

  useEffect(() => {
    function onResize() {
      if (!containerRef.current) return;
      const parent = containerRef.current.parentElement;
      if (!parent) return;
      const pw = parent.clientWidth;
      const ph = parent.clientHeight;
      const scaleX = pw / 1920;
      const scaleY = ph / 1080;
      const s = Math.min(scaleX, scaleY) * 0.92;
      setScale(s);
      setCanvasScale(s);
    }
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [setCanvasScale]);

  const bgStyle =
    theme.background.type === "color"
      ? { backgroundColor: theme.background.value }
      : theme.background.type === "gradient"
        ? { background: theme.background.value }
        : theme.background.type === "image"
          ? { backgroundImage: `url(${theme.background.value})`, backgroundSize: "cover" }
          : {};

  const pct = Math.round(scale * 100);

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#0a0a0e]">
      <div className="flex items-center justify-end px-4 py-1.5 bg-[#0e0e12] border-b border-[#1e1e24]">
        <span className="text-[10px] text-[#444] font-mono">1920×1080 · {pct}%</span>
      </div>
      <div className="flex-1 flex items-center justify-center overflow-hidden" style={{ touchAction: "none" }}>
        <div
          ref={containerRef}
          style={{ width: 1920, height: 1080, transform: `scale(${scale})`, transformOrigin: "top left", position: "relative", ...bgStyle }}
          className="shadow-2xl rounded-sm"
        >
          {children}
        </div>
      </div>
    </div>
  );
}
