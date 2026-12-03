import type { Metadata } from "next";
import { readFile } from "fs/promises";
import path from "path";
import ReelEditorClient from "@/components/reel-editor-client";
import { SITE_URL, generateSEOMetadata } from "@/lib/seo";

export const metadata: Metadata = generateSEOMetadata({
  title: "محرر ريلز الودائع البنكية",
  description: "محرر فيديو متكامل لتصميم ريلز الودائع البنكية مع الطبقات والموسيقى والمؤثرات وتصدير MP4.",
  keywords: ["الودائع البنكية", "محرر ريلز الودائع", "فيديو الودائع", "دليلك البنكي"],
  ogType: "website",
  canonical: `${SITE_URL}/deposites-poster`,
});

type BankDepositData = {
  banks?: Array<{
    id: string;
    name: string;
    logo?: string;
    deposits?: Array<{
      id: string;
      name: string;
      duration: number;
      interestRate: number;
      type: "monthly" | "maturity" | "upfront";
      minAmount: number;
      description?: string;
    }>;
  }>;
};

async function getPosterData() {
  const filePath = path.join(process.cwd(), "src", "data", "bank-deposits.json");
  const raw = await readFile(filePath, "utf8");
  const data = JSON.parse(raw) as BankDepositData;
  const cards = (data.banks ?? []).flatMap((bank) =>
    (bank.deposits ?? []).map((deposit) => ({
      id: deposit.id,
      eyebrow: bank.name,
      title: deposit.name.trim(),
      logo: bank.logo,
      rate: `${deposit.interestRate}% سنويًا`,
      details: [
        `المدة: ${deposit.duration % 12 === 0 ? deposit.duration / 12 + " سنة" : deposit.duration + " شهر"}`,
        `دورية الصرف: ${deposit.type === "monthly" ? "شهري" : deposit.type === "upfront" ? "مقدمًا" : "في نهاية المدة"}`,
        `الحد الأدنى: ${deposit.minAmount.toLocaleString("ar-EG")} جنيه`,
        "نوع العائد: ثابت",
        ...(deposit.description ? [deposit.description] : []),
      ],
    }))
  );

  return {
    type: "deposits" as const,
    title: "أفضل الودائع البنكية",
    subtitle: "تحديث أسعار عوائد الودائع",
    issueDate: new Date().toISOString().slice(0, 10),
    theme: "green",
    size: "story",
    cards,
  };
}

export default async function DepositsReelEditorPage() {
  const posterData = await getPosterData();

  return (
    <main className="min-h-screen bg-slate-950">
      <header className="mx-auto max-w-7xl px-4 py-5 text-center text-white">
        <h1 className="text-2xl font-extrabold">محرر ريلز الودائع — دليلك البنكي</h1>
        <p className="mt-2 text-sm text-slate-300">
          محرر مستقل للودائع، ببيانات الودائع المسجلة في الموقع، مع حفظ مشروع Default منفصل عن محرر الشهادات.
        </p>
      </header>
      <ReelEditorClient posterData={posterData} />
    </main>
  );
}
