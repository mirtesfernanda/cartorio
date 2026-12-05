
let MODE='local',WAKE=0;
const SID=(()=>{const g=()=>crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,()=>(Math.random()*16|0).toString(16));try{let v=localStorage.getItem('sid');if(!v){v=g();localStorage.setItem('sid',v)}return v}catch(e){return g()}})();
async function api(path,o={}){const c=new AbortController(),t=setTimeout(()=>c.abort(),60000);let w=0;const wk=setTimeout(()=>{w=WAKE=1;modo();toast('Acordando servidor... pode levar até 1 minuto.',1)},2500);
try{const r=await fetch(window.API_BASE+path,{...o,signal:c.signal,headers:{'content-type':'application/json','x-sid':SID,...o.headers}});return {ok:r.ok,d:await r.json()}}finally{clearTimeout(t);clearTimeout(wk);if(w){WAKE=0;modo();untoast()}}}
