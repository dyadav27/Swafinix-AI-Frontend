import assert from "node:assert/strict";
import {summarize} from "../src/lib/summary.ts";
import {command} from "../src/lib/property.ts";
assert.deepEqual(summarize("Mumbai. Within a year. Gym and security, no pool."),{city:"Mumbai",timeline:"Within a year",amenities:["Gym","Security"]});
assert.equal(summarize("three months, actually six months").timeline,"Within 6 months");
assert.equal(summarize("no gym").amenities.length,0);
assert.equal(summarize("I am flexible").timeline,"Unspecified");
assert.deepEqual(command("Compare the first two").ids,[0,1]);
assert.deepEqual(command("Save the second one").ids,[1]);
assert.equal(command("Show me a 2 BHK"),undefined);
console.log("PASS: draft extraction and voice controls");
import {preferences} from "../src/lib/preferences.ts";
assert.deepEqual(preferences("Buy in Mumbai. I prefer Ghatkopur. 1 to 2 BH. 3 CR."),{
  mode:"buy", area:"Ghatkopar",bhk:"1-2",budget:"30000000"
});
assert.equal(preferences("Rent in Powai under fifty thousand").budget,"50000");
assert.equal(preferences("Buy in Pune under one point five crore").budget,"15000000");
console.log("PASS: voice search transcription variants");
