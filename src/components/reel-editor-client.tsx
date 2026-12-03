"use client";

import React, { useMemo, useRef, useState } from "react";
import type { ReelAudioClip, ReelLayer, ReelScene, ReelLayerType } from "@/lib/reel-editor-types";
import { EditableReel } from "@/remotion/EditableReel";
import { getReelAnimation } from "@/lib/reel-animation";
import type { ReelCardData } from "@/remotion/PosterReel";

type PosterData = { type: "certificates" | "deposits" | "treasury"; title: string; subtitle: string; issueDate: string; theme: string; size: string; cards: ReelCardData[] };

function sceneFromGenericPoster(data: PosterData): ReelScene {
  const colors: Record<string, string> = { green:"#065f46", blue:"#075985", purple:"#5b21b6", orange:"#9a3412", red:"#9f1239", dark:"#020617" };
  const primary: Record<string, string> = { green:"#059669", blue:"#0284c7", purple:"#7c3aed", orange:"#ea580c", red:"#e11d48", dark:"#10b981" };
  const dark = colors[data.theme] ?? colors.green, accent = primary[data.theme] ?? primary.green;
  const n = Math.max(1, data.cards.length), gap = 16, h = Math.max(140, Math.min(300, (1110-gap*(n-1))/n));
  const compact = h < 220;
  const layers: ReelLayer[] = [
    {id:"poster-bg",name:"خلفية البوستر",type:"rect",x:0,y:0,width:1080,height:1920,fill:"#f8fafc",opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none"},
    {id:"poster-head",name:"خلفية العنوان",type:"rect",x:0,y:0,width:1080,height:590,fill:dark,opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none"},
    {id:"poster-brand",name:"اسم الصفحة",type:"text",x:50,y:65,width:980,height:80,text:"دليلك البنكي",fill:"#ffffff",fontSize:48,fontWeight:800,opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none"},
    {id:"poster-title",name:"عنوان البوستر",type:"text",x:45,y:205,width:990,height:140,text:data.title,fill:"#ffffff",fontSize:60,fontWeight:900,opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none"},
    {id:"poster-subtitle",name:"العنوان الفرعي",type:"text",x:55,y:365,width:970,height:80,text:data.subtitle,fill:"#d1fae5",fontSize:35,fontWeight:600,opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none"},
    {id:"poster-date",name:"تاريخ التحديث",type:"text",x:55,y:490,width:970,height:55,text:"تاريخ التحديث: "+data.issueDate,fill:"#ffffff",fontSize:27,fontWeight:600,opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none"}
  ];
  data.cards.forEach((c,i)=>{const y=625+i*(h+gap),p="poster-card-"+i; const fs=compact?18:23;
    layers.push(
      {id:p+"-bg",name:"خلفية "+c.title,type:"rect",x:55,y,width:970,height:h,fill:"#ffffff",opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none",radius:24},
      {id:p+"-eyebrow",name:"البنك أو التصنيف — "+c.title,type:"text",x:80,y:y+12,width:920,height:compact?30:38,text:c.eyebrow,fill:dark,fontSize:compact?19:26,fontWeight:700,opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none"},
      {id:p+"-title",name:"اسم المنتج — "+c.title,type:"text",x:80,y:y+(compact?44:58),width:920,height:compact?40:52,text:c.title,fill:"#0f172a",fontSize:compact?23:31,fontWeight:800,opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none"},
      {id:p+"-rate",name:"العائد — "+c.title,type:"text",x:80,y:y+(compact?85:120),width:920,height:compact?48:72,text:c.rate,fill:accent,fontSize:compact?36:54,fontWeight:900,opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none"},
      {id:p+"-details",name:"تفاصيل الشهادة — "+c.title,type:"text",x:80,y:y+(compact?132:195),width:920,height:Math.max(28,h-(compact?195:255)),text:c.details.join("\n"),fill:"#334155",fontSize:fs,fontWeight:600,opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none"},
      ...(c.example ? [{id:p+"-example",name:"المثال العملي — "+c.title,type:"text" as const,x:80,y:y+h-(compact?58:65),width:920,height:compact?48:55,text:"مثال عملي: "+c.example,fill:dark,fontSize:compact?16:19,fontWeight:700,opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none" as const}] : [])
    );
  });
  layers.push({id:"poster-footer",name:"رابط الموقع",type:"text",x:40,y:1835,width:1000,height:50,text:"daleelakelbanky.vercel.app",fill:dark,fontSize:27,fontWeight:700,opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none"});
  return {version:1,width:1080,height:1920,fps:30,duration:12,background:"#f8fafc",layers};
}


function sceneFromPoster(data: PosterData): ReelScene {
  if (data.type !== "certificates" || data.cards.length <= 1) {
    if (data.type === "certificates" && data.cards.length === 1) return sceneFromSingleCertificate(data);
    return sceneFromGenericPoster(data);
  }
  const clipDuration = 5;
  const transition = 0.5;
  const step = clipDuration - transition;
  const totalDuration = data.cards.length * clipDuration - transition * (data.cards.length - 1);
  const template = sceneFromSingleCertificate({ ...data, cards: [data.cards[0]] });
  const shared = template.layers.filter(layer => !layer.id.startsWith("poster-card-"));
  const templateCard = template.layers.filter(layer => layer.id.startsWith("poster-card-0-"));
  const cardLayers: ReelLayer[] = [];
  data.cards.forEach((card, index) => {
    const prefix = "poster-card-" + index;
    const clipStart = index * step;
    const values: Record<string, string> = {
      "-eyebrow": card.eyebrow,
      "-title": card.title,
      "-rate": card.rate,
      "-details": card.details.join("\n"),
      "-example": card.example ? "مثال عملي:\n" + card.example.replace(/^\\s*مثال\\s+عملي\\s*: ?/,"") : "",
    };
    templateCard.forEach(source => {
      const suffix = source.id.replace("poster-card-0", "");
      if (suffix === "-example" && !card.example) return;
      const textValue = values[suffix];
      const layer = {
        ...source,
        id: prefix + suffix,
        name: source.name.replace(/— .+$/, "— " + card.title).replace(/^خلفية شهادة .+$/, "خلفية شهادة " + card.title),
        start: clipStart,
        duration: clipDuration,
        animation: source.animation,
        ...(source.type === "text" && textValue !== undefined ? { text: textValue } : {}),
      };
      cardLayers.push(layer);
    });
  });
  const layers = shared.map(layer => ({ ...layer, duration: totalDuration }));
  return { ...template, duration: totalDuration, layers: [...layers, ...cardLayers] };
}

function sceneFromSingleCertificate(data: PosterData): ReelScene {
  const duration = 12;
  const card = data.cards[0];
  const layers: ReelLayer[] = [
    { id: "poster-bg", name: "خلفية البوستر", type: "rect", x: -18.38235294117647, y: 40.441176470588175, width: 1080, height: 1920, fill: "#f8fafc", opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none" },
    { id: "poster-head", name: "خلفية العنوان", type: "rect", x: 0, y: 0, width: 1080, height: 590, fill: "#065f46", opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none" },
    { id: "poster-brand", name: "اسم الصفحة", type: "text", x: 31.617647058823536, y: 98.08823529411765, width: 980, height: 80, text: "دليلك البنكي", fill: "#ffffff", fontSize: 48, fontWeight: 800, opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none" },
    { id: "poster-title", name: "عنوان البوستر", type: "text", x: 26.617647058823536, y: 195.625, width: 990, height: 140, text: data.title, fill: "#ffffff", fontSize: 60, fontWeight: 900, opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none" },
    { id: "poster-subtitle", name: "العنوان الفرعي", type: "text", x: 55, y: 386.25, width: 970, height: 80, text: data.subtitle, fill: "#d1fae5", fontSize: 35, fontWeight: 600, opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none" },
    { id: "poster-date", name: "تاريخ التحديث", type: "text", x: 55, y: 507.5, width: 970, height: 55, text: "تاريخ التحديث: " + data.issueDate, fill: "#ffffff", fontSize: 27, fontWeight: 600, opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none" },
    { id: "poster-card-0-bg", name: "خلفية شهادة " + card.title, type: "rect", x: 55, y: 625, width: 970, height: 1000, fill: "#ffffff", opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none", radius: 24 },
    { id: "poster-card-0-eyebrow", name: "البنك أو التصنيف — " + card.title, type: "text", x: 61.617647058823536, y: 692.1470588235294, width: 920, height: 38, text: card.eyebrow, fill: "#065f46", fontSize: 26, fontWeight: 700, opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none" },
    { id: "poster-card-0-title", name: "اسم المنتج — " + card.title, type: "text", x: 61.617647058823536, y: 796.9705882352941, width: 920, height: 52, text: card.title, fill: "#0f172a", fontSize: 31, fontWeight: 800, opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none" },
    { id: "poster-card-0-rate", name: "العائد — " + card.title, type: "text", x: 80, y: 983.5882352941176, width: 920, height: 72, text: card.rate, fill: "#059669", fontSize: 150, fontWeight: 900, opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none" },
    { id: "poster-card-0-details", name: "تفاصيل الشهادة — " + card.title, type: "text", x: 80, y: 1272.5, width: 920, height: 150, text: card.details.join("\n"), fill: "#334155", fontSize: 60, fontWeight: 600, opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none" },
    ...(card.example ? [{ id: "poster-card-0-example", name: "المثال العملي — " + card.title, type: "text" as const, x: 80, y: 1712.9411764705883, width: 920, height: 55, text: "مثال عملي:\n" + card.example.replace(/^\\s*مثال\\s+عملي\\s*: ?/,""), fill: "#065f46", fontSize: 34, fontWeight: 700, opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none" as const }] : []),
    { id: "poster-footer", name: "رابط الموقع", type: "text", x: 40, y: 1835, width: 1000, height: 50, text: "daleelakelbanky.vercel.app", fill: "#065f46", fontSize: 27, fontWeight: 700, opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none" },
    { id: "poster-logo", name: "شعار دليلك البنكي", type: "image", x: -10, y: 885, width: 1100, height: 1000, fill: "#ffffff", fontSize: 48, fontWeight: 700, opacity: 0.6, rotation: 0, visible: true, start: 0, duration, animation: "none", radius: 24, src: "/logo.png" }
  ];
  return { version: 1, width: 1080, height: 1920, fps: 30, duration, background: "#f8fafc", layers };
}
function wrapLayerText(value: string, maxChars: number): string[] {
  const output: string[] = [];
  for (const paragraph of value.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      if (word.length > maxChars) {
        if (line) { output.push(line); line = ""; }
        for (let i = 0; i < word.length; i += maxChars) output.push(word.slice(i, i + maxChars));
        continue;
      }
      const next = line ? line + " " + word : word;
      if (next.length > maxChars && line) { output.push(line); line = word; }
      else line = next;
    }
    if (line) output.push(line);
    if (!paragraph.trim()) output.push("");
  }
  return output.length ? output : [""];
}

const initialScene: ReelScene = {
  version: 1, width: 1080, height: 1920, fps: 30, duration: 12, background: "#ecfdf5",
  layers: [
    { id: "bg", name: "خلفية العنوان", type: "rect", x: 0, y: 0, width: 1080, height: 610, fill: "#065f46", opacity: 1, rotation: 0, visible: true, start: 0, duration: 12, animation: "none" },
    { id: "brand", name: "اسم الصفحة", type: "text", x: 90, y: 150, width: 900, height: 100, text: "دليلك البنكي", fill: "#ffffff", fontSize: 58, fontWeight: 800, opacity: 1, rotation: 0, visible: true, start: 0, duration: 12, animation: "none" },
    { id: "headline", name: "العنوان الرئيسي", type: "text", x: 50, y: 390, width: 980, height: 140, text: "أفضل شهادات الادخار", fill: "#ffffff", fontSize: 76, fontWeight: 800, opacity: 1, rotation: 0, visible: true, start: 0, duration: 12, animation: "none" },
    { id: "subtitle", name: "العنوان الفرعي", type: "text", x: 90, y: 500, width: 900, height: 80, text: "قارن العائد والمدة ودورية الصرف", fill: "#d1fae5", fontSize: 38, fontWeight: 500, opacity: 1, rotation: 0, visible: true, start: 0, duration: 12, animation: "none" },
    { id: "panel", name: "بطاقة الشهادة", type: "rect", x: 90, y: 760, width: 900, height: 760, fill: "#ffffff", opacity: 1, rotation: 0, visible: true, start: 0, duration: 12, animation: "none", radius: 38 },
    { id: "rate-label", name: "عنوان العائد", type: "text", x: 140, y: 930, width: 800, height: 80, text: "سعر العائد", fill: "#065f46", fontSize: 46, fontWeight: 700, opacity: 1, rotation: 0, visible: true, start: 0, duration: 12, animation: "none" },
    { id: "rate", name: "نسبة العائد", type: "text", x: 90, y: 1120, width: 900, height: 180, text: "18.75%", fill: "#059669", fontSize: 132, fontWeight: 900, opacity: 1, rotation: 0, visible: true, start: 0, duration: 12, animation: "none" },
    { id: "details", name: "تفاصيل الشهادة", type: "text", x: 130, y: 1370, width: 820, height: 200, text: "المدة: 3 سنوات\nدورية الصرف: شهري\nالحد الأدنى: 1,000 جنيه", fill: "#334155", fontSize: 42, fontWeight: 600, opacity: 1, rotation: 0, visible: true, start: 0, duration: 12, animation: "none" },
    { id: "footer", name: "رابط الموقع", type: "text", x: 40, y: 1780, width: 1000, height: 70, text: "daleelakelbanky.vercel.app", fill: "#065f46", fontSize: 30, fontWeight: 600, opacity: 1, rotation: 0, visible: true, start: 0, duration: 12, animation: "none" },
  ],
};

const AUDIO_PRESETS = [
  { name: "Siren Call", src: "https://dl.dropboxusercontent.com/scl/fi/pvke4nz2xsua5jp1djgc9/siren-call.mp3?rlkey=yzjbv1j8zppcwvb706xitpbw8&st=l1fcytj4&dl=1" },
  { name: "Winding Path Home", src: "https://dl.dropboxusercontent.com/scl/fi/aw29zguobss412tomtcty/winding-path-home.mp3?rlkey=wz6id6qwvp6l2bdfmojyx6rr0&st=ygdghsms&dl=1" },
  { name: "Executive Highrise", src: "https://dl.dropboxusercontent.com/scl/fi/zk4uc5veqaf2z4ktue0y7/executive-highrise.mp3?rlkey=00w8eencew4jo3d18yicvifmq&st=p5atxb0v&dl=1" },
];
const KEYBOARD_SOUND = { name: "Keyboard Typing", src: "https://dl.dropboxusercontent.com/scl/fi/z74thyrgt7u26csq3hm5a/mixkit-keyboard-typing-1386.wav?rlkey=n12d6fyx2v4h9axaaplk1gpsb&st=svv4bgv0&dl=1" };
const uid = () => `layer-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const download = (name: string, content: string, type: string) => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
};

export default function ReelEditorClient({ posterData }: { posterData?: PosterData } = {}) {
  const startingScene = posterData ? sceneFromPoster(posterData) : initialScene;
  const [scene, setSceneState] = useState<ReelScene>(startingScene);
  const sceneRef = useRef<ReelScene>(startingScene);
  const undoStackRef = useRef<ReelScene[]>([]);
  const redoStackRef = useRef<ReelScene[]>([]);
  const draggingRef = useRef(false);
  const dragHistoryCapturedRef = useRef(false);
  const setScene = (updater: ReelScene | ((previous: ReelScene) => ReelScene)) => {
    const previous = sceneRef.current;
    const next = typeof updater === "function" ? updater(previous) : updater;
    if (next === previous) return;
    if (draggingRef.current) {
      if (!dragHistoryCapturedRef.current) {
        undoStackRef.current.push(previous);
        dragHistoryCapturedRef.current = true;
      }
    } else {
      undoStackRef.current.push(previous);
    }
    if (undoStackRef.current.length > 100) undoStackRef.current.shift();
    redoStackRef.current = [];
    sceneRef.current = next;
    setSceneState(next);
  };
  const applyHistoryScene = (next: ReelScene) => {
    sceneRef.current = next;
    setSceneState(next);
  };
  const undo = () => {
    const previous = undoStackRef.current.pop();
    if (!previous) return;
    redoStackRef.current.push(sceneRef.current);
    applyHistoryScene(previous);
  };
  const redo = () => {
    const next = redoStackRef.current.pop();
    if (!next) return;
    undoStackRef.current.push(sceneRef.current);
    applyHistoryScene(next);
  };
  const [selectedId, setSelectedId] = useState(posterData ? "poster-title" : "headline");
  React.useEffect(() => {
    try {
      if (posterData) return;
      const raw = window.localStorage.getItem("daleelak-reel-editor-default-layout-v1");
      if (!raw) return;
      const saved = JSON.parse(raw) as ReelScene;
      if (saved.version !== 1 || !Array.isArray(saved.layers)) return;
      sceneRef.current = saved;
      setSceneState(saved);
      setSelectedId(saved.layers[0]?.id ?? "");
    } catch {
      // Ignore an invalid or unavailable saved default and keep the built-in template.
    }
  }, []);
  const [playhead, setPlayhead] = useState(0);
  const [zoom, setZoom] = useState(0.34);
  const [selectedTemplateNumber, setSelectedTemplateNumber] = useState(1);
  const [playing, setPlaying] = useState(false);
  const playheadRef = useRef(0);
  playheadRef.current = playhead;
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const audioGainNodesRef = useRef<GainNode[]>([]);
  const [rendering, setRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);
  const tickPlayhead = React.useCallback((value: number) => setPlayhead(value), []);
  const stopAudioPreview = React.useCallback(() => {
    audioSourcesRef.current.forEach(source => { try { source.stop(); } catch {} });
    audioSourcesRef.current = [];
    audioGainNodesRef.current.forEach(gain => { try { gain.disconnect(); } catch {} });
    audioGainNodesRef.current = [];
    const context = audioContextRef.current;
    audioContextRef.current = null;
    if (context && context.state !== "closed") void context.close();
  }, []);
  const stopPlayback = React.useCallback(() => { stopAudioPreview(); setPlaying(false); }, [stopAudioPreview]);
  const startAudioPreview = async (clips: ReelAudioClip[], duration: number) => {
    stopAudioPreview();
    const AudioContextConstructor = window.AudioContext;
    if (!AudioContextConstructor) return;
    const context = new AudioContextConstructor();
    audioContextRef.current = context;
    try { await context.resume(); } catch (error) { console.warn("تعذر تفعيل الصوت:", error); }
    const initialPlayhead = playheadRef.current;
    const startedAt = performance.now();
    await Promise.all(clips.map(async clip => {
      try {
        const response = await fetch(clip.src, { mode: "cors" });
        if (!response.ok) throw new Error("HTTP " + response.status);
        const buffer = await context.decodeAudioData(await response.arrayBuffer());
        if (audioContextRef.current !== context || context.state === "closed") return;
        const elapsedWhileLoading = (performance.now() - startedAt) / 1000;
        const current = Math.min(duration, initialPlayhead + elapsedWhileLoading);
        const clipEnd = Math.min(duration, clip.start + clip.duration);
        if (current >= clipEnd) return;
        const offset = Math.max(0, (clip.trimStart??0) + current - clip.start);
        const delay = Math.max(0, clip.start - current);
        const remaining = Math.min(clipEnd - Math.max(current, clip.start), buffer.duration - offset);
        if (remaining <= 0) return;
        const source = context.createBufferSource();
        const gain = context.createGain();
        source.buffer = buffer;
        gain.gain.value = Math.max(0, Math.min(1, clip.volume * previewVolume));
        source.connect(gain); gain.connect(context.destination);
        audioSourcesRef.current.push(source); audioGainNodesRef.current.push(gain);
        source.start(context.currentTime + delay, offset, remaining);
      } catch (error) {
        console.warn("تعذر تحميل مقطع صوتي للمعاينة:", clip.name, error);
      }
    }));
  };
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; startX: number; startY: number } | null>(null);
  const [timelineDrag,setTimelineDrag]=useState<{index:number;edge:"left"|"right";startX:number;duration:number;pixelsPerSecond:number}|null>(null);
  const [audioTimelineDrag,setAudioTimelineDrag]=useState<{id:string;edge:"move"|"left"|"right";startX:number;originalStart:number;originalDuration:number;originalTrimStart:number;pixelsPerSecond:number}|null>(null);
  const [audioWaveDrag,setAudioWaveDrag]=useState<{id:string;startX:number;originalTrimStart:number;maxTrim:number;pixelsPerSecond:number}|null>(null);
  const [effectTimelineDrag,setEffectTimelineDrag]=useState<{id:string;edge:"left"|"right";startX:number;originalStart:number;originalDuration:number;pixelsPerSecond:number}|null>(null);
  const [effectLayerMenu,setEffectLayerMenu]=useState<{effectId:string;layerIds:string[];x:number;y:number}|null>(null);
  const [previewVolume,setPreviewVolume]=useState(1);
  const [waveforms,setWaveforms]=useState<Record<string,number[]>>({});
  React.useEffect(()=>{let cancelled=false;const context=new AudioContext();const load=async()=>{const clips=scene.audioClips??[];for(const clip of clips){if(cancelled)break;try{const response=await fetch(clip.src);if(!response.ok)continue;const buffer=await context.decodeAudioData(await response.arrayBuffer());const channel=buffer.getChannelData(0);const bars=240;const step=Math.max(1,Math.floor(channel.length/bars));const peaks=Array.from({length:bars},(_,i)=>{let peak=0;const end=Math.min(channel.length,(i+1)*step);for(let j=i*step;j<end;j+=2)peak=Math.max(peak,Math.abs(channel[j]));return Math.max(.025,peak);});if(!cancelled)setWaveforms(current=>({...current,[clip.id]:peaks}));if(!clip.sourceDuration||Math.abs(clip.sourceDuration-buffer.duration)>.05)setScene(current=>({...current,audioClips:current.audioClips?.map(item=>item.id===clip.id?{...item,sourceDuration:buffer.duration,trimStart:item.trimStart??0,duration:Math.min(item.duration,Math.max(.1,buffer.duration-(item.trimStart??0)))}:item)}));}catch{}}};void load();return()=>{cancelled=true;void context.close();};},[scene.audioClips?.map(c=>`${c.id}:${c.src}`).join("|")]);
  const [audioPicker,setAudioPicker]=useState<"music"|"effects"|null>(null);
  const [dropboxFiles,setDropboxFiles]=useState<Array<{id?:string;name:string;path:string;size:number;kind:string}>>([]);
  const [dropboxLoading,setDropboxLoading]=useState(false);
  const [dropboxConnected,setDropboxConnected]=useState(false);
  const [dropboxError,setDropboxError]=useState("");
  const [dropboxAdding,setDropboxAdding]=useState<string|null>(null);
  const audioUploadRef=useRef<HTMLInputElement>(null);
  React.useEffect(()=>{
    if(!audioPicker)return;
    let cancelled=false;
    const load=async()=>{
      setDropboxLoading(true);setDropboxError("");
      try{
        const all:Array<{id?:string;name:string;path:string;size:number;kind:string}>=[];
        let cursor:string|null=null,hasMore=true,pages=0;
        while(hasMore&&pages<20){
          const url=cursor?"/api/dropbox/files?cursor="+encodeURIComponent(cursor):"/api/dropbox/files";
          const response=await fetch(url,{cache:"no-store"});
          const data=await response.json();
          if(response.status===401){if(!cancelled){setDropboxConnected(false);setDropboxFiles([]);}return;}
          if(!response.ok)throw new Error(data.error||"تعذر تحميل ملفات Dropbox");
          if(cancelled)return;
          setDropboxConnected(Boolean(data.connected));
          all.push(...(data.files||[]));
          cursor=data.cursor||null;hasMore=Boolean(data.hasMore&&cursor);pages++;
        }
        if(!cancelled)setDropboxFiles(all.filter(file=>file.kind==="audio"));
      }catch(error){if(!cancelled)setDropboxError(error instanceof Error?error.message:"حدث خطأ أثناء تحميل الملفات");}
      finally{if(!cancelled)setDropboxLoading(false);}
    };
    load();
    return()=>{cancelled=true;};
  },[audioPicker]);
  const addDropboxAudio=async(file:{name:string;path:string})=>{
    if(!audioPicker)return;
    setDropboxAdding(file.path);setDropboxError("");
    try{
      const response=await fetch("/api/dropbox/link?path="+encodeURIComponent(file.path),{cache:"no-store"});
      const data=await response.json();
      if(!response.ok||!data.url)throw new Error(data.error||"تعذر تجهيز رابط الملف");
      const track=audioPicker;
      setScene(current=>({...current,audioClips:[...(current.audioClips??[]),{id:uid(),name:file.name,src:data.url,track,start:playhead,duration:Math.max(.1,current.duration-playhead),trimStart:0,volume:track==="music"?.35:.8}]}));
      setAudioPicker(null);
    }catch(error){setDropboxError(error instanceof Error?error.message:"تعذر إضافة الملف");}
    finally{setDropboxAdding(null);}
  };
  const certificateSegments = useMemo(() => scene.layers.filter(l=>l.id==="empty-template-bg"||/^poster-card-\d+-bg$/.test(l.id)).sort((a,b)=>a.start-b.start).map(l=>({id:l.id,index:Number(l.id.match(/^poster-card-(\d+)-/)?.[1]??-1),title:l.id==="empty-template-bg"?"Empty Template — جميع الشهادات":l.name.replace(/^خلفية شهادة /,""),start:l.start,duration:l.duration,kind:l.id==="empty-template-bg"?"empty" as const:"certificate" as const})),[scene.layers]);
  const updateCertificateDuration = (index: number, duration: number) => setScene(s => {
    const groups = s.layers.filter(layer => /^poster-card-\d+-bg$/.test(layer.id)).sort((a,b)=>a.start-b.start);
    const target = groups[index]; if (!target) return s;
    const safe = Math.max(1,Math.min(20,duration)), delta = safe-target.duration;
    const targetIndex = Number(target.id.match(/^poster-card-(\d+)-/)?.[1]);
    const layers = s.layers.map(layer => {
      const match = layer.id.match(/^poster-card-(\d+)-/);
      if (!match) return layer;
      const idx = Number(match[1]);
      if (idx === targetIndex) return { ...layer, duration: safe };
      if (layer.start > target.start) return { ...layer, start: Math.max(0,layer.start+delta) };
      return layer;
    });
    const total = Math.max(1,...layers.map(layer=>layer.start+layer.duration));
    return { ...s, duration: total, layers: layers.map(layer => layer.id.startsWith("poster-card-") ? layer : { ...layer, duration: total }) };
  });
  const [templatePickerOpen,setTemplatePickerOpen]=useState(false);
  const [savedDrafts,setSavedDrafts]=useState<Array<{name:string;scene:ReelScene}>>([]);
  React.useEffect(()=>{try{const v=localStorage.getItem("daleelak-reel-template-drafts-v1");if(v)setSavedDrafts(JSON.parse(v));}catch{}},[]);
  const addEmptyTemplate=()=>setTemplatePickerOpen(true);
  const createEmptyTemplate=()=>{if(!posterData?.cards?.length)return;setScene(s=>{
    const start=s.duration,duration=8,n=posterData.cards.length;
    const area={x:64,y:650,width:s.width-128,height:1160};
    const layouts:Record<number,Array<{row:number;col:number}>>={
      1:[{row:0,col:0}],
      2:[{row:0,col:0},{row:0,col:1}],
      3:[{row:0,col:0},{row:0,col:1},{row:1,col:0.5}],
      4:[{row:0,col:0},{row:0,col:1},{row:1,col:0},{row:1,col:1}],
      5:[{row:0,col:0.5},{row:1,col:0},{row:1,col:1},{row:2,col:0},{row:2,col:1}],
      6:[{row:0,col:0},{row:0,col:1},{row:0,col:2},{row:1,col:0},{row:1,col:1},{row:1,col:2}],
      7:[{row:0,col:0},{row:0,col:1},{row:0,col:2},{row:1,col:0},{row:1,col:1},{row:1,col:2},{row:2,col:1}],
      8:[{row:0,col:0},{row:0,col:1},{row:1,col:0},{row:1,col:1},{row:2,col:0},{row:2,col:1},{row:3,col:0},{row:3,col:1}],
      9:[{row:0,col:0},{row:0,col:1},{row:0,col:2},{row:1,col:0},{row:1,col:1},{row:1,col:2},{row:2,col:0},{row:2,col:1},{row:2,col:2}],
    };
    const positions=layouts[n]??layouts[9];
    const rows=Math.max(...positions.map(p=>p.row))+1;
    const cols=Math.max(...positions.map(p=>p.col))+1;
    const gap=22,cellW=(area.width-gap*(cols-1))/cols,cellH=(area.height-gap*(rows-1))/rows;
    const layers:ReelLayer[]=[{id:"empty-template-bg",name:"Empty Template — جميع الشهادات",type:"rect",x:0,y:0,width:s.width,height:s.height,fill:"#fff",opacity:0,rotation:0,visible:true,start,duration,animation:"none"}];
    posterData.cards.forEach((c,i)=>{
      const pos=positions[i]??{row:Math.floor(i/cols),col:i%cols};
      const w=cellW,h=cellH,x=area.x+pos.col*(cellW+gap),y=area.y+pos.row*(cellH+gap),p="empty-template-card-"+i;
      const compact=n>=6;
      layers.push(
        {id:p+"-bg",name:"خلفية — "+c.title,type:"rect",x,y,width:w,height:h,fill:"#fff",opacity:1,rotation:0,visible:true,start,duration,animation:"none",radius:18},
        {id:p+"-title",name:"اسم الشهادة — "+c.title,type:"text",x:x+14,y:y+h*.16,width:w-28,height:h*.3,text:c.title,fill:"#0f172a",fontSize:Math.max(20,Math.min(compact?30:42,h*.22,w*.075)),fontWeight:800,opacity:1,rotation:0,visible:true,start,duration,animation:"none"},
        {id:p+"-rate",name:"نسبة العائد — "+c.title,type:"text",x:x+14,y:y+h*.53,width:w-28,height:h*.34,text:c.rate,fill:"#059669",fontSize:Math.max(28,Math.min(compact?42:58,h*.3,w*.11)),fontWeight:900,opacity:1,rotation:0,visible:true,start,duration,animation:"none"}
      );
    });
    const headerIds=new Set(["poster-bg","poster-head","poster-brand","poster-title","poster-subtitle","poster-date"]);
    const shared=s.layers
      .filter(l=>headerIds.has(l.id))
      .map(l=>({...l,duration:start+duration}));
    return {...s,duration:start+duration,layers:[...shared,...s.layers.filter(l=>l.id.startsWith("poster-card-")),...layers]};
  });setTemplatePickerOpen(false);};
  const loadDraft=(d:{name:string;scene:ReelScene})=>{setScene(d.scene);setSelectedId(d.scene.layers[0]?.id??"");setPlayhead(0);setTemplatePickerOpen(false);};
  const saveCurrentDraft=()=>{const name=prompt("اسم الـ Draft الجديد:");if(!name?.trim())return;const next=[...savedDrafts.filter(d=>d.name!==name.trim()),{name:name.trim(),scene}];try{localStorage.setItem("daleelak-reel-template-drafts-v1",JSON.stringify(next));setSavedDrafts(next);alert("تم حفظ الـ Draft.");}catch{alert("تعذر حفظ الـ Draft.");}};
  const deleteTimelineSegment=(id:string)=>{const prefix=id==="empty-template-bg"?"empty-template-":id.replace(/-bg$/,"-");const remove=(v:string)=>id==="empty-template-bg"?(v===id||v.startsWith(prefix)):v.startsWith(prefix);setScene(s=>{const layers=s.layers.filter(l=>!remove(l.id)),duration=Math.max(1,...layers.map(l=>l.start+l.duration));return {...s,duration,layers:layers.map(l=>l.id.startsWith("poster-card-")||l.id.startsWith("empty-template-")?l:{...l,duration})};});setSelectedId(v=>remove(v)?"":v);};

  const reorderCertificateSegments = (fromId: string, toId: string) => {
    if (fromId === toId) return;
    setScene(s => {
      const groups = s.layers
        .filter(layer => layer.id === "empty-template-bg" || /^poster-card-\d+-bg$/.test(layer.id))
        .sort((a, b) => a.start - b.start);
      const fromIndex = groups.findIndex(group => group.id === fromId);
      const toIndex = groups.findIndex(group => group.id === toId);
      if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return s;

      const ordered = [...groups];
      const [moving] = ordered.splice(fromIndex, 1);
      ordered.splice(toIndex, 0, moving);

      let cursor = 0;
      const starts = new Map<string, number>();
      ordered.forEach((group, index) => {
        starts.set(group.id, cursor);
        cursor += Math.max(0.1, group.duration - (index < ordered.length - 1 ? 0.5 : 0));
      });

      const layers = s.layers.map(layer => {
        let groupId: string | null = null;
        if (layer.id === "empty-template-bg" || layer.id.startsWith("empty-template-card-")) {
          groupId = "empty-template-bg";
        } else {
          const match = layer.id.match(/^(poster-card-\d+)-/);
          if (match) groupId = match[1] + "-bg";
        }
        const start = groupId ? starts.get(groupId) : undefined;
        return start === undefined ? layer : { ...layer, start };
      });
      const total = Math.max(1, ...layers.map(layer => layer.start + layer.duration));
      return {
        ...s,
        duration: total,
        layers: layers.map(layer =>
          layer.id.startsWith("poster-card-") || layer.id.startsWith("empty-template-")
            ? layer
            : { ...layer, duration: total }
        ),
      };
    });
  };

  const moveCertificateSegment = (index: number, direction: -1 | 1) => setScene(s => {
    const groups=s.layers.filter(layer=>/^poster-card-\d+-bg$/.test(layer.id)).sort((a,b)=>a.start-b.start);
    if(!groups[index]||!groups[index+direction])return s;
    const order=[...groups];[order[index],order[index+direction]]=[order[index+direction],order[index]];
    let cursor=0;const starts=new Map<number,number>();
    order.forEach((group,i)=>{const id=Number(group.id.match(/^poster-card-(\d+)-/)?.[1]);starts.set(id,cursor);cursor+=group.duration-(i<order.length-1?0.5:0);});
    const layers=s.layers.map(layer=>{const m=layer.id.match(/^poster-card-(\d+)-/);if(!m)return layer;const start=starts.get(Number(m[1]));return start===undefined?layer:{...layer,start};});
    const total=Math.max(1,...layers.map(layer=>layer.start+layer.duration));
    const synced=layers.map(layer=>layer.id.startsWith("poster-card-")?layer:{...layer,duration:total});
    const shared=synced.filter(layer=>!layer.id.startsWith("poster-card-"));
    const cards=synced.filter(layer=>layer.id.startsWith("poster-card-")).sort((a,b)=>a.start-b.start);
    return {...s,duration:total,layers:[...shared,...cards]};
  });

  React.useEffect(() => {
    if (!posterData) return;
    const nextScene = sceneFromPoster(posterData);
    sceneRef.current = nextScene;
    setSceneState(nextScene);
    undoStackRef.current = [];
    redoStackRef.current = [];
    setSelectedId("poster-title");
  }, [posterData]);
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) return;
      const key = event.key.toLowerCase();
      if (key === "z" && event.shiftKey) { event.preventDefault(); redo(); }
      else if (key === "z") { event.preventDefault(); undo(); }
      else if (key === "y") { event.preventDefault(); redo(); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  const [guides, setGuides] = useState<{ x?: number; y?: number } | null>(null);
  const [savedConfig, setSavedConfig] = useState("");
  const saveDefaultLayout = () => {
    try {
      const config = { ...scene, savedAs: "reel-editor-default-layout" };
      window.localStorage.setItem("daleelak-reel-editor-default-layout-v1", JSON.stringify(config));
      setSavedConfig(JSON.stringify({ ...config, instructions: "تم حفظ هذا التصميم كقالب افتراضي داخل هذا المتصفح، وسيتم تحميله تلقائيًا عند فتح المحرر." }, null, 2));
      alert("تم حفظ الإعدادات الحالية كقالب افتراضي. ستُستخدم تلقائيًا عند فتح المحرر مرة أخرى على هذا المتصفح.");
    } catch {
      alert("تعذر حفظ القالب. قد تكون مساحة التخزين ممتلئة، خصوصًا إذا كان التصميم يحتوي على صور كبيرة.");
    }
  };
  const copySavedConfig = async () => { if (!savedConfig) return; try { await navigator.clipboard.writeText(savedConfig); alert("تم نسخ الإعدادات. يمكنك لصقها هنا في الشات."); } catch { const area = document.getElementById("saved-layout-json") as HTMLTextAreaElement | null; area?.focus(); area?.select(); document.execCommand("copy"); alert("تم تحديد الإعدادات؛ انسخها باستخدام Ctrl+C."); } };
  const saveProjectForChat = async () => { try { const payload={format:"daleelak-reel-project-v1",savedAt:new Date().toISOString(),scene:sceneRef.current};const code=JSON.stringify(payload,null,2);setSavedConfig(code);try{localStorage.setItem("daleelak-reel-project-v1",code);}catch{/* Large embedded audio files remain available in the generated backup code. */}try{await navigator.clipboard.writeText(code);alert("تم حفظ المشروع ونسخ كود الإعدادات. الصقه هنا في الشات.");}catch{alert("تم حفظ المشروع. انسخ كود JSON الظاهر أسفل المحرر وأرسله هنا.");}}catch(error){alert("تعذر حفظ المشروع: "+(error instanceof Error?error.message:"مساحة التخزين غير كافية"));} };
  const fileRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const selected = scene.layers.find(l => l.id === selectedId) ?? scene.layers[0];
  const ordered = [...scene.layers].reverse();
  const previewLayers = useMemo(() => scene.layers.filter(l => l.visible && playhead >= l.start && playhead <= l.start + l.duration), [scene.layers, playhead]);
  const moveAudioClip = (id:string,start:number) => setScene(s=>({...s,audioClips:s.audioClips?.map(clip=>clip.id===id?{...clip,start:Math.max(0,Math.min(Math.max(0,s.duration-0.1),start))}:clip)}));

  const patchLayer = (patch: Partial<ReelLayer>) => setScene(s => ({ ...s, layers: s.layers.map(l => l.id === selectedId ? { ...l, ...patch } : l) }));
  const addLayer = (type: ReelLayerType) => {
    const id = uid();
    const layer: ReelLayer = { id, name: type === "text" ? "نص جديد" : type === "image" ? "صورة جديدة" : "شكل جديد", type, x: 540, y: 900, width: type === "text" ? 700 : 420, height: type === "text" ? 100 : 260, text: type === "text" ? "اكتب النص هنا" : undefined, fill: type === "circle" ? "#10b981" : "#ffffff", fontSize: 48, fontWeight: 700, opacity: 1, rotation: 0, visible: true, start: 0, duration: scene.duration, animation: "none", radius: 24 };
    setScene(s => ({ ...s, layers: [...s.layers, layer] })); setSelectedId(id);
    if (type === "image") fileRef.current?.click();
  };
  const moveLayer = (direction: -1 | 1) => setScene(s => {
    const i = s.layers.findIndex(l => l.id === selectedId), j = i + direction;
    if (i < 0 || j < 0 || j >= s.layers.length) return s;
    const layers = [...s.layers]; [layers[i], layers[j]] = [layers[j], layers[i]];
    return { ...s, layers };
  });
  const moveLayerToEdge = (edge: "front" | "back") => setScene(s => {
    const index = s.layers.findIndex(l => l.id === selectedId);
    if (index < 0) return s;
    const layers = [...s.layers];
    const [layer] = layers.splice(index, 1);
    if (edge === "front") layers.push(layer);
    else layers.unshift(layer);
    return { ...s, layers };
  });
  const onImage = (file?: File) => {
    if (!file) return;
    const reader = new FileReader(); reader.onload = () => {
      const src = String(reader.result);
      setScene(s => ({ ...s, layers: s.layers.map(l => l.id === selectedId ? { ...l, src, name: file.name } : l) }));
    }; reader.readAsDataURL(file);
  };
  const exportSvg = () => {
    const svg = document.getElementById("reel-editor-artboard");
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.querySelectorAll("[data-editor-ui]").forEach(n => n.remove());
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    download("daleelak-reel-design.svg", new XMLSerializer().serializeToString(clone), "image/svg+xml;charset=utf-8");
  };
  const exportPng = async () => {
    const svg = document.getElementById("reel-editor-artboard");
    if (!svg) return;
    const xml = new XMLSerializer().serializeToString(svg);
    const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
    const img = new Image(); img.onload = () => {
      const canvas = document.createElement("canvas"); canvas.width = scene.width; canvas.height = scene.height;
      const ctx = canvas.getContext("2d"); if (!ctx) return;
      ctx.drawImage(img, 0, 0); URL.revokeObjectURL(url);
      canvas.toBlob(blob => { if (!blob) return; const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "daleelak-reel-frame.png"; a.click(); }, "image/png");
    }; img.src = url;
  };
  const exportProject = () => download("daleelak-reel-project.json", JSON.stringify(scene, null, 2), "application/json");
  const exportMp4 = async () => {
    if (rendering) return;
    setRendering(true); setRenderProgress(0);
    try {
      const { renderMediaOnWeb } = await import("@remotion/web-renderer");
      const result = await renderMediaOnWeb({
        composition: { id: "DaleelakEditableReel", component: EditableReel, durationInFrames: Math.ceil(scene.duration * scene.fps), fps: scene.fps, width: scene.width, height: scene.height },
        inputProps: { scene },
        videoBitrate: "high",
        muted: false,
        audioCodec: "aac",
        audioBitrate: "high",
        onProgress: ({ progress }) => setRenderProgress(Math.round(progress * 100)),
      });
      const blob = await result.getBlob();
      const url = URL.createObjectURL(blob); const a = document.createElement("a");
      a.href = url; a.download = "daleelak-reel.mp4"; a.click(); URL.revokeObjectURL(url);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      alert("تعذر تصدير الفيديو في هذا المتصفح. جرّب Chrome أو حدّث المتصفح. التفاصيل: " + message);
    } finally { setRendering(false); }
  };
  const importProject = (file?: File) => {
    if (!file) return;
    const reader = new FileReader(); reader.onload = () => {
      try { const parsed = JSON.parse(String(reader.result)); const data = (parsed?.scene ?? parsed) as ReelScene; if (data.version !== 1 || !Array.isArray(data.layers)) throw new Error(); setScene(data); setSelectedId(data.layers[0]?.id ?? ""); }
      catch { alert("ملف المشروع غير صالح أو غير مدعوم."); }
    }; reader.readAsText(file);
  };
  const getLayerProgress = (layer: ReelLayer) => Math.max(0, Math.min(1, (playhead - layer.start) / Math.max(0.15, Math.min(1.8, layer.duration * 0.35))));
  const animationStyle = (layer: ReelLayer) => {
    const progress = getLayerProgress(layer);
    const motion = getReelAnimation(layer.animation, progress);
    const opacity = layer.animation === "fade" && !(playing || playhead > layer.start) ? 1 : motion.opacity;
    return { opacity: layer.opacity * opacity, transform: `translate(${motion.x}px, ${motion.y}px) scale(${motion.scale}) rotate(${layer.rotation + motion.rotate}deg)` };
  };
  const renderLayer = (layer: ReelLayer) => {
    const common = { opacity: layer.opacity, transform: `rotate(${layer.rotation} ${layer.x + layer.width / 2} ${layer.y + layer.height / 2})` };
    if (layer.type === "rect") return <rect key={layer.id} x={layer.x} y={layer.y} width={layer.width} height={layer.height} rx={layer.radius ?? 0} fill={layer.fill} opacity={common.opacity} transform={common.transform} />;
    if (layer.type === "circle") return <ellipse key={layer.id} cx={layer.x + layer.width / 2} cy={layer.y + layer.height / 2} rx={layer.width / 2} ry={layer.height / 2} fill={layer.fill} opacity={common.opacity} transform={common.transform} />;
    if (layer.type === "image") return layer.src ? <image key={layer.id} href={layer.src} x={layer.x} y={layer.y} width={layer.width} height={layer.height} preserveAspectRatio="xMidYMid meet" opacity={common.opacity} transform={common.transform} /> : null;
    const rawText = layer.text ?? "";
    const progress = getLayerProgress(layer);
    const displayText = layer.animation === "typewriter" ? rawText.slice(0, Math.ceil(rawText.length * progress)) : rawText;
    const fontSize = layer.fontSize ?? 48; const lines = wrapLayerText(displayText, Math.max(1, Math.floor(layer.width / (fontSize * 0.58)))); const lineHeight = fontSize * 1.25; const firstY = layer.y + (layer.height - lines.length * lineHeight) / 2 + fontSize * 0.85; return <text key={layer.id} x={layer.x + layer.width / 2} y={firstY} textAnchor="middle" fill={layer.fill} fontSize={fontSize} fontWeight={layer.fontWeight ?? 700} fontFamily="Cairo, Tajawal, Arial, sans-serif" direction="rtl" unicodeBidi="plaintext" opacity={common.opacity} transform={common.transform}>{lines.map((line, i) => <tspan key={i} x={layer.x + layer.width / 2} dy={i === 0 ? 0 : lineHeight}>{line}</tspan>)}</text>;
  };

  return <main dir="rtl" className="min-h-screen bg-slate-950 text-slate-100 p-3 md:p-6">
    {templatePickerOpen && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4" onMouseDown={e=>{if(e.target===e.currentTarget)setTemplatePickerOpen(false);}}><div className="w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900 p-5" dir="rtl">
      <div className="mb-4 flex justify-between"><h2 className="text-lg font-bold">اختيار قالب Empty Template</h2><button onClick={()=>setTemplatePickerOpen(false)}>إغلاق</button></div>
      <button onClick={createEmptyTemplate} className="mb-4 w-full rounded-xl border border-emerald-500 bg-emerald-950/50 p-4 text-right"><strong className="block text-emerald-200">＋ Empty</strong><span className="mt-1 block text-xs text-slate-400">كل الشهادات في مقطع واحد، بالترتيب نفسه، أسماء وعوائد وشعارات فقط.</span></button>
      <h3 className="mb-2 font-semibold">Drafts المحفوظة</h3>{savedDrafts.length?savedDrafts.map((d,i)=><button key={d.name+i} onClick={()=>loadDraft(d)} className="mb-2 block w-full rounded-lg bg-slate-800 p-3 text-right"><strong>{d.name}</strong><span className="block text-xs text-slate-400">{d.scene.layers.length} عنصر · {d.scene.duration} ثانية</span></button>):<p className="rounded-lg bg-slate-800/60 p-3 text-sm text-slate-500">لا توجد Drafts بعد. أنشئ Empty، نسّقه، ثم اضغط «حفظ كـ Draft».</p>}
    </div></div>}
    <div className="mx-auto max-w-[1600px]">
      {audioPicker && <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4" onMouseDown={e=>{if(e.target===e.currentTarget)setAudioPicker(null);}}><div className="w-full max-w-2xl max-h-[85vh] overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 p-5"><div className="mb-4 flex items-center justify-between"><h3 className="font-bold">إضافة صوت إلى {audioPicker==="music"?"مسار الموسيقى":"مسار المؤثرات"}</h3><button onClick={()=>setAudioPicker(null)} className="text-slate-400">✕</button></div><div className="grid grid-cols-2 gap-2"><button onClick={()=>audioUploadRef.current?.click()} className="rounded-xl border border-emerald-600 bg-emerald-950/40 p-3 text-sm font-bold">＋ Upload من الجهاز</button><div className="rounded-xl border border-sky-700 bg-sky-950/40 p-3 text-center text-sm font-bold text-sky-200">Dropbox · Media</div></div><div className="mt-4 flex items-center justify-between gap-3"><p className="text-xs text-slate-400">ملفات الصوت من حساب Dropbox المتصل</p></div><div className="mt-3 max-h-[42vh] space-y-2 overflow-y-auto pr-1">{dropboxLoading&&<p className="py-6 text-center text-sm text-slate-400">جارٍ تحميل ملفات Dropbox…</p>}{!dropboxLoading&&!dropboxConnected&&<div className="rounded-xl border border-slate-700 bg-slate-800/70 p-4 text-center"><p className="mb-3 text-sm">اربط حساب Dropbox لعرض مكتبة الصوت.</p><button onClick={()=>{window.location.href="/api/dropbox/auth";}} className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-bold text-white">ربط Dropbox</button></div>}{!dropboxLoading&&dropboxConnected&&dropboxFiles.length===0&&<p className="py-6 text-center text-sm text-slate-400">لا توجد ملفات صوت مدعومة في Dropbox.</p>}{dropboxFiles.map(file=><button key={file.id||file.path} disabled={dropboxAdding===file.path} onClick={()=>addDropboxAudio(file)} className="flex w-full items-center justify-between gap-3 rounded-lg bg-slate-800 px-3 py-3 text-right text-sm hover:bg-slate-700 disabled:opacity-50"><span className="min-w-0 flex-1 truncate">{file.name}<span className="mt-1 block text-[10px] text-slate-500">{file.path}</span></span><span className="shrink-0 text-emerald-300">{dropboxAdding===file.path?"جارٍ الإضافة…":"إضافة"}</span></button>)}</div>{dropboxError&&<p className="mt-3 rounded-lg bg-red-950/40 p-2 text-xs text-red-300">{dropboxError}</p>}</div></div>}
      <input ref={audioUploadRef} type="file" accept="audio/*" className="hidden" onChange={e=>{const file=e.target.files?.[0];if(!file||!audioPicker)return;const reader=new FileReader();reader.onload=()=>{const track=audioPicker;setScene(s=>({...s,audioClips:[...(s.audioClips??[]),{id:uid(),name:file.name,src:String(reader.result),track,start:playhead,duration:Math.max(.1,s.duration-playhead),trimStart:0,volume:track==="music"?.35:.8}]}));setAudioPicker(null);e.currentTarget.value="";};reader.readAsDataURL(file);}}/>
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3">
        <div><h1 className="text-lg font-extrabold">محرر الريلز</h1><p className="text-xs text-slate-400">أدرج العناصر، رتّب المقاطع، ثم صدّر الفيديو.</p></div>
        <div className="flex items-center gap-2"><button type="button" title="حفظ المشروع ونسخ كود الإعدادات" aria-label="حفظ المشروع" onClick={saveProjectForChat} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-600 bg-slate-800 text-slate-200 hover:border-emerald-400 hover:text-emerald-300"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 3h12l4 4v14H3V3h2Z"/><path d="M7 3v6h10V3M7 21v-8h10v8"/></svg></button><button disabled={rendering} className="rounded-xl bg-emerald-500 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-lg hover:bg-emerald-400 disabled:opacity-50" onClick={exportMp4}>{rendering ? `جارٍ تصدير MP4 · ${renderProgress}%` : "MP4 export"}</button></div>
      </header>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => onImage(e.target.files?.[0])}/>
      <input ref={importRef} type="file" accept="application/json,.json" className="hidden" onChange={e => importProject(e.target.files?.[0])}/>
      <div className="grid gap-3 xl:h-[calc(100vh-150px)] xl:min-h-[620px] xl:grid-cols-[190px_minmax(0,1fr)] xl:overflow-hidden">
        <aside className="rounded-xl border border-slate-800 bg-slate-900 p-3">
          <details open className="group"><summary className="mb-3 cursor-pointer list-none text-sm font-bold">إدراج <span className="float-left text-slate-500 group-open:rotate-180">⌄</span></summary>
          <div className="grid grid-cols-2 gap-2">
            {(["text","rect","circle","image"] as ReelLayerType[]).map(type=><button key={type} onClick={()=>addLayer(type)} className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-3 text-xs font-semibold hover:border-emerald-500">{({text:"＋ نص",rect:"▭ مستطيل",circle:"◯ دائرة",image:"▧ صورة"} as Record<string,string>)[type]}</button>)}
          </div>
          <p className="mt-3 text-[11px] leading-5 text-slate-500">اختر أداة ثم أضف العنصر إلى مساحة التصميم. اضغط على العنصر لتحديده وتعديل خصائصه.</p>
          <div className="mt-3 border-t border-slate-700 pt-3"></div></details>
        </aside>

        <section className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-slate-800 bg-slate-900 p-2">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><div className="font-bold">معاينة التصميم</div><div className="text-[11px] text-slate-500">تراجع: Ctrl + Z · إعادة: Ctrl + Shift + Z</div></div><div className="flex items-center gap-2 text-xs text-slate-400"><button type="button" aria-label="تصغير إطار المعاينة" onClick={()=>setZoom(v=>Math.max(0.12,Number((v-0.04).toFixed(2))))} className="rounded border border-slate-600 px-2 py-1 text-base">−</button><input aria-label="التكبير" type="range" min="0.12" max="0.9" step="0.01" value={zoom} onChange={e=>setZoom(Number(e.target.value))}/><button type="button" aria-label="تكبير إطار المعاينة" onClick={()=>setZoom(v=>Math.min(0.9,Number((v+0.04).toFixed(2))))} className="rounded border border-slate-600 px-2 py-1 text-base">＋</button><span>{Math.round(zoom*100)}%</span></div></div>
          <div className="flex min-h-[180px] flex-1 items-center justify-center overflow-auto rounded-lg bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:18px_18px] p-4">
            <svg id="reel-editor-artboard" viewBox={`0 0 ${scene.width} ${scene.height}`} width={scene.width*zoom} height={scene.height*zoom} style={{background:scene.background,flexShrink:0,touchAction:"none"}} onPointerMove={e=>{if(!drag)return;const r=e.currentTarget.getBoundingClientRect();const dx=(e.clientX-r.left-drag.startX)/zoom;const dy=(e.clientY-r.top-drag.startY)/zoom;const moving=scene.layers.find(l=>l.id===drag.id);if(!moving)return;const proposed={x:drag.x+dx,y:drag.y+dy};const snapped=snapLayerPosition(moving,proposed,scene.layers,scene.width,scene.height);setGuides(snapped.guides);setScene(s=>({...s,layers:s.layers.map(l=>l.id===drag.id?{...l,x:snapped.x,y:snapped.y}:l)}));}} onPointerUp={()=>{setDrag(null);setGuides(null);draggingRef.current=false;dragHistoryCapturedRef.current=false;}} onPointerLeave={()=>{setDrag(null);setGuides(null);draggingRef.current=false;dragHistoryCapturedRef.current=false;}}>
              <rect width={scene.width} height={scene.height} fill={scene.background}/>
              {previewLayers.map(layer => <g key={layer.id} style={animationStyle(layer)} onPointerDown={e=>{e.stopPropagation();setSelectedId(layer.id);draggingRef.current=true;dragHistoryCapturedRef.current=false;const r=e.currentTarget.ownerSVGElement!.getBoundingClientRect();setDrag({id:layer.id,x:layer.x,y:layer.y,startX:e.clientX-r.left,startY:e.clientY-r.top});}} className="cursor-move">{renderLayer(layer)}</g>)}
              {guides?.x !== undefined && <line data-editor-ui="true" x1={guides.x} y1="0" x2={guides.x} y2={scene.height} stroke="#38bdf8" strokeWidth="3" strokeDasharray="12 8" pointerEvents="none"/>}
              {guides?.y !== undefined && <line data-editor-ui="true" x1="0" y1={guides.y} x2={scene.width} y2={guides.y} stroke="#38bdf8" strokeWidth="3" strokeDasharray="12 8" pointerEvents="none"/>}
              {selected && <rect data-editor-ui="true" x={selected.x-8} y={selected.y-8} width={selected.width+16} height={selected.height+16} fill="none" stroke="#22c55e" strokeWidth="5" strokeDasharray="14 10" pointerEvents="none"/>}
            </svg>
          </div>
          <div className="mt-2 shrink-0 rounded-lg bg-slate-800 p-2">
            <div className="mb-2 flex items-center justify-between"><span className="text-sm font-bold">الخط الزمني</span><span className="text-xs text-slate-400">{playhead.toFixed(1)} / {scene.duration}s</span></div>
            <input aria-label="موضع التشغيل" type="range" min="0" max={scene.duration} step="0.1" value={playhead} onChange={e=>setPlayhead(Number(e.target.value))} className="w-full accent-emerald-500"/>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs"><button aria-label={playing?"إيقاف المعاينة":"تشغيل المعاينة"} onClick={()=>{if(playing){stopPlayback();return;}if(playhead>=scene.duration)setPlayhead(0);void startAudioPreview(scene.audioClips??[],scene.duration);setPlaying(true);}} className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-lg font-black text-white">{playing?"Ⅱ":"▶"}</button><label className="flex items-center gap-1 rounded bg-slate-700 px-2 py-1" title="مستوى صوت المعاينة"><span>🔊</span><input aria-label="مستوى صوت المعاينة" type="range" min="0" max="1" step="0.05" value={previewVolume} onChange={e=>setPreviewVolume(Number(e.target.value))} className="w-20 accent-emerald-400"/></label><span className="rounded bg-slate-700 px-2 py-1">المدة الكلية: {scene.duration.toFixed(1)} ثانية</span></div>
          </div>
          {certificateSegments.length > 0 && <div className="mt-2 shrink-0 rounded-lg border border-slate-700 bg-slate-950/70 p-2">
            <div className="mb-2 flex items-center justify-between gap-2"><strong className="text-sm">ترتيب الشهادات ومددها</strong><span className="text-xs text-slate-400">مدة الريل: {scene.duration.toFixed(1)} ث</span></div>
            <div className="mb-3 flex flex-wrap items-center gap-2"><label className="text-xs text-slate-300" htmlFor="template-layer-picker">عرض طبقات القالب رقم</label><select id="template-layer-picker" className="rounded-md border border-slate-600 bg-slate-800 px-2 py-1 text-xs" value={selectedTemplateNumber} onChange={e=>{const n=Number(e.target.value);setSelectedTemplateNumber(n);}}>{certificateSegments.map((seg,i)=><option key={seg.id} value={i+1}>{i+1} — {seg.title}</option>)}</select></div><div className="mb-3 max-h-36 overflow-y-auto rounded-lg border border-slate-800 bg-slate-900/70 p-2"><div className="mb-1 text-[10px] font-bold text-slate-400">طبقات القالب المحدد بالترتيب</div>{(()=>{const seg=certificateSegments[selectedTemplateNumber-1];if(!seg)return null;const prefix=seg.kind==="empty"?"empty-template-card-":`poster-card-${seg.index}-`;const group=scene.layers.filter(l=>l.id.startsWith(prefix));return group.map((layer,i)=><button key={layer.id} onClick={()=>setSelectedId(layer.id)} className={`block w-full truncate rounded px-2 py-1 text-right text-xs ${selectedId===layer.id?"bg-emerald-700 text-white":"hover:bg-slate-800"}`}>{i+1}. {layer.name}</button>);})()}</div>
            <div dir="ltr" className="relative flex min-h-14 w-full overflow-hidden rounded-lg bg-slate-800" onPointerMove={event=>{if(!timelineDrag)return;const delta=(event.clientX-timelineDrag.startX)/timelineDrag.pixelsPerSecond;if(timelineDrag.edge==="right")updateCertificateDuration(timelineDrag.index,timelineDrag.duration+delta);else if(timelineDrag.index>0)updateCertificateDuration(timelineDrag.index-1,timelineDrag.duration-delta);}} onPointerUp={()=>setTimelineDrag(null)} onPointerCancel={()=>setTimelineDrag(null)}>
              <div className="pointer-events-none absolute inset-y-0 z-20" style={{left:`${Math.max(0,Math.min(100,playhead/scene.duration*100))}%`}}><div className="h-full border-l-2 border-white shadow-[0_0_5px_#fff]"/></div>{certificateSegments.map((segment,index)=><div key={segment.id} draggable onDragStart={event=>{event.dataTransfer.effectAllowed="move";event.dataTransfer.setData("text/timeline-segment",segment.id);}} onDragOver={event=>{event.preventDefault();event.dataTransfer.dropEffect="move";}} onDrop={event=>{event.preventDefault();const fromId=event.dataTransfer.getData("text/timeline-segment");if(fromId)reorderCertificateSegments(fromId,segment.id);}} onDragEnd={event=>{event.currentTarget.blur();}} onContextMenu={e=>{e.preventDefault();if(confirm("حذف هذا العنصر من الـ Timeline؟"))deleteTimelineSegment(segment.id);}} title="اسحب المقطع بالزر الأيسر لإعادة ترتيبه — Right click لحذفه" className={`relative flex min-w-0 cursor-grab items-center justify-center border-l border-white/20 px-2 text-center active:cursor-grabbing ${segment.kind==="empty"?"bg-violet-800":"bg-emerald-800"}`} style={{flexGrow:segment.duration,flexBasis:0}}>
                <span className="pointer-events-none truncate text-xs font-bold">{index+1}. {segment.title}</span><span className="pointer-events-none absolute bottom-1 text-[10px] text-emerald-100">{segment.duration.toFixed(1)} ث</span><button aria-label="تغيير بداية الشهادة" className="absolute inset-y-0 left-0 z-10 w-3 cursor-ew-resize bg-emerald-300/50 hover:bg-emerald-200" onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);setTimelineDrag({index,edge:"left",startX:event.clientX,duration:certificateSegments[index-1]?.duration??segment.duration,pixelsPerSecond:Math.max(8,event.currentTarget.parentElement?.parentElement?.getBoundingClientRect().width??600)/Math.max(1,scene.duration)});}}/><button aria-label="تغيير نهاية الشهادة" className="absolute inset-y-0 right-0 z-10 w-3 cursor-ew-resize bg-emerald-300/50 hover:bg-emerald-200" onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);setTimelineDrag({index,edge:"right",startX:event.clientX,duration:segment.duration,pixelsPerSecond:Math.max(8,event.currentTarget.parentElement?.parentElement?.getBoundingClientRect().width??600)/Math.max(1,scene.duration)});}}/>
              </div>)}
            </div>
            <div className="mt-2 flex justify-start">
              <button type="button" onClick={addEmptyTemplate} className="rounded-md bg-emerald-600 px-3 py-2 text-sm font-bold text-white hover:bg-emerald-500">＋ Empty template — أسماء الشهادات والعائد والشعارات فقط</button>
          </div>
                    </div>}
          <div className="mt-2 shrink-0 rounded-xl border border-slate-700 bg-slate-950/70 p-2">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">مسارات الصوت والمؤثرات</strong><div className="flex flex-wrap items-center gap-2"><select aria-label="الموسيقى الخلفية" className="rounded bg-slate-800 px-2 py-1 text-[11px]" value={scene.audioClips?.find(x=>x.track==="music")?.src??""} onChange={event=>{const preset=AUDIO_PRESETS.find(x=>x.src===event.target.value);setScene(s=>({...s,audioClips:[...(s.audioClips??[]).filter(x=>x.track!=="music"),...(preset?[{id:uid(),name:preset.name,src:preset.src,track:"music" as const,start:0,duration:s.duration,volume:0.35}]:[])]}));}}><option value="">بدون موسيقى</option>{AUDIO_PRESETS.map(x=><option key={x.src} value={x.src}>{x.name}</option>)}</select><button type="button" onClick={()=>setScene(s=>{const targets=s.layers.filter(x=>/^poster-card-\d+-eyebrow$/.test(x.id)&&/الأهلي|الاهلى|National Bank|NBE/i.test(x.text??""));const additions:ReelAudioClip[]=targets.map(x=>{const index=Number(x.id.match(/^poster-card-(\d+)-/)?.[1]??0);const bg=s.layers.find(y=>y.id===`poster-card-${index}-bg`);return {id:uid(),name:"كتابة كيبورد — "+(x.text??"البنك الأهلي"),src:KEYBOARD_SOUND.src,track:"effects",start:bg?.start??x.start,duration:bg?.duration??x.duration,volume:0.8};}).filter(x=>!(s.audioClips??[]).some(y=>y.track==="effects"&&Math.abs(y.start-x.start)<0.05));return {...s,audioClips:[...(s.audioClips??[]),...additions]};})} className="rounded bg-amber-700 px-2 py-1 text-[11px] font-bold">＋ صوت كيبورد للأهلي</button><span className="text-[10px] text-slate-400">كل المسارات على نفس الزمن</span></div></div>
            <div className="mb-2 rounded-lg border border-slate-700 bg-slate-950/80 p-2">
              <div className="mb-2 flex items-center justify-between gap-2"><strong className="text-xs text-slate-300">Timeline الصوت — اسحب المقطع يمينًا أو يسارًا لتغيير توقيته</strong><span className="text-[10px] text-slate-500">كل عرض المسار = {scene.duration.toFixed(1)} ثانية</span></div>
              {(["music","effects"] as const).map(track=>{
                const clips=(scene.audioClips??[]).filter(clip=>clip.track===track);
                return <div key={track} className="mb-2 last:mb-0">
                  <div className={`mb-1 text-[11px] font-bold ${track==="music"?"text-sky-300":"text-amber-300"}`}>{track==="music"?"① الموسيقى الخلفية":"② المؤثرات الصوتية"}</div>
                  <div dir="ltr" className="relative h-10 overflow-hidden rounded border border-slate-700 bg-slate-800" onDoubleClick={()=>setAudioPicker(track)} onPointerMove={event=>{if(!audioTimelineDrag)return;const delta=(event.clientX-audioTimelineDrag.startX)/audioTimelineDrag.pixelsPerSecond;setScene(s=>({...s,audioClips:s.audioClips?.map(c=>{if(c.id!==audioTimelineDrag.id)return c;if(audioTimelineDrag.edge==="left"){const applied=Math.max(-audioTimelineDrag.originalStart,-audioTimelineDrag.originalTrimStart,Math.min(audioTimelineDrag.originalDuration-0.1,delta));return {...c,start:audioTimelineDrag.originalStart+applied,duration:audioTimelineDrag.originalDuration-applied,trimStart:audioTimelineDrag.originalTrimStart+applied};}if(audioTimelineDrag.edge==="right")return {...c,duration:Math.max(0.1,Math.min(s.duration-audioTimelineDrag.originalStart,(c.sourceDuration??Infinity)-audioTimelineDrag.originalTrimStart,audioTimelineDrag.originalDuration+delta))};return {...c,start:Math.max(0,Math.min(s.duration-0.1,audioTimelineDrag.originalStart+delta))};})}));}} onPointerUp={()=>setAudioTimelineDrag(null)} onPointerCancel={()=>setAudioTimelineDrag(null)} onLostPointerCapture={()=>setAudioTimelineDrag(null)}>
                    <div className="pointer-events-none absolute inset-y-0" style={{left:`${Math.max(0,Math.min(100,playhead/scene.duration*100))}%`}}><div className="h-full border-l-2 border-white/80"/></div>
                    {clips.map(clip=><div key={clip.id} onPointerDown={event=>{event.stopPropagation();event.currentTarget.setPointerCapture(event.pointerId);setAudioTimelineDrag({id:clip.id,edge:"move",startX:event.clientX,originalStart:clip.start,originalDuration:clip.duration,originalTrimStart:clip.trimStart??0,pixelsPerSecond:Math.max(1,event.currentTarget.parentElement!.getBoundingClientRect().width)/Math.max(1,scene.duration)});}} onContextMenu={event=>{event.preventDefault();if(confirm("حذف هذا المقطع الصوتي من الـ Timeline؟"))setScene(s=>({...s,audioClips:s.audioClips?.filter(item=>item.id!==clip.id)}));}} title="اسحب لتغيير توقيت الصوت — Right click للحذف" className={`absolute inset-y-1 flex cursor-grab touch-none select-none items-center justify-center overflow-hidden rounded px-2 text-[10px] font-bold text-white shadow active:cursor-grabbing ${track==="music"?"bg-sky-600":"bg-amber-600"}`} style={{left:`${Math.max(0,clip.start/scene.duration*100)}%`,width:`${Math.max(2,Math.min(100-clip.start/scene.duration*100,clip.duration/scene.duration*100))}%`}}><span className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 truncate px-3"><span onPointerDown={event=>{event.stopPropagation();const sourceDuration=clip.sourceDuration??0;if(sourceDuration<=clip.duration)return;event.currentTarget.setPointerCapture(event.pointerId);setAudioWaveDrag({id:clip.id,startX:event.clientX,originalTrimStart:clip.trimStart??0,maxTrim:Math.max(0,sourceDuration-clip.duration),pixelsPerSecond:Math.max(1,event.currentTarget.parentElement!.getBoundingClientRect().width)/Math.max(1,scene.duration)});}} onPointerMove={event=>{if(!audioWaveDrag||audioWaveDrag.id!==clip.id)return;const delta=(event.clientX-audioWaveDrag.startX)/audioWaveDrag.pixelsPerSecond;const trimStart=Math.max(0,Math.min(audioWaveDrag.maxTrim,audioWaveDrag.originalTrimStart-delta));setScene(current=>({...current,audioClips:current.audioClips?.map(item=>item.id===clip.id?{...item,trimStart}:item)}));}} onPointerUp={()=>setAudioWaveDrag(null)} onPointerCancel={()=>setAudioWaveDrag(null)} onLostPointerCapture={()=>setAudioWaveDrag(null)} title="اسحب الموجة يمينًا أو يسارًا لتغيير الجزء المستخدم من الموسيقى" className="pointer-events-auto absolute inset-0 z-[1] flex cursor-ew-resize touch-none items-center justify-center gap-[2px] overflow-hidden opacity-95">{(()=>{const peaks=waveforms[clip.id];if(!peaks?.length)return <span className="text-[9px] font-medium text-white/80">{clip.src.startsWith("data:")?"جارٍ تحليل الموجة…":"جارٍ تحميل الموجة الصوتية…"}</span>;const sourceDuration=clip.sourceDuration??clip.duration;const from=Math.max(0,Math.floor(((clip.trimStart??0)/Math.max(.1,sourceDuration))*peaks.length));const count=Math.max(1,Math.ceil((clip.duration/Math.max(.1,sourceDuration))*peaks.length));return Array.from({length:72},(_,i)=>{const index=Math.min(peaks.length-1,from+Math.round((i/71)*Math.max(0,count-1)));const peak=peaks[index]??.025;return <i key={i} className="block w-[2px] shrink-0 rounded-full bg-white" style={{height:`${Math.max(3,peak*34)}px`,opacity:.9}}/>;});})()}</span><span className="relative z-[1] truncate rounded bg-sky-950/55 px-1">{clip.name} · {clip.start.toFixed(1)}s</span></span><button aria-label="تقصير بداية الصوت" onPointerDown={event=>{event.stopPropagation();event.currentTarget.setPointerCapture(event.pointerId);setAudioTimelineDrag({id:clip.id,edge:"left",startX:event.clientX,originalStart:clip.start,originalDuration:clip.duration,originalTrimStart:clip.trimStart??0,pixelsPerSecond:Math.max(1,event.currentTarget.parentElement!.parentElement!.getBoundingClientRect().width)/Math.max(1,scene.duration)});}} className="absolute inset-y-0 left-0 z-10 w-2 cursor-ew-resize bg-white/60 hover:bg-white"/><button aria-label="تقصير نهاية الصوت" onPointerDown={event=>{event.stopPropagation();event.currentTarget.setPointerCapture(event.pointerId);setAudioTimelineDrag({id:clip.id,edge:"right",startX:event.clientX,originalStart:clip.start,originalDuration:clip.duration,originalTrimStart:clip.trimStart??0,pixelsPerSecond:Math.max(1,event.currentTarget.parentElement!.parentElement!.getBoundingClientRect().width)/Math.max(1,scene.duration)});}} className="absolute inset-y-0 right-0 z-10 w-2 cursor-ew-resize bg-white/60 hover:bg-white"/></div>)}
                    {clips.length===0&&<span className="absolute inset-0 flex items-center justify-center text-[10px] text-slate-500">انقر مرتين لإضافة صوت · Upload أو Media</span>}
                  </div>
                </div>;
              })}
              <div className="mt-1 flex justify-between text-[9px] text-slate-500"><span>0s</span><span>{(scene.duration/2).toFixed(1)}s</span><span>{scene.duration.toFixed(1)}s</span></div>
            </div>
          <div className="mt-2 rounded-lg border border-violet-800/70 bg-violet-950/20 p-2">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><strong className="text-sm text-violet-200">③ مسار المؤثرات — اسحب المؤثر إلى توقيت ظهوره</strong><span className="text-[10px] text-slate-400">العنصر المحدد: {selected?.name ?? "لا يوجد"}</span></div>
            <div className="mb-2 flex flex-wrap gap-2">
              {(["fade","rise","zoom","typewriter","glitch","shake","ken-burns","bounce","flash"] as const).map(effect=><button key={effect} draggable onDragStart={e=>{e.dataTransfer.setData("application/x-reel-effect",effect);e.dataTransfer.effectAllowed="copy";}} className="rounded-md border border-violet-700 bg-violet-900/60 px-2 py-1 text-[10px] font-bold hover:bg-violet-800">{({fade:"Fade",rise:"Rise",zoom:"Zoom",typewriter:"Typewriter",glitch:"Glitch",shake:"Shake","ken-burns":"Ken Burns",bounce:"Bounce",flash:"Flash"} as Record<string,string>)[effect]}</button>)}
            </div>
            <div dir="ltr" className="relative min-h-11 rounded border border-dashed border-violet-600 bg-slate-900/80" onDragOver={e=>{e.preventDefault();e.dataTransfer.dropEffect="copy";}} onDrop={e=>{e.preventDefault();const effect=e.dataTransfer.getData("application/x-reel-effect") as ReelLayer["animation"];if(!selectedId||!scene.layers.some(l=>l.id===selectedId))return;const rect=e.currentTarget.getBoundingClientRect();const start=Math.max(0,Math.min(scene.duration-0.1,((e.clientX-rect.left)/rect.width)*scene.duration));setScene(s=>({...s,layers:s.layers.map(l=>l.id===selectedId?{...l,animation:effect,start,duration:Math.max(0.1,Math.min(l.duration,s.duration-start))}:l)}));}}>
              {scene.layers.filter(l=>l.animation!=="none").length===0?<span className="flex min-h-11 items-center justify-center text-[10px] text-slate-500">اسحب مؤثرًا هنا لتطبيقه على الطبقة المحددة</span>:scene.layers.filter(l=>l.animation!=="none").map(layer=><div key={layer.id} onPointerMove={event=>{if(!effectTimelineDrag||effectTimelineDrag.id!==layer.id)return;const delta=(event.clientX-effectTimelineDrag.startX)/effectTimelineDrag.pixelsPerSecond;setScene(current=>({...current,layers:current.layers.map(item=>{if(item.id!==layer.id)return item;if(effectTimelineDrag.edge==="left"){const end=effectTimelineDrag.originalStart+effectTimelineDrag.originalDuration;const start=Math.max(0,Math.min(end-0.1,effectTimelineDrag.originalStart+delta));return {...item,start,duration:end-start};}return {...item,duration:Math.max(0.1,Math.min(current.duration-item.start,effectTimelineDrag.originalDuration+delta))};})}));}} onPointerUp={()=>setEffectTimelineDrag(null)} onPointerCancel={()=>setEffectTimelineDrag(null)} onContextMenu={event=>{event.preventDefault();setScene(current=>({...current,layers:current.layers.map(item=>item.id===layer.id?{...item,animation:"none"}:item)}));setEffectLayerMenu(null);}} onDoubleClick={event=>{const rect=event.currentTarget.parentElement!.getBoundingClientRect();const covered=scene.layers.filter(item=>item.visible&&item.start<layer.start+layer.duration&&item.start+item.duration>layer.start).map(item=>item.id);setEffectLayerMenu({effectId:layer.id,layerIds:covered,x:Math.min(event.clientX-rect.left,rect.width-210),y:Math.max(0,event.clientY-rect.top)});}} title={layer.name+" — دبل كليك لعرض الطبقات · كليك يمين للحذف"} className="absolute inset-y-1 flex cursor-grab touch-none items-center overflow-hidden rounded bg-violet-600 px-2 text-[10px] font-bold text-white" style={{left:`${layer.start/scene.duration*100}%`,width:`${Math.max(3,layer.duration/scene.duration*100)}%`}}><button aria-label="تقصير بداية المؤثر" onPointerDown={event=>{event.stopPropagation();event.currentTarget.setPointerCapture(event.pointerId);setEffectTimelineDrag({id:layer.id,edge:"left",startX:event.clientX,originalStart:layer.start,originalDuration:layer.duration,pixelsPerSecond:Math.max(1,event.currentTarget.parentElement!.parentElement!.getBoundingClientRect().width)/Math.max(1,scene.duration)});}} className="absolute inset-y-0 left-0 z-10 w-2 cursor-ew-resize bg-white/70"/><span className="pointer-events-none truncate px-2">{layer.animation} · {layer.name}</span><button aria-label="تقصير نهاية المؤثر" onPointerDown={event=>{event.stopPropagation();event.currentTarget.setPointerCapture(event.pointerId);setEffectTimelineDrag({id:layer.id,edge:"right",startX:event.clientX,originalStart:layer.start,originalDuration:layer.duration,pixelsPerSecond:Math.max(1,event.currentTarget.parentElement!.parentElement!.getBoundingClientRect().width)/Math.max(1,scene.duration)});}} className="absolute inset-y-0 right-0 z-10 w-2 cursor-ew-resize bg-white/70"/></div>)}
            <div className="pointer-events-none absolute inset-y-0 z-20" style={{left:`${Math.max(0,Math.min(100,playhead/scene.duration*100))}%`}}><div className="h-full border-l-2 border-white shadow-[0_0_5px_#fff]"/></div>
            {effectLayerMenu&&<div className="absolute z-40 min-w-[210px] rounded-lg border border-violet-400 bg-slate-950 p-2 shadow-xl" style={{left:effectLayerMenu.x,top:effectLayerMenu.y}}><div className="mb-1 flex items-center justify-between text-xs font-bold"><span>الطبقات داخل نطاق المؤثر</span><button onClick={()=>setEffectLayerMenu(null)}>✕</button></div>{effectLayerMenu.layerIds.map(id=>{const item=scene.layers.find(layer=>layer.id===id);return item?<button key={id} onClick={()=>{setSelectedId(id);setEffectLayerMenu(null);}} className="block w-full truncate rounded px-2 py-1 text-right text-xs hover:bg-slate-800">{item.name}</button>:null;})}</div>}
            </div>
            <p className="mt-1 text-[10px] text-slate-500">يُربط المؤثر بالطبقة المحددة لحظة إسقاطه؛ اضغط على أي مقطع مؤثر لتحديد طبقته وتعديلها.</p>
          </div>
          </div>
          {playing && <PlaybackTicker duration={scene.duration} initialTime={playhead} onTick={tickPlayhead} onDone={stopPlayback}/>} 
        </section>

"use client";

import React, { useMemo, useRef, useState } from "react";
import type { ReelAudioClip, ReelLayer, ReelScene, ReelLayerType } from "@/lib/reel-editor-types";
import { EditableReel } from "@/remotion/EditableReel";
import { getReelAnimation } from "@/lib/reel-animation";
import type { ReelCardData } from "@/remotion/PosterReel";

type PosterData = { type: "certificates" | "deposits" | "treasury"; title: string; subtitle: string; issueDate: string; theme: string; size: string; cards: ReelCardData[] };

function sceneFromGenericPoster(data: PosterData): ReelScene {
  const colors: Record<string, string> = { green:"#065f46", blue:"#075985", purple:"#5b21b6", orange:"#9a3412", red:"#9f1239", dark:"#020617" };
  const primary: Record<string, string> = { green:"#059669", blue:"#0284c7", purple:"#7c3aed", orange:"#ea580c", red:"#e11d48", dark:"#10b981" };
  const dark = colors[data.theme] ?? colors.green, accent = primary[data.theme] ?? primary.green;
  const n = Math.max(1, data.cards.length), gap = 16, h = Math.max(140, Math.min(300, (1110-gap*(n-1))/n));
  const compact = h < 220;
  const layers: ReelLayer[] = [
    {id:"poster-bg",name:"خلفية البوستر",type:"rect",x:0,y:0,width:1080,height:1920,fill:"#f8fafc",opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none"},
    {id:"poster-head",name:"خلفية العنوان",type:"rect",x:0,y:0,width:1080,height:590,fill:dark,opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none"},
    {id:"poster-brand",name:"اسم الصفحة",type:"text",x:50,y:65,width:980,height:80,text:"دليلك البنكي",fill:"#ffffff",fontSize:48,fontWeight:800,opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none"},
    {id:"poster-title",name:"عنوان البوستر",type:"text",x:45,y:205,width:990,height:140,text:data.title,fill:"#ffffff",fontSize:60,fontWeight:900,opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none"},
    {id:"poster-subtitle",name:"العنوان الفرعي",type:"text",x:55,y:365,width:970,height:80,text:data.subtitle,fill:"#d1fae5",fontSize:35,fontWeight:600,opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none"},
    {id:"poster-date",name:"تاريخ التحديث",type:"text",x:55,y:490,width:970,height:55,text:"تاريخ التحديث: "+data.issueDate,fill:"#ffffff",fontSize:27,fontWeight:600,opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none"}
  ];
  data.cards.forEach((c,i)=>{const y=625+i*(h+gap),p="poster-card-"+i; const fs=compact?18:23;
    layers.push(
      {id:p+"-bg",name:"خلفية "+c.title,type:"rect",x:55,y,width:970,height:h,fill:"#ffffff",opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none",radius:24},
      {id:p+"-eyebrow",name:"البنك أو التصنيف — "+c.title,type:"text",x:80,y:y+12,width:920,height:compact?30:38,text:c.eyebrow,fill:dark,fontSize:compact?19:26,fontWeight:700,opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none"},
      {id:p+"-title",name:"اسم المنتج — "+c.title,type:"text",x:80,y:y+(compact?44:58),width:920,height:compact?40:52,text:c.title,fill:"#0f172a",fontSize:compact?23:31,fontWeight:800,opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none"},
      {id:p+"-rate",name:"العائد — "+c.title,type:"text",x:80,y:y+(compact?85:120),width:920,height:compact?48:72,text:c.rate,fill:accent,fontSize:compact?36:54,fontWeight:900,opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none"},
      {id:p+"-details",name:"تفاصيل الشهادة — "+c.title,type:"text",x:80,y:y+(compact?132:195),width:920,height:Math.max(28,h-(compact?195:255)),text:c.details.join("\n"),fill:"#334155",fontSize:fs,fontWeight:600,opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none"},
      ...(c.example ? [{id:p+"-example",name:"المثال العملي — "+c.title,type:"text" as const,x:80,y:y+h-(compact?58:65),width:920,height:compact?48:55,text:"مثال عملي: "+c.example,fill:dark,fontSize:compact?16:19,fontWeight:700,opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none" as const}] : [])
    );
  });
  layers.push({id:"poster-footer",name:"رابط الموقع",type:"text",x:40,y:1835,width:1000,height:50,text:"daleelakelbanky.vercel.app",fill:dark,fontSize:27,fontWeight:700,opacity:1,rotation:0,visible:true,start:0,duration:12,animation:"none"});
  return {version:1,width:1080,height:1920,fps:30,duration:12,background:"#f8fafc",layers};
}


function sceneFromPoster(data: PosterData): ReelScene {
  if (data.type !== "certificates" || data.cards.length <= 1) {
    if (data.type === "certificates" && data.cards.length === 1) return sceneFromSingleCertificate(data);
    return sceneFromGenericPoster(data);
  }
  const clipDuration = 5;
  const transition = 0.5;
  const step = clipDuration - transition;
  const totalDuration = data.cards.length * clipDuration - transition * (data.cards.length - 1);
  const template = sceneFromSingleCertificate({ ...data, cards: [data.cards[0]] });
  const shared = template.layers.filter(layer => !layer.id.startsWith("poster-card-"));
  const templateCard = template.layers.filter(layer => layer.id.startsWith("poster-card-0-"));
  const cardLayers: ReelLayer[] = [];
  data.cards.forEach((card, index) => {
    const prefix = "poster-card-" + index;
    const clipStart = index * step;
    const values: Record<string, string> = {
      "-eyebrow": card.eyebrow,
      "-title": card.title,
      "-rate": card.rate,
      "-details": card.details.join("\n"),
      "-example": card.example ? "مثال عملي:\n" + card.example.replace(/^\\s*مثال\\s+عملي\\s*: ?/,"") : "",
    };
    templateCard.forEach(source => {
      const suffix = source.id.replace("poster-card-0", "");
      if (suffix === "-example" && !card.example) return;
      const textValue = values[suffix];
      const layer = {
        ...source,
        id: prefix + suffix,
        name: source.name.replace(/— .+$/, "— " + card.title).replace(/^خلفية شهادة .+$/, "خلفية شهادة " + card.title),
        start: clipStart,
        duration: clipDuration,
        animation: source.animation,
        ...(source.type === "text" && textValue !== undefined ? { text: textValue } : {}),
      };
      cardLayers.push(layer);
    });
  });
  const layers = shared.map(layer => ({ ...layer, duration: totalDuration }));
  return { ...template, duration: totalDuration, layers: [...layers, ...cardLayers] };
}

function sceneFromSingleCertificate(data: PosterData): ReelScene {
  const duration = 12;
  const card = data.cards[0];
  const layers: ReelLayer[] = [
    { id: "poster-bg", name: "خلفية البوستر", type: "rect", x: -18.38235294117647, y: 40.441176470588175, width: 1080, height: 1920, fill: "#f8fafc", opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none" },
    { id: "poster-head", name: "خلفية العنوان", type: "rect", x: 0, y: 0, width: 1080, height: 590, fill: "#065f46", opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none" },
    { id: "poster-brand", name: "اسم الصفحة", type: "text", x: 31.617647058823536, y: 98.08823529411765, width: 980, height: 80, text: "دليلك البنكي", fill: "#ffffff", fontSize: 48, fontWeight: 800, opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none" },
    { id: "poster-title", name: "عنوان البوستر", type: "text", x: 26.617647058823536, y: 195.625, width: 990, height: 140, text: data.title, fill: "#ffffff", fontSize: 60, fontWeight: 900, opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none" },
    { id: "poster-subtitle", name: "العنوان الفرعي", type: "text", x: 55, y: 386.25, width: 970, height: 80, text: data.subtitle, fill: "#d1fae5", fontSize: 35, fontWeight: 600, opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none" },
    { id: "poster-date", name: "تاريخ التحديث", type: "text", x: 55, y: 507.5, width: 970, height: 55, text: "تاريخ التحديث: " + data.issueDate, fill: "#ffffff", fontSize: 27, fontWeight: 600, opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none" },
    { id: "poster-card-0-bg", name: "خلفية شهادة " + card.title, type: "rect", x: 55, y: 625, width: 970, height: 1000, fill: "#ffffff", opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none", radius: 24 },
    { id: "poster-card-0-eyebrow", name: "البنك أو التصنيف — " + card.title, type: "text", x: 61.617647058823536, y: 692.1470588235294, width: 920, height: 38, text: card.eyebrow, fill: "#065f46", fontSize: 26, fontWeight: 700, opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none" },
    { id: "poster-card-0-title", name: "اسم المنتج — " + card.title, type: "text", x: 61.617647058823536, y: 796.9705882352941, width: 920, height: 52, text: card.title, fill: "#0f172a", fontSize: 31, fontWeight: 800, opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none" },
    { id: "poster-card-0-rate", name: "العائد — " + card.title, type: "text", x: 80, y: 983.5882352941176, width: 920, height: 72, text: card.rate, fill: "#059669", fontSize: 150, fontWeight: 900, opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none" },
    { id: "poster-card-0-details", name: "تفاصيل الشهادة — " + card.title, type: "text", x: 80, y: 1272.5, width: 920, height: 150, text: card.details.join("\n"), fill: "#334155", fontSize: 60, fontWeight: 600, opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none" },
    ...(card.example ? [{ id: "poster-card-0-example", name: "المثال العملي — " + card.title, type: "text" as const, x: 80, y: 1712.9411764705883, width: 920, height: 55, text: "مثال عملي:\n" + card.example.replace(/^\\s*مثال\\s+عملي\\s*: ?/,""), fill: "#065f46", fontSize: 34, fontWeight: 700, opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none" as const }] : []),
    { id: "poster-footer", name: "رابط الموقع", type: "text", x: 40, y: 1835, width: 1000, height: 50, text: "daleelakelbanky.vercel.app", fill: "#065f46", fontSize: 27, fontWeight: 700, opacity: 1, rotation: 0, visible: true, start: 0, duration, animation: "none" },
    { id: "poster-logo", name: "شعار دليلك البنكي", type: "image", x: -10, y: 885, width: 1100, height: 1000, fill: "#ffffff", fontSize: 48, fontWeight: 700, opacity: 0.6, rotation: 0, visible: true, start: 0, duration, animation: "none", radius: 24, src: "/logo.png" }
  ];
  return { version: 1, width: 1080, height: 1920, fps: 30, duration, background: "#f8fafc", layers };
}
function wrapLayerText(value: string, maxChars: number): string[] {
  const output: string[] = [];
  for (const paragraph of value.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      if (word.length > maxChars) {
        if (line) { output.push(line); line = ""; }
        for (let i = 0; i < word.length; i += maxChars) output.push(word.slice(i, i + maxChars));
        continue;
      }
      const next = line ? line + " " + word : word;
      if (next.length > maxChars && line) { output.push(line); line = word; }
      else line = next;
    }
    if (line) output.push(line);
    if (!paragraph.trim()) output.push("");
  }
  return output.length ? output : [""];
}

const initialScene: ReelScene = {
  version: 1, width: 1080, height: 1920, fps: 30, duration: 12, background: "#ecfdf5",
  layers: [
    { id: "bg", name: "خلفية العنوان", type: "rect", x: 0, y: 0, width: 1080, height: 610, fill: "#065f46", opacity: 1, rotation: 0, visible: true, start: 0, duration: 12, animation: "none" },
    { id: "brand", name: "اسم الصفحة", type: "text", x: 90, y: 150, width: 900, height: 100, text: "دليلك البنكي", fill: "#ffffff", fontSize: 58, fontWeight: 800, opacity: 1, rotation: 0, visible: true, start: 0, duration: 12, animation: "none" },
    { id: "headline", name: "العنوان الرئيسي", type: "text", x: 50, y: 390, width: 980, height: 140, text: "أفضل شهادات الادخار", fill: "#ffffff", fontSize: 76, fontWeight: 800, opacity: 1, rotation: 0, visible: true, start: 0, duration: 12, animation: "none" },
    { id: "subtitle", name: "العنوان الفرعي", type: "text", x: 90, y: 500, width: 900, height: 80, text: "قارن العائد والمدة ودورية الصرف", fill: "#d1fae5", fontSize: 38, fontWeight: 500, opacity: 1, rotation: 0, visible: true, start: 0, duration: 12, animation: "none" },
    { id: "panel", name: "بطاقة الشهادة", type: "rect", x: 90, y: 760, width: 900, height: 760, fill: "#ffffff", opacity: 1, rotation: 0, visible: true, start: 0, duration: 12, animation: "none", radius: 38 },
    { id: "rate-label", name: "عنوان العائد", type: "text", x: 140, y: 930, width: 800, height: 80, text: "سعر العائد", fill: "#065f46", fontSize: 46, fontWeight: 700, opacity: 1, rotation: 0, visible: true, start: 0, duration: 12, animation: "none" },
    { id: "rate", name: "نسبة العائد", type: "text", x: 90, y: 1120, width: 900, height: 180, text: "18.75%", fill: "#059669", fontSize: 132, fontWeight: 900, opacity: 1, rotation: 0, visible: true, start: 0, duration: 12, animation: "none" },
    { id: "details", name: "تفاصيل الشهادة", type: "text", x: 130, y: 1370, width: 820, height: 200, text: "المدة: 3 سنوات\nدورية الصرف: شهري\nالحد الأدنى: 1,000 جنيه", fill: "#334155", fontSize: 42, fontWeight: 600, opacity: 1, rotation: 0, visible: true, start: 0, duration: 12, animation: "none" },
    { id: "footer", name: "رابط الموقع", type: "text", x: 40, y: 1780, width: 1000, height: 70, text: "daleelakelbanky.vercel.app", fill: "#065f46", fontSize: 30, fontWeight: 600, opacity: 1, rotation: 0, visible: true, start: 0, duration: 12, animation: "none" },
  ],
};

const AUDIO_PRESETS = [
  { name: "Siren Call", src: "https://dl.dropboxusercontent.com/scl/fi/pvke4nz2xsua5jp1djgc9/siren-call.mp3?rlkey=yzjbv1j8zppcwvb706xitpbw8&st=l1fcytj4&dl=1" },
  { name: "Winding Path Home", src: "https://dl.dropboxusercontent.com/scl/fi/aw29zguobss412tomtcty/winding-path-home.mp3?rlkey=wz6id6qwvp6l2bdfmojyx6rr0&st=ygdghsms&dl=1" },
  { name: "Executive Highrise", src: "https://dl.dropboxusercontent.com/scl/fi/zk4uc5veqaf2z4ktue0y7/executive-highrise.mp3?rlkey=00w8eencew4jo3d18yicvifmq&st=p5atxb0v&dl=1" },
];
const KEYBOARD_SOUND = { name: "Keyboard Typing", src: "https://dl.dropboxusercontent.com/scl/fi/z74thyrgt7u26csq3hm5a/mixkit-keyboard-typing-1386.wav?rlkey=n12d6fyx2v4h9axaaplk1gpsb&st=svv4bgv0&dl=1" };
const uid = () => `layer-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const download = (name: string, content: string, type: string) => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
};

export default function ReelEditorClient({ posterData }: { posterData?: PosterData } = {}) {
  const startingScene = posterData ? sceneFromPoster(posterData) : initialScene;
  const [scene, setSceneState] = useState<ReelScene>(startingScene);
  const sceneRef = useRef<ReelScene>(startingScene);
  const undoStackRef = useRef<ReelScene[]>([]);
  const redoStackRef = useRef<ReelScene[]>([]);
  const draggingRef = useRef(false);
  const dragHistoryCapturedRef = useRef(false);
  const setScene = (updater: ReelScene | ((previous: ReelScene) => ReelScene)) => {
    const previous = sceneRef.current;
    const next = typeof updater === "function" ? updater(previous) : updater;
    if (next === previous) return;
    if (draggingRef.current) {
      if (!dragHistoryCapturedRef.current) {
        undoStackRef.current.push(previous);
        dragHistoryCapturedRef.current = true;
      }
    } else {
      undoStackRef.current.push(previous);
    }
    if (undoStackRef.current.length > 100) undoStackRef.current.shift();
    redoStackRef.current = [];
    sceneRef.current = next;
    setSceneState(next);
  };
  const applyHistoryScene = (next: ReelScene) => {
    sceneRef.current = next;
    setSceneState(next);
  };
  const undo = () => {
    const previous = undoStackRef.current.pop();
    if (!previous) return;
    redoStackRef.current.push(sceneRef.current);
    applyHistoryScene(previous);
  };
  const redo = () => {
    const next = redoStackRef.current.pop();
    if (!next) return;
    undoStackRef.current.push(sceneRef.current);
    applyHistoryScene(next);
  };
  const [selectedId, setSelectedId] = useState(posterData ? "poster-title" : "headline");
  React.useEffect(() => {
    try {
      if (posterData) return;
      const raw = window.localStorage.getItem("daleelak-reel-editor-default-layout-v1");
      if (!raw) return;
      const saved = JSON.parse(raw) as ReelScene;
      if (saved.version !== 1 || !Array.isArray(saved.layers)) return;
      sceneRef.current = saved;
      setSceneState(saved);
      setSelectedId(saved.layers[0]?.id ?? "");
    } catch {
      // Ignore an invalid or unavailable saved default and keep the built-in template.
    }
  }, []);
  const [playhead, setPlayhead] = useState(0);
  const [zoom, setZoom] = useState(0.34);
  const [selectedTemplateNumber, setSelectedTemplateNumber] = useState(1);
  const [playing, setPlaying] = useState(false);
  const playheadRef = useRef(0);
  playheadRef.current = playhead;
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const audioGainNodesRef = useRef<GainNode[]>([]);
  const [rendering, setRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);
  const tickPlayhead = React.useCallback((value: number) => setPlayhead(value), []);
  const stopAudioPreview = React.useCallback(() => {
    audioSourcesRef.current.forEach(source => { try { source.stop(); } catch {} });
    audioSourcesRef.current = [];
    audioGainNodesRef.current.forEach(gain => { try { gain.disconnect(); } catch {} });
    audioGainNodesRef.current = [];
    const context = audioContextRef.current;
    audioContextRef.current = null;
    if (context && context.state !== "closed") void context.close();
  }, []);
  const stopPlayback = React.useCallback(() => { stopAudioPreview(); setPlaying(false); }, [stopAudioPreview]);
  const startAudioPreview = async (clips: ReelAudioClip[], duration: number) => {
    stopAudioPreview();
    const AudioContextConstructor = window.AudioContext;
    if (!AudioContextConstructor) return;
    const context = new AudioContextConstructor();
    audioContextRef.current = context;
    try { await context.resume(); } catch (error) { console.warn("تعذر تفعيل الصوت:", error); }
    const initialPlayhead = playheadRef.current;
    const startedAt = performance.now();
    await Promise.all(clips.map(async clip => {
      try {
        const response = await fetch(clip.src, { mode: "cors" });
        if (!response.ok) throw new Error("HTTP " + response.status);
        const buffer = await context.decodeAudioData(await response.arrayBuffer());
        if (audioContextRef.current !== context || context.state === "closed") return;
        const elapsedWhileLoading = (performance.now() - startedAt) / 1000;
        const current = Math.min(duration, initialPlayhead + elapsedWhileLoading);
        const clipEnd = Math.min(duration, clip.start + clip.duration);
        if (current >= clipEnd) return;
        const offset = Math.max(0, (clip.trimStart??0) + current - clip.start);
        const delay = Math.max(0, clip.start - current);
        const remaining = Math.min(clipEnd - Math.max(current, clip.start), buffer.duration - offset);
        if (remaining <= 0) return;
        const source = context.createBufferSource();
        const gain = context.createGain();
        source.buffer = buffer;
        gain.gain.value = Math.max(0, Math.min(1, clip.volume * previewVolume));
        source.connect(gain); gain.connect(context.destination);
        audioSourcesRef.current.push(source); audioGainNodesRef.current.push(gain);
        source.start(context.currentTime + delay, offset, remaining);
      } catch (error) {
        console.warn("تعذر تحميل مقطع صوتي للمعاينة:", clip.name, error);
      }
    }));
  };
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; startX: number; startY: number } | null>(null);
  const [timelineDrag,setTimelineDrag]=useState<{index:number;edge:"left"|"right";startX:number;duration:number;pixelsPerSecond:number}|null>(null);
  const [audioTimelineDrag,setAudioTimelineDrag]=useState<{id:string;edge:"move"|"left"|"right";startX:number;originalStart:number;originalDuration:number;originalTrimStart:number;pixelsPerSecond:number}|null>(null);
  const [audioWaveDrag,setAudioWaveDrag]=useState<{id:string;startX:number;originalTrimStart:number;maxTrim:number;pixelsPerSecond:number}|null>(null);
  const [effectTimelineDrag,setEffectTimelineDrag]=useState<{id:string;edge:"left"|"right";startX:number;originalStart:number;originalDuration:number;pixelsPerSecond:number}|null>(null);
  const [effectLayerMenu,setEffectLayerMenu]=useState<{effectId:string;layerIds:string[];x:number;y:number}|null>(null);
  const [previewVolume,setPreviewVolume]=useState(1);
  const [waveforms,setWaveforms]=useState<Record<string,number[]>>({});
  React.useEffect(()=>{let cancelled=false;const context=new AudioContext();const load=async()=>{const clips=scene.audioClips??[];for(const clip of clips){if(cancelled)break;try{const response=await fetch(clip.src);if(!response.ok)continue;const buffer=await context.decodeAudioData(await response.arrayBuffer());const channel=buffer.getChannelData(0);const bars=240;const step=Math.max(1,Math.floor(channel.length/bars));const peaks=Array.from({length:bars},(_,i)=>{let peak=0;const end=Math.min(channel.length,(i+1)*step);for(let j=i*step;j<end;j+=2)peak=Math.max(peak,Math.abs(channel[j]));return Math.max(.025,peak);});if(!cancelled)setWaveforms(current=>({...current,[clip.id]:peaks}));if(!clip.sourceDuration||Math.abs(clip.sourceDuration-buffer.duration)>.05)setScene(current=>({...current,audioClips:current.audioClips?.map(item=>item.id===clip.id?{...item,sourceDuration:buffer.duration,trimStart:item.trimStart??0,duration:Math.min(item.duration,Math.max(.1,buffer.duration-(item.trimStart??0)))}:item)}));}catch{}}};void load();return()=>{cancelled=true;void context.close();};},[scene.audioClips?.map(c=>`${c.id}:${c.src}`).join("|")]);
  const [audioPicker,setAudioPicker]=useState<"music"|"effects"|null>(null);
  const [dropboxFiles,setDropboxFiles]=useState<Array<{id?:string;name:string;path:string;size:number;kind:string}>>([]);
  const [dropboxLoading,setDropboxLoading]=useState(false);
  const [dropboxConnected,setDropboxConnected]=useState(false);
  const [dropboxError,setDropboxError]=useState("");
  const [dropboxAdding,setDropboxAdding]=useState<string|null>(null);
  const audioUploadRef=useRef<HTMLInputElement>(null);
  React.useEffect(()=>{
    if(!audioPicker)return;
    let cancelled=false;
    const load=async()=>{
      setDropboxLoading(true);setDropboxError("");
      try{
        const all:Array<{id?:string;name:string;path:string;size:number;kind:string}>=[];
        let cursor:string|null=null,hasMore=true,pages=0;
        while(hasMore&&pages<20){
          const url=cursor?"/api/dropbox/files?cursor="+encodeURIComponent(cursor):"/api/dropbox/files";
          const response=await fetch(url,{cache:"no-store"});
          const data=await response.json();
          if(response.status===401){if(!cancelled){setDropboxConnected(false);setDropboxFiles([]);}return;}
          if(!response.ok)throw new Error(data.error||"تعذر تحميل ملفات Dropbox");
          if(cancelled)return;
          setDropboxConnected(Boolean(data.connected));
          all.push(...(data.files||[]));
          cursor=data.cursor||null;hasMore=Boolean(data.hasMore&&cursor);pages++;
        }
        if(!cancelled)setDropboxFiles(all.filter(file=>file.kind==="audio"));
      }catch(error){if(!cancelled)setDropboxError(error instanceof Error?error.message:"حدث خطأ أثناء تحميل الملفات");}
      finally{if(!cancelled)setDropboxLoading(false);}
    };
    load();
    return()=>{cancelled=true;};
  },[audioPicker]);
  const addDropboxAudio=async(file:{name:string;path:string})=>{
    if(!audioPicker)return;
    setDropboxAdding(file.path);setDropboxError("");
    try{
      const response=await fetch("/api/dropbox/link?path="+encodeURIComponent(file.path),{cache:"no-store"});
      const data=await response.json();
      if(!response.ok||!data.url)throw new Error(data.error||"تعذر تجهيز رابط الملف");
      const track=audioPicker;
      setScene(current=>({...current,audioClips:[...(current.audioClips??[]),{id:uid(),name:file.name,src:data.url,track,start:playhead,duration:Math.max(.1,current.duration-playhead),trimStart:0,volume:track==="music"?.35:.8}]}));
      setAudioPicker(null);
    }catch(error){setDropboxError(error instanceof Error?error.message:"تعذر إضافة الملف");}
    finally{setDropboxAdding(null);}
  };
  const certificateSegments = useMemo(() => scene.layers.filter(l=>l.id==="empty-template-bg"||/^poster-card-\d+-bg$/.test(l.id)).sort((a,b)=>a.start-b.start).map(l=>({id:l.id,index:Number(l.id.match(/^poster-card-(\d+)-/)?.[1]??-1),title:l.id==="empty-template-bg"?"Empty Template — جميع الشهادات":l.name.replace(/^خلفية شهادة /,""),start:l.start,duration:l.duration,kind:l.id==="empty-template-bg"?"empty" as const:"certificate" as const})),[scene.layers]);
  const updateCertificateDuration = (index: number, duration: number) => setScene(s => {
    const groups = s.layers.filter(layer => /^poster-card-\d+-bg$/.test(layer.id)).sort((a,b)=>a.start-b.start);
    const target = groups[index]; if (!target) return s;
    const safe = Math.max(1,Math.min(20,duration)), delta = safe-target.duration;
    const targetIndex = Number(target.id.match(/^poster-card-(\d+)-/)?.[1]);
    const layers = s.layers.map(layer => {
      const match = layer.id.match(/^poster-card-(\d+)-/);
      if (!match) return layer;
      const idx = Number(match[1]);
      if (idx === targetIndex) return { ...layer, duration: safe };
      if (layer.start > target.start) return { ...layer, start: Math.max(0,layer.start+delta) };
      return layer;
    });
    const total = Math.max(1,...layers.map(layer=>layer.start+layer.duration));
    return { ...s, duration: total, layers: layers.map(layer => layer.id.startsWith("poster-card-") ? layer : { ...layer, duration: total }) };
  });
  const [templatePickerOpen,setTemplatePickerOpen]=useState(false);
  const [savedDrafts,setSavedDrafts]=useState<Array<{name:string;scene:ReelScene}>>([]);
  React.useEffect(()=>{try{const v=localStorage.getItem("daleelak-reel-template-drafts-v1");if(v)setSavedDrafts(JSON.parse(v));}catch{}},[]);
  const addEmptyTemplate=()=>setTemplatePickerOpen(true);
  const createEmptyTemplate=()=>{if(!posterData?.cards?.length)return;setScene(s=>{
    const start=s.duration,duration=8,n=posterData.cards.length;
    const area={x:64,y:650,width:s.width-128,height:1160};
    const layouts:Record<number,Array<{row:number;col:number}>>={
      1:[{row:0,col:0}],
      2:[{row:0,col:0},{row:0,col:1}],
      3:[{row:0,col:0},{row:0,col:1},{row:1,col:0.5}],
      4:[{row:0,col:0},{row:0,col:1},{row:1,col:0},{row:1,col:1}],
      5:[{row:0,col:0.5},{row:1,col:0},{row:1,col:1},{row:2,col:0},{row:2,col:1}],
      6:[{row:0,col:0},{row:0,col:1},{row:0,col:2},{row:1,col:0},{row:1,col:1},{row:1,col:2}],
      7:[{row:0,col:0},{row:0,col:1},{row:0,col:2},{row:1,col:0},{row:1,col:1},{row:1,col:2},{row:2,col:1}],
      8:[{row:0,col:0},{row:0,col:1},{row:1,col:0},{row:1,col:1},{row:2,col:0},{row:2,col:1},{row:3,col:0},{row:3,col:1}],
      9:[{row:0,col:0},{row:0,col:1},{row:0,col:2},{row:1,col:0},{row:1,col:1},{row:1,col:2},{row:2,col:0},{row:2,col:1},{row:2,col:2}],
    };
    const positions=layouts[n]??layouts[9];
    const rows=Math.max(...positions.map(p=>p.row))+1;
    const cols=Math.max(...positions.map(p=>p.col))+1;
    const gap=22,cellW=(area.width-gap*(cols-1))/cols,cellH=(area.height-gap*(rows-1))/rows;
    const layers:ReelLayer[]=[{id:"empty-template-bg",name:"Empty Template — جميع الشهادات",type:"rect",x:0,y:0,width:s.width,height:s.height,fill:"#fff",opacity:0,rotation:0,visible:true,start,duration,animation:"none"}];
    posterData.cards.forEach((c,i)=>{
      const pos=positions[i]??{row:Math.floor(i/cols),col:i%cols};
      const w=cellW,h=cellH,x=area.x+pos.col*(cellW+gap),y=area.y+pos.row*(cellH+gap),p="empty-template-card-"+i;
      const compact=n>=6;
      layers.push(
        {id:p+"-bg",name:"خلفية — "+c.title,type:"rect",x,y,width:w,height:h,fill:"#fff",opacity:1,rotation:0,visible:true,start,duration,animation:"none",radius:18},
        {id:p+"-title",name:"اسم الشهادة — "+c.title,type:"text",x:x+14,y:y+h*.16,width:w-28,height:h*.3,text:c.title,fill:"#0f172a",fontSize:Math.max(20,Math.min(compact?30:42,h*.22,w*.075)),fontWeight:800,opacity:1,rotation:0,visible:true,start,duration,animation:"none"},
        {id:p+"-rate",name:"نسبة العائد — "+c.title,type:"text",x:x+14,y:y+h*.53,width:w-28,height:h*.34,text:c.rate,fill:"#059669",fontSize:Math.max(28,Math.min(compact?42:58,h*.3,w*.11)),fontWeight:900,opacity:1,rotation:0,visible:true,start,duration,animation:"none"}
      );
    });
    const headerIds=new Set(["poster-bg","poster-head","poster-brand","poster-title","poster-subtitle","poster-date"]);
    const shared=s.layers
      .filter(l=>headerIds.has(l.id))
      .map(l=>({...l,duration:start+duration}));
    return {...s,duration:start+duration,layers:[...shared,...s.layers.filter(l=>l.id.startsWith("poster-card-")),...layers]};
  });setTemplatePickerOpen(false);};
  const loadDraft=(d:{name:string;scene:ReelScene})=>{setScene(d.scene);setSelectedId(d.scene.layers[0]?.id??"");setPlayhead(0);setTemplatePickerOpen(false);};
  const saveCurrentDraft=()=>{const name=prompt("اسم الـ Draft الجديد:");if(!name?.trim())return;const next=[...savedDrafts.filter(d=>d.name!==name.trim()),{name:name.trim(),scene}];try{localStorage.setItem("daleelak-reel-template-drafts-v1",JSON.stringify(next));setSavedDrafts(next);alert("تم حفظ الـ Draft.");}catch{alert("تعذر حفظ الـ Draft.");}};
  const deleteTimelineSegment=(id:string)=>{const prefix=id==="empty-template-bg"?"empty-template-":id.replace(/-bg$/,"-");const remove=(v:string)=>id==="empty-template-bg"?(v===id||v.startsWith(prefix)):v.startsWith(prefix);setScene(s=>{const layers=s.layers.filter(l=>!remove(l.id)),duration=Math.max(1,...layers.map(l=>l.start+l.duration));return {...s,duration,layers:layers.map(l=>l.id.startsWith("poster-card-")||l.id.startsWith("empty-template-")?l:{...l,duration})};});setSelectedId(v=>remove(v)?"":v);};

  const reorderCertificateSegments = (fromId: string, toId: string) => {
    if (fromId === toId) return;
    setScene(s => {
      const groups = s.layers
        .filter(layer => layer.id === "empty-template-bg" || /^poster-card-\d+-bg$/.test(layer.id))
        .sort((a, b) => a.start - b.start);
      const fromIndex = groups.findIndex(group => group.id === fromId);
      const toIndex = groups.findIndex(group => group.id === toId);
      if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return s;

      const ordered = [...groups];
      const [moving] = ordered.splice(fromIndex, 1);
      ordered.splice(toIndex, 0, moving);

      let cursor = 0;
      const starts = new Map<string, number>();
      ordered.forEach((group, index) => {
        starts.set(group.id, cursor);
        cursor += Math.max(0.1, group.duration - (index < ordered.length - 1 ? 0.5 : 0));
      });

      const layers = s.layers.map(layer => {
        let groupId: string | null = null;
        if (layer.id === "empty-template-bg" || layer.id.startsWith("empty-template-card-")) {
          groupId = "empty-template-bg";
        } else {
          const match = layer.id.match(/^(poster-card-\d+)-/);
          if (match) groupId = match[1] + "-bg";
        }
        const start = groupId ? starts.get(groupId) : undefined;
        return start === undefined ? layer : { ...layer, start };
      });
      const total = Math.max(1, ...layers.map(layer => layer.start + layer.duration));
      return {
        ...s,
        duration: total,
        layers: layers.map(layer =>
          layer.id.startsWith("poster-card-") || layer.id.startsWith("empty-template-")
            ? layer
            : { ...layer, duration: total }
        ),
      };
    });
  };

  const moveCertificateSegment = (index: number, direction: -1 | 1) => setScene(s => {
    const groups=s.layers.filter(layer=>/^poster-card-\d+-bg$/.test(layer.id)).sort((a,b)=>a.start-b.start);
    if(!groups[index]||!groups[index+direction])return s;
    const order=[...groups];[order[index],order[index+direction]]=[order[index+direction],order[index]];
    let cursor=0;const starts=new Map<number,number>();
    order.forEach((group,i)=>{const id=Number(group.id.match(/^poster-card-(\d+)-/)?.[1]);starts.set(id,cursor);cursor+=group.duration-(i<order.length-1?0.5:0);});
    const layers=s.layers.map(layer=>{const m=layer.id.match(/^poster-card-(\d+)-/);if(!m)return layer;const start=starts.get(Number(m[1]));return start===undefined?layer:{...layer,start};});
    const total=Math.max(1,...layers.map(layer=>layer.start+layer.duration));
    const synced=layers.map(layer=>layer.id.startsWith("poster-card-")?layer:{...layer,duration:total});
    const shared=synced.filter(layer=>!layer.id.startsWith("poster-card-"));
    const cards=synced.filter(layer=>layer.id.startsWith("poster-card-")).sort((a,b)=>a.start-b.start);
    return {...s,duration:total,layers:[...shared,...cards]};
  });

  React.useEffect(() => {
    if (!posterData) return;
    const nextScene = sceneFromPoster(posterData);
    sceneRef.current = nextScene;
    setSceneState(nextScene);
    undoStackRef.current = [];
    redoStackRef.current = [];
    setSelectedId("poster-title");
  }, [posterData]);
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) return;
      const key = event.key.toLowerCase();
      if (key === "z" && event.shiftKey) { event.preventDefault(); redo(); }
      else if (key === "z") { event.preventDefault(); undo(); }
      else if (key === "y") { event.preventDefault(); redo(); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  const [guides, setGuides] = useState<{ x?: number; y?: number } | null>(null);
  const [savedConfig, setSavedConfig] = useState("");
  const saveDefaultLayout = () => {
    try {
      const config = { ...scene, savedAs: "reel-editor-default-layout" };
      window.localStorage.setItem("daleelak-reel-editor-default-layout-v1", JSON.stringify(config));
      setSavedConfig(JSON.stringify({ ...config, instructions: "تم حفظ هذا التصميم كقالب افتراضي داخل هذا المتصفح، وسيتم تحميله تلقائيًا عند فتح المحرر." }, null, 2));
      alert("تم حفظ الإعدادات الحالية كقالب افتراضي. ستُستخدم تلقائيًا عند فتح المحرر مرة أخرى على هذا المتصفح.");
    } catch {
      alert("تعذر حفظ القالب. قد تكون مساحة التخزين ممتلئة، خصوصًا إذا كان التصميم يحتوي على صور كبيرة.");
    }
  };
  const copySavedConfig = async () => { if (!savedConfig) return; try { await navigator.clipboard.writeText(savedConfig); alert("تم نسخ الإعدادات. يمكنك لصقها هنا في الشات."); } catch { const area = document.getElementById("saved-layout-json") as HTMLTextAreaElement | null; area?.focus(); area?.select(); document.execCommand("copy"); alert("تم تحديد الإعدادات؛ انسخها باستخدام Ctrl+C."); } };
  const saveProjectForChat = async () => { try { const payload={format:"daleelak-reel-project-v1",savedAt:new Date().toISOString(),scene:sceneRef.current};const code=JSON.stringify(payload,null,2);setSavedConfig(code);try{localStorage.setItem("daleelak-reel-project-v1",code);}catch{/* Large embedded audio files remain available in the generated backup code. */}try{await navigator.clipboard.writeText(code);alert("تم حفظ المشروع ونسخ كود الإعدادات. الصقه هنا في الشات.");}catch{alert("تم حفظ المشروع. انسخ كود JSON الظاهر أسفل المحرر وأرسله هنا.");}}catch(error){alert("تعذر حفظ المشروع: "+(error instanceof Error?error.message:"مساحة التخزين غير كافية"));} };
  const fileRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const selected = scene.layers.find(l => l.id === selectedId) ?? scene.layers[0];
  const ordered = [...scene.layers].reverse();
  const previewLayers = useMemo(() => scene.layers.filter(l => l.visible && playhead >= l.start && playhead <= l.start + l.duration), [scene.layers, playhead]);
  const moveAudioClip = (id:string,start:number) => setScene(s=>({...s,audioClips:s.audioClips?.map(clip=>clip.id===id?{...clip,start:Math.max(0,Math.min(Math.max(0,s.duration-0.1),start))}:clip)}));

  const patchLayer = (patch: Partial<ReelLayer>) => setScene(s => ({ ...s, layers: s.layers.map(l => l.id === selectedId ? { ...l, ...patch } : l) }));
  const addLayer = (type: ReelLayerType) => {
    const id = uid();
    const layer: ReelLayer = { id, name: type === "text" ? "نص جديد" : type === "image" ? "صورة جديدة" : "شكل جديد", type, x: 540, y: 900, width: type === "text" ? 700 : 420, height: type === "text" ? 100 : 260, text: type === "text" ? "اكتب النص هنا" : undefined, fill: type === "circle" ? "#10b981" : "#ffffff", fontSize: 48, fontWeight: 700, opacity: 1, rotation: 0, visible: true, start: 0, duration: scene.duration, animation: "none", radius: 24 };
    setScene(s => ({ ...s, layers: [...s.layers, layer] })); setSelectedId(id);
    if (type === "image") fileRef.current?.click();
  };
  const moveLayer = (direction: -1 | 1) => setScene(s => {
    const i = s.layers.findIndex(l => l.id === selectedId), j = i + direction;
    if (i < 0 || j < 0 || j >= s.layers.length) return s;
    const layers = [...s.layers]; [layers[i], layers[j]] = [layers[j], layers[i]];
    return { ...s, layers };
  });
  const moveLayerToEdge = (edge: "front" | "back") => setScene(s => {
    const index = s.layers.findIndex(l => l.id === selectedId);
    if (index < 0) return s;
    const layers = [...s.layers];
    const [layer] = layers.splice(index, 1);
    if (edge === "front") layers.push(layer);
    else layers.unshift(layer);
    return { ...s, layers };
  });
  const onImage = (file?: File) => {
    if (!file) return;
    const reader = new FileReader(); reader.onload = () => {
      const src = String(reader.result);
      setScene(s => ({ ...s, layers: s.layers.map(l => l.id === selectedId ? { ...l, src, name: file.name } : l) }));
    }; reader.readAsDataURL(file);
  };
  const exportSvg = () => {
    const svg = document.getElementById("reel-editor-artboard");
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.querySelectorAll("[data-editor-ui]").forEach(n => n.remove());
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    download("daleelak-reel-design.svg", new XMLSerializer().serializeToString(clone), "image/svg+xml;charset=utf-8");
  };
  const exportPng = async () => {
    const svg = document.getElementById("reel-editor-artboard");
    if (!svg) return;
    const xml = new XMLSerializer().serializeToString(svg);
    const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
    const img = new Image(); img.onload = () => {
      const canvas = document.createElement("canvas"); canvas.width = scene.width; canvas.height = scene.height;
      const ctx = canvas.getContext("2d"); if (!ctx) return;
      ctx.drawImage(img, 0, 0); URL.revokeObjectURL(url);
      canvas.toBlob(blob => { if (!blob) return; const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "daleelak-reel-frame.png"; a.click(); }, "image/png");
    }; img.src = url;
  };
  const exportProject = () => download("daleelak-reel-project.json", JSON.stringify(scene, null, 2), "application/json");
  const exportMp4 = async () => {
    if (rendering) return;
    setRendering(true); setRenderProgress(0);
    try {
      const { renderMediaOnWeb } = await import("@remotion/web-renderer");
      const result = await renderMediaOnWeb({
        composition: { id: "DaleelakEditableReel", component: EditableReel, durationInFrames: Math.ceil(scene.duration * scene.fps), fps: scene.fps, width: scene.width, height: scene.height },
        inputProps: { scene },
        videoBitrate: "high",
        muted: false,
        audioCodec: "aac",
        audioBitrate: "high",
        onProgress: ({ progress }) => setRenderProgress(Math.round(progress * 100)),
      });
      const blob = await result.getBlob();
      const url = URL.createObjectURL(blob); const a = document.createElement("a");
      a.href = url; a.download = "daleelak-reel.mp4"; a.click(); URL.revokeObjectURL(url);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      alert("تعذر تصدير الفيديو في هذا المتصفح. جرّب Chrome أو حدّث المتصفح. التفاصيل: " + message);
    } finally { setRendering(false); }
  };
  const importProject = (file?: File) => {
    if (!file) return;
    const reader = new FileReader(); reader.onload = () => {
      try { const parsed = JSON.parse(String(reader.result)); const data = (parsed?.scene ?? parsed) as ReelScene; if (data.version !== 1 || !Array.isArray(data.layers)) throw new Error(); setScene(data); setSelectedId(data.layers[0]?.id ?? ""); }
      catch { alert("ملف المشروع غير صالح أو غير مدعوم."); }
    }; reader.readAsText(file);
  };
  const getLayerProgress = (layer: ReelLayer) => Math.max(0, Math.min(1, (playhead - layer.start) / Math.max(0.15, Math.min(1.8, layer.duration * 0.35))));
  const animationStyle = (layer: ReelLayer) => {
    const progress = getLayerProgress(layer);
    const motion = getReelAnimation(layer.animation, progress);
    const opacity = layer.animation === "fade" && !(playing || playhead > layer.start) ? 1 : motion.opacity;
    return { opacity: layer.opacity * opacity, transform: `translate(${motion.x}px, ${motion.y}px) scale(${motion.scale}) rotate(${layer.rotation + motion.rotate}deg)` };
  };
  const renderLayer = (layer: ReelLayer) => {
    const common = { opacity: layer.opacity, transform: `rotate(${layer.rotation} ${layer.x + layer.width / 2} ${layer.y + layer.height / 2})` };
    if (layer.type === "rect") return <rect key={layer.id} x={layer.x} y={layer.y} width={layer.width} height={layer.height} rx={layer.radius ?? 0} fill={layer.fill} opacity={common.opacity} transform={common.transform} />;
    if (layer.type === "circle") return <ellipse key={layer.id} cx={layer.x + layer.width / 2} cy={layer.y + layer.height / 2} rx={layer.width / 2} ry={layer.height / 2} fill={layer.fill} opacity={common.opacity} transform={common.transform} />;
    if (layer.type === "image") return layer.src ? <image key={layer.id} href={layer.src} x={layer.x} y={layer.y} width={layer.width} height={layer.height} preserveAspectRatio="xMidYMid meet" opacity={common.opacity} transform={common.transform} /> : null;
    const rawText = layer.text ?? "";
    const progress = getLayerProgress(layer);
    const displayText = layer.animation === "typewriter" ? rawText.slice(0, Math.ceil(rawText.length * progress)) : rawText;
    const fontSize = layer.fontSize ?? 48; const lines = wrapLayerText(displayText, Math.max(1, Math.floor(layer.width / (fontSize * 0.58)))); const lineHeight = fontSize * 1.25; const firstY = layer.y + (layer.height - lines.length * lineHeight) / 2 + fontSize * 0.85; return <text key={layer.id} x={layer.x + layer.width / 2} y={firstY} textAnchor="middle" fill={layer.fill} fontSize={fontSize} fontWeight={layer.fontWeight ?? 700} fontFamily="Cairo, Tajawal, Arial, sans-serif" direction="rtl" unicodeBidi="plaintext" opacity={common.opacity} transform={common.transform}>{lines.map((line, i) => <tspan key={i} x={layer.x + layer.width / 2} dy={i === 0 ? 0 : lineHeight}>{line}</tspan>)}</text>;
  };

  return <main dir="rtl" className="min-h-screen bg-slate-950 text-slate-100 p-3 md:p-6">
    {templatePickerOpen && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4" onMouseDown={e=>{if(e.target===e.currentTarget)setTemplatePickerOpen(false);}}><div className="w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900 p-5" dir="rtl">
      <div className="mb-4 flex justify-between"><h2 className="text-lg font-bold">اختيار قالب Empty Template</h2><button onClick={()=>setTemplatePickerOpen(false)}>إغلاق</button></div>
      <button onClick={createEmptyTemplate} className="mb-4 w-full rounded-xl border border-emerald-500 bg-emerald-950/50 p-4 text-right"><strong className="block text-emerald-200">＋ Empty</strong><span className="mt-1 block text-xs text-slate-400">كل الشهادات في مقطع واحد، بالترتيب نفسه، أسماء وعوائد وشعارات فقط.</span></button>
      <h3 className="mb-2 font-semibold">Drafts المحفوظة</h3>{savedDrafts.length?savedDrafts.map((d,i)=><button key={d.name+i} onClick={()=>loadDraft(d)} className="mb-2 block w-full rounded-lg bg-slate-800 p-3 text-right"><strong>{d.name}</strong><span className="block text-xs text-slate-400">{d.scene.layers.length} عنصر · {d.scene.duration} ثانية</span></button>):<p className="rounded-lg bg-slate-800/60 p-3 text-sm text-slate-500">لا توجد Drafts بعد. أنشئ Empty، نسّقه، ثم اضغط «حفظ كـ Draft».</p>}
    </div></div>}
    <div className="mx-auto max-w-[1600px]">
      {audioPicker && <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4" onMouseDown={e=>{if(e.target===e.currentTarget)setAudioPicker(null);}}><div className="w-full max-w-2xl max-h-[85vh] overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 p-5"><div className="mb-4 flex items-center justify-between"><h3 className="font-bold">إضافة صوت إلى {audioPicker==="music"?"مسار الموسيقى":"مسار المؤثرات"}</h3><button onClick={()=>setAudioPicker(null)} className="text-slate-400">✕</button></div><div className="grid grid-cols-2 gap-2"><button onClick={()=>audioUploadRef.current?.click()} className="rounded-xl border border-emerald-600 bg-emerald-950/40 p-3 text-sm font-bold">＋ Upload من الجهاز</button><div className="rounded-xl border border-sky-700 bg-sky-950/40 p-3 text-center text-sm font-bold text-sky-200">Dropbox · Media</div></div><div className="mt-4 flex items-center justify-between gap-3"><p className="text-xs text-slate-400">ملفات الصوت من حساب Dropbox المتصل</p></div><div className="mt-3 max-h-[42vh] space-y-2 overflow-y-auto pr-1">{dropboxLoading&&<p className="py-6 text-center text-sm text-slate-400">جارٍ تحميل ملفات Dropbox…</p>}{!dropboxLoading&&!dropboxConnected&&<div className="rounded-xl border border-slate-700 bg-slate-800/70 p-4 text-center"><p className="mb-3 text-sm">اربط حساب Dropbox لعرض مكتبة الصوت.</p><button onClick={()=>{window.location.href="/api/dropbox/auth";}} className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-bold text-white">ربط Dropbox</button></div>}{!dropboxLoading&&dropboxConnected&&dropboxFiles.length===0&&<p className="py-6 text-center text-sm text-slate-400">لا توجد ملفات صوت مدعومة في Dropbox.</p>}{dropboxFiles.map(file=><button key={file.id||file.path} disabled={dropboxAdding===file.path} onClick={()=>addDropboxAudio(file)} className="flex w-full items-center justify-between gap-3 rounded-lg bg-slate-800 px-3 py-3 text-right text-sm hover:bg-slate-700 disabled:opacity-50"><span className="min-w-0 flex-1 truncate">{file.name}<span className="mt-1 block text-[10px] text-slate-500">{file.path}</span></span><span className="shrink-0 text-emerald-300">{dropboxAdding===file.path?"جارٍ الإضافة…":"إضافة"}</span></button>)}</div>{dropboxError&&<p className="mt-3 rounded-lg bg-red-950/40 p-2 text-xs text-red-300">{dropboxError}</p>}</div></div>}
      <input ref={audioUploadRef} type="file" accept="audio/*" className="hidden" onChange={e=>{const file=e.target.files?.[0];if(!file||!audioPicker)return;const reader=new FileReader();reader.onload=()=>{const track=audioPicker;setScene(s=>({...s,audioClips:[...(s.audioClips??[]),{id:uid(),name:file.name,src:String(reader.result),track,start:playhead,duration:Math.max(.1,s.duration-playhead),trimStart:0,volume:track==="music"?.35:.8}]}));setAudioPicker(null);e.currentTarget.value="";};reader.readAsDataURL(file);}}/>
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3">
        <div><h1 className="text-lg font-extrabold">محرر الريلز</h1><p className="text-xs text-slate-400">أدرج العناصر، رتّب المقاطع، ثم صدّر الفيديو.</p></div>
        <div className="flex items-center gap-2"><button type="button" title="حفظ المشروع ونسخ كود الإعدادات" aria-label="حفظ المشروع" onClick={saveProjectForChat} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-600 bg-slate-800 text-slate-200 hover:border-emerald-400 hover:text-emerald-300"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 3h12l4 4v14H3V3h2Z"/><path d="M7 3v6h10V3M7 21v-8h10v8"/></svg></button><button disabled={rendering} className="rounded-xl bg-emerald-500 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-lg hover:bg-emerald-400 disabled:opacity-50" onClick={exportMp4}>{rendering ? `جارٍ تصدير MP4 · ${renderProgress}%` : "MP4 export"}</button></div>
      </header>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => onImage(e.target.files?.[0])}/>
      <input ref={importRef} type="file" accept="application/json,.json" className="hidden" onChange={e => importProject(e.target.files?.[0])}/>
      <div className="grid gap-4 xl:grid-cols-[150px_minmax(360px,1fr)_280px]">
        <aside className="rounded-xl border border-slate-800 bg-slate-900 p-3">
          <details open className="group"><summary className="mb-3 cursor-pointer list-none text-sm font-bold">إدراج <span className="float-left text-slate-500 group-open:rotate-180">⌄</span></summary>
          <div className="grid grid-cols-2 gap-2">
            {(["text","rect","circle","image"] as ReelLayerType[]).map(type=><button key={type} onClick={()=>addLayer(type)} className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-3 text-xs font-semibold hover:border-emerald-500">{({text:"＋ نص",rect:"▭ مستطيل",circle:"◯ دائرة",image:"▧ صورة"} as Record<string,string>)[type]}</button>)}
          </div>
          <p className="mt-3 text-[11px] leading-5 text-slate-500">اختر أداة ثم أضف العنصر إلى مساحة التصميم. اضغط على العنصر لتحديده وتعديل خصائصه.</p></details>
        </aside>

        <section className="min-w-0 rounded-xl border border-slate-800 bg-slate-900 p-3">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><div className="font-bold">معاينة التصميم</div><div className="text-[11px] text-slate-500">تراجع: Ctrl + Z · إعادة: Ctrl + Shift + Z</div></div><div className="flex items-center gap-2 text-xs text-slate-400"><button type="button" aria-label="تصغير إطار المعاينة" onClick={()=>setZoom(v=>Math.max(0.12,Number((v-0.04).toFixed(2))))} className="rounded border border-slate-600 px-2 py-1 text-base">−</button><input aria-label="التكبير" type="range" min="0.12" max="0.9" step="0.01" value={zoom} onChange={e=>setZoom(Number(e.target.value))}/><button type="button" aria-label="تكبير إطار المعاينة" onClick={()=>setZoom(v=>Math.min(0.9,Number((v+0.04).toFixed(2))))} className="rounded border border-slate-600 px-2 py-1 text-base">＋</button><span>{Math.round(zoom*100)}%</span></div></div>
          <div className="flex min-h-[650px] items-center justify-center overflow-auto rounded-lg bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:18px_18px] p-4">
            <svg id="reel-editor-artboard" viewBox={`0 0 ${scene.width} ${scene.height}`} width={scene.width*zoom} height={scene.height*zoom} style={{background:scene.background,flexShrink:0,touchAction:"none"}} onPointerMove={e=>{if(!drag)return;const r=e.currentTarget.getBoundingClientRect();const dx=(e.clientX-r.left-drag.startX)/zoom;const dy=(e.clientY-r.top-drag.startY)/zoom;const moving=scene.layers.find(l=>l.id===drag.id);if(!moving)return;const proposed={x:drag.x+dx,y:drag.y+dy};const snapped=snapLayerPosition(moving,proposed,scene.layers,scene.width,scene.height);setGuides(snapped.guides);setScene(s=>({...s,layers:s.layers.map(l=>l.id===drag.id?{...l,x:snapped.x,y:snapped.y}:l)}));}} onPointerUp={()=>{setDrag(null);setGuides(null);draggingRef.current=false;dragHistoryCapturedRef.current=false;}} onPointerLeave={()=>{setDrag(null);setGuides(null);draggingRef.current=false;dragHistoryCapturedRef.current=false;}}>
              <rect width={scene.width} height={scene.height} fill={scene.background}/>
              {previewLayers.map(layer => <g key={layer.id} style={animationStyle(layer)} onPointerDown={e=>{e.stopPropagation();setSelectedId(layer.id);draggingRef.current=true;dragHistoryCapturedRef.current=false;const r=e.currentTarget.ownerSVGElement!.getBoundingClientRect();setDrag({id:layer.id,x:layer.x,y:layer.y,startX:e.clientX-r.left,startY:e.clientY-r.top});}} className="cursor-move">{renderLayer(layer)}</g>)}
              {guides?.x !== undefined && <line data-editor-ui="true" x1={guides.x} y1="0" x2={guides.x} y2={scene.height} stroke="#38bdf8" strokeWidth="3" strokeDasharray="12 8" pointerEvents="none"/>}
              {guides?.y !== undefined && <line data-editor-ui="true" x1="0" y1={guides.y} x2={scene.width} y2={guides.y} stroke="#38bdf8" strokeWidth="3" strokeDasharray="12 8" pointerEvents="none"/>}
              {selected && <rect data-editor-ui="true" x={selected.x-8} y={selected.y-8} width={selected.width+16} height={selected.height+16} fill="none" stroke="#22c55e" strokeWidth="5" strokeDasharray="14 10" pointerEvents="none"/>}
            </svg>
          </div>
          <div className="mt-3 rounded-lg bg-slate-800 p-3">
            <div className="mb-2 flex items-center justify-between"><span className="text-sm font-bold">الخط الزمني</span><span className="text-xs text-slate-400">{playhead.toFixed(1)} / {scene.duration}s</span></div>
            <input aria-label="موضع التشغيل" type="range" min="0" max={scene.duration} step="0.1" value={playhead} onChange={e=>setPlayhead(Number(e.target.value))} className="w-full accent-emerald-500"/>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs"><button aria-label={playing?"إيقاف المعاينة":"تشغيل المعاينة"} onClick={()=>{if(playing){stopPlayback();return;}if(playhead>=scene.duration)setPlayhead(0);void startAudioPreview(scene.audioClips??[],scene.duration);setPlaying(true);}} className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-lg font-black text-white">{playing?"Ⅱ":"▶"}</button><label className="flex items-center gap-1 rounded bg-slate-700 px-2 py-1" title="مستوى صوت المعاينة"><span>🔊</span><input aria-label="مستوى صوت المعاينة" type="range" min="0" max="1" step="0.05" value={previewVolume} onChange={e=>setPreviewVolume(Number(e.target.value))} className="w-20 accent-emerald-400"/></label><span className="rounded bg-slate-700 px-2 py-1">المدة الكلية: {scene.duration.toFixed(1)} ثانية</span></div>
          </div>
          {certificateSegments.length > 0 && <div className="mt-3 rounded-lg border border-slate-700 bg-slate-950/70 p-3">
            <div className="mb-2 flex items-center justify-between gap-2"><strong className="text-sm">ترتيب الشهادات ومددها</strong><span className="text-xs text-slate-400">مدة الريل: {scene.duration.toFixed(1)} ث</span></div>
            <div className="mb-3 flex flex-wrap items-center gap-2"><label className="text-xs text-slate-300" htmlFor="template-layer-picker">عرض طبقات القالب رقم</label><select id="template-layer-picker" className="rounded-md border border-slate-600 bg-slate-800 px-2 py-1 text-xs" value={selectedTemplateNumber} onChange={e=>{const n=Number(e.target.value);setSelectedTemplateNumber(n);}}>{certificateSegments.map((seg,i)=><option key={seg.id} value={i+1}>{i+1} — {seg.title}</option>)}</select></div><div className="mb-3 max-h-36 overflow-y-auto rounded-lg border border-slate-800 bg-slate-900/70 p-2"><div className="mb-1 text-[10px] font-bold text-slate-400">طبقات القالب المحدد بالترتيب</div>{(()=>{const seg=certificateSegments[selectedTemplateNumber-1];if(!seg)return null;const prefix=seg.kind==="empty"?"empty-template-card-":`poster-card-${seg.index}-`;const group=scene.layers.filter(l=>l.id.startsWith(prefix));return group.map((layer,i)=><button key={layer.id} onClick={()=>setSelectedId(layer.id)} className={`block w-full truncate rounded px-2 py-1 text-right text-xs ${selectedId===layer.id?"bg-emerald-700 text-white":"hover:bg-slate-800"}`}>{i+1}. {layer.name}</button>);})()}</div>
            <div dir="ltr" className="relative flex min-h-14 w-full overflow-hidden rounded-lg bg-slate-800" onPointerMove={event=>{if(!timelineDrag)return;const delta=(event.clientX-timelineDrag.startX)/timelineDrag.pixelsPerSecond;if(timelineDrag.edge==="right")updateCertificateDuration(timelineDrag.index,timelineDrag.duration+delta);else if(timelineDrag.index>0)updateCertificateDuration(timelineDrag.index-1,timelineDrag.duration-delta);}} onPointerUp={()=>setTimelineDrag(null)} onPointerCancel={()=>setTimelineDrag(null)}>
              <div className="pointer-events-none absolute inset-y-0 z-20" style={{left:`${Math.max(0,Math.min(100,playhead/scene.duration*100))}%`}}><div className="h-full border-l-2 border-white shadow-[0_0_5px_#fff]"/></div>{certificateSegments.map((segment,index)=><div key={segment.id} draggable onDragStart={event=>{event.dataTransfer.effectAllowed="move";event.dataTransfer.setData("text/timeline-segment",segment.id);}} onDragOver={event=>{event.preventDefault();event.dataTransfer.dropEffect="move";}} onDrop={event=>{event.preventDefault();const fromId=event.dataTransfer.getData("text/timeline-segment");if(fromId)reorderCertificateSegments(fromId,segment.id);}} onDragEnd={event=>{event.currentTarget.blur();}} onContextMenu={e=>{e.preventDefault();if(confirm("حذف هذا العنصر من الـ Timeline؟"))deleteTimelineSegment(segment.id);}} title="اسحب المقطع بالزر الأيسر لإعادة ترتيبه — Right click لحذفه" className={`relative flex min-w-0 cursor-grab items-center justify-center border-l border-white/20 px-2 text-center active:cursor-grabbing ${segment.kind==="empty"?"bg-violet-800":"bg-emerald-800"}`} style={{flexGrow:segment.duration,flexBasis:0}}>
                <span className="pointer-events-none truncate text-xs font-bold">{index+1}. {segment.title}</span><span className="pointer-events-none absolute bottom-1 text-[10px] text-emerald-100">{segment.duration.toFixed(1)} ث</span><button aria-label="تغيير بداية الشهادة" className="absolute inset-y-0 left-0 z-10 w-3 cursor-ew-resize bg-emerald-300/50 hover:bg-emerald-200" onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);setTimelineDrag({index,edge:"left",startX:event.clientX,duration:certificateSegments[index-1]?.duration??segment.duration,pixelsPerSecond:Math.max(8,event.currentTarget.parentElement?.parentElement?.getBoundingClientRect().width??600)/Math.max(1,scene.duration)});}}/><button aria-label="تغيير نهاية الشهادة" className="absolute inset-y-0 right-0 z-10 w-3 cursor-ew-resize bg-emerald-300/50 hover:bg-emerald-200" onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);setTimelineDrag({index,edge:"right",startX:event.clientX,duration:segment.duration,pixelsPerSecond:Math.max(8,event.currentTarget.parentElement?.parentElement?.getBoundingClientRect().width??600)/Math.max(1,scene.duration)});}}/>
              </div>)}
            </div>
            <div className="mt-2 flex justify-start">
              <button type="button" onClick={addEmptyTemplate} className="rounded-md bg-emerald-600 px-3 py-2 text-sm font-bold text-white hover:bg-emerald-500">＋ Empty template — أسماء الشهادات والعائد والشعارات فقط</button>
          </div>
                    </div>}
          <div className="mt-4 rounded-xl border border-slate-700 bg-slate-950/70 p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">مسارات الصوت والمؤثرات</strong><div className="flex flex-wrap items-center gap-2"><select aria-label="الموسيقى الخلفية" className="rounded bg-slate-800 px-2 py-1 text-[11px]" value={scene.audioClips?.find(x=>x.track==="music")?.src??""} onChange={event=>{const preset=AUDIO_PRESETS.find(x=>x.src===event.target.value);setScene(s=>({...s,audioClips:[...(s.audioClips??[]).filter(x=>x.track!=="music"),...(preset?[{id:uid(),name:preset.name,src:preset.src,track:"music" as const,start:0,duration:s.duration,volume:0.35}]:[])]}));}}><option value="">بدون موسيقى</option>{AUDIO_PRESETS.map(x=><option key={x.src} value={x.src}>{x.name}</option>)}</select><button type="button" onClick={()=>setScene(s=>{const targets=s.layers.filter(x=>/^poster-card-\d+-eyebrow$/.test(x.id)&&/الأهلي|الاهلى|National Bank|NBE/i.test(x.text??""));const additions:ReelAudioClip[]=targets.map(x=>{const index=Number(x.id.match(/^poster-card-(\d+)-/)?.[1]??0);const bg=s.layers.find(y=>y.id===`poster-card-${index}-bg`);return {id:uid(),name:"كتابة كيبورد — "+(x.text??"البنك الأهلي"),src:KEYBOARD_SOUND.src,track:"effects",start:bg?.start??x.start,duration:bg?.duration??x.duration,volume:0.8};}).filter(x=>!(s.audioClips??[]).some(y=>y.track==="effects"&&Math.abs(y.start-x.start)<0.05));return {...s,audioClips:[...(s.audioClips??[]),...additions]};})} className="rounded bg-amber-700 px-2 py-1 text-[11px] font-bold">＋ صوت كيبورد للأهلي</button><span className="text-[10px] text-slate-400">كل المسارات على نفس الزمن</span></div></div>
            <div className="mb-3 rounded-lg border border-slate-700 bg-slate-950/80 p-3">
              <div className="mb-2 flex items-center justify-between gap-2"><strong className="text-xs text-slate-300">Timeline الصوت — اسحب المقطع يمينًا أو يسارًا لتغيير توقيته</strong><span className="text-[10px] text-slate-500">كل عرض المسار = {scene.duration.toFixed(1)} ثانية</span></div>
              {(["music","effects"] as const).map(track=>{
                const clips=(scene.audioClips??[]).filter(clip=>clip.track===track);
                return <div key={track} className="mb-2 last:mb-0">
                  <div className={`mb-1 text-[11px] font-bold ${track==="music"?"text-sky-300":"text-amber-300"}`}>{track==="music"?"① الموسيقى الخلفية":"② المؤثرات الصوتية"}</div>
                  <div dir="ltr" className="relative h-10 overflow-hidden rounded border border-slate-700 bg-slate-800" onDoubleClick={()=>setAudioPicker(track)} onPointerMove={event=>{if(!audioTimelineDrag)return;const delta=(event.clientX-audioTimelineDrag.startX)/audioTimelineDrag.pixelsPerSecond;setScene(s=>({...s,audioClips:s.audioClips?.map(c=>{if(c.id!==audioTimelineDrag.id)return c;if(audioTimelineDrag.edge==="left"){const applied=Math.max(-audioTimelineDrag.originalStart,-audioTimelineDrag.originalTrimStart,Math.min(audioTimelineDrag.originalDuration-0.1,delta));return {...c,start:audioTimelineDrag.originalStart+applied,duration:audioTimelineDrag.originalDuration-applied,trimStart:audioTimelineDrag.originalTrimStart+applied};}if(audioTimelineDrag.edge==="right")return {...c,duration:Math.max(0.1,Math.min(s.duration-audioTimelineDrag.originalStart,(c.sourceDuration??Infinity)-audioTimelineDrag.originalTrimStart,audioTimelineDrag.originalDuration+delta))};return {...c,start:Math.max(0,Math.min(s.duration-0.1,audioTimelineDrag.originalStart+delta))};})}));}} onPointerUp={()=>setAudioTimelineDrag(null)} onPointerCancel={()=>setAudioTimelineDrag(null)} onLostPointerCapture={()=>setAudioTimelineDrag(null)}>
                    <div className="pointer-events-none absolute inset-y-0" style={{left:`${Math.max(0,Math.min(100,playhead/scene.duration*100))}%`}}><div className="h-full border-l-2 border-white/80"/></div>
                    {clips.map(clip=><div key={clip.id} onPointerDown={event=>{event.stopPropagation();event.currentTarget.setPointerCapture(event.pointerId);setAudioTimelineDrag({id:clip.id,edge:"move",startX:event.clientX,originalStart:clip.start,originalDuration:clip.duration,originalTrimStart:clip.trimStart??0,pixelsPerSecond:Math.max(1,event.currentTarget.parentElement!.getBoundingClientRect().width)/Math.max(1,scene.duration)});}} onContextMenu={event=>{event.preventDefault();if(confirm("حذف هذا المقطع الصوتي من الـ Timeline؟"))setScene(s=>({...s,audioClips:s.audioClips?.filter(item=>item.id!==clip.id)}));}} title="اسحب لتغيير توقيت الصوت — Right click للحذف" className={`absolute inset-y-1 flex cursor-grab touch-none select-none items-center justify-center overflow-hidden rounded px-2 text-[10px] font-bold text-white shadow active:cursor-grabbing ${track==="music"?"bg-sky-600":"bg-amber-600"}`} style={{left:`${Math.max(0,clip.start/scene.duration*100)}%`,width:`${Math.max(2,Math.min(100-clip.start/scene.duration*100,clip.duration/scene.duration*100))}%`}}><span className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 truncate px-3"><span onPointerDown={event=>{event.stopPropagation();const sourceDuration=clip.sourceDuration??0;if(sourceDuration<=clip.duration)return;event.currentTarget.setPointerCapture(event.pointerId);setAudioWaveDrag({id:clip.id,startX:event.clientX,originalTrimStart:clip.trimStart??0,maxTrim:Math.max(0,sourceDuration-clip.duration),pixelsPerSecond:Math.max(1,event.currentTarget.parentElement!.getBoundingClientRect().width)/Math.max(1,scene.duration)});}} onPointerMove={event=>{if(!audioWaveDrag||audioWaveDrag.id!==clip.id)return;const delta=(event.clientX-audioWaveDrag.startX)/audioWaveDrag.pixelsPerSecond;const trimStart=Math.max(0,Math.min(audioWaveDrag.maxTrim,audioWaveDrag.originalTrimStart-delta));setScene(current=>({...current,audioClips:current.audioClips?.map(item=>item.id===clip.id?{...item,trimStart}:item)}));}} onPointerUp={()=>setAudioWaveDrag(null)} onPointerCancel={()=>setAudioWaveDrag(null)} onLostPointerCapture={()=>setAudioWaveDrag(null)} title="اسحب الموجة يمينًا أو يسارًا لتغيير الجزء المستخدم من الموسيقى" className="pointer-events-auto absolute inset-0 z-[1] flex cursor-ew-resize touch-none items-center justify-center gap-[2px] overflow-hidden opacity-95">{(()=>{const peaks=waveforms[clip.id];if(!peaks?.length)return <span className="text-[9px] font-medium text-white/80">{clip.src.startsWith("data:")?"جارٍ تحليل الموجة…":"جارٍ تحميل الموجة الصوتية…"}</span>;const sourceDuration=clip.sourceDuration??clip.duration;const from=Math.max(0,Math.floor(((clip.trimStart??0)/Math.max(.1,sourceDuration))*peaks.length));const count=Math.max(1,Math.ceil((clip.duration/Math.max(.1,sourceDuration))*peaks.length));return Array.from({length:72},(_,i)=>{const index=Math.min(peaks.length-1,from+Math.round((i/71)*Math.max(0,count-1)));const peak=peaks[index]??.025;return <i key={i} className="block w-[2px] shrink-0 rounded-full bg-white" style={{height:`${Math.max(3,peak*34)}px`,opacity:.9}}/>;});})()}</span><span className="relative z-[1] truncate rounded bg-sky-950/55 px-1">{clip.name} · {clip.start.toFixed(1)}s</span></span><button aria-label="تقصير بداية الصوت" onPointerDown={event=>{event.stopPropagation();event.currentTarget.setPointerCapture(event.pointerId);setAudioTimelineDrag({id:clip.id,edge:"left",startX:event.clientX,originalStart:clip.start,originalDuration:clip.duration,originalTrimStart:clip.trimStart??0,pixelsPerSecond:Math.max(1,event.currentTarget.parentElement!.parentElement!.getBoundingClientRect().width)/Math.max(1,scene.duration)});}} className="absolute inset-y-0 left-0 z-10 w-2 cursor-ew-resize bg-white/60 hover:bg-white"/><button aria-label="تقصير نهاية الصوت" onPointerDown={event=>{event.stopPropagation();event.currentTarget.setPointerCapture(event.pointerId);setAudioTimelineDrag({id:clip.id,edge:"right",startX:event.clientX,originalStart:clip.start,originalDuration:clip.duration,originalTrimStart:clip.trimStart??0,pixelsPerSecond:Math.max(1,event.currentTarget.parentElement!.parentElement!.getBoundingClientRect().width)/Math.max(1,scene.duration)});}} className="absolute inset-y-0 right-0 z-10 w-2 cursor-ew-resize bg-white/60 hover:bg-white"/></div>)}
                    {clips.length===0&&<span className="absolute inset-0 flex items-center justify-center text-[10px] text-slate-500">انقر مرتين لإضافة صوت · Upload أو Media</span>}
                  </div>
                </div>;
              })}
              <div className="mt-1 flex justify-between text-[9px] text-slate-500"><span>0s</span><span>{(scene.duration/2).toFixed(1)}s</span><span>{scene.duration.toFixed(1)}s</span></div>
            </div>
          <div className="mt-3 rounded-lg border border-violet-800/70 bg-violet-950/20 p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><strong className="text-sm text-violet-200">③ مسار المؤثرات — اسحب المؤثر إلى توقيت ظهوره</strong><span className="text-[10px] text-slate-400">العنصر المحدد: {selected?.name ?? "لا يوجد"}</span></div>
            <div className="mb-2 flex flex-wrap gap-2">
              {(["fade","rise","zoom","typewriter","glitch","shake","ken-burns","bounce","flash"] as const).map(effect=><button key={effect} draggable onDragStart={e=>{e.dataTransfer.setData("application/x-reel-effect",effect);e.dataTransfer.effectAllowed="copy";}} className="rounded-md border border-violet-700 bg-violet-900/60 px-2 py-1 text-[10px] font-bold hover:bg-violet-800">{({fade:"Fade",rise:"Rise",zoom:"Zoom",typewriter:"Typewriter",glitch:"Glitch",shake:"Shake","ken-burns":"Ken Burns",bounce:"Bounce",flash:"Flash"} as Record<string,string>)[effect]}</button>)}
            </div>
            <div dir="ltr" className="relative min-h-11 rounded border border-dashed border-violet-600 bg-slate-900/80" onDragOver={e=>{e.preventDefault();e.dataTransfer.dropEffect="copy";}} onDrop={e=>{e.preventDefault();const effect=e.dataTransfer.getData("application/x-reel-effect") as ReelLayer["animation"];if(!selectedId||!scene.layers.some(l=>l.id===selectedId))return;const rect=e.currentTarget.getBoundingClientRect();const start=Math.max(0,Math.min(scene.duration-0.1,((e.clientX-rect.left)/rect.width)*scene.duration));setScene(s=>({...s,layers:s.layers.map(l=>l.id===selectedId?{...l,animation:effect,start,duration:Math.max(0.1,Math.min(l.duration,s.duration-start))}:l)}));}}>
              {scene.layers.filter(l=>l.animation!=="none").length===0?<span className="flex min-h-11 items-center justify-center text-[10px] text-slate-500">اسحب مؤثرًا هنا لتطبيقه على الطبقة المحددة</span>:scene.layers.filter(l=>l.animation!=="none").map(layer=><div key={layer.id} onPointerMove={event=>{if(!effectTimelineDrag||effectTimelineDrag.id!==layer.id)return;const delta=(event.clientX-effectTimelineDrag.startX)/effectTimelineDrag.pixelsPerSecond;setScene(current=>({...current,layers:current.layers.map(item=>{if(item.id!==layer.id)return item;if(effectTimelineDrag.edge==="left"){const end=effectTimelineDrag.originalStart+effectTimelineDrag.originalDuration;const start=Math.max(0,Math.min(end-0.1,effectTimelineDrag.originalStart+delta));return {...item,start,duration:end-start};}return {...item,duration:Math.max(0.1,Math.min(current.duration-item.start,effectTimelineDrag.originalDuration+delta))};})}));}} onPointerUp={()=>setEffectTimelineDrag(null)} onPointerCancel={()=>setEffectTimelineDrag(null)} onContextMenu={event=>{event.preventDefault();setScene(current=>({...current,layers:current.layers.map(item=>item.id===layer.id?{...item,animation:"none"}:item)}));setEffectLayerMenu(null);}} onDoubleClick={event=>{const rect=event.currentTarget.parentElement!.getBoundingClientRect();const covered=scene.layers.filter(item=>item.visible&&item.start<layer.start+layer.duration&&item.start+item.duration>layer.start).map(item=>item.id);setEffectLayerMenu({effectId:layer.id,layerIds:covered,x:Math.min(event.clientX-rect.left,rect.width-210),y:Math.max(0,event.clientY-rect.top)});}} title={layer.name+" — دبل كليك لعرض الطبقات · كليك يمين للحذف"} className="absolute inset-y-1 flex cursor-grab touch-none items-center overflow-hidden rounded bg-violet-600 px-2 text-[10px] font-bold text-white" style={{left:`${layer.start/scene.duration*100}%`,width:`${Math.max(3,layer.duration/scene.duration*100)}%`}}><button aria-label="تقصير بداية المؤثر" onPointerDown={event=>{event.stopPropagation();event.currentTarget.setPointerCapture(event.pointerId);setEffectTimelineDrag({id:layer.id,edge:"left",startX:event.clientX,originalStart:layer.start,originalDuration:layer.duration,pixelsPerSecond:Math.max(1,event.currentTarget.parentElement!.parentElement!.getBoundingClientRect().width)/Math.max(1,scene.duration)});}} className="absolute inset-y-0 left-0 z-10 w-2 cursor-ew-resize bg-white/70"/><span className="pointer-events-none truncate px-2">{layer.animation} · {layer.name}</span><button aria-label="تقصير نهاية المؤثر" onPointerDown={event=>{event.stopPropagation();event.currentTarget.setPointerCapture(event.pointerId);setEffectTimelineDrag({id:layer.id,edge:"right",startX:event.clientX,originalStart:layer.start,originalDuration:layer.duration,pixelsPerSecond:Math.max(1,event.currentTarget.parentElement!.parentElement!.getBoundingClientRect().width)/Math.max(1,scene.duration)});}} className="absolute inset-y-0 right-0 z-10 w-2 cursor-ew-resize bg-white/70"/></div>)}
            <div className="pointer-events-none absolute inset-y-0 z-20" style={{left:`${Math.max(0,Math.min(100,playhead/scene.duration*100))}%`}}><div className="h-full border-l-2 border-white shadow-[0_0_5px_#fff]"/></div>
            {effectLayerMenu&&<div className="absolute z-40 min-w-[210px] rounded-lg border border-violet-400 bg-slate-950 p-2 shadow-xl" style={{left:effectLayerMenu.x,top:effectLayerMenu.y}}><div className="mb-1 flex items-center justify-between text-xs font-bold"><span>الطبقات داخل نطاق المؤثر</span><button onClick={()=>setEffectLayerMenu(null)}>✕</button></div>{effectLayerMenu.layerIds.map(id=>{const item=scene.layers.find(layer=>layer.id===id);return item?<button key={id} onClick={()=>{setSelectedId(id);setEffectLayerMenu(null);}} className="block w-full truncate rounded px-2 py-1 text-right text-xs hover:bg-slate-800">{item.name}</button>:null;})}</div>}
            </div>
            <p className="mt-1 text-[10px] text-slate-500">يُربط المؤثر بالطبقة المحددة لحظة إسقاطه؛ اضغط على أي مقطع مؤثر لتحديد طبقته وتعديلها.</p>
          </div>
          </div>
          {playing && <PlaybackTicker duration={scene.duration} initialTime={playhead} onTick={tickPlayhead} onDone={stopPlayback}/>} 
        </section>

        <aside className="rounded-xl border border-slate-800 bg-slate-900 p-3">
          <details open className="group"><summary className="mb-3 cursor-pointer list-none font-bold">خصائص التصميم والعنصر <span className="float-left text-slate-500 group-open:rotate-180">⌄</span></summary>
          <div className="mb-4 rounded-lg border border-slate-700 p-2"><Field label="لون خلفية المشهد"><input type="color" value={scene.background} onChange={e=>setScene(s=>({...s,background:e.target.value}))} className="h-9 w-full rounded bg-slate-800"/></Field><Field label="مقاس الفيديو"><select value={`${scene.width}x${scene.height}`} onChange={e=>{const [width,height]=e.target.value.split("x").map(Number);setScene(s=>({...s,width,height}));}} className="control"><option value="1080x1920">عمودي 9:16 — ريلز</option><option value="1080x1350">منشور 4:5</option><option value="1080x1080">مربع 1:1</option><option value="1920x1080">أفقي 16:9</option></select></Field></div>
          {!selected ? <p className="text-sm text-slate-400">اختر طبقة لتعديلها.</p> : <div className="space-y-3 text-sm">
            <Field label="اسم الطبقة"><input value={selected.name} onChange={e=>patchLayer({name:e.target.value})} className="control"/></Field>
            {selected.type==="text" && <><Field label="النص"><textarea rows={4} value={selected.text??""} onChange={e=>patchLayer({text:e.target.value})} className="control"/></Field><Field label="حجم الخط"><input type="number" min="8" max="240" value={selected.fontSize??48} onChange={e=>patchLayer({fontSize:Number(e.target.value)})} className="control"/></Field><Field label="سُمك الخط"><select value={selected.fontWeight??700} onChange={e=>patchLayer({fontWeight:Number(e.target.value)})} className="control"><option value="400">عادي</option><option value="600">متوسط</option><option value="700">عريض</option><option value="900">ثقيل</option></select></Field></>}
            {selected.type==="image" && <button onClick={()=>fileRef.current?.click()} className="w-full rounded-lg bg-slate-800 py-2">تغيير الصورة</button>}
            <Field label="اللون"><input type="color" value={/^#[0-9a-f]{6}$/i.test(selected.fill)?selected.fill:"#ffffff"} onChange={e=>patchLayer({fill:e.target.value})} className="h-10 w-full rounded bg-slate-800"/></Field>
            <div className="grid grid-cols-2 gap-2">{([["X", "x"],["Y","y"],["العرض","width"],["الارتفاع","height"],["الدوران","rotation"]] as const).map(([label,key])=><Field key={key} label={label}><input type="number" value={selected[key]} onChange={e=>patchLayer({[key]:Number(e.target.value)} as Partial<ReelLayer>)} className="control"/></Field>)}</div>
            <Field label={`الشفافية ${Math.round(selected.opacity*100)}%`}><input type="range" min="0" max="1" step="0.01" value={selected.opacity} onChange={e=>patchLayer({opacity:Number(e.target.value)})} className="w-full"/></Field>
            <div className="border-t border-slate-700 pt-3"><h3 className="mb-2 font-semibold">الحركة والتوقيت</h3>
              <Field label="نوع الحركة"><select value={selected.animation} onChange={e=>patchLayer({animation:e.target.value as ReelLayer["animation"]})} className="control">
                <optgroup label="حركات أساسية"><option value="none">بدون حركة</option><option value="fade">ظهور تدريجي Fade</option><option value="rise">صعود Rise</option><option value="zoom">تكبير Zoom</option><option value="slide-left">دخول من اليسار</option><option value="slide-right">دخول من اليمين</option><option value="bounce">ارتداد Bounce</option><option value="rotate">دوران Rotate</option><option value="pop">ظهور منبثق Pop</option><option value="pulse">نبض Pulse</option><option value="flip">قلب Flip</option></optgroup>
                <optgroup label="مؤثرات مستوحاة من Remotion Templates"><option value="typewriter">كتابة حرفًا بحرف Typewriter</option><option value="glitch">تشويش رقمي Glitch</option><option value="shake">اهتزاز Camera Shake</option><option value="ken-burns">حركة سينمائية Ken Burns</option><option value="swing">تأرجح Swing</option><option value="elastic">مرونة Elastic</option><option value="flash">وميض Flash</option></optgroup>
              </select></Field>
              <p className="text-[11px] text-slate-500">المؤثرات تضاف من قائمة الحركة، ويمكن ربطها بالعنصر المحدد.</p>
              <p className="text-[11px] text-slate-500">توقيت العنصر ومدته يتم ضبطهما من مسار الفيديو بالسحب.</p>
            </div>
          </div>}
          </details>
        </aside>
      </div>
      {savedConfig && <section className="mt-4 rounded-xl border border-amber-500/40 bg-slate-900 p-3"><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-bold text-amber-200">كود المشروع المحفوظ جاهز</h2><p className="text-xs text-slate-400">يتضمن الكود الشهادات والطبقات والموسيقى والمؤثرات وتوقيتاتها وقصّ الصوت. انسخه وأرسله في الشات لاستعادة الإعدادات.</p></div><div className="flex gap-2"><button onClick={copySavedConfig} className="rounded-lg bg-amber-600 px-3 py-2 text-sm font-bold text-slate-950">نسخ الإعدادات</button><button onClick={()=>setSavedConfig("")} className="rounded-lg bg-slate-800 px-3 py-2 text-sm">إغلاق</button></div></div><textarea id="saved-layout-json" readOnly value={savedConfig} rows={8} className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-slate-200"/></section>}
      <p className="mt-4 text-xs leading-6 text-slate-400">ملاحظة: حفظ JSON يحتفظ بطبقات المشروع وإعداداتها. تصدير SVG/PNG يخرج الإطار الحالي؛ استيراد SVG إلى Canva قد يحافظ على العناصر كرسومات قابلة للتفكيك جزئيًا، لكن الحركات لا تنتقل. تصدير MP4 يتم داخل المتصفح بمحرك Remotion، ويعتمد نجاحه على دعم المتصفح لـ WebCodecs والذاكرة المتاحة.</p>
    </div>
    <style jsx>{`.control{width:100%;border:1px solid #475569;background:#1e293b;border-radius:8px;padding:8px;color:#f8fafc}.control:focus{outline:2px solid #10b981} input[type=range]{accent-color:#10b981}`}</style>
  </main>;
}

function snapLayerPosition(layer: ReelLayer, proposed: {x:number;y:number}, layers: ReelLayer[], canvasWidth:number, canvasHeight:number) {
  const threshold = 12;
  const others = layers.filter(item => item.id !== layer.id && item.visible);
  const xTargets = [0, canvasWidth / 2, canvasWidth];
  const yTargets = [0, canvasHeight / 2, canvasHeight];
  for (const item of others) {
    xTargets.push(item.x, item.x + item.width / 2, item.x + item.width);
    yTargets.push(item.y, item.y + item.height / 2, item.y + item.height);
  }
  const findSnap = (position:number, size:number, targets:number[]) => {
    const anchors = [0, size / 2, size];
    let best = { position, distance: threshold + 0.001, guide: undefined as number | undefined };
    for (const target of targets) for (const anchor of anchors) {
      const candidate = target - anchor;
      const distance = Math.abs(candidate - position);
      if (distance < best.distance) best = { position: candidate, distance, guide: target };
    }
    return best;
  };
  let sx = findSnap(proposed.x, layer.width, xTargets);
  let sy = findSnap(proposed.y, layer.height, yTargets);

  // Snap to equal horizontal gaps when the dragged layer sits between two visible layers.
  const horizontal = others.slice().sort((a,b) => a.x - b.x);
  for (let i=0; i<horizontal.length-1; i++) {
    const left = horizontal[i], right = horizontal[i+1];
    if (left.x + left.width <= right.x) {
      const equalGapX = (left.x + left.width + right.x - layer.width) / 2;
      const distance = Math.abs(equalGapX - proposed.x);
      if (distance < sx.distance) sx = { position: equalGapX, distance, guide: equalGapX + layer.width/2 };
    }
  }
  // Same idea vertically: equalize the gap between two stacked elements.
  const vertical = others.slice().sort((a,b) => a.y - b.y);
  for (let i=0; i<vertical.length-1; i++) {
    const top = vertical[i], bottom = vertical[i+1];
    if (top.y + top.height <= bottom.y) {
      const equalGapY = (top.y + top.height + bottom.y - layer.height) / 2;
      const distance = Math.abs(equalGapY - proposed.y);
      if (distance < sy.distance) sy = { position: equalGapY, distance, guide: equalGapY + layer.height/2 };
    }
  }
  return {
    x: sx.position, y: sy.position,
    guides: { ...(sx.distance <= threshold ? {x:sx.guide} : {}), ...(sy.distance <= threshold ? {y:sy.guide} : {}) }
  };
}

function Field({label,children}:{label:string;children:React.ReactNode}) { return <label className="block space-y-1"><span className="text-xs text-slate-300">{label}</span>{children}</label>; }
function PlaybackTicker({duration,initialTime,onTick,onDone}:{duration:number;initialTime:number;onTick:(n:number)=>void;onDone:()=>void}) {
  const startTime = useRef<number | null>(null);
  const initialTimeRef = useRef(initialTime);
  React.useEffect(() => {
    let frame = 0;
    startTime.current = null;
    const tick = (now:number) => {
      if (startTime.current === null) startTime.current = now;
      const elapsed = (now - startTime.current) / 1000;
      const current = Math.min(duration, initialTimeRef.current + elapsed);
      onTick(current);
      if (current >= duration) { onTick(duration); onDone(); return; }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [duration, onTick, onDone]);
  return null;
}
