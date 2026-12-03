export type ReelLayerType = "text" | "rect" | "circle" | "image";

export interface ReelLayer {
  id: string;
  name: string;
  type: ReelLayerType;
  x: number;
  y: number;
  width: number;
  height: number;
  text?: string;
  fill: string;
  fontSize?: number;
  fontWeight?: number;
  opacity: number;
  rotation: number;
  visible: boolean;
  start: number;
  duration: number;
  animation: "none" | "fade" | "rise" | "zoom" | "slide-left" | "slide-right" | "bounce" | "rotate" | "pop" | "pulse" | "flip" | "typewriter" | "glitch" | "shake" | "ken-burns" | "swing" | "elastic" | "flash";
  src?: string;
  radius?: number;
}

export interface ReelAudioClip {
  id: string;
  name: string;
  src: string;
  track: "effects" | "music";
  start: number;
  duration: number;
  volume: number;
  /** Seconds trimmed from the beginning of the original audio file. */
  trimStart?: number;
  /** Full decoded duration of the original audio file in seconds. */
  sourceDuration?: number;
}

export interface ReelScene {
  version: 1;
  width: number;
  height: number;
  fps: number;
  duration: number;
  background: string;
  layers: ReelLayer[];
  audioClips?: ReelAudioClip[];
}
