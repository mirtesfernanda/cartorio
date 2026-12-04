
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
 const itA=itens.filter(i=>i.n>1),pen=itA.filter(i=>!i.ok).map(i=>i.n),aplic=pen.length?`${pen.length>1?'itens':'item'} ${pen.join(', ')} ${pen.length>1?'impedem':'impede'} o avanço`:'todos os itens 2 a '+(j.analista?4:3)+' cumpridos';
 const just=[`<b>1 · Autenticidade do documento</b> (verificação criptográfica/hash): ${j.docs.length-falta.length}/${j.docs.length} documentos textuais fictícios conferidos e identidade ${x.st=='verificado'?'verificada':'ainda não verificada'}; cada ato é selado na trilha por SHA-256 encadeado e o recibo por HMAC. Um documento autêntico não decide sozinho a sucessão.`,
  `<b>2 · Validade da regra fictícia</b>: ${j.nome}, versão ${j.v}; itens aplicados 1 a ${j.analista?4:3} (${aplic}). ${j.regra} É uma hipótese do laboratório, não a lei de um país real.`,
  `<b>3 · Autorização da operação</b> (segregação de papéis): solicitante ${e?'registrado':'pendente'} · testemunhas distintas ${nc}/${j.conf}, diferentes do solicitante${j.analista?` · analista humano ${e&&e.anal?(e.anal.ok?'aprovou':'reprovou'):'pendente'} (caso B)`:''} · operador independente executa. ${itA.map(i=>`item ${i.n} ${i.ok?'cumprido':'pendente'}`).join(' · ')}. O software organiza evidências; não substitui decisão judicial ou cartorária real.`];
 if(j.analista&&nc>=j.conf&&!(e&&e.anal&&e.anal.ok))just.push(`Mesmo com ${nc} confirmações distintas, o caso permanece <b>pendente</b>: o item 4 da regra fictícia B exige revisão de analista humano.`);
 return {j,itens,just,bloqSol,bloq,apto:!bloq.length}}
/* Documentos textuais FICTÍCIOS do caso (sem dados reais: pessoas fictícias, solicitante só como pseudônimo). */
function docTexts(f,x){const k=f.jur,j=J[k],e=f.ev,en=k=='B',d=e?e.date:(en?'[to be reported]':'[a comunicar]'),by=e?e.byK:(en?'[pending]':'[pendente]'),n=x?x.nome:'—',r=x?x.rel:'—';
 const T=en?[`Notice of succession event. Fictional holder ${f.titular} is reported deceased on ${d} (fictional event). Reported by requester ${by}. Fund: Glina Global Fund (fictional). Rule: ${j.v}.`,
  `The reporter states that ${n} (${({Filho:"Son",Filha:"Daughter",Cônjuge:"Spouse",Irmão:"Brother",Irmã:"Sister",Pai:"Father",Mãe:"Mother"})[r] || r}) is the nominated beneficiary of ${f.titular}. Fictional ID ${x?x.doc?'on file':'pending':'pending'}. No real document attached.`,
  `Review record. The reviewer checked that the notice and the proof are consistent and match the registered nomination. This record checks authenticity only; it does not decide validity or authorization.`,
  `The case follows fictional rule ${j.v}: 2 distinct witnesses, ${j.prazo}-day simulated challenge period and human analyst review. Educational simulation.`]
 :[`O titular fictício ${f.titular} é comunicado como falecido em ${d} (evento fictício). Solicitante: ${by}. Fundo: Fundo Glina Global (fictício). Regra: ${j.v}.`,
  `O solicitante declara que ${n} (${r}) é beneficiário(a) indicado(a) por ${f.titular}. ID fictício ${x&&x.doc?'registrado':'pendente'}. Nenhum documento real anexado.`,
  `O conferente verificou que a comunicação e a comprovação são coerentes com a indicação registrada. Este termo atesta apenas a autenticidade; não decide validade da regra nem autorização.`];
 return j.docs.map((t,i)=>({t:en?t:(i==2?'Termo de conferência':t),txt:T[i]}))}
/* Comparativo Portabilidade × Resgate com a conta da penalidade simulada passo a passo. */
function compara(f,x,lang){const k=f.jur,g=gross(f,x),m=c=>fmt(c,lang);return ['portabilidade','resgate'].map(t=>{const r=J[k].pen[t],pv=half(g*r.bps,BPS_DEN),c=Math.min(g,pv+r.fixo);
 return {t,bps:r.bps,fixo:r.fixo,g,pv,fee:c,net:g-c,destino:J[k].destino[t],formula:`${pct(r.bps)} × ${lang=='en'?'gross':'bruto'} + ${m(r.fixo)}`,conta:`round(${m(g)} × ${r.bps}/10000) + ${m(r.fixo)} = ${m(pv)} + ${m(r.fixo)} = ${m(c)}`}})}
