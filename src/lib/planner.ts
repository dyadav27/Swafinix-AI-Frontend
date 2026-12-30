import { preferences } from "./preferences.ts";
import { summarize } from "./summary.ts";

const money = (n:number) => "\u20b9" + n.toLocaleString("en-IN");

export function plan(turns:string[]) {
  let q = preferences("");
  let destination = "";
  let notes = "";
  let comparison = "";
  for (const raw of turns) {
    const line = raw.trim();
    comparison = "";
    if (/^(reset|start over|new search)$/i.test(line)) {
      q = preferences("");
      notes = "";
      destination = "";
      continue;
    }
    if (/^compare\b/i.test(line)) {
      const prices = line.slice(7).split(/\s+(?:and|vs\.?|with)\s+/i)
        .map(s => Number(preferences("INR "+s.trim()).budget));
      comparison = prices.length === 2 && prices.every(Boolean)
        ? prices.sort((a,b)=>a-b).map(n=>{
            const delta = n - Number(q.budget);
            return money(n) + (!q.budget ? "" : !delta ? " meets your limit" :
              " is "+money(Math.abs(delta))+(delta>0?" over":" under")+" budget");
          }).join(". ")+". Difference: "+money(prices[1]-prices[0])+(q.mode==="rent"?" per month.":".")
        : "Use two prices, for example: compare 45000 and 52000.";
      continue;
    }
    const commute = line.match(/\b(?:work(?:ing)? (?:in|at)|office (?:is )?(?:in|at)|commute to)\s+([a-z0-9 .&-]{2,64}?)(?=,|[?!.]?$|\s+(?:and|but|under|with|near|for|want|need|looking)\b)/i);
    if (commute) destination=commute[1].trim();
    const searchLine=line.replace(commute?.[0] || "","").replace(/\b(?:earn|income|salary)(?: is| of)?\s*(?:rs\.?|inr|\u20b9)?\s*[\d,.]+\s*(?:k|lakhs?|lacs?|crores?)?\b/gi,"");
    const next = preferences(/^[\d,]+$/.test(line) ? "INR "+line : searchLine);
    if (/^[1-9]$/.test(line)) next.bhk = line;
    if (next.mode && next.mode !== q.mode && q.mode) q.budget = "";
    q = {area:next.area || q.area, mode:next.mode || q.mode,
      bhk:next.bhk || q.bhk, budget:next.budget || q.budget};
    notes += " "+line;
  }
  const amenities = summarize(notes).amenities;
  const fields = [q.mode,q.bhk && q.bhk+" BHK",q.area,q.budget && money(+q.budget),...amenities].filter(Boolean);
  const summary = fields.length ? fields.join(" / ")+". " : "";
  const hint = !q.area ? "Which city or locality? Try Powai or Pune." :
    !q.mode ? "Do you want to rent or buy?" :
    !q.bhk ? "How many bedrooms? Try 2 BHK." :
    !q.budget ? (q.mode==="rent" ? "What is your maximum monthly rent?" : "What is your total purchase budget?") :
    (q.mode==="rent" ? "Check whether maintenance is included. Every extra "+money(1000)+" per month adds "+money(12000)+" a year." :
    "Ask for the all-in cost including parking and registration before comparing prices.")+
    (!amenities.length ? " Narrow results by adding parking or a lift." : " Verify amenities with the advertiser.")+
    " To check two quotes, type compare "+Math.round(+q.budget*0.95)+" and "+Math.round(+q.budget*1.05)+".";
  const text = [q.mode,q.bhk && q.bhk+" BHK",q.area,q.budget && "under INR "+q.budget,...amenities].filter(Boolean).join(" ");
  const guidance=destination ? "Commute to "+destination+". " : "";
  return {text,destination, reply:comparison || guidance+summary+hint};
}

export function suggestions(context:string,draft:string,visible:boolean,hasResults:boolean) {
  const writing=!!draft.trim();
  const q=preferences(writing ? plan([context,draft]).text : context);
  const options:string[]=[];
  if (!writing && context && !visible) return ["Resume search","Reset"];
  if (!writing && hasResults && visible)
    options.push("Best match","Lowest price","Commute","Risks","Localities");
  if (!q.area && !q.mode && !q.bhk && !q.budget && !writing && !options.length)
    return ["Rent a 2 BHK in Powai under 80000","Buy a 1 BHK in Mumbai","Rent in Pune"];
  if (!q.mode) options.push("Rent","Buy");
  else if (!q.area) options.push("in Mumbai","in Powai","in Pune");
  else if (!q.bhk) options.push("1 BHK","2 BHK","3 BHK");
  else if (!q.budget) options.push(...(q.mode==="rent" ? ["Under 30000","Under 50000","Under 80000"] : ["Under 1 crore","Under 2 crore"]));
  else if (!options.length || writing) {
    for (const feature of ["Parking","Lift","Gym"]) {
      if (!(context+" "+draft).toLowerCase().includes(feature.toLowerCase())) options.push("With "+feature);
    }
    if(!options.length) options.push("With security");
  }
  return options;
}
