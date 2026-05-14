"use client";
import { useProjectStore } from "../stores/project";
import { ElementKey } from "../lib/types";

const LABELS: Record<ElementKey, string> = {
  albumCover: "Album Cover",
  lyrics: "Lyrics",
  title: "Title",
  artist: "Artist",
  visualizer: "Visualizer",
};

export default function PropertyPanel() {
  const selectedElement = useProjectStore((s) => s.selectedElement);
  const theme = useProjectStore((s) => s.theme);
  const selectElement = useProjectStore((s) => s.selectElement);
  const updateElementBounds = useProjectStore((s) => s.updateElementBounds);
  const updateElementVisible = useProjectStore((s) => s.updateElementVisible);
  const updateTheme = useProjectStore((s) => s.updateTheme);
  const resetTheme = useProjectStore((s) => s.resetTheme);

  const elementKeys: ElementKey[] = ["albumCover", "title", "artist", "lyrics", "visualizer"];

  return (
    <div className="w-72 bg-[#13131a] border-r border-[#1e1e24] flex flex-col overflow-hidden">
      <div className="px-4 py-3 border-b border-[#1e1e24]">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-[#3b82f6]" />
          <span className="text-[11px] font-bold tracking-wider text-white uppercase">Property Panel</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
        <div>
          <label className="text-[10px] text-[#555] uppercase tracking-wider font-bold mb-1.5 block">Active Element</label>
          <div className="flex flex-col gap-1">
            {elementKeys.map((key) => {
              const isSelected = selectedElement === key;
              return (
                <button
                  key={key}
                  onClick={() => selectElement(key)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                    isSelected ? "bg-[#3b82f6] text-white" : "bg-[#1a1a22] text-[#888] hover:bg-[#222] hover:text-white"
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  {LABELS[key]}
                </button>
              );
            })}
          </div>
        </div>

        {selectedElement && (() => {
          const key = selectedElement;
          const el = theme[key] as typeof theme[ElementKey];
          return (
            <div className="flex flex-col gap-3 pt-3 border-t border-[#1e1e24]">
              <span className="text-[10px] text-[#555] uppercase tracking-wider font-bold">{LABELS[key]} Properties</span>

              <div className="flex items-center justify-between">
                <span className="text-xs text-[#888]">Visible</span>
                <button
                  onClick={() => updateElementVisible(key, !el.visible)}
                  className={`w-9 h-5 rounded-full transition-colors flex items-center ${el.visible ? "bg-[#3b82f6]" : "bg-[#333]"}`}
                >
                  <div className={`w-3.5 h-3.5 rounded-full bg-white transition-transform mx-0.5 ${el.visible ? "translate-x-4" : ""}`} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(["x", "y", "width", "height"] as const).map((prop) => (
                  <div key={prop}>
                    <label className="text-[10px] text-[#555] uppercase mb-1 block">
                      {prop === "x" ? "X Pos" : prop === "y" ? "Y Pos" : prop === "width" ? "Width" : "Height"}
                    </label>
                    <input
                      type="number"
                      className="w-full bg-[#1a1a22] text-white rounded-lg px-2.5 py-1.5 text-xs border border-[#2a2a32] focus:border-[#3b82f6] focus:outline-none transition-colors"
                      value={Math.round(el.bounds[prop])}
                      onChange={(e) => updateElementBounds(key, { ...el.bounds, [prop]: Number(e.target.value) })}
                    />
                  </div>
                ))}
              </div>

              {"color" in el && (
                <div>
                  <label className="text-[10px] text-[#555] uppercase mb-1 block">Color</label>
                  <div className="flex items-center gap-2">
                    <input type="color" className="w-8 h-8 rounded-lg border border-[#2a2a32] cursor-pointer bg-transparent" value={el.color as string} onChange={(e) => updateTheme({ [key]: { ...el, color: e.target.value } })} />
                    <span className="text-[11px] text-[#666] font-mono">{el.color as string}</span>
                  </div>
                </div>
              )}

              {"size" in el && (
                <div>
                  <label className="text-[10px] text-[#555] uppercase mb-1 block">Font Size</label>
                  <input type="range" min={10} max={72} value={el.size as number} onChange={(e) => updateTheme({ [key]: { ...el, size: Number(e.target.value) } })} className="w-full accent-[#3b82f6]" />
                  <div className="text-[10px] text-[#555] text-right mt-0.5">{el.size as number}px</div>
                </div>
              )}
            </div>
          );
        })()}

        <div className="pt-3 border-t border-[#1e1e24]">
          <span className="text-[10px] text-[#555] uppercase tracking-wider font-bold mb-2 block">Background</span>
          <div className="flex items-center gap-2">
            <input type="color" className="w-8 h-8 rounded-lg border border-[#2a2a32] cursor-pointer bg-transparent" value={theme.background.type === "color" ? theme.background.value : "#0d0d0d"} onChange={(e) => updateTheme({ background: { type: "color", value: e.target.value } })} />
            <span className="text-[11px] text-[#666] font-mono">{theme.background.value}</span>
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-[#1e1e24]">
        <button onClick={resetTheme} className="w-full bg-[#1a1a22] text-[#888] hover:text-white rounded-lg py-2 text-xs font-medium transition-colors border border-[#2a2a32]">
          Reset Layout
        </button>
      </div>
    </div>
  );
}
