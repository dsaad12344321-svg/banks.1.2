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
  getEnabledCertificates,
  generateCaption,
  generatePracticalExample,
  getReturnTypeLabel,
  getPeriodLabel,
} from "@/lib/certificates-poster";

import CertificateSelection from "@/components/certificate-selection";

import CertificatePosterPreview from "@/components/certificate-poster-preview";

interface CertificatesPosterClientProps {
  banks: Bank[];
}

const STORAGE_KEY =
  "certificates-poster-settings";

export default function CertificatesPosterClient({
  banks,
}: CertificatesPosterClientProps) {
  const posterRef =
    useRef<HTMLDivElement>(null);

  const [settings, setSettings] =
    useState<PosterSettings>({
      issueDate: new Date()
        .toISOString()
        .slice(0, 10),

      theme: "green",

      size: "story",

      banks: createPosterBanks(
        banks
      ),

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

      const savedCertificates =
        new Map<string, boolean>(
          (parsed?.banks ?? []).flatMap(
            (bank: PosterBank) =>
              (bank.certificates ?? []).map(
                (certificate) => [
                  certificate.id,
                  Boolean(
                    certificate.enabled
                  ),
                ]
              )
          )
        );

      const mergedBanks =
        freshBanks.map((bank) => ({
          ...bank,

          certificates:
            bank.certificates.map(
              (certificate) => ({
                ...certificate,

                enabled:
                  savedCertificates.get(
                    certificate.id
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
      Selected Certificates
  =========================== */

  const selectedCertificates =
    useMemo(() => {
      return getEnabledCertificates(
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

  function updateCertificate(
    certificateId: string,
    enabled: boolean
  ) {
    setSettings((prev) => ({
      ...prev,

      banks: prev.banks.map(
        (bank) => ({
          ...bank,

          certificates:
            bank.certificates.map(
              (certificate) =>
                certificate.id ===
                certificateId
                  ? {
                      ...certificate,
                      enabled,
                    }
                  : certificate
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
        `certificates-${settings.issueDate}.png`;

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
          selectedCertificates,
          settings.showPracticalExample
        );

      window.opener.postMessage(
        {
          type:
            "DALEELAK_SOCIAL_POST",

          source:
            "certificates",

          title:
            "شهادات البنوك المصرية",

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
          selectedCertificates,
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

      <CertificateSelection
        banks={settings.banks}

        settings={settings}

        updateDate={updateDate}

        updateCertificate={
          updateCertificate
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
        <CertificatePosterPreview
          posterRef={posterRef}
          settings={settings}
          certificates={
            selectedCertificates
          }
          theme={currentTheme}
        />
      </div>

      </div>
      <PosterVideoStudio
        type="certificates"
        size={settings.size}
        title={selectedCertificates.length > 0 && selectedCertificates.every((certificate) => certificate.bankName === selectedCertificates[0]?.bankName) ? `شهادات ${selectedCertificates[0]?.bankName}` : "أفضل شهادات الادخار"}
        subtitle="تحديث أسعار العائد"
        issueDate={settings.issueDate}
        theme={settings.theme}
        cards={selectedCertificates.map((certificate) => ({
          id: certificate.id,
          eyebrow: certificate.bankName,
          title: certificate.name,
          logo: certificate.bankLogo,
          rate: `${certificate.interestRate}%`,
          details: [
            `المدة: ${certificate.duration % 12 === 0 ? certificate.duration / 12 + " سنوات" : certificate.duration + " شهر"}`,
            `دورية الصرف: ${getPeriodLabel(certificate.type)}`,
            `نوع العائد: ${getReturnTypeLabel(certificate.returnType, certificate.compound)}`,
            `الحد الأدنى: ${certificate.minAmount.toLocaleString("ar-EG")} جنيه`,
          ],
          example: settings.showPracticalExample ? generatePracticalExample(certificate) : undefined,
        }))}
      />
      <PosterReelEditor type="certificates" size={settings.size} title={selectedCertificates.length > 0 && selectedCertificates.every((certificate) => certificate.bankName === selectedCertificates[0]?.bankName) ? `شهادات ${selectedCertificates[0]?.bankName}` : "أفضل شهادات الادخار"} subtitle={"تحديث أسعار العائد"} issueDate={settings.issueDate} theme={settings.theme} cards={selectedCertificates.map((certificate) => ({ id: certificate.id, eyebrow: certificate.bankName, title: certificate.name, logo: certificate.bankLogo, rate: `${certificate.interestRate}%`, details: [`المدة: ${certificate.duration % 12 === 0 ? certificate.duration / 12 + " سنوات" : certificate.duration + " شهر"}`, `دورية الصرف: ${getPeriodLabel(certificate.type)}`, `نوع العائد: ${getReturnTypeLabel(certificate.returnType, certificate.compound)}`, `الحد الأدنى: ${certificate.minAmount.toLocaleString("ar-EG")} جنيه`], example: settings.showPracticalExample ? generatePracticalExample(certificate) : undefined }))} />
    </div>
  );
}