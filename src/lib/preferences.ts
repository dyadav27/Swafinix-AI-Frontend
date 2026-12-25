export function preferences(text: string) {
  const last = (pattern: RegExp) => Array.from(text.matchAll(pattern)).pop();
  const mode = last(/\b(rent|rental|buy|purchase|sale)\b/gi)?.[1].toLowerCase();
  text = text.replace(/\bghatko(?:pur|par|per)\b/gi, "Ghatkopar")
    .replace(/\b(one|two|three|four|five|six|seven|eight|nine|fifty)\b/gi,
      word => String(word.toLowerCase() === "fifty" ? 50 : "zero one two three four five six seven eight nine".split(" ").indexOf(word.toLowerCase())))
    .replace(/(\d) point (\d)/gi, "$1.$2").replace(/(\d)\s*thousand\b/gi, "$1k");
  const rooms = last(/\b([1-9])(?:\s*(?:to|or|and|-)\s*([1-9]))?[ .-]*(?:b[ .-]*h(?:[ .-]*k)?|bedrooms?)\b/gi);
  const bhk = rooms?.[2] ? [rooms[1],rooms[2]].sort().join("-") : rooms?.[1] || "";
  const amount = last(/(?:₹|rs\.?|inr|budget(?: is)?|under|up to)\s*([\d,]+(?:\.\d+)?)\s*(crores?|cr|lakhs?|lacs?|k)?\b|\b([\d,]+(?:\.\d+)?)\s*(crores?|cr|lakhs?|lacs?|k)\b/gi);
  const unit = (amount?.[2] || amount?.[4] || "").toLowerCase()[0];
  const budget = Math.round(Number((amount?.[1] || amount?.[3] || "").replace(/,/g,"")) *
    (unit === "c" ? 1e7 : unit === "l" ? 1e5 : unit === "k" ? 1000 : 1));
  const area = last(/\b(ghatkopar|kandivali|dahisar|andheri|bandra|malad|borivali|goregaon|powai|juhu|dadar|worli|chembur|kharghar|vashi|thane|hinjewadi|wakad|whitefield|koramangala|indiranagar|gurgaon|noida|navi mumbai|mumbai|pune|bangalore|bengaluru|delhi|hyderabad|chennai|kolkata|ahmedabad)(?: (east|west))?\b/gi);
  const locality = last(/\b(ghatkopar|kandivali|dahisar|andheri|bandra|malad|borivali|goregaon|powai|juhu|dadar|worli|chembur|kharghar|vashi|hinjewadi|wakad|whitefield|koramangala|indiranagar)(?: (east|west))?\b/gi);
  return { area: locality?.[0] || area?.[0] || "", mode: mode ? mode.startsWith("rent") ? "rent" : "buy" : "",
    bhk, budget: budget >= 1000 && budget < 1e9 ? String(budget) : "" };
}

