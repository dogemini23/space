"use client";
import { useProjectStore } from "../stores/project";
import DraggableElement from "./DraggableElement";

export default function LyricsDisplay() {
  const theme = useProjectStore((s) => s.theme);
  const lyrics = useProjectStore((s) => s.lyrics);
  const currentTime = useProjectStore((s) => s.currentTime);
  const { bounds, font, size, color, highlightColor, highlightStyle, visible } = theme.lyrics;

  const currentIdx = lyrics.findIndex((l) => currentTime >= l.startTime && currentTime < l.endTime);

  // Show 2 lines before, current, 2 lines after (5 visible max)
  const startIdx = Math.max(0, currentIdx - 2);
  const endIdx = Math.min(lyrics.length, currentIdx + 3);
  const visibleLines = currentIdx >= 0 ? lyrics.slice(startIdx, endIdx) : lyrics.slice(0, 5);

  return (
    <DraggableElement elementKey="lyrics" bounds={bounds} visible={visible}>
      <div style={{ fontFamily: font, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 6, padding: "0 30px" }}>
        {visibleLines.map((line, i) => {
          const globalIdx = currentIdx >= 0 ? startIdx + i : i;
          const isCurrent = globalIdx === currentIdx;
          const dist = Math.abs(globalIdx - currentIdx);
          const opacity = isCurrent ? 1 : dist === 1 ? 0.3 : 0.15;

          return (
            <div
              key={line.id}
              style={{
                fontSize: isCurrent ? size : size * 0.75,
                color: isCurrent ? highlightColor : color,
                opacity,
                fontWeight: isCurrent ? 700 : 400,
                transition: "all 0.4s ease",
                padding: isCurrent ? "10px 32px" : "4px 12px",
                borderRadius: 8,
                background: isCurrent && highlightStyle === "background" ? "rgba(255,255,255,0.08)" : "transparent",
                textAlign: "center",
                maxWidth: "100%",
                lineHeight: 1.4,
              }}
            >
              {line.text}
            </div>
          );
        })}
      </div>
    </DraggableElement>
  );
}
