import {useEffect,useRef,useState} from "react";

type Session = {prompt:(input:string,options:{signal:AbortSignal})=>Promise<string>; destroy:()=>void};
type Native = {availability:()=>Promise<string>; create:()=>Promise<Session>};
const native=(globalThis as typeof globalThis & {LanguageModel?:Native}).LanguageModel;
export function useDeviceAdvisor(){
  const [state,set]=useState("off");
  const [installed,detect]=useState(false);
  const worker=useRef<Worker>();
  const session=useRef<Session>();
  const pending=useRef<(s:string)=>void>();
  const stop=(status="off")=>{
    worker.current?.terminate();
    worker.current=undefined;
    session.current?.destroy();
    session.current=undefined;
    pending.current?.("");
    pending.current=undefined;
    set(status);
  };
  useEffect(()=>{
    native?.availability().then(v=>detect(v==="available")).catch(()=>{});
    return ()=>stop();
  },[]);
  const enable=async()=>{
    try {
      set("Loading...");
      if(installed && native){
        session.current=await native.create();
        set("ready");
        return;
      }
      const w=new Worker(new URL("../lib/local.worker.js",import.meta.url),{type:"module"});
      worker.current=w;
      w.onerror=()=>stop("failed");
      w.onmessage=({data})=>{
        if(data.error) stop("failed");
        else if(data.ready) set("ready");
        else if(data.progress!==undefined) set("Loading "+data.progress+"%");
        else pending.current?.(data.text || "");
      };
      w.postMessage(null);
    } catch {stop("failed");detect(false);}
  };
  const ask=async(input:string)=>{
    if(state!=="ready" || pending.current) return "";
    const timer=setTimeout(()=>stop("failed"),90000);
    try {
      if(session.current) return await session.current.prompt(input,{signal:AbortSignal.timeout(90000)});
      return await new Promise<string>(resolve=>{pending.current=resolve;worker.current?.postMessage(input);});
    } catch {stop("failed");return "";}
    finally {clearTimeout(timer);pending.current=undefined;}
  };
  return {state,ask,enable,stop,installed};
}
