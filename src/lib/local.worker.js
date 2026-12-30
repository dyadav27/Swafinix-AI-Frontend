import {env,pipeline} from "@huggingface/transformers";
env.allowLocalModels=false;
env.backends.onnx.wasm.numThreads=1;
let model;
self.onmessage=async ({data})=>{
  try {
    if (!model) {
      model=await pipeline("text-generation","onnx-community/Qwen2.5-0.5B-Instruct",{
        device:"wasm",dtype:"q8",progress_callback:event=>{
          if(event.status==="progress" && event.file.endsWith(".onnx"))
            self.postMessage({progress:Math.floor(event.progress)});
        }
      });
      self.postMessage({ready:true});
      return;
    }
    // Classify by the relative next-token scores of five single-token labels.
    const actions=["price","commute","risks","locality","match"];
    const letters="ABCDE";
    const ids=Array.from(letters,letter=>model.tokenizer.encode(letter,{add_special_tokens:false})[0]);
    const prompt="Choose the closest category. A: price, savings or cost. B: commute or time. C: risks or fees. D: localities. E: best fit. Examples: Is it affordable? A. Which is closer to work? B. What could go wrong? C. Where are these homes? D. What suits my needs? E. Respond with A, B, C, D or E only. "+data.slice(data.indexOf("Question:"));
    const restrict=(_,logits)=>{
      const values=ids.map(id=>logits.data[id]);
      logits.data.fill(-Infinity);
      ids.forEach((id,i)=>{logits.data[id]=values[i];});
      return logits;
    };
    const result=await model([{role:"user",content:prompt}],{max_new_tokens:1,do_sample:false,logits_processor:[restrict]});
    const label=result[0].generated_text.at(-1).content.trim();
    self.postMessage({text:actions[letters.indexOf(label)] || ""});
  } catch { self.postMessage({error:true}); }
};
