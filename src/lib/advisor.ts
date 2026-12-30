import {locationFor} from "./location.ts";
import {facts,amount,type Home} from "./property.ts";
import {match,type Criteria} from "./match.ts";

export const money = (n:number)=>"\u20b9"+n.toLocaleString("en-IN");
export function checks(home:Home,items:Home[]) {
  const notes:string[]=[];
  const where = locationFor(home);
  const detail = home.detail || "";
  const rooms = facts(home).Bedrooms?.[0];
  const peers = items.filter(h=>h.mode===home.mode && rooms && facts(h).Bedrooms?.[0]===rooms && h.area===home.area);
  const prices = peers.map(h=>h.price).sort((a,b)=>a-b);
  const mid = Math.floor(prices.length/2);
  const median = (prices[mid]+prices[prices.length-1-mid])/2;
  if (prices.length>=4 && home.price < median*0.7)
    notes.push("Over 30% below the median of "+prices.length+" ads in this search ("+money(median)+"). Confirm the price and unit.");
  if (new Set(Array.from((home.title+" "+detail).matchAll(/\b([1-9])[ -]*BHK\b/gi),m=>m[1])).size>1)
    notes.push("Bedroom counts disagree in the ad.");
  if (where.kind==="Approximate area" || !where.query) notes.push("Building or street missing.");
  else if (peers.some(h=>h.url!==home.url && h.price===home.price && locationFor(h).query.toLowerCase()===where.query.toLowerCase()))
    notes.push("Another ad has the same location, size in BHK and price. Check for a duplicate.");
  if (home.excerpt) notes.push("Multi-property page. Confirm the exact unit.");
  if (!/\bmaintenance\s*(?:is\s*)?(?:included|free|[:\-]?\s*(?:rs\.?|inr|\u20b9)?\s*\d)/i.test(detail))
    notes.push("Confirm maintenance charges.");
  if (!/\b(?:no brokerage|zero brokerage|brokerage free|brokerage\s*[:\-]?\s*(?:rs\.?|inr|\u20b9)?\s*\d)/i.test(detail))
    notes.push("Ask about brokerage.");
  return notes;
}

export function compareAds(items:Home[],criteria?:Criteria) {
  if (items.length<2) return "Select at least two homes to compare.";
  if (new Set(items.map(h=>h.mode)).size>1) return "Rent and sale prices use different time scales. Compare homes of the same type.";
  const ranked=items.map((h,i)=>({h,n:i+1,score:criteria?match(h,criteria).score:0}))
    .sort((a,b)=>b.score-a.score || a.h.price-b.h.price);
  const best=ranked[0],low=Math.min(...items.map(h=>h.price)),high=Math.max(...items.map(h=>h.price));
  const delta=high-low;
  return "#"+best.n+" ("+locationFor(best.h).label+") "+(criteria?"has the best preference score, with price breaking ties. ":"has the lowest advertised price. ")+
    (best.h.price>low?"It costs "+money(best.h.price-low)+" more than the cheapest option. ":"")+
    (delta?"Price gap: "+money(delta)+(best.h.mode==="rent"?" per month, "+money(delta*12)+" per year before fees.":"."):"Advertised prices are equal.")+
    " "+checks(best.h,items).slice(0,2).join(" ");
}

export function directions(home:Home,to:string,mode:"transit"|"driving") {
  const origin=locationFor(home).query;
  if (!origin || !to.trim()) return "";
  return "https://www.google.com/maps/dir/?"+new URLSearchParams({api:"1",origin,destination:to.trim(),travelmode:mode});
}
export function commuteHours(minutes:number,days:number) {
  return Math.round(minutes*2*days/60*10)/10;
}

export function modelPrompt(question:string) {
  return "Classify the home buyer's question. Reply with exactly one English word: price (save money), commute (travel time), risks (warnings and fees), locality (neighbourhoods), or match (best fit). Question: "+question.slice(0,400);
}

