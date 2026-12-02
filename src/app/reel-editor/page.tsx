import type { Metadata } from "next";
import ReelEditorClient from "@/components/reel-editor-client";

export const metadata: Metadata = {
  title: "محرر الريلز | دليلك البنكي",
  description: "محرر مرئي لتعديل طبقات وتصميمات ريلز دليلك البنكي قبل التصدير.",
  robots: { index: false, follow: false },
};

export default function ReelEditorPage() {
  return <ReelEditorClient />;
}
