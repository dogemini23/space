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
