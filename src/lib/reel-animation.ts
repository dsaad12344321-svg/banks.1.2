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
    case "typewriter":
      opacity = p > 0 ? 1 : 0;
      break;
    case "glitch":
      x = Math.sin(p * 83) * (1 - p) * 18;
      y = Math.cos(p * 67) * (1 - p) * 8;
      rotate = Math.sin(p * 97) * (1 - p) * 1.8;
      break;
    case "shake":
      x = Math.sin(p * Math.PI * 18) * (1 - p) * 20;
      y = Math.cos(p * Math.PI * 15) * (1 - p) * 10;
      break;
    case "ken-burns":
      scale = 1 + eased * 0.18;
      x = -eased * 24;
      y = -eased * 18;
      break;
    case "swing":
      rotate = (1 - eased) * -16 + Math.sin(p * Math.PI * 3) * (1 - p) * 8;
      break;
    case "elastic":
      scale = p === 1 ? 1 : Math.max(0.05, 1 - Math.cos(p * Math.PI * 4) * (1 - p) * 0.22 - (1 - eased) * 0.8);
      break;
    case "flash":
      opacity = p < 0.22 ? (Math.floor(p * 28) % 2 ? 0.25 : 1) : eased;
      break;
    case "none":
    default:
      break;
  }

  return { opacity, x, y, scale, rotate };
}
