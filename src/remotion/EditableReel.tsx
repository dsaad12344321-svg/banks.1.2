import React from "react";
import { interpolate, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import type { ReelLayer, ReelScene } from "@/lib/reel-editor-types";
import { getReelAnimation } from "@/lib/reel-animation";

function wrapLayerText(value: string, maxChars: number): string[] {
  const output: string[] = [];
  for (const paragraph of value.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      if (word.length > maxChars) {
        if (line) { output.push(line); line = ""; }
        for (let i = 0; i < word.length; i += maxChars) output.push(word.slice(i, i + maxChars));
        continue;
      }
      const next = line ? line + " " + word : word;
      if (next.length > maxChars && line) { output.push(line); line = word; }
      else line = next;
    }
    if (line) output.push(line);
    if (!paragraph.trim()) output.push("");
  }
  return output.length ? output : [""];
}

export const EditableReel: React.FC<{ scene: ReelScene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <>
    <svg width={scene.width} height={scene.height} viewBox={`0 0 ${scene.width} ${scene.height}`} xmlns="http://www.w3.org/2000/svg">
      <rect width={scene.width} height={scene.height} fill={scene.background} />
      {scene.layers.filter(layer => layer.visible).map(layer => {
        const startFrame = layer.start * fps;
        const endFrame = (layer.start + layer.duration) * fps;
        if (frame < startFrame || frame > endFrame) return null;
        const localFrame = frame - startFrame;
        const animationDuration = Math.max(1, Math.min(fps * 0.8, layer.duration * fps * 0.2));
        const animationProgress = interpolate(localFrame, [0, animationDuration], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const motion = getReelAnimation(layer.animation, animationProgress);
        const opacity = layer.opacity * motion.opacity;
        const cx = layer.x + layer.width / 2;
        const cy = layer.y + layer.height / 2;
        const transform = `translate(${motion.x} ${motion.y}) translate(${cx} ${cy}) rotate(${layer.rotation + motion.rotate}) scale(${motion.scale}) translate(-${cx} -${cy})`;
        const common = { opacity, transform };
        if (layer.type === "rect") return <rect key={layer.id} x={layer.x} y={layer.y} width={layer.width} height={layer.height} rx={layer.radius ?? 0} fill={layer.fill} {...common} />;
        if (layer.type === "circle") return <ellipse key={layer.id} cx={layer.x + layer.width / 2} cy={layer.y + layer.height / 2} rx={layer.width / 2} ry={layer.height / 2} fill={layer.fill} {...common} />;
        if (layer.type === "image") return layer.src ? <image key={layer.id} href={layer.src} x={layer.x} y={layer.y} width={layer.width} height={layer.height} preserveAspectRatio="xMidYMid meet" {...common} /> : null;
        const rawText = layer.text ?? "";
        const displayText = layer.animation === "typewriter" ? rawText.slice(0, Math.ceil(rawText.length * animationProgress)) : rawText;
        const fontSize = layer.fontSize ?? 48;
        const lines = wrapLayerText(displayText, Math.max(1, Math.floor(layer.width / (fontSize * 0.58))));
        const lineHeight = fontSize * 1.25;
        const firstY = layer.y + (layer.height - lines.length * lineHeight) / 2 + fontSize * 0.85;
        return <text key={layer.id} x={layer.x + layer.width / 2} y={firstY} textAnchor="middle" fill={layer.fill} fontSize={fontSize} fontWeight={layer.fontWeight ?? 700} fontFamily="Cairo, Tajawal, Arial, sans-serif" direction="rtl" unicodeBidi="plaintext" {...common}>
          {lines.map((line, i) => <tspan key={i} x={layer.x + layer.width / 2} dy={i === 0 ? 0 : lineHeight}>{line}</tspan>)}
        </text>;
      })}
    </svg>
    {scene.audioClips?.map(clip => <Sequence key={clip.id} from={Math.max(0, Math.round(clip.start * fps))} durationInFrames={Math.max(1, Math.round((clip.track === "music" ? Math.max(0, scene.duration - clip.start) : clip.duration) * fps))}>
      <Audio src={clip.src} startFrom={Math.max(0, Math.round((clip.trimStart??0)*fps))} volume={Math.max(0, Math.min(1, clip.volume))} crossOrigin="anonymous" disallowFallbackToHtml5Audio />
    </Sequence>)}
    </>
  );
};
