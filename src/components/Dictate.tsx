import {useEffect, useRef, useState} from "react";

interface Recognition {
  start(): void;
  abort(): void;
  lang: string;
  onresult: (event:{results:ArrayLike<ArrayLike<{transcript:string}>>})=>void;
  onerror: ()=>void;
  onend: ()=>void;
}
type Browser = Window & {SpeechRecognition?:new()=>Recognition; webkitSpeechRecognition?:new()=>Recognition};

export function Dictate({onText}:{onText:(value:string)=>void}) {
  const browser = window as Browser;
  const Engine = browser.SpeechRecognition || browser.webkitSpeechRecognition;
  const current = useRef<Recognition|null>(null);
  const [active,setActive] = useState(false);
  const [error,setError] = useState(false);
  useEffect(()=>()=>{ const old=current.current; current.current=null; old?.abort(); },[]);
  if (!Engine) return null;
  const toggle = () => {
    if (current.current) {
      const old=current.current;
      current.current=null;
      old.abort();
      setActive(false);
      return;
    }
    setError(false);
    try {
      const speech = new Engine();
      current.current=speech;
      speech.lang="en-IN";
      speech.onresult=e=>{
        const text=e.results[0]?.[0]?.transcript.trim();
        if (text && current.current===speech) onText(text);
      };
      speech.onend=()=>{if(current.current===speech){current.current=null;setActive(false);}};
      speech.onerror=()=>{if(current.current===speech){setError(true);speech.onend();}};
      speech.start();
      setActive(true);
    } catch {current.current=null;setActive(false);setError(true);}
  };
  return <div className="text-xs flex flex-wrap items-center gap-2 py-1">
    <button type="button" onClick={toggle} className="rounded-full px-3 py-1 border" aria-pressed={active}>{active?"Stop dictation":"Dictate search"}</button>
    <span role="status">{error?"Dictation unavailable. Type your search instead.":"Your browser may send audio to its speech service."}</span>
  </div>;
}
