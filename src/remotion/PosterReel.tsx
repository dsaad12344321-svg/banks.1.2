"use client";

import React from "react";
import { getPosterLayout, type PosterLayoutSize } from "@/lib/poster-layout";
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
  size: PosterLayoutSize;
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
}> = ({ x, y, children, size = 34, fill = "#0f172a", weight = 500, anchor = "middle", opacity = 1 }) => {
  // Let mixed Arabic/Latin content choose its own base direction, rather than
  // forcing URLs, English bank names, and numeric strings into RTL ordering.
  const textValue = React.Children.toArray(children)
    .map((child) => typeof child === "string" || typeof child === "number" ? String(child) : "")
    .join(" ")
    .trim();
  const words = textValue.split(/\s+/).filter(Boolean);
  const rtlWords = words.filter((word) => /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/.test(word));
  const isRtl = rtlWords.length > words.length / 2;
  return (
    <text x={x} y={y} fill={fill} fontSize={size} fontWeight={weight}
      textAnchor={anchor} direction={isRtl ? "rtl" : "ltr"} unicodeBidi="plaintext"
      lang={isRtl ? "ar" : "en"} fontKerning="normal" textRendering="geometricPrecision"
      fontFamily="Cairo, Tajawal, Arial, sans-serif" opacity={opacity}>
      {children}
    </text>
  );
};

export const POSTER_REEL_FPS = 30;
export const getPosterReelDuration = (cardsCount: number) =>
  (5 + Math.max(cardsCount, 1) * 4 + 3) * POSTER_REEL_FPS;

