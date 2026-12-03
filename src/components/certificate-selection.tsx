"use client";
import {useState} from "react";
import Image from "next/image";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PosterBank,PosterSettings,PosterTheme,POSTER_THEMES,getReturnTypeLabel,getPeriodLabel } from "@/lib/certificates-poster";
interface Props {banks:PosterBank[];settings:PosterSettings;updateDate:(date:string)=>void;updateCertificate:(id:string,selected:boolean)=>void;updatePracticalExample:(enabled:boolean)=>void;updateTheme:(theme:PosterTheme)=>void;copyCaption:()=>void}
export default function CertificateSelection({banks,settings,updateDate,updateCertificate,updatePracticalExample,updateTheme,copyCaption}:Props){
 const [drawerOpen,setDrawerOpen]=useState(false);
 const selectedCount=banks.reduce((n,b)=>n+b.certificates.filter(c=>c.enabled).length,0);
 const setBank=(bank:PosterBank,enabled:boolean)=>bank.certificates.forEach(c=>updateCertificate(c.id,enabled));
 return <Card className="p-3">
  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
   <div><Label className="mb-1 block text-xs">تاريخ التحديث</Label><Input className="h-9" type="date" value={settings.issueDate} onChange={e=>updateDate(e.target.value)}/></div>
   <label className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"><input type="checkbox" checked={settings.showPracticalExample} onChange={e=>updatePracticalExample(e.target.checked)}/><span>إظهار المثال العملي</span></label>
   <div className="sm:col-span-2"><Label className="mb-1 block text-xs">لون التصميم</Label><div className="flex flex-wrap gap-1.5">{(Object.keys(POSTER_THEMES) as PosterTheme[]).map(theme=><Button key={theme} size="sm" type="button" variant={settings.theme===theme?"default":"outline"} onClick={()=>updateTheme(theme)}>{POSTER_THEMES[theme].name}</Button>)}</div></div>
  </div>
  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
   <div><div className="text-sm font-bold">الشهادات المتاحة</div><div className="text-xs text-muted-foreground">تم اختيار {selectedCount} شهادة</div></div>
   <div className="flex gap-2"><Button size="sm" variant="outline" onClick={copyCaption}>نسخ النص</Button><Button size="sm" onClick={()=>setDrawerOpen(true)}>عرض الشهادات وتحديدها</Button></div>
  </div>
  {drawerOpen&&<div className="fixed inset-0 z-[140] flex justify-end bg-black/60" onMouseDown={e=>{if(e.target===e.currentTarget)setDrawerOpen(false);}}>
   <section dir="rtl" className="flex h-full w-full max-w-2xl flex-col border-l border-slate-700 bg-background p-4 shadow-2xl">
    <header className="mb-3 flex items-center justify-between"><div><h2 className="text-lg font-bold">الشهادات المتاحة</h2><p className="text-xs text-muted-foreground">حدد كل شهادات البنك مرة واحدة أو اختر شهادات بعينها.</p></div><Button variant="outline" size="sm" onClick={()=>setDrawerOpen(false)}>إغلاق ✕</Button></header>
    <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
     {banks.map(bank=>{const count=bank.certificates.filter(c=>c.enabled).length;return <div key={bank.id} className="rounded-xl border p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><Image src={bank.logo} alt={bank.name} width={28} height={28}/><strong className="text-sm">{bank.name}</strong><span className="text-xs text-muted-foreground">({count}/{bank.certificates.length})</span></div><label className="flex cursor-pointer items-center gap-2 rounded-md bg-muted px-2 py-1.5 text-xs font-semibold"><input type="checkbox" checked={bank.certificates.length>0&&count===bank.certificates.length} ref={el=>{if(el)el.indeterminate=count>0&&count<bank.certificates.length;}} onChange={e=>setBank(bank,e.target.checked)}/> تحديد الكل</label></div>
      <div className="grid gap-1 sm:grid-cols-2">{bank.certificates.map(c=><label key={c.id} className="flex cursor-pointer items-start gap-2 rounded-md px-2 py-2 text-xs hover:bg-muted/60"><input type="checkbox" className="mt-0.5" checked={c.enabled} onChange={e=>updateCertificate(c.id,e.target.checked)}/><span className="min-w-0 flex-1"><span className="block font-semibold">{c.name}</span><span className="text-muted-foreground">{c.interestRate}% · {getReturnTypeLabel(c.returnType,c.compound)} · {getPeriodLabel(c.type)} · {c.duration/12} سنوات</span></span></label>)}</div>
     </div>;})}
    </div>
    <footer className="mt-3 flex items-center justify-between border-t pt-3"><span className="text-sm font-semibold">الإجمالي: {selectedCount} شهادة</span><Button onClick={()=>setDrawerOpen(false)}>تم</Button></footer>
   </section>
  </div>}
 </Card>;
}