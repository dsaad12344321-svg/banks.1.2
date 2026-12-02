import type { ReelLayer } from "@/lib/reel-editor-types";

export type ReelAnimation = ReelLayer["animation"];

export function getReelAnimation(animation: ReelAnimation, progress: number) {
  const p = Math.max(0, Math.min(1, progress));
  const eased = 1 - Math.pow(1 - p, 3);
  let opacity = 1;
  let x = 0;
  let y = 0;
  let scale = 1;
  let rotate = 0;

  switch (animation) {
    case "fade":
      opacity = eased;
      break;
    case "rise":
      y = (1 - eased) * 90;
      break;
    case "zoom":
      scale = 0.72 + eased * 0.28;
      break;
    case "slide-left":
      x = (1 - eased) * 180;
      break;
    case "slide-right":
      x = (1 - eased) * -180;
      break;
    case "bounce":
      y = (1 - eased) * 120 - Math.sin(p * Math.PI * 3) * (1 - p) * 22;
      scale = 0.94 + Math.sin(p * Math.PI) * 0.06;
      break;
    case "rotate":
      rotate = (1 - eased) * -18;
      scale = 0.9 + eased * 0.1;
      break;
    case "pop":
      scale = 0.35 + eased * 0.65 + Math.sin(p * Math.PI) * 0.12;
      break;
    case "pulse":
      scale = 0.94 + Math.sin(p * Math.PI * 4) * 0.06;
      break;
    case "flip":
      scale = Math.max(0.02, eased);
      break;
    case "none":
    default:
      break;
  }

  return { opacity, x, y, scale, rotate };
}