export const PosterReel: React.FC<PosterReelProps> = ({
  title, subtitle, issueDate, theme, cards, width, height, size,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = PALETTES[theme] ?? PALETTES.green;
  const layout = getPosterLayout(size);
  // Shared poster-builder tokens use its 420px preview grid.
  const L = (value: number) => value * width / 420;
  // Restore the original Story typography from commit f213950.
  // Values are the exact 1080x1920 font sizes used by the previous reel.
  const STORY_FONT_SIZES: Partial<Record<keyof PosterLayoutSize extends never ? never : "title" | "subtitle" | "dateLabel" | "date" | "bankName" | "cardName" | "interest" | "interestLabel" | "detailText" | "footerTitle" | "footerText", number>> = {
    title: 58,
    subtitle: 36,
    dateLabel: 30,
    date: 58,
    bankName: 35,
    cardName: 42,
    interest: 118,
    interestLabel: 54,
    detailText: 31,
    footerTitle: 64,
    footerText: 28,
  };
  const F = (key: keyof typeof STORY_FONT_SIZES) =>
    size === "story"
      ? (STORY_FONT_SIZES[key] ?? 34) * (width / 1080)
      : L(layout[key]);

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
  const titleLines = wrapText(title, Math.max(12, Math.floor(420 / (layout.title * 0.62))));
  const detailLines = card?.details.flatMap((detail) => wrapText(detail, Math.max(18, Math.floor(420 / (layout.detailText * 0.72)))).slice(0, 2)).slice(0, 5) ?? [];
  const exampleLines = card?.example ? wrapText(card.example, Math.max(24, Math.floor(420 / (layout.footerText * 0.72)))).slice(0, 3) : [];

  // Responsive layout helpers: percentages are calculated from the
  // actual composition dimensions selected in the Reel studio.
  const X = (percent: number) => width * percent / 100;
  const Y = (percent: number) => height * percent / 100;
  const R = (percent: number) => Math.min(width, height) * percent / 100;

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
            <feDropShadow dx="0" dy={height * 0.0128} stdDeviation={height * 0.0191} floodColor="#064e3b" floodOpacity="0.15" />
          </filter>
        </defs>
        <rect width={width} height={height} fill="url(#wide-bg)" />
        <circle cx={width * 0.08} cy={height * 0.9} r={height * 0.42} fill={palette.primary} opacity="0.05" />
        {!landscapeOutro ? (
          <>
            <rect x={X(0.00000)} y={Y(0.00000)} width={width} height={height * 0.25} fill="url(#wide-header)" />
            <image href="/logo.png" x={width * 0.035} y={height * 0.045} width={height * 0.16} height={height * 0.16} preserveAspectRatio="xMidYMid meet" />
            <SvgText x={width * 0.55} y={height * 0.105} size={F("title")} fill="#ffffff" weight={900}>{title}</SvgText>
            <SvgText x={width * 0.55} y={height * 0.205} size={F("subtitle")} fill="#ffffff">{subtitle}</SvgText>
            <SvgText x={width * 0.91} y={height * 0.10} size={F("date")} fill="#d1fae5" anchor="end">{issueDate}</SvgText>
            {landscapeCard && frame >= cardStart && (
              <g opacity={ease(localFrame, 0, 14)} transform={`translate(0 ${(1 - cardProgress) * height * 0.0558})`}>
                <rect x={width * 0.035} y={height * 0.31} width={width * 0.93} height={height * 0.61} rx={height * 0.055} fill="#ffffff" stroke={palette.border} strokeWidth={height * 0.0048} filter="url(#wide-shadow)" />
                <rect x={X(0.00000)} y={height * 0.31} width={width} height={height * 0.13} rx={height * 0.045} fill="url(#wide-header)" />
                {landscapeCard.logo && (
                  <>
                    <circle cx={width * 0.105} cy={height * 0.375} r={height * 0.052} fill="#ffffff" />
                    <image href={landscapeCard.logo} x={width * 0.065} y={height * 0.335} width={height * 0.08} height={height * 0.08} preserveAspectRatio="xMidYMid meet" />
                  </>
                )}
                <SvgText x={width * 0.55} y={height * 0.395} size={F("bankName")} fill="#ffffff" weight={800}>{landscapeCard.eyebrow} — {landscapeCard.title}</SvgText>
                <SvgText x={width * 0.25} y={height * 0.67} size={F("interest")} fill={palette.primary} weight={900}>{landscapeCard.rate}</SvgText>
                <SvgText x={width * 0.25} y={height * 0.79} size={F("subtitle")} fill={palette.dark} weight={700}>سعر العائد</SvgText>
                <rect x={width * 0.49} y={height * 0.49} width={width * 0.00167} height={height * 0.36} fill="#e2e8f0" />
                {landscapeDetails.map((line, i) => (
                  <g key={i} opacity={ease(localFrame, 18 + i * 7, 32 + i * 7)}>
                    <circle cx={width * 0.91} cy={height * (0.55 + i * 0.085)} r={height * 0.012} fill={palette.primary} />
                    <SvgText x={width * 0.88} y={height * (0.565 + i * 0.085)} size={F("detailText")} fill="#334155" anchor="end">{line}</SvgText>
                  </g>
                ))}
                {landscapeCard.example && (
                  <SvgText x={width * 0.70} y={height * 0.86} size={F("footerText")} fill={palette.dark}>{wrapText(landscapeCard.example, 55)[0]}</SvgText>
                )}
              </g>
            )}
            {frame < cardStart && (
              <g opacity={ease(frame, 2 * fps, 3 * fps)} transform={`translate(0 ${(1 - hookProgress) * height * 0.0447})`}>
                <SvgText x={width * 0.5} y={height * 0.64} size={F("title") * (2.1 + hookProgress * 0.35)} fill={palette.dark} weight={900}>قبل ما تربط فلوسك…</SvgText>
                <SvgText x={width * 0.5} y={height * 0.735} size={F("title") * (2.1 + hookProgress * 0.35)} fill={palette.primary} weight={900}>شوف العائد اللي يناسبك!</SvgText>
                <SvgText x={width * 0.5} y={height * 0.82} size={F("footerText")} fill={palette.dark} weight={700}>قارن العائد والمدة ودورية الصرف</SvgText>
              </g>
            )}
          </>
        ) : (
          <g opacity={outroOpacity}>
            <rect width={width} height={height} fill="url(#wide-header)" />
            <image href="/logo.png" x={width * 0.43} y={height * 0.12} width={height * 0.30} height={height * 0.30} preserveAspectRatio="xMidYMid meet" />
            <SvgText x={width * 0.5} y={height * 0.62} size={F("footerTitle") * 2.0} fill="#ffffff" weight={900}>دليلك البنكي</SvgText>
            <SvgText x={width * 0.5} y={height * 0.75} size={F("bankName")} fill="#ffffff">معلوماتك البنكية في مكان واحد</SvgText>
            <SvgText x={width * 0.5} y={height * 0.88} size={F("footerText")} fill="#d1fae5">daleelakelbanky.vercel.app</SvgText>
          </g>
        )}
      </svg>
    );
  }

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" style={{ backgroundColor: "#ecfdf5" }}>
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
            <feDropShadow dx="0" dy={height * 0.00625} stdDeviation={height * 0.009375} floodColor="#064e3b" floodOpacity="0.13" />
          </filter>
        </defs>
        <rect width={X(100.00000)} height={Y(100.00000)} fill="url(#reel-bg)" />
        <circle cx={X(7.40741)} cy={Y(31.25000)} r={R(13.54167)} fill={palette.primary} opacity="0.045" />
        <circle cx={X(96.29630)} cy={Y(75.52083)} r={R(16.14583)} fill={palette.primary} opacity="0.05" />

        {!showOutro && (
          <>
            <g opacity={1 - ease(frame, cardStart - 10, cardStart + 12)}>
              <rect x={X(0.00000)} y={Y(0.00000)} width="100%" height={Y(39.58333)} fill="url(#reel-header)" />
              <circle cx={X(50.00000)} cy={Y(14.58333)} r={R(5.83333)} fill="white" opacity={introProgress} />
              <image href="/logo.png" x={X(43.98148)} y={Y(11.19792)} width={X(12.03704)} height={Y(6.77083)} preserveAspectRatio="xMidYMid meet" />
              <g transform={`translate(0 ${(1 - introProgress) * Y(2.86458)})`} opacity={introProgress}>
                {titleLines.slice(0, 3).map((line, i) => (
                  <SvgText key={i} x={X(50.00000)} y={Y(26.04167) + i * Y(3.75000)} size={F("title")} fill="#ffffff" weight={800}>{line}</SvgText>
                ))}
                <SvgText x={X(50.00000)} y={Y(38.02083)} size={F("subtitle")} fill="#ffffff" opacity={0.04792}>{subtitle}</SvgText>
              </g>
              <SvgText x={X(50.00000)} y={Y(46.35417)} size={F("dateLabel")} fill="#64748b">آخر تحديث</SvgText>
              <SvgText x={X(50.00000)} y={Y(50.52083)} size={F("title")} fill={palette.dark} weight={800}>{issueDate}</SvgText>
              <g opacity={ease(frame, 2 * fps, 3 * fps)} transform={`translate(0 ${(1 - hookProgress) * Y(1.77083)})`}>
                <rect x={X(11.57407)} y={Y(56.51042)} width={X(76.85185)} height={Y(15.62500)} rx={R(2.18750)} fill="#ffffff" opacity="0.96" filter="url(#soft-shadow)" />
                <SvgText x={X(50.00000)} y={Y(61.45833)} size={F("title") * (0.92 + hookProgress * 0.16)} fill={palette.dark} weight={900}>قبل ما تربط فلوسك…</SvgText>
                <SvgText x={X(50.00000)} y={Y(65.10417)} size={F("title") * (0.92 + hookProgress * 0.16)} fill={palette.primary} weight={900}>شوف العائد اللي يناسبك!</SvgText>
                <SvgText x={X(50.00000)} y={Y(68.75000)} size={F("subtitle")} fill="#475569" weight={700}>قارن العائد والمدة ودورية الصرف</SvgText>
              </g>
            </g>

            {card && frame >= cardStart && (
              <g opacity={ease(localFrame, 0, 14)} transform={`translate(0 ${(1 - cardProgress) * Y(4.6875)})`}>
                <rect x={X(7.87037)} y={Y(10.93750)} width={X(84.25926)} height={Y(77.08333)} rx={L(layout.cardRadius)} fill="#ffffff" stroke={palette.border} strokeWidth={Y(0.26042)} filter="url(#soft-shadow)" />
                <rect x={X(7.87037)} y={Y(10.93750)} width={X(84.25926)} height={Y(15.62500)} rx={L(layout.cardRadius)} fill="url(#reel-header)" />
                {card.logo && (
                  <>
                    <circle cx={X(16.66667)} cy={Y(18.75000)} r={R(4.58333)} fill="#ffffff" />
                    <image href={card.logo} x={X(9.25926)} y={Y(14.58333)} width={X(14.81481)} height={Y(8.33333)} preserveAspectRatio="xMidYMid meet" />
                  </>
                )}
                <SvgText x={X(54.62963)} y={Y(16.14583)} size={F("bankName")} fill="#ffffff" weight={700}>{card.eyebrow}</SvgText>
                {wrapText(card.title, 30).slice(0, 2).map((line, i) => (
                  <SvgText key={i} x={X(54.62963)} y={Y(20.31250) + i * Y(2.70833)} size={F("cardName")} fill="#ffffff" weight={800}>{line}</SvgText>
                ))}
                <SvgText x={X(50.00000)} y={Y(38.02083)} size={F("interestLabel")} fill={palette.dark} weight={800}>سعر العائد</SvgText>
                <SvgText x={X(50.00000)} y={Y(45.83333)} size={F("interest")} fill={palette.primary} weight={900}>{card.rate}</SvgText>
                <rect x={X(13.88889)} y={Y(49.47917)} width={X(72.22222)} height={Y(0.20833)} rx={R(0.10417)} fill="#e2e8f0" />
                {detailLines.slice(0, 4).map((line, i) => {
                  const column = i % 2;
                  const row = Math.floor(i / 2);
                  const centerX = column === 0 ? X(30.55556) : X(69.44444);
                  const boxX = column === 0 ? X(14.35185) : X(52.31481);
                  const boxY = row === 0 ? Y(52.08333) : Y(64.0625);
                  const [label, ...valueParts] = line.split(/[:：]/);
                  const value = valueParts.join(":").trim();
                  return (
                    <g key={i} opacity={ease(localFrame, 20 + i * 7, 34 + i * 7)}>
                      <rect x={boxX} y={boxY} width={X(33.33333)} height={Y(9.37500)} rx={L(layout.cardRadius) * 0.7} fill={palette.light} opacity="0.78" stroke={palette.border} strokeWidth={Y(0.10417)} />
                      <SvgText x={centerX} y={boxY + Y(3.54167)} size={F("detailText")} fill={palette.dark} weight={700}>{label.trim()}</SvgText>
                      <SvgText x={centerX} y={boxY + Y(6.51042)} size={F("detailText") * 1.15} fill={palette.primary} weight={900}>{value || line}</SvgText>
                    </g>
                  );
                })}
                {exampleLines.length > 0 && (
                  <>
                    <rect x={X(13.42593)} y={Y(78.64583)} width={X(73.14815)} height={Y(6.77083)} rx={L(layout.cardRadius) * 0.7} fill={palette.light} opacity="0.9" />
                    {exampleLines.map((line, i) => (
                      <SvgText key={i} x={X(50.00000)} y={Y(80.98958) + i * Y(1.82292)} size={F("footerText")} fill={palette.dark}>{line}</SvgText>
                    ))}
                  </>
                )}
              </g>
            )}
          </>
        )}

        {showOutro && (
          <g opacity={outroOpacity}>
            <rect x={X(0.00000)} y={Y(0.00000)} width={X(100.00000)} height={Y(100.00000)} fill="url(#reel-header)" />
            <circle cx={X(50.00000)} cy={Y(31.25000)} r={R(9.37500)} fill="#ffffff" />
            <image href="/logo.png" x={X(39.81481)} y={Y(25.52083)} width={X(20.37037)} height={Y(11.45833)} preserveAspectRatio="xMidYMid meet" />
            <SvgText x={X(50.00000)} y={Y(48.43750)} size={F("footerTitle") * 2.0} fill="#ffffff" weight={900}>دليلك البنكي</SvgText>
            <SvgText x={X(50.00000)} y={Y(53.64583)} size={F("subtitle")} fill="#ffffff">معلوماتك البنكية في مكان واحد</SvgText>
            <SvgText x={X(50.00000)} y={Y(61.97917)} size={F("footerText")} fill="#ffffff">تابعنا لمعرفة أحدث العوائد</SvgText>
            <SvgText x={X(50.00000)} y={Y(67.70833)} size={F("footerText") * 0.9} fill="#d1fae5">daleelakelbanky.vercel.app</SvgText>
          </g>
        )}
    </svg>
  );
};
