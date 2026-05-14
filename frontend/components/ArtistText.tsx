"use client";
import { useProjectStore } from "../stores/project";
import DraggableElement from "./DraggableElement";

export default function ArtistText() {
  const theme = useProjectStore((s) => s.theme);
  const { bounds, font, size, color, visible } = theme.artist;
  return (
    <DraggableElement elementKey="artist" bounds={bounds} visible={visible}>
      <div style={{ fontFamily: font, fontSize: size, color, padding: "0 8px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
        Artist Name
      </div>
    </DraggableElement>
  );
}
