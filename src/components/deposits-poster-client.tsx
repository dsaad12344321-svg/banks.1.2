"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { toPng } from "html-to-image";

import { toast } from "sonner";
import PosterVideoStudio from "@/components/poster-video-studio";
import PosterReelEditor from "@/components/poster-reel-editor";

import {
  Bank,
  PosterSettings,
  PosterBank,
  POSTER_THEMES,
  POSTER_SIZES,
  createPosterBanks,
  getEnabledDeposits,
  generateCaption,
  generatePracticalExample,
  getReturnTypeLabel,
  getPeriodLabel,
} from "@/lib/deposits-poster";

import DepositSelection from "@/components/deposit-selection";

import DepositPosterPreview from "@/components/deposit-poster-preview";

interface DepositsPosterClientProps {
  banks: Bank[];
}

const STORAGE_KEY =
  "deposits-poster-settings";

export default function DepositsPosterClient({
  banks,
}: DepositsPosterClientProps) {
  const posterRef =
    useRef<HTMLDivElement>(null);

  const [settings, setSettings] =
    useState<PosterSettings>({
      issueDate: new Date()
        .toISOString()
        .slice(0, 10),

      theme: "green",

      size: "story",

      banks:
        createPosterBanks(banks),

      showPracticalExample: false,
    });

  /* ===========================
      Local Storage
  =========================== */

  useEffect(() => {
    const saved =
      localStorage.getItem(
        STORAGE_KEY
      );

    if (!saved) return;

    try {
      const parsed =
        JSON.parse(saved);

      const freshBanks =
        createPosterBanks(banks);

      const savedDeposits =
        new Map<string, boolean>(
          (parsed?.banks ?? []).flatMap(
            (bank: PosterBank) =>
              (bank.deposits ?? []).map(
                (deposit) => [
                  deposit.id,
                  Boolean(
                    deposit.enabled
                  ),
                ]
              )
          )
        );

      const mergedBanks =
        freshBanks.map((bank) => ({
          ...bank,

          deposits:
            bank.deposits.map(
              (deposit) => ({
                ...deposit,

                enabled:
                  savedDeposits.get(
                    deposit.id
                  ) ?? false,
              })
            ),
        }));

      const size =
        parsed?.size &&
        parsed.size in POSTER_SIZES
          ? parsed.size
          : "story";

      setSettings({
        issueDate:
          parsed?.issueDate ??
          new Date()
            .toISOString()
            .slice(0, 10),

        theme:
          parsed?.theme ?? "green",

        size,

        banks: mergedBanks,

        showPracticalExample:
          Boolean(
            parsed?.showPracticalExample
          ),
      });
    } catch {
      setSettings((prev) => ({
        ...prev,

        banks:
          createPosterBanks(banks),

        showPracticalExample: false,
      }));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(settings)
    );
  }, [settings]);

  /* ===========================
      Selected Deposits
  =========================== */

  const selectedDeposits =
    useMemo(() => {
      return getEnabledDeposits(
        settings.banks
      );
    }, [settings.banks]);

  const currentTheme =
    POSTER_THEMES[
      settings.theme
    ];

  const currentSize =
    POSTER_SIZES[
      settings.size
    ];

  /* ===========================
      Update Helpers
  =========================== */

  function updateDeposit(
    depositId: string,
    enabled: boolean
  ) {
    setSettings((prev) => ({
      ...prev,

      banks: prev.banks.map(
        (bank) => ({
          ...bank,

          deposits:
            bank.deposits.map(
              (deposit) =>
                deposit.id ===
                depositId
                  ? {
                      ...deposit,
                      enabled,
                    }
                  : deposit
            ),
        })
      ),
    }));
  }

  function updatePracticalExample(
    enabled: boolean
  ) {
    setSettings((prev) => ({
      ...prev,
      showPracticalExample:
        enabled,
    }));
  }

  function updateTheme(
    theme: PosterSettings["theme"]
  ) {
    setSettings((prev) => ({
      ...prev,
      theme,
    }));
  }

  function updateSize(
    size: PosterSettings["size"]
  ) {
    setSettings((prev) => ({
      ...prev,
      size,
    }));
  }

  function updateDate(
    issueDate: string
  ) {
    setSettings((prev) => ({
      ...prev,
      issueDate,
    }));
  }

  /* ===========================
      Download Poster
  =========================== */

  async function downloadPoster() {
    if (!posterRef.current) return;

    try {
      const dataUrl =
        await toPng(
          posterRef.current,
          {
            pixelRatio: 1,
            cacheBust: true,

            width:
              currentSize.previewWidth,

            height:
              currentSize.previewHeight,

            canvasWidth:
              currentSize.width,

            canvasHeight:
              currentSize.height,

            style: {
              margin: "0",
              transform: "none",
            },
          }
        );

      const link =
        document.createElement("a");

      link.download =
        `deposits-${settings.issueDate}.png`;

      link.href = dataUrl;

      link.click();

      toast.success(
        "تم تحميل الصورة بنجاح"
      );
    } catch (error) {
      console.error(error);

      toast.error(
        "حدث خطأ أثناء إنشاء الصورة"
      );
    }
  }

  /* ===========================
      Sender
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
      const image =
        await toPng(
          posterRef.current,
          {
            pixelRatio: 1,
            cacheBust: true,

            width:
              currentSize.previewWidth,

            height:
              currentSize.previewHeight,

            canvasWidth:
              currentSize.width,

            canvasHeight:
              currentSize.height,

            style: {
              margin: "0",
              transform: "none",
            },
          }
        );

      const caption =
        generateCaption(
          settings.issueDate,
          selectedDeposits,
          settings.showPracticalExample
        );

      window.opener.postMessage(
        {
          type:
            "DALEELAK_SOCIAL_POST",

          source:
            "deposits",

          title:
            "ودائع البنوك المصرية",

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
    try {
      await navigator.clipboard.writeText(
        generateCaption(
          settings.issueDate,
          selectedDeposits,
          settings.showPracticalExample
        )
      );

      toast.success(
        "تم نسخ النص"
      );
    } catch {
      toast.error(
        "تعذر نسخ النص"
      );
    }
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

      banks:
        createPosterBanks(banks),

      showPracticalExample: false,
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

      <DepositSelection
        banks={settings.banks}

        settings={settings}

        updateDate={updateDate}

        updateDeposit={
          updateDeposit
        }

        updatePracticalExample={
          updatePracticalExample
        }

        updateTheme={updateTheme}

        updateSize={updateSize}

        downloadPoster={
          downloadPoster
        }

        copyCaption={copyCaption}

        sendToSocialDashboard={
          sendToSocialDashboard
        }

        resetSettings={
          resetSettings
        }
      />

      <div className="overflow-auto rounded-xl border bg-muted/20 p-6">
        <DepositPosterPreview
          posterRef={posterRef}
          settings={settings}
          deposits={
            selectedDeposits
          }
          theme={currentTheme}
        />
      </div>

      </div>
      <PosterVideoStudio
        type="deposits"
        size={settings.size}
        title={selectedDeposits.length > 0 && selectedDeposits.every((deposit) => deposit.bankName === selectedDeposits[0]?.bankName) ? `ودائع ${selectedDeposits[0]?.bankName}` : "أفضل الودائع البنكية"}
        subtitle="تحديث أسعار عوائد الودائع"
        issueDate={settings.issueDate}
        theme={settings.theme}
        cards={selectedDeposits.map((deposit) => ({
          id: deposit.id,
          eyebrow: deposit.bankName,
          title: deposit.name,
          logo: deposit.bankLogo,
          rate: `${deposit.interestRate}%`,
          details: [
            `المدة: ${deposit.duration % 12 === 0 ? deposit.duration / 12 + " سنوات" : deposit.duration + " شهر"}`,
            `دورية الصرف: ${getPeriodLabel(deposit.type)}`,
            `نوع العائد: ${getReturnTypeLabel(deposit.returnType)}`,
            `الحد الأدنى: ${deposit.minAmount.toLocaleString("ar-EG")} جنيه`,
          ],
          example: settings.showPracticalExample ? generatePracticalExample(deposit) : undefined,
        }))}
      />
      <PosterReelEditor type="deposits" size={settings.size} title={selectedDeposits.length > 0 && selectedDeposits.every((deposit) => deposit.bankName === selectedDeposits[0]?.bankName) ? `ودائع ${selectedDeposits[0]?.bankName}` : "أفضل الودائع البنكية"} subtitle={"تحديث أسعار عوائد الودائع"} issueDate={settings.issueDate} theme={settings.theme} cards={selectedDeposits.map((deposit) => ({ id: deposit.id, eyebrow: deposit.bankName, title: deposit.name, logo: deposit.bankLogo, rate: `${deposit.interestRate}%`, details: [`المدة: ${deposit.duration % 12 === 0 ? deposit.duration / 12 + " سنوات" : deposit.duration + " شهر"}`, `دورية الصرف: ${getPeriodLabel(deposit.type)}`, `نوع العائد: ${getReturnTypeLabel(deposit.returnType)}`, `الحد الأدنى: ${deposit.minAmount.toLocaleString("ar-EG")} جنيه`], example: settings.showPracticalExample ? generatePracticalExample(deposit) : undefined }))} />
    </div>
  );
}