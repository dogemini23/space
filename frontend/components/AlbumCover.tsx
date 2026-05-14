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
