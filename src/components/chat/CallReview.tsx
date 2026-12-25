import { useRef, useState } from "react";
import { API_BASE } from "@/lib/apiBase";
import { features, summarize, timelines } from "@/lib/summary";

type Props = { text:string; area:string; mode:string; bhk:string; budget:string };

export function CallReview({text,area,mode,bhk,budget}:Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [session] = useState(()=>crypto.randomUUID());
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [shared,setShared] = useState("");
  const {city,timeline,amenities} = summarize(text);
  const intent = mode === "buy" ? "Buy" : mode === "rent" ? "Rent" : /\bsell\b/i.test(text) ? "Sell" : "";
  if (shared) return <p role="status" className="mb-3 rounded-xl bg-teal-50 p-3">{shared}</p>;
  return <div className="mb-3 rounded-xl bg-teal-50 p-3 text-teal-950">
    <div className="flex items-center justify-between gap-2">
      <strong>Call summary</strong>
      <button className="rounded-lg bg-teal-800 px-3 py-2 text-xs text-white" onClick={()=>dialog.current?.showModal()}>Review and share</button>
    </div>
    <p className="mt-1">{[intent,bhk && bhk+" BHK",area,budget && "₹"+Number(budget).toLocaleString("en-IN"),timeline !== "Unspecified" && timeline,...amenities].filter(Boolean).join(" · ") || "Fill in your preferences to share a summary."}</p>
    <p className="text-xs mt-1">Private draft · Only the details you submit go to the sales dashboard.</p>
    <dialog ref={dialog} aria-label="Review call summary" className="m-auto max-h-[85vh] w-[94vw] max-w-lg overflow-auto rounded-2xl p-5 text-slate-800 backdrop:bg-slate-900/40">
      <form className="space-y-4" onSubmit={async e=>{
        e.preventDefault();
        if (busy) return;
        const data=new FormData(e.currentTarget);
        const value=(key:string)=>String(data.get(key) || "").trim();
        const body={session,share:true,area:value("area"),city:value("city"),intent:value("intent"),
          bedrooms:value("bedrooms"),budget:value("budget") ? Number(value("budget")) : null,
          timeline:value("timeline"),amenities:data.getAll("amenities"),allowFollowUp:data.has("allowFollowUp")};
        setBusy(true);
        setError("");
        try {
          const response=await fetch(API_BASE+"/api/lead/voice",{method:"POST",
            headers:{"Content-Type":"application/json",Authorization:"Bearer "+localStorage.getItem("token")},
            body:JSON.stringify(body)});
          if (!response.ok) throw Error(response.status===401 ? "Please sign in again." : "Check the preferences and retry.");
          const result=await response.json();
          dialog.current?.close();
          setShared("Shared with the sales team · "+result.summary+(result.allowFollowUp ? " · Email follow-up requested." : " · No follow-up requested."));
        } catch(err) { setError(err instanceof Error ? err.message : "Could not share. Please retry."); }
        finally { setBusy(false); }
      }}>
        <h2 className="text-lg font-semibold">Review your call summary</h2>
        <p>Check the details picked up from your call. Sharing sends these preferences to the Swafinix sales dashboard without the recording or transcript.</p>
        <div className="grid grid-cols-2 gap-3 [&_input]:w-full [&_select]:w-full [&_input]:rounded-lg [&_select]:rounded-lg [&_input]:border [&_select]:border [&_input]:p-2 [&_select]:p-2">
          <label>Purpose<select required name="intent" defaultValue={intent}><option value="">Choose</option><option>Buy</option><option>Rent</option><option>Sell</option></select></label>
          <label>Locality<input name="area" required minLength={2} maxLength={64} defaultValue={area}/></label>
          <label>City<input name="city" maxLength={64} defaultValue={city}/></label>
          <label>Bedrooms<input name="bedrooms" placeholder="2 or 1-2" pattern="[1-9](-[1-9])?" defaultValue={bhk}/></label>
          <label>Budget (₹)<input type="number" name="budget" min="1000" max="10000000000" defaultValue={budget}/></label>
          <label>Timeline<select name="timeline" defaultValue={timeline}>{timelines.map(t=><option key={t}>{t}</option>)}</select></label>
        </div>
        <fieldset className="flex flex-wrap gap-3"><legend className="mb-2 font-medium">Amenities</legend>
          {features.map(f=><label key={f}><input name="amenities" type="checkbox" value={f} defaultChecked={amenities.includes(f)}/> {f}</label>)}
        </fieldset>
        <label className="block"><input type="checkbox" name="allowFollowUp"/> Share my account name and email so the team can follow up.</label>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <div className="flex justify-end gap-4">
          <button type="button" disabled={busy} onClick={()=>dialog.current?.close()}>Keep private</button>
          <button disabled={busy} className="rounded-lg bg-teal-800 px-4 py-2 text-white">{busy ? "Sharing…" : "Share summary"}</button>
        </div>
      </form>
    </dialog>
  </div>;
}
