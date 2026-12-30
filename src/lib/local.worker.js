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
    const result=await model([{role:"user",content:data}],{max_new_tokens:128,do_sample:false});
    self.postMessage({text:result[0].generated_text.at(-1).content});
  } catch { self.postMessage({error:true}); }
};
