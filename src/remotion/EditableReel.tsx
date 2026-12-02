import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { ReelLayer, ReelScene } from "@/lib/reel-editor-types";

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
        const fadeProgress = interpolate(localFrame, [0, Math.max(1, Math.min(fps * 0.8, layer.duration * fps * 0.2))], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const opacity = layer.opacity * (layer.animation === "fade" ? fadeProgress : 1);
        const translateY = layer.animation === "rise" ? (1 - fadeProgress) * 90 : 0;
        const scale = layer.animation === "zoom" ? 0.72 + fadeProgress * 0.28 : 1;
        const transform = `translate(0 ${translateY}) translate(${layer.x + layer.width / 2} ${layer.y + layer.height / 2}) scale(${scale}) rotate(${layer.rotation}) translate(-${layer.x + layer.width / 2} -${layer.y + layer.height / 2})`;
        const common = { opacity, transform };
        if (layer.type === "rect") return <rect key={layer.id} x={layer.x} y={layer.y} width={layer.width} height={layer.height} rx={layer.radius ?? 0} fill={layer.fill} {...common} />;
        if (layer.type === "circle") return <ellipse key={layer.id} cx={layer.x + layer.width / 2} cy={layer.y + layer.height / 2} rx={layer.width / 2} ry={layer.height / 2} fill={layer.fill} {...common} />;
        if (layer.type === "image") return layer.src ? <image key={layer.id} href={layer.src} x={layer.x} y={layer.y} width={layer.width} height={layer.height} preserveAspectRatio="xMidYMid meet" {...common} /> : null;
        return <text key={layer.id} x={layer.x + layer.width / 2} y={layer.y + layer.height / 2} textAnchor="middle" dominantBaseline="middle" fill={layer.fill} fontSize={layer.fontSize ?? 48} fontWeight={layer.fontWeight ?? 700} fontFamily="Cairo, Tajawal, Arial, sans-serif" direction="rtl" unicodeBidi="plaintext" {...common}>
          {(layer.text ?? "").split("\\n").map((line, i) => <tspan key={i} x={layer.x + layer.width / 2} dy={i === 0 ? 0 : (layer.fontSize ?? 48) * 1.3}>{line}</tspan>)}
        </text>;
      })}
    </svg>
  );
};
