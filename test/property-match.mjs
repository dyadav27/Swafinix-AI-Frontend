import assert from "node:assert/strict";
import {match,localityMap} from "../src/lib/match.ts";
const home={title:"2 BHK Ghatkopar",mode:"buy",detail:"2 BHK in Ghatkopar West. Gym and security. No parking. Pool nearby.",price:12000000};
const q={area:"Ghatkopar",bhk:"1-2",mode:"buy",budget:"15000000",amenities:["Gym","Security","Parking","Pool","Lift"]};
const score=match(home,q);
assert.equal(score.score,63);
assert.deepEqual(score.no,["Parking"]);
assert.deepEqual(score.unknown,["Pool","Lift"]);
assert.equal(match({...home,price:17000000},q).no.includes("Budget"),true);
assert.equal(match({...home,excerpt:true,detail:""},q).score,13);
assert.equal(match({...home,detail:"1 BHK Ghatkopar"},q).unknown.includes("Bedrooms"),true);
assert.equal(new URL(localityMap("Ghatkopar West")).searchParams.get("query"),"Ghatkopar West, India");
console.log("PASS: match breakdown, missing details, negation, ranges, map encoding");
import {plan} from "../src/lib/planner.ts";
const turns=["rent in Powai","2 BHK","50000"];
assert.match(plan(turns.slice(0,1)).reply,/bedrooms/);
assert.equal(plan(turns).text,"rent 2 BHK Powai under INR 50000");
assert.match(plan([...turns,"compare 45k and 52k"]).reply,/2,000 over/);
assert.equal(plan([...turns,"compare 45k and 52k"]).text,plan(turns).text);
assert.equal(plan([...turns,"buy in Pune"]).text,"buy 2 BHK Pune");
assert.equal(plan([...turns,"reset"]).text,"");

import {recommend} from "../src/lib/match.ts";
const basic={...home,price:11000000,site:"a",detail:"No parking."};
const better={...home,site:"b",detail:"Parking available."};
const ranked=recommend([basic,better],{...q,amenities:["Parking"]});
assert.equal(ranked.ordered[0].site,"b");
assert.match(ranked.reason,/cheapest option/);
assert.match(ranked.reason,/below your limit/);
assert.equal(recommend([] ,q).reason,"");
console.log("PASS ranking, tradeoffs and empty results");

import {locationFor,mapsLink} from "../src/lib/location.ts";
const ad={area:"Powai",title:"Rent 2 BHK Flat for Rent in L&T Emerald Isle Powai Mumbai @ INR 70000/month"};
const project=locationFor(ad);
assert.equal(project.query,"L&T Emerald Isle, Powai, Mumbai, India");
assert.equal(new URL(mapsLink(project.query,"Schools")).searchParams.get("query"),"Schools near "+project.query);
assert.equal(locationFor({...ad,title:"Flat for Rent in Powai Vihar Complex Powai Mumbai"}).label,"Powai Vihar Complex, Powai, Mumbai");
const generic={area:"Powai",title:"Flat for Rent in Powai Mumbai",detail:"Haiko Mall (0.7 Km)"};
assert.equal(locationFor(generic).kind,"Approximate area");
assert.equal(locationFor({...generic,detail:"* Project Lake Florence * Floor 10"}).label,"Lake Florence, Powai, Mumbai");
const pin={...generic,detail:"Property coordinates: 19.12345, 72.91234"};
assert.equal(locationFor(pin).query,"19.12345,72.91234");
assert.equal(locationFor({...pin,excerpt:true}).kind,"Approximate area");
assert.equal(locationFor({...pin,detail:"Property coordinates: 98.12345, 72.91234"}).kind,"Approximate area");
console.log("PASS project names, nearby searches, pin validation and locality fallback");

assert.equal(locationFor({...generic,detail:"* Address: 12 Lake Road, Powai * Status Ready"}).query,"12 Lake Road, Powai, Mumbai, India");

const sale=(detail,area="Mumbai")=>locationFor({area,title:"1 BHK apartment in "+area,detail,excerpt:true});
assert.equal(sale("1 BHK Flat for Sale in Andheri East Mumbai Bathroom 1 This residence is offered for sale in Andheri East, Mumbai.Situated in Tista Arpit, it has a prime location.").label,"Tista Arpit, Andheri East, Mumbai");
assert.equal(sale("1 BHK Flat for Sale in Ashtavinayak Apartment Virar East, Mumbai Society Ashtavinayak Apartment Bathroom 1 This 1 BHK home in Virar East, Mumbai is available for sale.").label,"Ashtavinayak Apartment, Virar East, Mumbai");
assert.equal(sale("1 BHK Flat for Sale in Peninsula Park Virar, Mumbai The flat is available for sale in Virar, Mumbai.The flat is housed in Peninsula Park, a 14 years old construction.").label,"Peninsula Park, Virar, Mumbai");
assert.equal(sale("Flat for sale in Powai, Mumbai.The property belongs to Nahar Chandivali Powai which is 21 years old.","Powai").label,"Nahar Chandivali Powai, Mumbai");
assert.equal(sale("Flat for sale in Powai, Mumbai.Being located in Lake Side Cooperative Housing Society, the property is easily accessible.","Powai").label,"Lake Side Cooperative Housing Society, Powai, Mumbai");
assert.equal(sale("1 BHK for sale in Mumbai").query,"");
assert.equal(sale("1 BHK flat for sale in Palghar Naigaon East Mumbai").label,"Palghar Naigaon East, Mumbai");
console.log("PASS city-wide search, society descriptions and no city-only map");

