"use client";
import { useCallback, ReactNode } from "react";
import { ElementBounds, ElementKey } from "../lib/types";
import { useProjectStore } from "../stores/project";

interface Props {
  elementKey: ElementKey;
  bounds: ElementBounds;
  visible: boolean;
  children: ReactNode;
}

export default function DraggableElement({ elementKey, bounds, visible, children }: Props) {
  const selectedElement = useProjectStore((s) => s.selectedElement);
  const selectElement = useProjectStore((s) => s.selectElement);
  const updateElementBounds = useProjectStore((s) => s.updateElementBounds);
  const canvasScale = useProjectStore((s) => s.canvasScale);
  const isSelected = selectedElement === elementKey;

  const onPointerDown = useCallback(
    (e: React.PointerEvent, mode: "move" | "resize", corner?: string) => {
      e.stopPropagation();
      e.preventDefault();
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      selectElement(elementKey);
      const startX = e.clientX;
      const startY = e.clientY;
      const startBounds = { ...bounds };

      const onMove = (ev: PointerEvent) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (!canvasScale) return;

        if (mode === "move") {
          updateElementBounds(elementKey, {
            ...startBounds,
            x: startBounds.x + dx / canvasScale,
            y: startBounds.y + dy / canvasScale,
          });
        } else if (mode === "resize" && corner) {
          let { x, y, width, height } = startBounds;
          const sdx = dx / canvasScale;
          const sdy = dy / canvasScale;
          if (corner.includes("e")) width = startBounds.width + sdx;
          if (corner.includes("w")) { x = startBounds.x + sdx; width = startBounds.width - sdx; }
          if (corner.includes("s")) height = startBounds.height + sdy;
          if (corner.includes("n")) { y = startBounds.y + sdy; height = startBounds.height - sdy; }
          if (width > 20 && height > 20) {
            updateElementBounds(elementKey, { x, y, width, height });
          }
        }
      };

      const onUp = () => {
        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerup", onUp);
      };
      document.addEventListener("pointermove", onMove);
      document.addEventListener("pointerup", onUp);
    },
    [bounds, elementKey, selectElement, updateElementBounds, canvasScale]
  );

  if (!visible) return null;

  // Inverse scale so handles stay constant size on screen
  const inv = canvasScale ? 1 / canvasScale : 1;
  const handleVisualSize = 8 * inv;
  const handleTouchSize = 24 * inv;
  const borderW = 1.5 * inv;

  return (
    <div
      style={{ position: "absolute", left: bounds.x, top: bounds.y, width: bounds.width, height: bounds.height, touchAction: "none", cursor: "move" }}
      onPointerDown={(e) => onPointerDown(e, "move")}
    >
      {children}
      {isSelected && (
        <>
          {/* Selection border */}
          <div style={{ position: "absolute", inset: -borderW, border: `${borderW}px solid #3b82f6`, borderRadius: 4 * inv, pointerEvents: "none" }} />

          {/* Resize handles */}
          {["nw", "ne", "sw", "se"].map((corner) => (
            <div
              key={corner}
              onPointerDown={(e) => onPointerDown(e, "resize", corner)}
              style={{
                position: "absolute",
                width: handleTouchSize,
                height: handleTouchSize,
                [corner.includes("n") ? "top" : "bottom"]: -(handleTouchSize - handleVisualSize) / 2,
                [corner.includes("w") ? "left" : "right"]: -(handleTouchSize - handleVisualSize) / 2,
                cursor: `${corner}-resize`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                touchAction: "none",
              }}
            >
              <div style={{ width: handleVisualSize, height: handleVisualSize, background: "#3b82f6", borderRadius: 2 * inv, border: `${1.5 * inv}px solid #fff` }} />
            </div>
          ))}
        </>
      )}
    </div>
  );
}
