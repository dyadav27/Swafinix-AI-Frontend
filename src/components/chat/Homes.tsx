import {checks,compareAds,commuteHours,directions,money,neighbourhoods,type Travel} from "@/lib/advisor";
import {locationFor, mapsLink} from "@/lib/location";
import { useEffect, useRef, useState } from "react";
import { match, type Criteria } from "@/lib/match";
import { Building2, Heart, X } from "lucide-react";
import { API_BASE } from "@/lib/apiBase";
import { amount, command, facts, Home, keyOf } from "@/lib/property";

const endpoint = API_BASE + "/api/properties/saved";
const headers = () => ({ Authorization: "Bearer " + localStorage.getItem("token"), "Content-Type":"application/json" });
type Panel = "compare" | "saved" | "view" | null;

export function useShortlist() {
  const [saved, setSaved] = useState<Home[]>([]);
  const [panel, open] = useState<Panel>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint,{headers:headers(),signal:controller.signal}).then(async r => {
      if (!r.ok) throw Error();
      const data: Home[] = await r.json();
      setSaved(old => [...old,...data.filter(h => !old.some(x => keyOf(h) === keyOf(x)))]);
    }).catch(() => {if (!controller.signal.aborted) setNotice("Could not load saved homes. Check your login.");});
    return () => controller.abort();
  },[]);
  const change = async (home: Home, remove = false) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(endpoint + (remove ? "/" + home._id : ""), {
        method: remove ? "DELETE" : "POST", headers:headers(), body:remove ? undefined : JSON.stringify(home)
      });
      if (!res.ok) throw Error();
      const added = remove ? null : await res.json();
      setSaved(prev => [ ...(added ? [added] : []), ...prev.filter(x => keyOf(x) !== keyOf(home)) ]);
      setNotice(remove ? "Removed from saved homes." : "Saved to your shortlist.");
      return true;
    } catch { setNotice("Could not update saved homes. Please retry."); return false; }
    finally { setBusy(false); }
  };
  return {saved, panel, open, change, notice, setNotice, busy};
}
type List = ReturnType<typeof useShortlist>;

function SaveButton({home,list}:{home:Home; list:List}) {
  const saved = list.saved.find(h=>keyOf(h)===keyOf(home));
  return <button disabled={list.busy} className="flex items-center gap-1 rounded-lg border px-2 py-1 text-xs" onClick={()=>list.change(saved || home,!!saved)}>
    <Heart size={14} className={saved ? "fill-rose-500 text-rose-500" : ""}/>{saved ? "Remove" : "Save"}
  </button>;
}

function listingTitle(home:Home) {
  return home.excerpt ? home.title.replace(/\s+in\s+.+$/i," in "+locationFor(home).label) : home.title;
}