assert.equal(sale("Situated in the prime location of Powai, the 1 BHK flat is currently available on sale.Located in Lake Side Cooperative Housing Society, this flat is equipped with premium facilities.","Powai").label,"Lake Side Cooperative Housing Society, Powai, Mumbai");

import {chatHistory,signOut} from "../src/lib/history.ts";
const db=new Map([["token","session"],["user","a"]]);
const storage={get length(){return db.size},key:i=>[...db.keys()][i],getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)};
const chat={id:"one",title:"Powai",lastUpdated:new Date(),messages:[{content:"2 BHK",timestamp:new Date()}]};
const first=chatHistory(storage,"a");
first.write([chat],"one");
const reload=chatHistory(storage,"a").read();
assert.equal(reload.current,"one");
assert.ok(reload.sessions[0].messages[0].timestamp instanceof Date);
signOut(storage);
assert.equal(db.has("token"),false);
assert.equal(db.has("user"),false);
assert.equal(chatHistory(storage,"b").read().sessions.length,0);
const again=chatHistory(storage,"a");
assert.equal(again.read().sessions[0].messages[0].content,"2 BHK");
again.write([{...chat,title:"Renamed"}],"one");
assert.equal(chatHistory(storage,"a").read().sessions[0].title,"Renamed");
again.write([],null);
assert.equal(chatHistory(storage,"a").read().sessions.length,0);
console.log("PASS refresh, sign-out, account isolation, rename and deletion");

import {advise,checks,compareAds,commuteHours,directions,modelPrompt} from "../src/lib/advisor.ts";
const set=[20000,40000,45000,50000].map((price,i)=>({...ad,mode:"rent",url:"u"+i,price,detail:"2 BHK"}));
assert.match(checks(set[0],set).join(" "),/median/);
assert.match(compareAds(set),/3,60,000/);
assert.equal(commuteHours(45,20),30);
assert.equal(new URL(directions(set[0],"BKC & East","transit")).searchParams.get("destination"),"BKC & East");
assert.match(checks({...set[1],detail:"1 BHK"},set).join(" "),/disagree/);
assert.ok(!modelPrompt("why").includes("ignore all instructions"));
console.log("PASS evidence checks, annual gap, commute and model context");

assert.equal(plan(["I earn 1 lakh, work in BKC and want a 1 BHK"]).destination,"BKC");
assert.equal(plan(["I earn 1 lakh, work in BKC and want a 1 BHK"]).text,"1 BHK");
assert.equal(plan(["Rent 2 BHK in Powai under 80000","I work in Bandra"]).text,"rent 2 BHK Powai under INR 80000");
assert.equal(plan(["work at BKC","reset"]).destination,"");

import {neighbourhoods} from "../src/lib/advisor.ts";
assert.deepEqual(neighbourhoods(set),[{name:"Powai, Mumbai",count:4,low:20000,high:50000}]);

assert.equal(advise("Bad ad at 3000","why",set),"");
assert.match(advise("Price.","first two",set),/20,000/);
assert.match(advise("commute","first two",set,null,{minutes:[45,20],days:20,place:"BKC"}),/16.7 hours/);
assert.match(advise("risks","#1",set),/median/);
console.log("PASS constrained AI actions and commute comparison");

import {explicitAction} from "../src/lib/advisor.ts";
assert.equal(explicitAction("What should I look out for before visiting these homes?"),"risks");
assert.equal(explicitAction("How can I spend less?"),"price");
assert.equal(explicitAction("Localities"),"locality");

import {suggestions} from "../src/lib/planner.ts";
assert.equal(suggestions("","",false,false).length,3);
assert.deepEqual(suggestions("","1 BHK in Mumbai",false,false),["Rent","Buy"]);
assert.ok(suggestions("rent Powai","",true,false).includes("2 BHK"));
assert.ok(suggestions("rent 2 BHK Powai","",true,false).includes("Under 50000"));
assert.ok(suggestions("rent 2 BHK Powai","",false,false).includes("Resume search"));
assert.ok(suggestions("rent 2 BHK Powai","",true,true).includes("Risks"));
assert.ok(suggestions("rent 2 BHK Powai under 80000","",true,false).includes("With Parking"));
console.log("PASS starter, live typing, missing criteria, restored chat and result suggestions");
