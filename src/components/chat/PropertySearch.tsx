import type {Travel} from "@/lib/advisor";
import { useEffect, useState } from "react";
import { API_BASE } from "@/lib/apiBase";

import { CallReview } from "./CallReview";
import { Homes, useShortlist } from "./Homes";
import type { Home as Result } from "@/lib/property";
const sites = ["housing.com", "99acres.com", "magicbricks.com", "nobroker.in"];

import {features,summarize} from "@/lib/summary";
import {recommend,type Criteria} from "@/lib/match";
import { preferences } from "@/lib/preferences";

export function PropertySearch({ text, announce, list, lastTurn, visible, ended, report, destination, onTravel }: {onTravel:(travel:Travel)=>void; destination:string; report:(items:Result[],criteria:Criteria)=>void;  ended:boolean; visible:boolean; list: ReturnType<typeof useShortlist>; lastTurn: string; text: string; announce: (message: string) => void }) {
  const [manual, edit] = useState<Partial<ReturnType<typeof preferences>>>({});
  const {area, mode, bhk, budget} = {...preferences(text), ...manual};
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const [bestFirst, setBestFirst] = useState(true);
  const spoken = summarize(text).amenities;
  const amenities = features.filter(name => overrides[name] ?? spoken.includes(name));
  const criteria = {area,mode,bhk,budget,amenities};
  const ready = (visible || !!text) && /^[a-z][a-z ,.-]{1,64}$/i.test(area.trim()) && !!mode && (!bhk || /^[1-9](-[1-9])?$/.test(bhk)) && (!budget || Number(budget) >= 1000);
  const [results, setResults] = useState<Result[]>([]);
  const [pages, setPages] = useState<Omit<Result, "price">[]>([]);
  const [status, setStatus] = useState("");
  const [retry, refresh] = useState(0);
  useEffect(() => {
    setResults([]);
    setPages([]);
    setStatus("");
    if (!ready) return;
    if (import.meta.env.PROD && import.meta.env.VITE_LISTING_SEARCH !== "true") {
      setStatus("Preview mode · Open a portal search below to check current listings.");
      return;
    }
    const controller = new AbortController();
    setStatus("Looking for matching listings…");
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(API_BASE + "/api/properties", {
          method: "POST", signal: controller.signal,
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + localStorage.getItem("token") },
          body: JSON.stringify({ area: area.trim(), mode, bhk: bhk || null, budget: budget ? Number(budget) : null })
        });
        if (response.status === 401) {
          setStatus("Sign in again to search listings.");
          return;
        }
        if (!response.ok) throw new Error();
        const { results: items, pages: sources = [], expanded, checkedAt } = await response.json();
        if (controller.signal.aborted) return;
        setResults(items);
        setPages(sources);
        const time = checkedAt ? " Searched at "+new Date(checkedAt).toLocaleTimeString()+". " : "";
        setStatus((expanded ? "Tried a second search with the same filters. " : "")+
          (items.length ? items.length+" priced ads. Verify availability and charges with the advertiser." :
            "No clear prices matched. Try a wider locality or remove the bedroom filter.")+time);
        if (!items.length && sources.length) announce("I found relevant property pages, but could not confirm individual prices. Open the links in chat to compare listings.");
        if (items.length) announce("I found " + items.length + " possible matches. The lowest advertised price is " +
          items[0].price + " rupees" + (mode === "rent" ? " per month" : "") + " on " + items[0].site +
          ". Check the links in chat to confirm price and availability.");
      } catch {
        if (!controller.signal.aborted) setStatus("Live search unavailable. Try these site searches instead.");
      }
    }, 1400);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [area, mode, bhk, budget, ready, retry, announce]);

  const {ordered,reason} = recommend(results,criteria);
  const ranked = bestFirst ? ordered : results;
  useEffect(()=>{ report(ready?ranked:[],criteria); });
  const query = (bhk ? bhk + " BHK " : "") + "flat for " + (mode === "buy" ? "sale" : "rent") + " in " + area + (budget ? " under INR " + budget : "") + " " + amenities.join(" ");
  if (!text && !visible) return <Homes items={[]} list={list} lastTurn="" announce={announce}/>;
  return <section className="shrink-0 mx-auto w-full max-w-4xl max-h-[40vh] overflow-auto rounded-xl border bg-white p-3 text-sm text-slate-800">
    {ended && text && <CallReview text={text} area={area} mode={mode} bhk={bhk} budget={budget}/>}
    <div className="flex justify-between mb-2"><strong>Find properties</strong>
      {ready && <button onClick={() => refresh(n => n+1)}>Refresh</button>}</div>
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 [&>*]:border [&>*]:rounded-md [&>*]:p-2 [&>*]:min-w-0">
      <input aria-label="Locality or city" placeholder="Locality or city" value={area} onChange={e => edit({...manual, area: e.target.value})}/>
      <select aria-label="Buy or rent" value={mode} onChange={e => edit({...manual, mode:e.target.value})}>
        <option value="">Buy or rent?</option><option value="buy">Buy</option><option value="rent">Rent</option>
      </select>
      <input aria-label="Bedrooms" placeholder="BHK" inputMode="numeric" value={bhk} onChange={e => edit({...manual, bhk:e.target.value})}/>
      <input aria-label="Maximum price in rupees" placeholder="Max ₹" inputMode="numeric" value={budget} onChange={e => edit({...manual,budget:e.target.value.replace(/[^0-9]/g,"")})}/>
    </div>
    <div className="mt-3 flex flex-wrap gap-2 items-center text-xs">
      {features.map(name=><button key={name} aria-pressed={amenities.includes(name)}
        className="rounded-full border px-3 py-1 aria-pressed:bg-teal-800 aria-pressed:text-white"
        onClick={()=>setOverrides(prev=>({...prev,[name]:!amenities.includes(name)}))}>{name}</button>)}
    </div>
    {ready && reason && <div role="status" className="mt-3 rounded-lg bg-teal-50 p-3 text-teal-950">
      <strong>Best match from this search</strong>
      <p>{reason}</p>
      <a className="underline" href={ordered[0].url} target="_blank" rel="noreferrer">Check the source listing</a>
    </div>}
    {results.length>0 && <div className="flex items-center justify-between mt-3 gap-3 text-xs">
      <span>Match counts equally weighted preferences supported by the listing. Missing details earn no points.</span>
      <select className="border p-2 rounded-lg" aria-label="Sort properties" value={bestFirst?"match":"price"} onChange={e=>setBestFirst(e.target.value==="match")}>
        <option value="match">Best match</option><option value="price">Lowest price</option>
      </select>
    </div>}
    <p role="status" className="mt-2 text-xs">{status || "Say a location and buy or rent to search. Bedrooms and budget are optional."}</p>
    <Homes onTravel={onTravel} destination={destination} criteria={criteria} items={ready ? ranked : []} list={list} lastTurn={lastTurn} announce={announce}/>
    {pages.length > 0 && <div className="mt-2 text-xs">Related pages · Check individual listings and prices
      {pages.map(page => <a key={page.site} className="block py-1 text-blue-800 underline" href={page.url} target="_blank" rel="noreferrer">{page.site} · {page.title}</a>)}
    </div>}
    {ready && !results.length && <div className="mt-2 flex flex-wrap gap-3 text-xs">Search via Google
      {sites.map(site => <a className="underline" key={site} target="_blank" rel="noreferrer"
        href={"https://www.google.com/search?q=" + encodeURIComponent("site:" + site + " " + query)}>{site}</a>)}</div>}
  </section>;
}
