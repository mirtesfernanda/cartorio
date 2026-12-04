/* Pseudônimo estável do ator: a trilha nunca guarda nome, e-mail nem documento. */
const pseu=n=>'p-'+sha('d6|'+nrm(n)).slice(0,8);
const hashE=e=>sha(JSON.stringify([e.i,e.at,e.caso,e.ator,e.papel,e.action,e.detail,e.ant,e.novo,e.regra,e.prev]));
function addLog(S,o){const p=S.log[S.log.length-1],e={i:S.log.length+1,at:new Date().toISOString(),caso:o.caso||'-',ator:o.ator||'sistema',papel:o.papel||'sistema',action:o.action,detail:o.detail||'',ant:o.ant||'-',novo:o.novo||'-',regra:o.regra||'global-1.0',prev:p?p.hash:PAD};e.hash=hashE(e);S.log.push(e);return e}
function verifyChain(log){let p=PAD;for(const e of log){if(e.prev!=p||hashE(e)!=e.hash)return {ok:false,broken:e.i,count:log.length};p=e.hash}return {ok:true,count:log.length}}
