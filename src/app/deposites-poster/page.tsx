import type { Metadata } from "next";
import { readFile } from "fs/promises";
import path from "path";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import DepositsPosterClient from "@/components/deposits-poster-client";
import type { Bank } from "@/lib/deposits-poster";
import { SITE_URL, generateSEOMetadata } from "@/lib/seo";

export const metadata: Metadata = generateSEOMetadata({
  title: "منشئ منشورات الودائع",
  description: "أنشئ منشورات احترافية تضم أي عدد من الودائع من مختلف البنوك المصرية بجودة عالية جاهزة للنشر على فيسبوك وإنستجرام وتيك توك ويوتيوب.",
  keywords: ["الودائع البنكية", "أفضل الودائع", "منشئ منشورات الودائع", "ودائع البنك الأهلي", "ودائع بنك مصر", "Deposits Poster Studio"],
  ogType: "website",
  canonical: `${SITE_URL}/deposites-poster`,
});

async function getBankData(): Promise<Bank[]> {
  try {
    const filePath = path.join(process.cwd(), "src", "data", "bank-deposits.json");
    const raw = await readFile(filePath, "utf8");
    const data = JSON.parse(raw);
    return data.banks ?? [];
  } catch (error) {
    console.error("Failed to load bank deposits", error);
    return [];
  }
}

export default async function DepositsPosterPage() {
  const banks = await getBankData();
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto max-w-7xl px-4 py-10">
        <header className="mb-10 text-center">
          <h1 className="mb-4 text-4xl font-extrabold tracking-tight">منشئ منشورات الودائع</h1>
          <p className="mx-auto max-w-3xl text-lg text-muted-foreground">
            أنشئ منشورات احترافية تضم أى عدد من الودائع من مختلف البنوك المصرية بجودة عالية جاهزة للنشر على فيسبوك وإنستجرام وتيك توك ويوتيوب.
          </p>
        </header>
        <Card className="border-2">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">deposits Poster Studio</CardTitle>
            <CardDescription>
              اختر الودائع التى تريدها، ثم قم بتنزيل الصورة أو نسخ النص الجاهز للنشر.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DepositsPosterClient banks={banks} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
