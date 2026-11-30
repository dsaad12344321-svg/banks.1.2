"use client";

import React from "react";
import {
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

export interface ReelCardData {
  id: string;
  eyebrow: string;
  title: string;
  logo?: string;
  rate: string;
  details: string[];
  example?: string;
}

export interface PosterReelProps {
  title: string;
  subtitle: string;
  issueDate: string;
  theme: string;
  cards: ReelCardData[];
  width: number;
  height: number;
}

const PALETTES: Record<string, { dark: string; primary: string; light: string; border: string }> = {
  green: { dark: "#065f46", primary: "#059669", light: "#d1fae5", border: "#6ee7b7" },
  blue: { dark: "#075985", primary: "#0284c7", light: "#e0f2fe", border: "#7dd3fc" },
  purple: { dark: "#5b21b6", primary: "#7c3aed", light: "#ede9fe", border: "#c4b5fd" },
  orange: { dark: "#9a3412", primary: "#ea580c", light: "#ffedd5", border: "#fdba74" },
  red: { dark: "#9f1239", primary: "#e11d48", light: "#ffe4e6", border: "#fda4af" },
  dark: { dark: "#020617", primary: "#10b981", light: "#1e293b", border: "#475569" },
};

const wrapText = (value: string, maxChars: number) => {
  const words = value.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? line + " " + word : word;
    if (next.length > maxChars && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
};

const ease = (frame: number, start: number, end: number) =>
  interpolate(frame, [start, end], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

const SvgText: React.FC<{
  x: number; y: number; children: React.ReactNode; size?: number; fill?: string;
  weight?: number; anchor?: "start" | "middle" | "end"; opacity?: number;
}> = ({ x, y, children, size = 34, fill = "#0f172a", weight = 500, anchor = "middle", opacity = 1 }) => (
  <text x={x} y={y} fill={fill} fontSize={size} fontWeight={weight}
    textAnchor={anchor} direction="rtl" unicodeBidi="plaintext"
    fontFamily="Cairo, Tajawal, Arial, sans-serif" opacity={opacity}>
    {children}
  </text>
);

export const POSTER_REEL_FPS = 30;
export const getPosterReelDuration = (cardsCount: number) =>
  (5 + Math.max(cardsCount, 1) * 4 + 3) * POSTER_REEL_FPS;

export const PosterReel: React.FC<PosterReelProps> = ({
  title, subtitle, issueDate, theme, cards, width, height,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = PALETTES[theme] ?? PALETTES.green;
  const introProgress = spring({ frame, fps, config: { damping: 18, stiffness: 90 } });
  const hookProgress = spring({
    frame: Math.max(0, frame - 2 * fps),
    fps,
    config: { damping: 12, stiffness: 120 },
  });
  const cardDuration = 4 * fps;
  const cardStart = 5 * fps;
  const activeIndex = Math.min(
    Math.max(0, Math.floor((frame - cardStart) / cardDuration)),
    Math.max(cards.length - 1, 0),
  );
  const localFrame = Math.max(0, frame - cardStart - activeIndex * cardDuration);
  const card = cards[activeIndex];
  const cardProgress = spring({ frame: localFrame, fps, config: { damping: 17, stiffness: 100 } });
  const outroStart = cardStart + Math.max(cards.length, 1) * cardDuration;
  const outroOpacity = ease(frame, outroStart, outroStart + fps);
  const showOutro = frame >= outroStart;
  const titleLines = wrapText(title, 25);
  const detailLines = card?.details.flatMap((detail) => wrapText(detail, 38)).slice(0, 5) ?? [];
  const exampleLines = card?.example ? wrapText(card.example, 52).slice(0, 3) : [];

  const isLandscape = width / height > 1.2;

  if (isLandscape) {
    const landscapeOutro = frame >= outroStart;
    const landscapeCard = cards[activeIndex];
    const landscapeDetails = landscapeCard?.details.flatMap((detail) => wrapText(detail, 42)).slice(0, 4) ?? [];
    return (
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ backgroundColor: "#ecfdf5" }}>
        <defs>
          <linearGradient id="wide-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f0fdf4" />
            <stop offset="100%" stopColor={palette.light} />
          </linearGradient>
          <linearGradient id="wide-header" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={palette.dark} />
            <stop offset="100%" stopColor={palette.primary} />
          </linearGradient>
          <filter id="wide-shadow" x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="8" stdDeviation="12" floodColor="#064e3b" floodOpacity="0.15" />
          </filter>
        </defs>
        <rect width={width} height={height} fill="url(#wide-bg)" />
        <circle cx={width * 0.08} cy={height * 0.9} r={height * 0.42} fill={palette.primary} opacity="0.05" />
        {!landscapeOutro ? (
          <>
            <rect x="0" y="0" width={width} height={height * 0.25} fill="url(#wide-header)" />
            <image href="/logo.png" x={width * 0.035} y={height * 0.045} width={height * 0.16} height={height * 0.16} preserveAspectRatio="xMidYMid meet" />
            <SvgText x={width * 0.55} y={height * 0.105} size={height * 0.09} fill="#ffffff" weight={900}>{title}</SvgText>
            <SvgText x={width * 0.55} y={height * 0.205} size={height * 0.045} fill="#ffffff">{subtitle}</SvgText>
            <SvgText x={width * 0.91} y={height * 0.10} size={height * 0.035} fill="#d1fae5" anchor="end">{issueDate}</SvgText>
            {landscapeCard && frame >= cardStart && (
              <g opacity={ease(localFrame, 0, 14)} transform={`translate(0 ${(1 - cardProgress) * 35})`}>
                <rect x={width * 0.035} y={height * 0.31} width={width * 0.93} height={height * 0.61} rx={height * 0.055} fill="#ffffff" stroke={palette.border} strokeWidth="3" filter="url(#wide-shadow)" />
                <rect x={0} y={height * 0.31} width={width} height={height * 0.13} rx={height * 0.045} fill="url(#wide-header)" />
                {landscapeCard.logo && (
                  <>
                    <circle cx={width * 0.105} cy={height * 0.375} r={height * 0.052} fill="#ffffff" />
                    <image href={landscapeCard.logo} x={width * 0.065} y={height * 0.335} width={height * 0.08} height={height * 0.08} preserveAspectRatio="xMidYMid meet" />
                  </>
                )}
                <SvgText x={width * 0.55} y={height * 0.395} size={height * 0.055} fill="#ffffff" weight={800}>{landscapeCard.eyebrow} — {landscapeCard.title}</SvgText>
                <SvgText x={width * 0.25} y={height * 0.67} size={height * 0.19} fill={palette.primary} weight={900}>{landscapeCard.rate}</SvgText>
                <SvgText x={width * 0.25} y={height * 0.79} size={height * 0.045} fill={palette.dark} weight={700}>سعر العائد</SvgText>
                <rect x={width * 0.49} y={height * 0.49} width="2" height={height * 0.36} fill="#e2e8f0" />
                {landscapeDetails.map((line, i) => (
                  <g key={i} opacity={ease(localFrame, 18 + i * 7, 32 + i * 7)}>
                    <circle cx={width * 0.91} cy={height * (0.55 + i * 0.085)} r={height * 0.012} fill={palette.primary} />
                    <SvgText x={width * 0.88} y={height * (0.565 + i * 0.085)} size={height * 0.043} fill="#334155" anchor="end">{line}</SvgText>
                  </g>
                ))}
                {landscapeCard.example && (
                  <SvgText x={width * 0.70} y={height * 0.86} size={height * 0.032} fill={palette.dark}>{wrapText(landscapeCard.example, 55)[0]}</SvgText>
                )}
              </g>
            )}
            {frame < cardStart && (
              <g opacity={ease(frame, 2 * fps, 3 * fps)} transform={`translate(0 ${(1 - hookProgress) * 28})`}>
                <SvgText x={width * 0.5} y={height * 0.64} size={height * (0.065 + hookProgress * 0.012)} fill={palette.dark} weight={900}>قبل ما تربط فلوسك…</SvgText>
                <SvgText x={width * 0.5} y={height * 0.735} size={height * (0.065 + hookProgress * 0.012)} fill={palette.primary} weight={900}>شوف العائد اللي يناسبك!</SvgText>
                <SvgText x={width * 0.5} y={height * 0.82} size={height * 0.041} fill={palette.dark} weight={700}>قارن العائد والمدة ودورية الصرف</SvgText>
              </g>
            )}
          </>
        ) : (
          <g opacity={outroOpacity}>
            <rect width={width} height={height} fill="url(#wide-header)" />
            <image href="/logo.png" x={width * 0.43} y={height * 0.12} width={height * 0.30} height={height * 0.30} preserveAspectRatio="xMidYMid meet" />
            <SvgText x={width * 0.5} y={height * 0.62} size={height * 0.10} fill="#ffffff" weight={900}>دليلك البنكي</SvgText>
            <SvgText x={width * 0.5} y={height * 0.75} size={height * 0.055} fill="#ffffff">معلوماتك البنكية في مكان واحد</SvgText>
            <SvgText x={width * 0.5} y={height * 0.88} size={height * 0.04} fill="#d1fae5">daleelakelbanky.vercel.app</SvgText>
          </g>
        )}
      </svg>
    );
  }

  const sceneScale = Math.min(width / 1080, height / 1920);
  const sceneX = (width - 1080 * sceneScale) / 2;
  const sceneY = (height - 1920 * sceneScale) / 2;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ backgroundColor: "#ecfdf5" }}>
      <rect width={width} height={height} fill="#ecfdf5" />
      <g transform={`translate(${sceneX} ${sceneY}) scale(${sceneScale})`}>
        <defs>
          <linearGradient id="reel-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f0fdf4" />
            <stop offset="100%" stopColor={palette.light} />
          </linearGradient>
          <linearGradient id="reel-header" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={palette.dark} />
            <stop offset="100%" stopColor={palette.primary} />
          </linearGradient>
          <filter id="soft-shadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="12" stdDeviation="18" floodColor="#064e3b" floodOpacity="0.13" />
          </filter>
        </defs>
        <rect width="1080" height="1920" fill="url(#reel-bg)" />
        <circle cx="80" cy="600" r="260" fill={palette.primary} opacity="0.045" />
        <circle cx="1040" cy="1450" r="310" fill={palette.primary} opacity="0.05" />

        {!showOutro && (
          <>
            <g opacity={1 - ease(frame, cardStart - 10, cardStart + 12)}>
              <rect x="50%" y="0" width="1080" height="760" fill="url(#reel-header)" />
              <circle cx="540" cy="280" r="112" fill="white" opacity={introProgress} />
              <image href="/logo.png" x="475" y="215" width="130" height="130" preserveAspectRatio="xMidYMid meet" />
              <g transform={`translate(0 ${(1 - introProgress) * 55})`} opacity={introProgress}>
                {titleLines.slice(0, 3).map((line, i) => (
                  <SvgText key={i} x={540} y={500 + i * 72} size={58} fill="#ffffff" weight={800}>{line}</SvgText>
                ))}
                <SvgText x={540} y={730} size={36} fill="#ffffff" opacity={0.92}>{subtitle}</SvgText>
              </g>
              <SvgText x={540} y={890} size={30} fill="#64748b">آخر تحديث</SvgText>
              <SvgText x={540} y={970} size={58} fill={palette.dark} weight={800}>{issueDate}</SvgText>
              <g opacity={ease(frame, 2 * fps, 3 * fps)} transform={`translate(0 ${(1 - hookProgress) * 34})`}>
                <rect x="125" y="1085" width="830" height="300" rx="42" fill="#ffffff" opacity="0.96" filter="url(#soft-shadow)" />
                <SvgText x={540} y={1180} size={49 + hookProgress * 9} fill={palette.dark} weight={900}>قبل ما تربط فلوسك…</SvgText>
                <SvgText x={540} y={1250} size={49 + hookProgress * 9} fill={palette.primary} weight={900}>شوف العائد اللي يناسبك!</SvgText>
                <SvgText x={540} y={1320} size={31 + hookProgress * 3} fill="#475569" weight={700}>قارن العائد والمدة ودورية الصرف</SvgText>
              </g>
            </g>

            {card && frame >= cardStart && (
              <g opacity={ease(localFrame, 0, 14)} transform={`translate(0 ${(1 - cardProgress) * 90})`}>
                <rect x="85" y="210" width="910" height="1480" rx="52" fill="#ffffff" stroke={palette.border} strokeWidth="5" filter="url(#soft-shadow)" />
                <rect x="85" y="210" width="910" height="300" rx="50" fill="url(#reel-header)" />
                {card.logo && (
                  <>
                    <circle cx="180" cy="360" r="88" fill="#ffffff" />
                    <image href={card.logo} x="100" y="280" width="160" height="160" preserveAspectRatio="xMidYMid meet" />
                  </>
                )}
                <SvgText x={590} y={310} size={35} fill="#ffffff" weight={700}>{card.eyebrow}</SvgText>
                {wrapText(card.title, 30).slice(0, 2).map((line, i) => (
                  <SvgText key={i} x={590} y={390 + i * 52} size={40} fill="#ffffff" weight={800}>{line}</SvgText>
                ))}
                <SvgText x={540} y={730} size={54} fill={palette.dark} weight={800}>سعر العائد</SvgText>
                <SvgText x={540} y={880} size={118} fill={palette.primary} weight={900}>{card.rate}</SvgText>
                <rect x="150" y="950" width="780" height="4" rx="2" fill="#e2e8f0" />
                {detailLines.slice(0, 4).map((line, i) => {
                  const column = i % 2;
                  const row = Math.floor(i / 2);
                  const centerX = column === 0 ? 330 : 750;
                  const boxX = column === 0 ? 155 : 565;
                  const boxY = row === 0 ? 1000 : 1230;
                  const [label, ...valueParts] = line.split(/[:：]/);
                  const value = valueParts.join(":").trim();
                  return (
                    <g key={i} opacity={ease(localFrame, 20 + i * 7, 34 + i * 7)}>
                      <rect x={boxX} y={boxY} width="360" height="180" rx="28" fill={palette.light} opacity="0.78" stroke={palette.border} strokeWidth="2" />
                      <SvgText x={centerX} y={boxY + 68} size={31} fill={palette.dark} weight={700}>{label.trim()}</SvgText>
                      <SvgText x={centerX} y={boxY + 125} size={39} fill={palette.primary} weight={900}>{value || line}</SvgText>
                    </g>
                  );
                })}
                {exampleLines.length > 0 && (
                  <>
                    <rect x="145" y="1510" width="790" height="130" rx="24" fill={palette.light} opacity="0.9" />
                    {exampleLines.map((line, i) => (
                      <SvgText key={i} x={540} y={1555 + i * 35} size={23} fill={palette.dark}>{line}</SvgText>
                    ))}
                  </>
                )}
              </g>
            )}
          </>
        )}

        {showOutro && (
          <g opacity={outroOpacity}>
            <rect x="0" y="0" width="1080" height="1920" fill="url(#reel-header)" />
            <circle cx="540" cy="600" r="180" fill="#ffffff" />
            <image href="/logo.png" x="430" y="490" width="220" height="220" preserveAspectRatio="xMidYMid meet" />
            <SvgText x={540} y={930} size={64} fill="#ffffff" weight={900}>دليلك البنكي</SvgText>
            <SvgText x={540} y={1030} size={36} fill="#ffffff">معلوماتك البنكية في مكان واحد</SvgText>
            <SvgText x={540} y={1190} size={32} fill="#ffffff">تابعنا لمعرفة أحدث العوائد</SvgText>
            <SvgText x={540} y={1300} size={28} fill="#d1fae5">daleelakelbanky.vercel.app</SvgText>
          </g>
        )}
        </g>
    </svg>
  );
};
