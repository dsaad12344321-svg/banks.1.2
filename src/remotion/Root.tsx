import React from "react";
import { Composition } from "remotion";
import { PosterReel, getPosterReelDuration, POSTER_REEL_FPS } from "./PosterReel";

const sampleProps = {
  title: "أفضل شهادات الادخار",
  subtitle: "تحديث أسعار العائد",
  issueDate: "2026-11-30",
  theme: "green",
  size: "story" as const,
  cards: [{
    id: "sample",
    eyebrow: "البنك الأهلي المصري",
    title: "الشهادة البلاتينية",
    rate: "18.75%",
    details: ["المدة: 3 سنوات", "دورية الصرف: شهري", "نوع العائد: ثابت", "الحد الأدنى: 1,000 جنيه"],
  }],
};

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="DaleelakPosterReel"
      component={PosterReel}
      durationInFrames={getPosterReelDuration(sampleProps.cards.length)}
      fps={POSTER_REEL_FPS}
      width={1080}
      height={1920}
      defaultProps={sampleProps}
    />
  </>
);
