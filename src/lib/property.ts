export type Home = {
  _id?: string; site: string; title: string; url: string; price: number;
  area: string; mode: "buy" | "rent"; detail?: string; image?: string; excerpt?: boolean;
};
export const keyOf = (home: Home) => JSON.stringify([home.url,home.price,home.title]);
export const amount = (home: Home) => "₹" + home.price.toLocaleString("en-IN") + (home.mode === "rent" ? "/mo" : "");
export function facts(home: Home) {
  const text = home.title + " " + (home.detail || "");
  return {
    Bedrooms: text.match(/\b\d[ -]*bhk\b/i)?.[0],
    Size: text.match(/\b[\d,]+(?:\.\d+)?\s*(?:sq\.?\s*ft|sqft|square feet)\b/i)?.[0],
    Possession: text.match(/\b(?:ready[- ]to[- ]move|under construction)\b/i)?.[0],
    Furnishing: text.match(/\b(?:semi[- ]?furnished|fully furnished|unfurnished)\b/i)?.[0],
  };
}

export function command(text: string) {
  const m = text.toLowerCase().match(/^(?:please |can you |could you |okay[, ]+|uh[, ]+|i want to )*(compare|save|shortlist|show|open|view|close)\b(.*)/);
  if (!m) return;
  const rest = m[2];
  if (/\b(?:bhk|b[ .-]*h[ .-]*k?|bedrooms?|crores?|lakhs?|under|budget)\b/.test(rest)) return;
  if (m[1] === "close") return {action:"close", ids:[]};
  if (/saved|shortlist/.test(rest)) return {action:"saved", ids:[]};
  const action = m[1] === "compare" ? "compare" : /save|shortlist/.test(m[1]) ? "save" : "view";
  const words = ["first","second","third","fourth","fifth"];
  const counts = ["one","two","three","four","five"];
  const ids = Array.from(rest.matchAll(/\b(first|second|third|fourth|fifth|one|two|three|four|five|[1-5](?:st|nd|rd|th)?)\b/g),
    ([v]) => Math.max(words.indexOf(v),counts.indexOf(v),parseInt(v) > 0 ? parseInt(v)-1 : -1));
  if (action === "compare" && /\b(?:first|top) (?:two|three|four|five|[2-5])\b/.test(rest))
    return {action, ids:Array.from({length:ids[1]+1},(_,i)=>i)};
  if (ids.length && /\b(?:first|second|third|fourth|fifth) one\b/.test(rest)) ids.splice(1,1);
  if (ids.length) return {action, ids:[...new Set(ids)]};
}
