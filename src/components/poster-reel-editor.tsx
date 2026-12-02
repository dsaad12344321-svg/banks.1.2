"use client";
import { useState } from "react";
import ReelEditorClient from "@/components/reel-editor-client";
import type { ReelCardData } from "@/remotion/PosterReel";
import type { PosterLayoutSize } from "@/lib/poster-layout";
interface Props { type:"certificates"|"deposits"|"treasury"; title:string; subtitle:string; issueDate:string; theme:string; size:PosterLayoutSize; cards:ReelCardData[] }
export default function PosterReelEditor(props:Props) {
 const [open,setOpen]=useState(false);
 const category=props.type==="certificates"?"الشهادات":props.type==="deposits"?"الودائع":"أذون الخزانة";
 return <section className="mt-8 overflow-hidden rounded-2xl border-2 border-emerald-700/30 bg-card">
  <button type="button" onClick={()=>setOpen(v=>!v)} aria-expanded={open} className="flex w-full items-center justify-between gap-4 p-5 text-right transition-colors hover:bg-muted/50">
   <span><span className="block text-lg font-extrabold">محرر الريلز — {category}</span><span className="mt-1 block text-sm text-muted-foreground">يستخدم بيانات العناصر المختارة حاليًا في هذا البوستر.</span></span>
   <span className="shrink-0 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-bold text-white">{open?"إغلاق المحرر ▲":"فتح المحرر ▼"}</span>
  </button>
  {open&&<div className="border-t border-border"><ReelEditorClient key={props.type} posterData={props}/></div>}
 </section>;
}