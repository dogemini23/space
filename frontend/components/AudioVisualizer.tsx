"use client";
import { useRef, useEffect } from "react";
import { useProjectStore } from "../stores/project";
import DraggableElement from "./DraggableElement";

interface Props {
  analyser: AnalyserNode | null;
}

export default function AudioVisualizer({ analyser }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const theme = useProjectStore((s) => s.theme);
  const { bounds, style, color, opacity, visible } = theme.visualizer;

  useEffect(() => {
    if (!analyser || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.width = bounds.width;
    canvas.height = bounds.height;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    let animId: number;

    function draw() {
      if (!ctx || !analyser) return;
      animId = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(dataArray);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (style === "bars") {
        const barCount = 64;
        const gap = 3;
        const barWidth = (canvas.width - gap * barCount) / barCount;
        const step = Math.floor(bufferLength / barCount);
        for (let i = 0; i < barCount; i++) {
          const val = dataArray[i * step] / 255;
          const barHeight = val * canvas.height * 0.9;
          ctx.fillStyle = color;
          ctx.globalAlpha = opacity;
          const x = i * (barWidth + gap);
          ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
        }
        ctx.globalAlpha = 1;
      }
    }
    draw();
    return () => cancelAnimationFrame(animId);
  }, [analyser, bounds.width, bounds.height, style, color, opacity]);

  return (
    <DraggableElement elementKey="visualizer" bounds={bounds} visible={visible}>
      <canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block" }} />
    </DraggableElement>
  );
}
