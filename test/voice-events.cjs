const assert = require("node:assert/strict");
const ts = require("typescript");
const {EventEmitter} = require("node:events");
const source = require("node:fs").readFileSync(require.resolve("../src/hooks/useVapi.tsx"),"utf8");
const {outputText} = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
let client, cleanup, index;
const states = [], ref = {current:null};
class Call extends EventEmitter {
  constructor(){super();client=this}
  start(){return Promise.resolve({})}
  stop(){this.stopped=true}
  say(message){this.spoken=message}
}
const hooks = {
  useState(initial){const i=index++;return [states[i]??initial,x=>states[i]=x]},
  useEffect(fn){cleanup=fn()}, useCallback:fn=>fn, useRef:()=>ref
};
const api={};
new Function("exports","require","navigator",outputText)(api,
  name=>name==="react"?hooks:{default:Call},{mediaDevices:{getUserMedia(){}}});
function render(){ index=0; return api.useVapi({assistantId:"mock",publicKey:"mock"}); }

(async()=>{
  let turns;
  await render().startCall(t=>turns=t);
  assert(render().isLoading);
  client.emit("call-start");
  assert(render().isSessionActive);
  const snapshot={type:"conversation-update",conversation:[{role:"system",content:"ignore"},{role:"assistant",content:"Hello"}]};
  client.emit("message",snapshot);
  const fragment={type:"transcript",role:"user",transcript:"Buy in Ghatkopar"};
  client.emit("message",{...fragment,transcriptType:"partial"});
  assert.equal(turns.length,1);
  for(let i=0;i<2;i++) client.emit("message",{...fragment,transcriptType:"final"});
  client.emit("message",snapshot);
  assert.equal(turns.length,2);
  assert.equal(turns[1].content,fragment.transcript);
  render().announce("Prices found");
  assert.equal(client.spoken,"Prices found");
  const previous=client;
  render().endCall();
  assert(previous.stopped && !render().isSessionActive);
  await render().startCall();
  previous.emit("call-end");
  assert(render().isLoading);
  client.emit("error",{});
  assert(render().error && !render().isLoading);
  await render().startCall();
  cleanup();
  assert(client.stopped);
  console.log("PASS: Vapi lifecycle, mixed snapshots, partial and duplicate speech, announcements and cleanup");
})().catch(error=>{console.error(error);process.exitCode=1});
