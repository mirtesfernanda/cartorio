
/* ===== Estado do caso, autorização e parecer ===== */
const ativos=f=>f.bens.filter(x=>x.st!='revogado');
const comp=f=>ativos(f).reduce((s,x)=>s+ +x.part,0)==100;
const estado=f=>f.ev?f.ev.st:'sem_evento';
const autorizado=f=>{const j=J[f.jur],e=f.ev;return !!e&&e.conf.length>=j.conf&&e.dias>=j.prazo&&!e.cont&&(!j.analista||!!(e.anal&&e.anal.ok))};
function recalc(f){const e=f.ev;if(!e||['contestado','negado','concluido'].includes(e.st))return;e.st=autorizado(f)?'apto':(e.conf.length||e.anal||e.dias||Object.values(e.docs).some(Boolean))?'conferencia':'comunicado'}
/* Parecer justificado: separa AUTENTICIDADE do documento, VALIDADE da regra e AUTORIZAÇÃO da operação.
   Cada pendência cita o item da regra fictícia que impede o avanço (sem conclusão jurídica sobre país real). */
function parecer(f,x){const k=f.jur,j=J[k],e=f.ev,D=(e&&e.docs)||{},nc=e?e.conf.length:0,dias=e?e.dias:0,falta=j.docs.filter(d=>!D[x.id+'|'+d]);
 const itens=[{n:1,t:'Documentos exigidos',ok:!falta.length,txt:`${j.docs.length-falta.length}/${j.docs.length} recebidos`},
  {n:2,t:'Confirmações independentes',ok:nc>=j.conf,txt:`${nc}/${j.conf} pessoas distintas`},
  {n:3,t:'Prazo de contestação',ok:!!e&&dias>=j.prazo&&!e.cont,txt:e&&e.cont?'contestação aberta':`${dias}/${j.prazo} dias simulados`}];
 if(j.analista)itens.push({n:4,t:'Revisão de analista humano',ok:!!(e&&e.anal&&e.anal.ok),txt:e&&e.anal?(e.anal.ok?'aprovada':'reprovada'):'pendente'});
 const bloqSol=[];if(x.st!='verificado')bloqSol.push(`beneficiário não verificado (${x.st})`);if(falta.length)bloqSol.push(`Regra ${k} · item 1 (Documentos exigidos): faltam ${falta.join(', ')}`);
 const bloq=bloqSol.slice();if(e&&e.st=='negado')bloq.push('contestação procedente: caso negado (decisão final)');
 for(const i of itens)if(i.n>1&&!i.ok)bloq.push(`Regra ${k} · item ${i.n} (${i.t}): ${i.txt}`);
 if(!e)bloq.push('nenhum evento sucessório comunicado');
 const just=[`<b>Autenticidade</b>: ${j.docs.length-falta.length}/${j.docs.length} documentos textuais fictícios conferidos e identidade ${x.st=='verificado'?'verificada':'ainda não verificada'}. Um documento autêntico não decide sozinho a sucessão.`,
  `<b>Validade da regra</b>: ${j.nome}, versão ${j.v}. ${j.regra} É uma hipótese do laboratório, não a lei de um país real.`,
  `<b>Autorização da operação</b>: ${itens.filter(i=>i.n>1).map(i=>`item ${i.n} ${i.ok?'cumprido':'pendente'}`).join(' · ')}.`];
 if(j.analista&&nc>=j.conf&&!(e&&e.anal&&e.anal.ok))just.push(`Mesmo com ${nc} confirmações distintas, o caso permanece <b>pendente</b>: o item 4 da regra fictícia B exige revisão de analista humano.`);
 return {j,itens,just,bloqSol,bloq,apto:!bloq.length}}
/* Comparativo Portabilidade × Resgate com a conta da penalidade simulada passo a passo. */
function compara(f,x,lang){const k=f.jur,g=gross(f,x),m=c=>fmt(c,lang);return ['portabilidade','resgate'].map(t=>{const r=J[k].pen[t],pv=half(g*r.bps,BPS_DEN),c=Math.min(g,pv+r.fixo);
 return {t,bps:r.bps,fixo:r.fixo,g,pv,fee:c,net:g-c,destino:J[k].destino[t],formula:`${pct(r.bps)} × ${lang=='en'?'gross':'bruto'} + ${m(r.fixo)}`,conta:`round(${m(g)} × ${r.bps}/10000) + ${m(r.fixo)} = ${m(pv)} + ${m(r.fixo)} = ${m(c)}`}})}
