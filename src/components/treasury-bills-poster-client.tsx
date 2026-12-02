"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { usePosterFit } from "@/hooks/use-poster-fit";
import { getPosterLayout } from "@/lib/poster-layout";

import { toPng } from "html-to-image";
import { toast } from "sonner";
import PosterVideoStudio from "@/components/poster-video-studio";
import PosterReelEditor from "@/components/poster-reel-editor";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  DEFAULT_INVESTMENT_AMOUNT,
  POSTER_SIZES,
  POSTER_THEMES,
  PosterSettings,
  PosterSize,
  PosterTheme,
  TreasuryBillInput,
  calculateBills,
  createDefaultBills,
  generateCaption,
} from "@/lib/treasury-bills";

import Image from "next/image";

const STORAGE_KEY = "treasury-poster-settings";

export default function TreasuryBillsPosterClient() {
  const posterRef = useRef<HTMLDivElement>(null);
  const posterContentRef = useRef<HTMLDivElement>(null);

  const [settings, setSettings] =
    useState<PosterSettings>({
      issueDate: new Date()
        .toISOString()
        .slice(0, 10),

      theme: "green",

      size: "story",

      bills: createDefaultBills(),
    });

  /* ===========================
      Local Storage
  =========================== */

  useEffect(() => {
    const saved =
      localStorage.getItem(STORAGE_KEY);

    if (!saved) return;

    try {
      const parsed = JSON.parse(saved);

      const size =
        parsed?.size &&
        parsed.size in POSTER_SIZES
          ? parsed.size
          : "story";

      // Merge saved settings with current defaults so newly added
      // bill durations (such as 357 days) appear for existing users.
      const savedBills = Array.isArray(parsed?.bills)
        ? parsed.bills as TreasuryBillInput[]
        : [];

      const bills = createDefaultBills().map((defaultBill) => {
        const savedBill = savedBills.find(
          (bill) => bill.days === defaultBill.days
        );

        return savedBill
          ? { ...defaultBill, ...savedBill }
          : defaultBill;
      });

      setSettings({
        ...parsed,
        size,
        bills,
      });
    } catch {}
  }, []);

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(settings)
    );
  }, [settings]);

  /* ===========================
      Calculations
  =========================== */

  const results = useMemo(() => {
    return calculateBills(
      DEFAULT_INVESTMENT_AMOUNT,
      settings.bills
    );
  }, [settings]);

  const currentTheme =
    POSTER_THEMES[settings.theme];

  const currentSize =
    POSTER_SIZES[settings.size];

  const layout =
    getPosterLayout(settings.size);

  const fitScale = usePosterFit(
    posterContentRef,
    currentSize.previewWidth,
    currentSize.previewHeight
  );

  /* ===========================
      Update Helpers
  =========================== */

  function updateBill(
    days: number,
    changes: Partial<TreasuryBillInput>
  ) {
    setSettings((prev) => ({
      ...prev,

      bills: prev.bills.map((bill) =>
        bill.days === days
          ? {
              ...bill,
              ...changes,
            }
          : bill
      ),
    }));
  }

  function updateTheme(
    theme: PosterTheme
  ) {
    setSettings((prev) => ({
      ...prev,
      theme,
    }));
  }

  function updateSize(
    size: PosterSize
  ) {
    setSettings((prev) => ({
      ...prev,
      size,
    }));
  }

  function updateDate(
    date: string
  ) {
    setSettings((prev) => ({
      ...prev,
      issueDate: date,
    }));
  }

  /* ===========================
      Download Poster
  =========================== */

  async function downloadPoster() {
    if (!posterRef.current) return;

    const node = posterRef.current;

    const dataUrl = await toPng(node, {
      pixelRatio: 1,
      cacheBust: true,

      width: currentSize.previewWidth,
      height: currentSize.previewHeight,

      canvasWidth: currentSize.width,
      canvasHeight: currentSize.height,

      style: {
        margin: "0",
        transform: "none",
      },
    });

    const link =
      document.createElement("a");

    link.download = `treasury-${settings.issueDate}.png`;

    link.href = dataUrl;

    link.click();

    toast.success(
      "تم تحميل الصورة بنجاح"
    );
  }

  /* ===========================
      Send To Social Dashboard
  =========================== */

  async function sendToSocialDashboard() {
    if (!posterRef.current) return;

    if (!window.opener) {
      toast.error(
        "افتح منشئ البوست من Social Dashboard أولاً"
      );
      return;
    }

    try {
      const node = posterRef.current;

      const image = await toPng(node, {
        pixelRatio: 1,
        cacheBust: true,

        width: currentSize.previewWidth,
        height: currentSize.previewHeight,

        canvasWidth: currentSize.width,
        canvasHeight: currentSize.height,

        style: {
          margin: "0",
          transform: "none",
        },
      });

      const caption = generateCaption(
        settings.issueDate,
        results
      );

      window.opener.postMessage(
        {
          type: "DALEELAK_SOCIAL_POST",
          source: "treasury",
          title: "أذون الخزانة المصرية",
          caption,
          image,
        },
        "*"
      );

      toast.success(
        "تم إرسال البوستر والكابشن إلى Social Dashboard"
      );
    } catch (error) {
      console.error(error);

      toast.error(
        "تعذر إرسال البوست إلى Social Dashboard"
      );
    }
  }

  /* ===========================
      Copy Caption
  =========================== */

  async function copyCaption() {
    await navigator.clipboard.writeText(
      generateCaption(
        settings.issueDate,
        results
      )
    );

    toast.success(
      "تم نسخ النص"
    );
  }

  /* ===========================
      Reset
  =========================== */

  function resetSettings() {
    setSettings({
      issueDate: new Date()
        .toISOString()
        .slice(0, 10),

      theme: "green",

      size: "story",

      bills: createDefaultBills(),
    });

    toast.success(
      "تم إعادة ضبط الإعدادات"
    );
  }

  /* ===========================
      UI
  =========================== */

  return (
    <div className="space-y-8">
      <div className="grid gap-8 lg:grid-cols-[380px_1fr]">

      {/* =======================================
          Control Panel
      ======================================== */}

      <Card className="p-6">

        <div className="space-y-6">

          {/* Date */}

          <div>
            <Label className="mb-2 block">
              تاريخ الإصدار
            </Label>

            <Input
              type="date"
              value={settings.issueDate}
              onChange={(e) =>
                updateDate(e.target.value)
              }
            />
          </div>

          {/* Bills */}

          <div>
            <Label className="mb-4 block">
              بيانات الأذون
            </Label>

            <div className="space-y-4">

              {settings.bills.map((bill) => (

                <Card
                  key={bill.days}
                  className="p-4"
                >

                  <div className="flex items-center justify-between">

                    <div>

                      <h4 className="font-bold">
                        {bill.days} يوم
                      </h4>

                      <p className="text-xs text-muted-foreground">
                        سعر العائد
                      </p>

                    </div>

                    <input
                      type="checkbox"
                      checked={bill.enabled}
                      onChange={(e) =>
                        updateBill(bill.days, {
                          enabled:
                            e.target.checked,

                          status:
                            e.target.checked
                              ? "available"
                              : "hidden",
                        })
                      }
                    />

                  </div>

                  <Input
                    className="mt-4"
                    type="number"
                    step="0.01"
                    value={bill.rate}
                    disabled={!bill.enabled}
                    onChange={(e) =>
                      updateBill(bill.days, {
                        rate: Number(
                          e.target.value
                        ),
                      })
                    }
                  />

                </Card>

              ))}

            </div>
          </div>

          {/* Theme */}

          <div>

            <Label className="mb-3 block">
              لون التصميم
            </Label>

            <div className="grid grid-cols-3 gap-2">

              {(Object.keys(
                POSTER_THEMES
              ) as PosterTheme[]).map(
                (theme) => (

                  <Button
                    key={theme}
                    variant={
                      settings.theme === theme
                        ? "default"
                        : "outline"
                    }
                    onClick={() =>
                      updateTheme(theme)
                    }
                  >
                    {POSTER_THEMES[theme].name}
                  </Button>

                )
              )}

            </div>
          </div>

          {/* Size */}

          <div>

            <Label className="mb-3 block">
              مقاس الصورة
            </Label>

            <div className="grid grid-cols-2 gap-2">

              {(Object.keys(
                POSTER_SIZES
              ) as PosterSize[]).map(
                (size) => (

                  <Button
                    key={size}
                    variant={
                      settings.size === size
                        ? "default"
                        : "outline"
                    }
                    onClick={() =>
                      updateSize(size)
                    }
                  >
                    {POSTER_SIZES[size].label}
                  </Button>

                )
              )}

            </div>
          </div>

          {/* Actions */}

          <div className="space-y-2 pt-4">

            <Button
              className="w-full"
              onClick={downloadPoster}
            >
              تحميل الصورة
            </Button>

            <Button
              variant="outline"
              className="w-full"
              onClick={copyCaption}
            >
              نسخ النص
            </Button>

            <Button
              variant="outline"
              className="w-full"
              onClick={sendToSocialDashboard}
            >
              إرسال إلى Social Dashboard
            </Button>

            <Button
              variant="secondary"
              className="w-full"
              onClick={resetSettings}
            >
              إعادة ضبط
            </Button>

          </div>

        </div>

      </Card>

      {/* =======================================
          Poster Preview
      ======================================== */}

      <div className="overflow-auto rounded-xl border bg-muted/20 p-6">

        <div
          ref={posterRef}
          className={`
            relative
            mx-auto
            overflow-hidden
            rounded-3xl
            ${currentTheme.background}
            shadow-2xl
          `}
          style={{
            width: `${currentSize.previewWidth}px`,
            height: `${currentSize.previewHeight}px`,
          }}
        >

          <div
            ref={posterContentRef}
            className={currentTheme.background}
            style={{
              position: "absolute",
              top: 0,
              left: "50%",
              width: `${currentSize.previewWidth}px`,
              transform: `translateX(-50%) scale(${fitScale})`,
              transformOrigin: "top center",
            }}
          >

            {/* =================================
                Header
            ================================= */}

            <div
              className={`${currentTheme.header} text-center text-white`}
              style={{
                padding: `${layout.headerY}px ${layout.headerX}px`,
              }}
            >

              <div
                className="flex justify-center"
                style={{
                  marginBottom:
                    layout.logoBottom,
                }}
              >

                <div
                  className="
                    flex
                    items-center
                    justify-center
                    rounded-full
                    bg-white
                    shadow-lg
                  "
                  style={{
                    width:
                      layout.logoBox,

                    height:
                      layout.logoBox,
                  }}
                >

                  <Image
                    src="/logo.png"
                    alt="دليلك البنكي"
                    width={layout.logo}
                    height={layout.logo}
                  />

                </div>

              </div>

              <h1
                className="font-extrabold"
                style={{
                  fontSize:
                    layout.title,

                  lineHeight: 1.2,
                }}
              >
                أذون الخزانة المصرية
              </h1>

              <p
                className="opacity-90"
                style={{
                  marginTop:
                    layout.subtitleTop,

                  fontSize:
                    layout.subtitle,
                }}
              >
                العروض المقبولة
              </p>

            </div>

            {/* =================================
                Date
            ================================= */}

            <div
              className="text-center"
              style={{
                padding: `${layout.dateY}px ${layout.dateX}px`,
              }}
            >

              <p
                className="text-muted-foreground"
                style={{
                  fontSize:
                    layout.dateLabel,
                }}
              >
                تاريخ الإصدار
              </p>

              <h2
                className={`font-bold ${currentTheme.title}`}
                style={{
                  marginTop:
                    layout.dateTop,

                  fontSize:
                    layout.date,

                  lineHeight: 1.2,
                }}
              >
                {settings.issueDate}
              </h2>

            </div>

            {/* =================================
                Bills Grid
            ================================= */}

            <div
              className={`
                grid
                ${
                  results.length <= 1
                    ? "grid-cols-1"
                    : "grid-cols-2"
                }
              `}
              style={{
                gap:
                  layout.gridGap,

                paddingLeft:
                  layout.gridX,

                paddingRight:
                  layout.gridX,

                paddingBottom:
                  layout.gridBottom,
              }}
            >

              {results.map((bill) => (

                <div
                  key={bill.days}
                  className={`
                    border-2
                    ${currentTheme.card}
                    ${currentTheme.border}
                    ${currentTheme.shadow}
                  `}
                  style={{
                    borderRadius:
                      layout.cardRadius,

                    padding:
                      layout.cardPadding,
                  }}
                >

                  <div
                    className={`text-center font-bold ${currentTheme.title}`}
                    style={{
                      marginBottom:
                        layout.cardBankBottom,

                      fontSize:
                        layout.bankName,

                      lineHeight: 1.2,
                    }}
                  >
                    {bill.days} يوم
                  </div>

                  <div
                    className="flex flex-col"
                    style={{
                      gap:
                        layout.detailGap,

                      fontSize:
                        layout.detailText,
                    }}
                  >

                    <div className="flex justify-between gap-3">

                      <span>
                        العائد
                      </span>

                      <strong>
                        {bill.rate.toFixed(3)}%
                      </strong>

                    </div>

                    <div className="flex justify-between gap-3">

                      <span>
                        صافى الربح
                      </span>

                      <strong className="text-green-600">
                        {bill.netProfit.toLocaleString(
                          "ar-EG",
                          {
                            minimumFractionDigits: 2,
                          }
                        )}
                      </strong>

                    </div>

                    <div className="flex justify-between gap-3">

                      <span>
                        الضريبة
                      </span>

                      <strong>
                        {bill.tax.toLocaleString(
                          "ar-EG",
                          {
                            minimumFractionDigits: 2,
                          }
                        )}
                      </strong>

                    </div>

                    <div className="flex justify-between gap-3">

                      <span>
                        المبلغ المستثمر
                      </span>

                      <strong>
                        {DEFAULT_INVESTMENT_AMOUNT.toLocaleString(
                          "ar-EG"
                        )}
                      </strong>

                    </div>

                  </div>

                </div>

              ))}

            </div>

            {/* =================================
                Footer
            ================================= */}

            <div
              className="border-t bg-white text-center"
              style={{
                padding: `${layout.footerY}px ${layout.footerX}px`,
              }}
            >

              <div
                className="font-bold"
                style={{
                  fontSize:
                    layout.footerTitle,
                }}
              >
                تطبيق دليلك البنكى
              </div>

              <div
                className="text-muted-foreground"
                style={{
                  marginTop:
                    layout.footerTextTop,

                  fontSize:
                    layout.footerText,
                }}
              >
                daleelakelbanky.vercel.app
              </div>

            </div>

          </div>

        </div>

      </div>

      </div>
      <PosterVideoStudio
        type="treasury"
        size={settings.size}
        title="أذون الخزانة المصرية"
        subtitle="العروض المقبولة"
        issueDate={settings.issueDate}
        theme={settings.theme}
        cards={results.map((bill) => ({
          id: String(bill.days),
          eyebrow: "أذون الخزانة المصرية",
          title: `أجل ${bill.days} يوم`,
          rate: `${bill.rate.toFixed(2)}%`,
          details: [
            `صافي الربح: ${bill.netProfit.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} جنيه`,
            `الضريبة: ${bill.tax.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} جنيه`,
            `المبلغ المستثمر: ${bill.amount.toLocaleString("ar-EG")} جنيه`,
            "جميع الحسابات بعد خصم الضريبة",
          ],
        }))}
      />
      <PosterReelEditor type="treasury" size={settings.size} title={"أذون الخزانة المصرية"} subtitle={"العروض المقبولة"} issueDate={settings.issueDate} theme={settings.theme} cards={results.map((bill) => ({ id: String(bill.days), eyebrow: "أذون الخزانة المصرية", title: `أجل ${bill.days} يوم`, rate: `${bill.rate.toFixed(2)}%`, details: [`صافي الربح: ${bill.netProfit.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} جنيه`, `الضريبة: ${bill.tax.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} جنيه`, `المبلغ المستثمر: ${bill.amount.toLocaleString("ar-EG")} جنيه`, "جميع الحسابات بعد خصم الضريبة"] }))} />
    </div>
  );
}