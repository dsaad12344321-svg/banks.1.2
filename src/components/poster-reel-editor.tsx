"use client";

import { useState } from "react";
import ReelEditorClient from "@/components/reel-editor-client";

export default function PosterReelEditor() {
  const [open, setOpen] = useState(false);

  return (
    <section className="mt-8 overflow-hidden rounded-2xl border-2 border-emerald-700/30 bg-card">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-4 p-5 text-right transition-colors hover:bg-muted/50"
      >
        <span>
          <span className="block text-lg font-extrabold">محرر الريلز</span>
          <span className="mt-1 block text-sm text-muted-foreground">
            افتح المحرر المتقدم لتحويل تصميم المنشور إلى ريل قابل للتحرير والتصدير.
          </span>
        </span>
        <span className="shrink-0 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-bold text-white">
          {open ? "إغلاق المحرر ▲" : "فتح المحرر ▼"}
        </span>
      </button>

      {open && (
        <div className="border-t border-border">
          <ReelEditorClient />
        </div>
      )}
    </section>
  );
}
