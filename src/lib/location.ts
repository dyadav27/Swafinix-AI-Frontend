import type { Home } from "./property";

const cities = /\b(Mumbai|Pune|Thane|Bengaluru|Bangalore|Chennai|Delhi|Hyderabad|Kolkata|Noida|Gurgaon|Ahmedabad)\b/i;
const normalize = (text:string) => text.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const clean = (s:string) => s.replace(/\s*,\s*/g,", ").replace(/\s+/g," ").trim().replace(/[, .-]+$/,"");

export function locationFor(home:Home) {
  const detail = home.detail || "";
  const title = home.title;
  const area = clean(home.area);
  const city = title.match(cities)?.[0] || detail.match(cities)?.[0];
  const parts = [area];
  if (city && !normalize(area).split(" ").includes(normalize(city))) parts.push(city);
  const locality = parts.join(", ");
  // Never borrow a pin from a page with multiple homes or nearby landmarks.
  const pins = [...detail.matchAll(/\b(?:property|listing) (?:coordinates|location|pin)\s*:\s*(?:lat(?:itude)?[:= ]+)?(\d{1,2}\.\d{4,})\s*,\s*(?:lon(?:gitude)?[:= ]+)?(\d{2}\.\d{4,})\b/gi)];
  if (!home.excerpt && pins.length===1) {
    const [,lat,lon] = pins[0];
    if (+lat>=6 && +lat<=38 && +lon>=68 && +lon<=98)
      return {kind:"Listing pin",query:lat+","+lon,label:locality+" ("+lat+", "+lon+")"};
  }
  const address = detail.match(/(?:^|\*)\s*(?:property )?address\s*:?\s+([^*|#\n]{5,120})(?=\s*\*|$)/i)?.[1];
  if (!home.excerpt && address && /\b(?:road|rd|lane|street|avenue|marg|sector|plot|block|tower)\b/i.test(address) &&
      normalize(address).includes(normalize(area)) && !/\d{7}|@|https|contact|phone/i.test(address)) {
    const label = clean(address)+(city && !normalize(address).includes(normalize(city)) ? ", "+city : "");
    return {kind:"Address search",label,query:label+", India"};
  }
  // Use only the location phrase, never prices, agent details or the full ad.
  const heading = title.match(/\b(?:for (?:rent|sale)|flat|apartment|bhk)\s+(?:at|in)\s+(.+?)(?=\s*(?:@|\||\u20b9| - |\b(?:under|price|for rent|for sale|at rs|at inr)\b|$))/i)?.[1];
  const project = detail.match(/(?:^|\*)\s*(?:project|society|building)(?: name)?\s*:?\s+([^*|#\n]{3,65})(?=\s*\*|$)/i)?.[1];
  const prefix = heading && clean(heading);
  const start = prefix?.toLowerCase().lastIndexOf(area.toLowerCase()) ?? -1;
  const name = clean(project || (prefix && start>0 ? prefix.slice(0,start) : ""));
  if (name && normalize(name)!==normalize(area) && normalize(name)!==normalize(city || "") &&
      /^[\p{L}\d &.'(),/-]{3,80}$/u.test(name) &&
      !/\b(?:near|opposite|beside|behind|bhk|sqft|contact|phone|rent|price|sale|rs|inr|flat|available|address)\b|\d{7}/i.test(name)) {
    const label = name+", "+locality;
    return {kind:"Project search",label,query:label+", India"};
  }
  return {kind:"Approximate area",label:locality,query:locality+", India"};
}

export function mapsLink(query:string, nearby?:string) {
  return "https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(nearby ? nearby+" near "+query : query);
}
