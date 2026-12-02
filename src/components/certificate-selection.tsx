"use client";
import Image from "next/image";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PosterBank, PosterSettings, PosterTheme, POSTER_THEMES, getReturnTypeLabel, getPeriodLabel } from "@/lib/certificates-poster";

interface Props {
 banks: PosterBank[]; settings: PosterSettings;
 updateDate:(date:string)=>void;
 updateCertificate:(id:string,selected:boolean)=>void;
 updatePracticalExample:(enabled:boolean)=>void;
 updateTheme:(theme:PosterTheme)=>void;
 copyCaption:()=>void;
}
export default function CertificateSelection({banks,settings,updateDate,updateCertificate,updatePracticalExample,updateTheme,copyCaption}:Props) {
 return <Card className="p-3">
  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
   <div><Label className="mb-1 block text-xs">تاريخ التحديث</Label><Input className="h-9" type="date" value={settings.issueDate} onChange={e=>updateDate(e.target.value)}/></div>
   <label className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"><input type="checkbox" checked={settings.showPracticalExample} onChange={e=>updatePracticalExample(e.target.checked)}/><span>إظهار المثال العملي</span></label>
   <div className="sm:col-span-2"><Label className="mb-1 block text-xs">لون التصميم</Label><div className="flex flex-wrap gap-1.5">{(Object.keys(POSTER_THEMES) as PosterTheme[]).map(theme=><Button key={theme} size="sm" type="button" variant={settings.theme===theme?"default":"outline"} onClick={()=>updateTheme(theme)}>{POSTER_THEMES[theme].name}</Button>)}</div></div>
  </div>
  <div className="mt-3 border-t pt-3">
   <div className="mb-2 flex items-center justify-between"><Label className="text-sm font-bold">الشهادات المتاحة</Label><Button size="sm" variant="outline" onClick={copyCaption}>نسخ النص</Button></div>
   <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
    {banks.map(bank=><div key={bank.id} className="rounded-lg border p-2">
     <div className="mb-2 flex items-center gap-2"><Image src={bank.logo} alt={bank.name} width={26} height={26}/><strong className="text-sm">{bank.name}</strong><span className="text-xs text-muted-foreground">({bank.certificates.length})</span></div>
     <div className="grid gap-1">{bank.certificates.map(c=><label key={c.id} className="flex cursor-pointer items-start gap-2 rounded-md px-1.5 py-1 text-xs hover:bg-muted/50"><input type="checkbox" className="mt-0.5" checked={c.enabled} onChange={e=>updateCertificate(c.id,e.target.checked)}/><span className="min-w-0 flex-1"><span className="block font-semibold">{c.name}</span><span className="text-muted-foreground">{c.interestRate}% · {getReturnTypeLabel(c.returnType,c.compound)} · {getPeriodLabel(c.type)} · {c.duration/12} سنوات</span></span></label>)}</div>
    </div>)}
   </div>
  </div>
 </Card>;
}