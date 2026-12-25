export const timelines = ["Unspecified","Within 3 months","Within 6 months","Within a year","Later"];
export const features = ["Gym","Security","Parking","Pool","Play area","Lift"];

export function summarize(text: string) {
  const city = Array.from(text.matchAll(/\b(navi mumbai|mumbai|thane|pune|bangalore|bengaluru|delhi|hyderabad|chennai|kolkata|ahmedabad|noida|gurgaon)\b/gi)).pop()?.[0] || "";
  const dates = Array.from(text.matchAll(/\b(immediately|asap|next month|(?:one|two|three|four|five|six|[1-6]) months?|(?:a|one|1) year|later)\b/gi));
  const date = dates.pop()?.[0].toLowerCase() || "";
  const timeline = !date ? timelines[0] : date === "later" ? timelines[4] : date.includes("year") ? timelines[3] :
    /^(four|five|six|[4-6])/.test(date) ? timelines[2] : timelines[1];
  const amenities = features.filter(feature => {
    const mentions = Array.from(text.matchAll(new RegExp("\\b"+feature+"\\b","gi")));
    const index = mentions.pop()?.index;
    return index !== undefined && !/\b(no|without|don't need|not interested in)\s+(?:a\s+)?$/i.test(text.slice(0,index));
  });
  return {city,timeline,amenities};
}
