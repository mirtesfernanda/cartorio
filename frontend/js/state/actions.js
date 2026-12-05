async function act(type,p){linaExplanations.clear();if(MODE=='servidor'){try{const r=await api('/api/action',{method:'POST',body:JSON.stringify({type,p})});if(!r.ok&&r.d.error){toast(r.d.error);return false}if(r.d.state){S=r.d.state;return true}}catch(e){MODE='local';modo();toast('Servidor indisponível. Continuando em modo local com o mesmo motor de regras.')}}
const x=Core.apply(S,type,p);if(x.error){toast(x.error);return false}save();return true}
const go=async(type,p,fn)=>{const ok=await act(type,{fam:U.fam,...p});if(ok&&fn)fn();R();return ok};
