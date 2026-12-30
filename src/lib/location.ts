import type { Home } from "./property";

const cities = /\b(Mumbai|Pune|Thane|Bengaluru|Bangalore|Chennai|Delhi|Hyderabad|Kolkata|Noida|Gurgaon|Ahmedabad)\b/i;
const normalize = (text:string) => text.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const clean = (s:string) => s.replace(/\s*,\s*/g,", ").replace(/\s+/g," ").trim().replace(/[, .-]+$/,"");

export function locationFor(home:Home) {
  const detail = home.detail || "";
  const title = home.title;
  const area = clean(home.area);
  const city = detail.match(cities)?.[0] || title.match(cities)?.[0] || area.match(cities)?.[0] || (/^powai$/i.test(area) ? "Mumbai" : undefined);
  const valid = (value:string) => /^[\p{L}\d &.'(),/-]{3,95}$/u.test(value) &&
    !/\b(?:bhk|sqft|contact|phone|rent|price|sale|rs|inr|flat|available|address|this|which|with|has|is|located|the|it|bathroom|balcony|property|amenities)\b|\d{7}/i.test(value);
  // Prefer the individual description over a generated city-wide headline.
  const source = detail+" | "+title;
  const explicit = detail.match(/(?:^|\*)\s*(?:project|society|building)(?: name)?\s*:?\s+([^*|#\n]{3,65})(?=\s*\*|$)/i)?.[1]
    || detail.match(/\b(?:society|project|building)(?: name)?\s*:?\s+([^,;|#*]{3,65}?)\s+(?=bathroom|balcony|floor|furnishing|carpet area|status|address)\b/i)?.[1];
  const narratives = Array.from(detail.matchAll(/\b(?:situated in|housed in|belongs to|location within|located in|part of|in the society of)\s+(?:the )?([^,;|#*]{3,70}?)(?=[,;|*]|\.(?:\s|[A-Z]|$)|\s+(?:which|where|and is|is available)\b|$)/gi), m=>m[1]);
  const project = [explicit || "",...narratives].map(clean).find(name=>
    valid(name) && normalize(name)!==normalize(area) && normalize(name)!==normalize(city || "") &&
    !/\b(?:prime location|location of|locality of|near|behind|opposite|beside)\b/i.test(name)) || "";
  let district = area;
  if (city) {
    // In "Sale in Peninsula Park Virar, Mumbai ... sale in Virar, Mumbai"
    // the shorter repeated locality separates the society from the district.
    const pattern = new RegExp("\\b(?:in|at|location of)\\s+([^|#*;:.]{2,85}?)\\s*,?\\s+\\b"+city+"\\b","gi");
    const candidates = Array.from(source.replace(/,\s*/g,", ").matchAll(pattern), m=>clean(m[1].split(/\s+(?:in|at)\s+/i).pop() || ""))
      .filter(x=>valid(x) && normalize(x)!==normalize(city))
      .filter(x=>normalize(area)===normalize(city) || normalize(x).includes(normalize(area)))
      .sort((a,b)=>a.length-b.length);
    if (candidates.length && normalize(area)===normalize(city)) district = candidates[0];
    if (project && normalize(district).startsWith(normalize(project)+" "))
      district = clean(district.slice(project.length)) || area;
  }
  const locality = city && !normalize(district).split(" ").includes(normalize(city)) ? district+", "+city : district;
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
  const prefix = !home.excerpt && heading ? clean(heading) : "";
  const start = prefix?.toLowerCase().lastIndexOf(district.toLowerCase()) ?? -1;
  const name = clean(project || (prefix && start>0 ? prefix.slice(0,start) : ""));
  if (valid(name) && normalize(name)!==normalize(district) && normalize(name)!==normalize(city || "") &&
      !/\b(?:near|opposite|beside|behind)\b/i.test(name)) {
    const suffix = normalize(name).endsWith(" "+normalize(district)) ? city : locality;
    const label = suffix && !normalize(name).endsWith(" "+normalize(suffix)) ? name+", "+suffix : name;
    return {kind:"Project search",label,query:label+", India"};
  }
  if (city && normalize(locality)===normalize(city))
    return {kind:"Location unavailable",label:city,query:""};
  return {kind:"Approximate area",label:locality,query:locality+", India"};
}

export function mapsLink(query:string, nearby?:string) {
  return "https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(nearby ? nearby+" near "+query : query);
}
