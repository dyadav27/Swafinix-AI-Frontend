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