function PropertyMap({home}:{home:Home}) {
  const {kind,label,query} = locationFor(home);
  if (!query) return <p className="text-xs text-slate-600">Only {label} is listed. Check the source for a building or street address.</p>;
  return <div className="rounded-lg bg-slate-50 p-3 text-xs">
    <div className="font-semibold text-slate-600">{kind}</div>
    <a className="block my-1 text-sm underline text-teal-800" target="_blank" rel="noreferrer"
      href={mapsLink(query)}>Map of {label} &#8599;</a>
    <p>{kind==="Listing pin" ? "Coordinates from the ad. Confirm before visiting." :
      kind==="Address search" ? "Advertised address. Confirm the entrance before visiting." :
      kind==="Project search" ? "Search by name. Confirm the tower and entrance with the advertiser." :
      "No building or pin provided. This shows the neighbourhood only."}</p>
    <div className="flex gap-2 flex-wrap mt-2">
      {["Transit stations","Groceries","Hospitals","Schools"].map(place=>
        <a key={place} className="rounded-full border bg-white px-2 py-1 text-teal-900" href={mapsLink(query,place)}
          aria-label={place+" near "+label} target="_blank" rel="noreferrer">{place} &#8599;</a>)}
    </div>
  </div>;
}

export function Homes({items,list,lastTurn,announce,criteria,destination="",onTravel}:{onTravel?:(travel:Travel)=>void;destination?:string;criteria?:Criteria;items:Home[];list:List;lastTurn:string;announce:(s:string)=>void}) {
  const [workplace,setWorkplace]=useState(destination);
  useEffect(()=>setWorkplace(destination),[destination]);
  const [days,setDays]=useState(20);
  const [times,setTimes]=useState<Record<string,string>>({});
  useEffect(()=>{onTravel?.({days,place:workplace,minutes:items.map(h=>Number(times[JSON.stringify([workplace,keyOf(h)])]))});});
  const route=(home:Home)=>{
    const id=JSON.stringify([workplace,keyOf(home)]);
    const transit=directions(home,workplace,"transit");
    if (!transit) return null;
    const minutes=Number(times[id]);
    return <div className="text-xs space-y-1 py-2">
      <p>To {workplace} on Google Maps</p>
      <div className="flex flex-wrap gap-3 text-teal-800 underline">
        <a target="_blank" rel="noreferrer" href={transit}>Transit route</a>
        <a target="_blank" rel="noreferrer" href={directions(home,workplace,"driving")}>Driving route</a>
      </div>
      <label>One-way minutes <input type="number" min="1" max="720" className="w-16 border rounded p-1" placeholder="min"
        value={times[id] || ""} onChange={e=>setTimes({...times,[id]:e.target.value})}/></label>
      {minutes>0 && minutes<=720 && <p>{commuteHours(minutes,days)} hours/month round trip</p>}
    </div>;
  };
  const [chosen, select] = useState<Home[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const last = useRef("");
  const {panel,open,setNotice} = list;
  const compare = (homes: Home[]) => {
    if (homes.length < 2 || homes.length > 5) return setNotice("Choose two to five homes.");
    select(homes);
    open("compare");
    const sorted = [...homes].sort((a,b)=>a.price-b.price);
    const low = sorted[0], high = sorted[sorted.length-1];
    if (homes.every(h => h.mode === low.mode)) {
      const difference = high.price - low.price;
      announce("Comparing " + homes.length + " homes. " + (difference ?
        "The lowest price is " + low.price + " rupees on " + low.site + ", " + difference + " rupees below the highest." :
        "Their advertised prices are equal."));
    }
  };
  useEffect(() => {
    if (!lastTurn || last.current === lastTurn) return;
    last.current = lastTurn;
    const request = command(lastTurn.split("|").slice(1).join("|"));
    if (!request) return;
    const {action,ids} = request;
    if (action === "close") return open(null);
    if (action === "saved") return open("saved");
    const source = panel === "saved" ? list.saved : panel === "compare" ? chosen : items;
    const homes = ids.map(i=>source[i]);
    if (!homes.length || homes.some(h=>!h)) return setNotice("Choose a number from the current property cards.");
    if (action === "compare") return compare(homes);
    if (action === "save") {
      if (homes.length !== 1) return setNotice("Save one property at a time.");
      void list.change(homes[0]).then(ok=>{ if (ok) announce("Saved to your shortlist."); });
    } else { select([homes[0]]); open("view"); }
  });
  useEffect(() => {
    if (panel) dialog.current?.showModal();
    else dialog.current?.close();
  },[panel]);

  const card = (home:Home,i:number) => {
    const fit = criteria && panel !== "saved" ? match(home,criteria) : null;
    const checked = chosen.some(x=>keyOf(x)===keyOf(home));
    return <article key={keyOf(home)} className="rounded-xl border bg-white overflow-hidden flex flex-col">
      <div className="bg-teal-50 text-teal-900 px-3 py-2 flex items-center gap-2">
        <Building2 size={18}/><span className="text-xs font-medium">#{i+1} · {home.site}</span>
        <span className="ml-auto text-xs">{home.mode === "buy" ? "For sale" : "For rent"}</span>
      </div>
      {home.image && <img src={home.image} referrerPolicy="no-referrer" loading="lazy" alt="" className="h-32 w-full object-cover" onError={e=>e.currentTarget.hidden=true}/>}
      <div className="p-3 flex flex-col grow gap-2">
        <strong className="text-lg">{amount(home)}</strong>
        <a className="font-medium underline underline-offset-2" href={home.url} target="_blank" rel="noreferrer">{listingTitle(home)} ↗</a>
        <div className="text-xs text-slate-600">{!home.excerpt && locationFor(home).label+" · "}{home.excerpt ? "Source page excerpt" : "Advertised listing"}</div>
        {fit && fit.total>0 && <details className="rounded-lg bg-slate-50 p-2 text-xs">
          <summary className="cursor-pointer font-semibold text-teal-900">{fit.score}% match · {fit.yes.length} of {fit.total} preferences</summary>
          {fit.yes.length>0 && <p className="mt-2">Matches · {fit.yes.join(", ")}</p>}
          {fit.no.length>0 && <p className="mt-1 text-amber-900">Doesn’t match · {fit.no.join(", ")}</p>}
          {fit.unknown.length>0 && <p className="mt-1">Unconfirmed · {fit.unknown.join(", ")}</p>}
        </details>}
        {home.detail && <p className="text-xs text-slate-600">{home.detail}</p>}
        <PropertyMap home={home}/>
        {route(home)}
        <details className="rounded-lg bg-amber-50 p-2 text-xs text-amber-950">
          <summary className="cursor-pointer font-semibold">Before you visit</summary>
          {checks(home,panel==="saved"?list.saved:items).map(note=><p key={note} className="mt-1">{note}</p>)}
          <p className="mt-1">These checks use ad snippets. Verify current terms directly.</p>
        </details>
        <div className="flex gap-2 mt-auto pt-1"><SaveButton home={home} list={list}/>
          <button aria-pressed={checked} className="rounded-lg px-2 py-1 text-xs border aria-pressed:bg-teal-100" onClick={()=>select(checked ? chosen.filter(x=>keyOf(x)!==keyOf(home)) : [...chosen,home])}>{checked ? "Selected" : "Compare"}</button>
        </div>
      </div>
    </article>;
  };
  const controls = <div className="flex gap-2 items-center my-2 text-xs">
    {chosen.length > 0 && <><button className="bg-teal-800 text-white px-3 py-2 rounded-lg disabled:opacity-50" disabled={chosen.length<2 || chosen.length>5} onClick={()=>compare(chosen)}>Compare {chosen.length}</button>
    <button onClick={()=>select([])}>Clear</button></>}
    <span role="status">{list.notice}</span>
  </div>;
  const mins=chosen.map(h=>Number(times[JSON.stringify([workplace,keyOf(h)])]));
  const complete=mins.length>=2 && mins.every(v=>v>0 && v<=720);
  const fastest=mins.indexOf(Math.min(...mins));
  const cheapest=chosen.findIndex(h=>h.price===Math.min(...chosen.map(h=>h.price)));
  const values = chosen.map(h=>({Price:amount(h), Area:locationFor(h).label, ...(criteria && items.length && chosen.every(c=>items.some(i=>keyOf(i)===keyOf(c))) ? {Match: match(h,criteria).score+"%"} : {}), ...facts(h),Source:h.site}));
  return <>
    {items.length>0 && <>
      <details className="mt-3 rounded-xl border p-3 text-xs">
        <summary className="cursor-pointer font-semibold">Prices by location in these results</summary>
        <p className="my-2">Advertised prices only. Small samples may include duplicate ads and do not represent market rates.</p>
        {neighbourhoods(items).map(row=><div key={row.name} className="flex flex-wrap justify-between gap-1 py-1 border-t">
          <span>{row.name} ({row.count})</span><strong>{money(row.low)}{row.high!==row.low?" to "+money(row.high):""}</strong>
        </div>)}
      </details>
      <div className="rounded-xl bg-slate-50 p-3 text-xs my-3 space-y-2">
        <strong>Compare your commute</strong>
        <div className="flex flex-wrap gap-2">
          <input className="border rounded p-2 flex-1 min-w-0" aria-label="Workplace or landmark" value={workplace}
            maxLength={90} placeholder="Destination, e.g. BKC, Mumbai" onChange={e=>setWorkplace(e.target.value)}/>
          <label>Days/month <select className="border p-2 rounded" value={days} onChange={e=>setDays(Number(e.target.value))}>
            {Array.from({length:31},(_,i)=><option key={i}>{i+1}</option>)}
          </select></label>
        </div>
        <p>Open a route on each card and enter the travel time shown. Area-only routes are approximate.</p>
      </div>
      <p className="mt-2 text-xs">Ask “Which should I choose?” in chat, or select two to five homes to compare.</p>
      {controls}<div className="grid gap-3 md:grid-cols-2">{items.map(card)}</div></>}
    <dialog ref={dialog} onCancel={()=>open(null)} className="m-auto w-[94vw] max-w-4xl max-h-[75vh] overflow-auto rounded-2xl p-5 text-slate-800 backdrop:bg-slate-900/40">
      <div className="flex items-center justify-between"><h2 className="font-semibold text-lg">{panel==="saved"?"Saved homes":panel==="view"?"Property details":"Compare homes"}</h2>
        <button aria-label="Close property panel" onClick={()=>open(null)}><X/></button></div>
      <p className="text-xs mt-1">Prices are snapshots. Verify details and availability with the advertiser.</p>
      {panel==="saved" ? <>{controls}{!list.saved.length && <p>Use Save on a listing to keep it here.</p>}<div className="grid gap-3 md:grid-cols-2">{list.saved.map(card)}</div></> :
      <><p role="status">{list.notice}</p>
        {panel==="compare" && <div className="p-3 my-2 rounded-xl bg-teal-50 text-sm">
          <p>{compareAds(chosen,chosen.every(h=>items.includes(h))?criteria:undefined)}</p>
          {complete && <p className="mt-2">Using your travel times, #{fastest+1} has the shortest commute at {commuteHours(mins[fastest],days)} hours/month.
            {mins[fastest]<mins[cheapest] && chosen.every(h=>h.mode==="rent") &&
              " Compared with #"+(cheapest+1)+", it saves "+commuteHours(mins[cheapest]-mins[fastest],days)+" hours/month for "+money(chosen[fastest].price-chosen[cheapest].price)+" extra monthly rent."}</p>}
        </div>}
        <table className="w-full text-left text-sm mt-4 [&_td]:p-3 [&_th]:p-3 [&_tr]:border-b">
        <thead><tr><th>Property</th>{chosen.map((h,i)=><th key={keyOf(h)} className="min-w-44"><a className="text-teal-800 underline" href={h.url} target="_blank" rel="noreferrer">#{i+1} · {listingTitle(h)} ↗</a></th>)}</tr></thead>
        <tbody>{Object.keys(values[0] || {}).map(field=><tr key={field}><th>{field}</th>{values.map((v,i)=><td key={i}>{v[field as keyof typeof v] || "Not stated"}</td>)}</tr>)}
          <tr><th>Location</th>{chosen.map(h=><td key={keyOf(h)}><PropertyMap home={h}/></td>)}</tr>
          {workplace && <tr><th>Commute</th>{chosen.map(h=><td key={keyOf(h)}>{route(h)}</td>)}</tr>}
          <tr><th>Verify</th>{chosen.map(h=><td key={keyOf(h)}>{checks(h,items.length?items:chosen).join(" ") || "Confirm availability."}</td>)}</tr>
          <tr><th>Details</th>{chosen.map(h=><td key={keyOf(h)}>{h.detail || "Not stated"}</td>)}</tr>
          <tr><th>Shortlist</th>{chosen.map(h=><td key={keyOf(h)}><SaveButton home={h} list={list}/></td>)}</tr>
        </tbody></table></>}
    </dialog>
  </>;
}
