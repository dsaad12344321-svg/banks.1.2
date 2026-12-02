import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { ReelLayer, ReelScene } from "@/lib/reel-editor-types";
import { getReelAnimation } from "@/lib/reel-animation";

export const EditableReel: React.FC<{ scene: ReelScene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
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
        return <text key={layer.id} x={layer.x + layer.width / 2} y={layer.y + layer.height / 2} textAnchor="middle" dominantBaseline="middle" fill={layer.fill} fontSize={layer.fontSize ?? 48} fontWeight={layer.fontWeight ?? 700} fontFamily="Cairo, Tajawal, Arial, sans-serif" direction="rtl" unicodeBidi="plaintext" {...common}>
          {displayText.split("\n").map((line, i) => <tspan key={i} x={layer.x + layer.width / 2} dy={i === 0 ? 0 : (layer.fontSize ?? 48) * 1.3}>{line}</tspan>)}
        </text>;
      })}
    </svg>
  );
};
