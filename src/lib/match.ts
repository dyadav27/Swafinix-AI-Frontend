import type { Home } from "./property";

export type Criteria = {area:string; mode:string; bhk:string; budget:string; amenities:string[]};
const words = (text:string) => text.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();

export function match(home:Home, query:Criteria) {
  const detail = home.detail || "";
  const evidence = (home.excerpt ? detail : home.title + " " + detail);
  const yes:string[] = [], no:string[] = [], unknown:string[] = [];
  function check(label:string, value:boolean | undefined) {
    (value === undefined ? unknown : value ? yes : no).push(label);
  }
  const location = words(query.area);
  if (location) check(query.area, (" "+words(evidence)+" ").includes(" "+location+" ") || undefined);
  if (query.budget) check("Budget", home.mode === query.mode && home.price <= Number(query.budget));
  if (query.bhk) {
    const [lo,hi=lo] = query.bhk.split("-").map(Number);
    const beds = new Set(Array.from(evidence.matchAll(/\b([1-9])[ -]*bhk\b/gi),x=>Number(x[1])));
    const [n] = beds;
    check("Bedrooms", beds.size === 1 ? n>=lo && n<=hi : undefined);
  }
  for(const label of query.amenities) {
    const term = label.toLowerCase();
    const sentence = detail.toLowerCase().split(/[.;!\n]/).find(s=>(" "+words(s)+" ").includes(" "+term+" "));
    if (!sentence) {unknown.push(label); continue;}
    const before = sentence.split(term)[0].trim();
    const after = sentence.slice(sentence.indexOf(term)+term.length).trim();
    if (/\b(no|without|lacks)( a)?$/.test(before) || /^(is )?(not available|unavailable|absent)/.test(after)) no.push(label);
    else if (/\b(no|not|near|nearby|without|planned|proposed|optional|extra|outside)\b/.test(sentence)) unknown.push(label);
    else yes.push(label);
  }
  const total = yes.length + no.length + unknown.length;
  return { yes,no,unknown,total, score:total ? Math.round(yes.length*100/total) : 0 };
}

export function localityMap(area:string) {
  return "https://www.openstreetmap.org/search?query=" + encodeURIComponent(area.trim() + ", India");
}

export function recommend(items:Home[], criteria:Criteria) {
  const scored = items.map(home=>({home,fit:match(home,criteria)}));
  scored.sort((a,b)=>b.fit.score-a.fit.score ||
    a.fit.no.length-b.fit.no.length || a.home.price-b.home.price);
  const best = scored[0];
  if (!best) return {ordered:[], reason:""};
  const {home,fit} = best;
  const rupees = (n:number)=>"\u20b9"+n.toLocaleString("en-IN");
  const saving = Number(criteria.budget)-home.price;
  const cheapest = Math.min(...items.map(item=>item.price));
  const reason = [
    home.site+" at "+rupees(home.price)+(home.mode==="rent"?" per month.":"."),
    fit.yes.length ? "Matches: "+fit.yes.join(", ")+".":"",
    criteria.budget && saving>0 ? rupees(saving)+" below your limit.":"",
    home.price>cheapest ? "The cheapest option costs "+rupees(home.price-cheapest)+" less.":"",
    fit.no.length ? "Missing: "+fit.no.join(", ")+".":"",
    fit.unknown.length ? "Check with the advertiser: "+fit.unknown.join(", ")+".":""
  ].filter(Boolean).join(" ");
  return {ordered:scored.map(entry=>entry.home),reason};
}