export type Travel={minutes:number[],days:number,place:string};
export function advise(raw:string,question:string,items:Home[],criteria?:Criteria,travel?:Travel){
  const intent=raw.trim().toLowerCase().replace(/[.*!]/g,"").trim();
  if(!items.length || !["price","commute","risks","locality","match"].includes(intent)) return "";
  const firstTwo=/first (?:two|2)|#?1 (?:vs\.?|and|or) #?2/i.test(question);
  const homes=firstTwo ? items.slice(0,2) : items;
  const selected=question.match(/#(\d+)/)?.[1];
  const scope=firstTwo?"First two ads. ":"";
  const places=homes.map(h=>locationFor(h).label);
  if(intent==="price"){
    const prices=homes.map(h=>h.price);
    const n=prices.indexOf(Math.min(...prices));
    const diff=Math.max(...prices)-prices[n];
    return scope+"Lowest advertised price: #"+(n+1)+" "+places[n]+" at "+amount(homes[n])+". "+
      (diff?money(diff)+" below the most expensive option"+(homes[n].mode==="rent"?" ("+money(diff*12)+" per year before fees). ":". "):"")+
      checks(homes[n],items).slice(0,2).join(" ");
  }
  if(intent==="risks"){
    const ids=selected?[Number(selected)-1]:homes.map((_,i)=>i).slice(0,3);
    return ids.map(i=>!items[i]?"That listing number is not displayed.":"#"+(i+1)+" "+locationFor(items[i]).label+": "+(checks(items[i],items).join(" ")||"Verify terms and availability.")).join("\n\n");
  }
  if(intent==="commute"){
    const mins=travel?.minutes.slice(0,homes.length) || [];
    if(!travel || mins.length!==homes.length || !mins.every(n=>n>0 && n<=720))
      return "Enter a destination and one-way minutes from each route under Compare your commute. Ask about the first two if you only entered two times.";
    const i=mins.indexOf(Math.min(...mins)),gap=Math.max(...mins)-mins[i];
    return scope+"Shortest entered trip to "+travel.place+": #"+(i+1)+" "+places[i]+", "+mins[i]+" minutes one way. Over "+travel.days+" days that saves "+commuteHours(gap,travel.days)+" hours versus the longest round trip.";
  }
  if(intent==="locality") return neighbourhoods(homes).slice(0,5).map(r=>r.name+" ("+r.count+" ads): "+money(r.low)+" to "+money(r.high)).join("\n\n") || "No neighbourhoods identified.";
  return homes.length===1 ? "#1 "+places[0]+" at "+amount(homes[0])+". "+checks(homes[0],items).join(" ") : scope+compareAds(homes,criteria);
}

export function neighbourhoods(items:Home[]) {
  const groups = new Map<string,{name:string,count:number,low:number,high:number}>();
  for (const home of items) {
    const loc=locationFor(home);
    if(!loc.query) continue;
    const parts=loc.label.split(", ");
    if(loc.kind==="Listing pin") continue;
    const name=loc.kind==="Project search" && parts.length>2 ? parts.slice(1).join(", ") : loc.label;
    const id=name.toLowerCase();
    const row=groups.get(id) || {name,count:0,low:home.price,high:home.price};
    row.count++;
    row.low=Math.min(row.low,home.price);
    row.high=Math.max(row.high,home.price);
    groups.set(id,row);
  }
  return [...groups.values()].sort((a,b)=>a.low-b.low);
}

export function explicitAction(text:string) {
  if (/\b(risks?|flags?|warnings?|fees|brokerage|look out for|before (?:a |the )?visit(?:ing)?|watch out|verify|suspicious|hidden charges)\b/i.test(text)) return "risks";
  if (/\b(commute|journey|travel time|fastest)\b/i.test(text)) return "commute";
  if (/\b(cheapest|lower rent|lowest price|save money|spend less|least expensive)\b/i.test(text)) return "price";
  if (/\b(localities|neighbourhoods?|neighborhoods?)\b/i.test(text)) return "locality";
  if (/^best match$/i.test(text)) return "match";
  return "";
}
