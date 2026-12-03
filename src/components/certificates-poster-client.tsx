"use client";
import {useEffect,useMemo,useState} from "react";
import {toast} from "sonner";
import PosterReelEditor from "@/components/poster-reel-editor";
import {Bank,PosterSettings,PosterBank,createPosterBanks,getEnabledCertificates,generateCaption,generatePracticalExample,getReturnTypeLabel,getPeriodLabel} from "@/lib/certificates-poster";
import CertificateSelection from "@/components/certificate-selection";
interface Props {banks:Bank[]}
const STORAGE_KEY="certificates-poster-settings";
export default function CertificatesPosterClient({banks}:Props) {
 const [settings,setSettings]=useState<PosterSettings>({issueDate:new Date().toISOString().slice(0,10),theme:"green",size:"story",banks:createPosterBanks(banks),showPracticalExample:false});
 useEffect(()=>{const saved=localStorage.getItem(STORAGE_KEY);if(!saved)return;try{const parsed=JSON.parse(saved);const fresh=createPosterBanks(banks);const selected=new Map<string,boolean>((parsed?.banks??[]).flatMap((b:PosterBank)=>(b.certificates??[]).map(c=>[c.id,Boolean(c.enabled)])));setSettings({issueDate:parsed?.issueDate??new Date().toISOString().slice(0,10),theme:parsed?.theme??"green",size:"story",banks:fresh.map(b=>({...b,certificates:b.certificates.map(c=>({...c,enabled:selected.get(c.id)??false}))})),showPracticalExample:Boolean(parsed?.showPracticalExample)});}catch{}},[]);
 useEffect(()=>{localStorage.setItem(STORAGE_KEY,JSON.stringify(settings));},[settings]);
 const selected=useMemo(()=>getEnabledCertificates(settings.banks),[settings.banks]);
 const updateCertificate=(id:string,enabled:boolean)=>setSettings(p=>({...p,banks:p.banks.map(b=>({...b,certificates:b.certificates.map(c=>c.id===id?{...c,enabled}:c)}))}));
 const copyCaption=async()=>{try{await navigator.clipboard.writeText(generateCaption(settings.issueDate,selected,settings.showPracticalExample));toast.success("تم نسخ النص");}catch{toast.error("تعذر نسخ النص");}};
 const cards=selected.map(c=>({id:c.id,eyebrow:c.bankName,title:c.name,logo:c.bankLogo,rate:`${c.interestRate}%`,details:[`المدة: ${c.duration%12===0?c.duration/12+" سنوات":c.duration+" شهر"}`,`دورية الصرف: ${getPeriodLabel(c.type)}`,`نوع العائد: ${getReturnTypeLabel(c.returnType,c.compound)}`,`الحد الأدنى: ${c.minAmount.toLocaleString("ar-EG")} جنيه`],example:settings.showPracticalExample?generatePracticalExample(c):undefined}));
 const title=selected.length>0&&selected.every(c=>c.bankName===selected[0]?.bankName)?`شهادات ${selected[0]?.bankName}`:"أفضل شهادات الادخار";
 return <div className="space-y-3"><CertificateSelection banks={settings.banks} settings={settings} updateDate={issueDate=>setSettings(p=>({...p,issueDate}))} updateCertificate={updateCertificate} updatePracticalExample={showPracticalExample=>setSettings(p=>({...p,showPracticalExample}))} updateTheme={theme=>setSettings(p=>({...p,theme}))} copyCaption={copyCaption}/><PosterReelEditor type="certificates" size="story" title={title} subtitle="تحديث أسعار العائد" issueDate={settings.issueDate} theme={settings.theme} cards={cards}/></div>;
}