import {plan} from "@/lib/planner";
import {useEffect,useState} from "react";
import {Dictate} from "./Dictate";
import {preferences} from "@/lib/preferences";

const examples = ["Buy a 2 BHK in Ghatkopar under 3 crore", "Rent a 1 BHK in Powai under fifty thousand", "Buy a 3 BHK in Pune under 1.5 crore"];
export default function SimulateLeadSection() {
  const [text,setText] = useState(examples[0]);
  const [reply,respond] = useState("");
  useEffect(()=>respond(""),[text]);
  const query = preferences(text);
  const terms = [query.bhk && query.bhk+" BHK", "flats", query.mode === "rent" ? "for rent" : query.mode === "buy" ? "for sale" : "", query.area, query.budget && "under INR "+query.budget].filter(Boolean).join(" ");
  return <section id="demo" className="mx-auto max-w-5xl px-5 pb-10 scroll-mt-6">
    <div className="rounded-3xl bg-slate-950 p-6 md:p-10 text-white">
      <h2 className="text-2xl font-semibold">Try a sample search</h2>
      <p className="mt-2 text-sm text-slate-300">Type a request or choose an example. Check the detected preferences before opening a Google search.</p>
      {import.meta.env.VITE_LISTING_SEARCH === "true" && <a href="/chatpage" className="inline-block mt-4 mb-2 rounded-full bg-teal-200 text-slate-950 font-semibold px-4 py-2">Find and rank listings in chat (sign-in required)</a>}
      <Dictate onText={setText}/>
      <form className="flex items-center gap-2" onSubmit={e=>{e.preventDefault();respond(plan([text]).reply)}}>
      <input aria-label="Sample property request" className="my-5 min-w-0 flex-1 rounded-xl bg-white text-slate-950 p-4" value={text} onChange={e=>setText(e.target.value)}/>
      <button type="submit" className="rounded-xl bg-teal-200 text-slate-950 p-3">Review search</button>
      </form>
      <p role="status" className="mb-3 text-teal-100">{reply}</p>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3" aria-live="polite">
        {Object.entries({Location:query.area,Purpose:query.mode,Bedrooms:query.bhk,Budget:query.budget && "₹"+Number(query.budget).toLocaleString("en-IN")}).map(([key,value])=>
          <div key={key} className="rounded-xl bg-white/10 p-4"><div className="text-xs text-teal-200">{key}</div><strong className="capitalize">{value || "Any"}</strong></div>)}
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3 text-sm">
        {examples.map((sample,i)=><button key={sample} className="rounded-full border border-slate-500 px-3 py-2" onClick={()=>setText(sample)}>{["Ghatkopar","Powai","Pune"][i]}</button>)}
        {query.area && <a target="_blank" rel="noreferrer" href={"https://www.google.com/search?q="+encodeURIComponent(terms+" India")} className="rounded-full bg-white px-4 py-2 text-slate-950 md:ml-auto">Search Google →</a>}
      </div>
    </div>
  </section>;
}
