"use client";

import React, { useMemo, useState } from "react";
import { Player } from "@remotion/player";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PosterReel, getPosterReelDuration, POSTER_REEL_FPS, type ReelCardData } from "@/remotion/PosterReel";
import { POSTER_DIMENSIONS, type PosterLayoutSize } from "@/lib/poster-layout";

type PosterVideoSize = PosterLayoutSize;

interface PosterVideoStudioProps {
  type: "certificates" | "deposits" | "treasury";
  title: string;
  subtitle: string;
  issueDate: string;
  theme: string;
  size: PosterVideoSize;
  cards: ReelCardData[];
}

export default function PosterVideoStudio(props: PosterVideoStudioProps) {
  const [open, setOpen] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [progress, setProgress] = useState(0);
  const dimensions = POSTER_DIMENSIONS[props.size] ?? POSTER_DIMENSIONS.story;
  const durationInFrames = useMemo(() => getPosterReelDuration(props.cards.length), [props.cards.length]);
  const inputProps = useMemo(() => ({
    title: props.title,
    subtitle: props.subtitle,
    issueDate: props.issueDate,
    theme: props.theme,
    size: props.size,
    cards: props.cards,
    width: dimensions.width,
    height: dimensions.height,
  }), [props.title, props.subtitle, props.issueDate, props.theme, props.size, props.cards, dimensions.width, dimensions.height]);

  const exportVideo = async () => {
    if (!props.cards.length) {
      toast.error("اختر عنصراً واحداً على الأقل قبل إنشاء الفيديو");
      return;
    }
    setRendering(true);
    setProgress(0);
    try {
      // The preview can appear before Google Fonts finishes loading. Wait for
      // every weight used by the reel so the exported MP4 matches the preview.
      await Promise.all(
        ["400", "500", "700", "800", "900"].map((weight) =>
          document.fonts.load(`${weight} 32px Cairo`).catch(() => [])
        )
      );
      await document.fonts.ready;
      const { renderMediaOnWeb } = await import("@remotion/web-renderer");
      const result = await renderMediaOnWeb({
        composition: {
          id: "DaleelakPosterReel",
          component: PosterReel,
          durationInFrames,
          fps: POSTER_REEL_FPS,
          width: dimensions.width,
          height: dimensions.height,
        },
        inputProps,
        container: "mp4",
        videoCodec: "h264",
        videoBitrate: "high",
        onProgress: ({ progress: nextProgress }) => setProgress(Math.round(nextProgress * 100)),
      });
      const blob = await result.getBlob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `daleelak-${props.type}-${props.issueDate}.mp4`;
      anchor.click();
      URL.revokeObjectURL(url);
      toast.success("تم إنشاء فيديو MP4 بنجاح");
    } catch (error) {
      console.error("Remotion browser render failed", error);
      toast.error("تعذر تصدير الفيديو. استخدم أحدث إصدار من Chrome أو Edge وتأكد من دعم WebCodecs.");
    } finally {
      setRendering(false);
      setProgress(0);
    }
  };

  return (
    <>
      <section className="rounded-xl border bg-card p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-bold">تحويل المنشور إلى Reel</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              معاينة متحركة وتصدير MP4 بنفس مقاس المنشور المحدد: {dimensions.label}.
            </p>
          </div>
          <Button type="button" onClick={() => setOpen(true)} disabled={!props.cards.length}>
            إنشاء Reel
          </Button>
        </div>
        {!props.cards.length && (
          <p className="mt-3 text-sm text-amber-600">اختر شهادة أو وديعة أو أجلاً واحداً على الأقل لتفعيل إنشاء الفيديو.</p>
        )}
      </section>

      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-2 sm:p-4" role="dialog" aria-modal="true" aria-label="معاينة الريل">
          <div className="flex h-[96dvh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl bg-background shadow-2xl">
            <div className="flex shrink-0 items-center justify-between border-b p-3 sm:p-4">
              <div>
                <h3 className="font-bold">معاينة Reel — دليلك البنكي</h3>
                <p className="text-xs text-muted-foreground">مدة تقريبية: {Math.round(durationInFrames / POSTER_REEL_FPS)} ثانية</p>
              </div>
              <Button type="button" variant="ghost" onClick={() => !rendering && setOpen(false)} disabled={rendering}>إغلاق</Button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 overflow-auto bg-muted/40 p-2 sm:p-4 md:flex-row md:gap-6">
              <div className="flex min-h-0 min-w-0 flex-1 items-center justify-center">
                <div className="max-h-full max-w-full overflow-hidden rounded-xl bg-black shadow-xl" style={{ aspectRatio: `${dimensions.width} / ${dimensions.height}`, width: "min(100%, 92vw)", maxHeight: "82dvh" }}>
                  <Player
                    component={PosterReel}
                    inputProps={inputProps}
                    durationInFrames={durationInFrames}
                    compositionWidth={dimensions.width}
                    compositionHeight={dimensions.height}
                    fps={POSTER_REEL_FPS}
                    controls
                    style={{ width: "100%", height: "100%" }}
                  />
                </div>
              </div>
              <div className="w-full shrink-0 max-w-sm space-y-3 rounded-xl border bg-card p-4 md:max-h-full md:overflow-y-auto">
                <h4 className="font-semibold">تصدير الفيديو</h4>
                <p className="text-sm text-muted-foreground">سيتم إنشاء ملف MP4 داخل المتصفح. لا يحتاج ذلك إلى إعداد خادم تصيير منفصل، لكنه يتطلب متصفحاً يدعم WebCodecs وذاكرة كافية للفيديوهات الطويلة.</p>
                <Button className="w-full" type="button" onClick={exportVideo} disabled={rendering || !props.cards.length}>
                  {rendering ? `جارٍ التصدير… ${progress}%` : "تصدير MP4"}
                </Button>
                {rendering && (
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
                  </div>
                )}
                <p className="text-xs text-muted-foreground">الصيغة: MP4 · H.264 · 30 FPS · {dimensions.width}×{dimensions.height}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
