/* Motor de regras compartilhado: roda no servidor (Node) e no navegador (modo local). Sem dependências. */
(function(g,f){if(typeof module=='object')module.exports=f();else g.Core=f()})(this,function(){
'use strict';
const PAD='0'.repeat(64);

/* ===== SHA-256 (FIPS 180-4), implementação própria =====
   K[i] = 32 primeiros bits da parte fracionária da raiz cúbica do i-ésimo primo (64 primeiros primos).
   H0[i] = idem com raiz quadrada dos 8 primeiros primos. Valores gerados por aritmética inteira exata
   e validados em test/core.test.js contra crypto.createHash('sha256'). */
const K=[
 0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
 0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
 0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
 0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
 0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
 0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
 0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
 0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
const H0=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
const rotr=(x,n)=>(x>>>n)|(x<<(32-n));
function sha(text){
 const msg=new TextEncoder().encode(String(text)),n=msg.length,len=((n+9+63)>>6)<<6,buf=new Uint8Array(len);
 buf.set(msg);buf[n]=0x80;                                   // bit '1' após a mensagem
 const dv=new DataView(buf.buffer);dv.setUint32(len-8,Math.floor(n/0x20000000));dv.setUint32(len-4,(n<<3)>>>0); // comprimento em bits (64 bits, big-endian)
 const h=H0.slice(),w=new Uint32Array(64);
 for(let o=0;o<len;o+=64){
  for(let i=0;i<16;i++)w[i]=dv.getUint32(o+i*4);
  for(let i=16;i<64;i++){const a=w[i-15],c=w[i-2];w[i]=(w[i-16]+(rotr(a,7)^rotr(a,18)^(a>>>3))+w[i-7]+(rotr(c,17)^rotr(c,19)^(c>>>10)))>>>0}
  let [a,b,c,d,e,f,g,hh]=h;
  for(let i=0;i<64;i++){
   const t1=(hh+(rotr(e,6)^rotr(e,11)^rotr(e,25))+((e&f)^(~e&g))+K[i]+w[i])>>>0,t2=((rotr(a,2)^rotr(a,13)^rotr(a,22))+((a&b)^(a&c)^(b&c)))>>>0;
   hh=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0}
  [a,b,c,d,e,f,g,hh].forEach((v,i)=>{h[i]=(h[i]+v)>>>0})}
 return h.map(x=>x.toString(16).padStart(8,'0')).join('')}


/* ===== Dinheiro em centavos inteiros (moeda fictícia GL$) =====
   Toda quantia é um inteiro de centavos (GL$ 10,00 = 1000). Taxas em pontos-base (bps; 500 = 5%).
   REGRA DE ARREDONDAMENTO: meio para cima (half-up) sobre valores não negativos, aplicado UMA única vez por operação.
   PENALIDADE/TAXA SIMULADA (explícita, por jurisdição e tipo de saída t):
     custo(t) = min( bruto , round( bruto × bps[t] / 10000 ) + fixo[t] )      líquido = bruto − custo(t)
   Portabilidade e resgate usam a mesma fórmula com parâmetros diferentes (tabela J[k].pen). Bruto = custo + líquido sempre fecha. */
const COTA_C=1000,BPS_DEN=10000;
const half=(num,den)=>Math.floor((num*2+den)/(den*2));
const gross=(f,x)=>f.cotas*x.part*(COTA_C/100);
const pct=bps=>(+(bps/100).toFixed(2))+'%';
function fmt(c,lang){const en=lang=='en',a=Math.abs(c),i=String(Math.floor(a/100)).replace(/\B(?=(\d{3})+(?!\d))/g,en?',':'.');return 'GL$ '+(c<0?'-':'')+i+(en?'.':',')+String(a%100).padStart(2,'0')}
const fee=(k,t,g)=>{const r=J[k].pen[t];return Math.min(g,half(g*r.bps,BPS_DEN)+r.fixo)};

/* ===== Jurisdições FICTÍCIAS (hipóteses do laboratório; não representam nenhum país real) =====
   Itens da regra: 1 documentos exigidos · 2 confirmações independentes · 3 prazo de contestação · 4 revisão de analista (só B). */
const J={
 A:{nome:'Jurisdição Fictícia A',lang:'pt-BR',v:'A-1.0',conf:2,analista:false,prazo:3,docLbl:'ID fictício',
  regra:'Execução exige 2 confirmações de pessoas distintas e prazo de contestação (3 dias simulados) encerrado sem contestação. Não exige analista.',
  docs:['Comunicação do evento','Comprovação de vínculo','Conferência documental'],
  destino:{portabilidade:'Carteira de custódia aprovada (A)',resgate:'Conta de liquidação (A)'},
  pen:{portabilidade:{bps:50,fixo:0},resgate:{bps:500,fixo:1000}}},
 B:{nome:'Jurisdição Fictícia B',lang:'en-US',v:'B-1.0',conf:2,analista:true,prazo:5,docLbl:'Fictional ID',
  regra:'Execução exige 2 confirmações de pessoas distintas, prazo de contestação (5 dias simulados) sem contestação e revisão de analista humano.',
  docs:['Event notice','Proof of relationship','Document review','Compliance statement'],
  destino:{portabilidade:'Carteira de custódia aprovada (B)',resgate:'Conta de liquidação (B)'},
  pen:{portabilidade:{bps:100,fixo:500},resgate:{bps:800,fixo:2500}}}};
const I18N={
 A:{lang:'pt-BR',h:'Aviso ao beneficiário',intro:(f,x)=>`${x.nome}, você foi indicado(a) como beneficiário(a) de ${f.titular} no Fundo Glina Global. Este aviso segue a Jurisdição Fictícia A.`,
  none:'Nenhum evento sucessório foi comunicado até agora. Você será avisado quando houver.',
  unaware:'Você não sabia? Tudo bem: o titular registrou a indicação sem avisar. Confirme a ciência para seguir a jornada.',aware:'Estou ciente da indicação',
  jt:'Sua jornada',steps:['Receber a notícia','Identificar o investimento','Comprovar vínculo','Escolher o próximo passo'],
  docs:'Comprovação de vínculo e conferência',recv:'recebidos',pend:'Pendências',pick:'Compare e escolha como receber sua parte',ok:'Você está apto(a). Escolha uma opção.',
  wait:'Escolha registrada. Aguardando execução por um operador independente.',done:'Execução concluída',val:'Sua parte (bruto)',net:'Líquido',
  ex:{portabilidade:'Portabilidade',resgate:'Resgate'},fee:{portabilidade:'Taxa de portabilidade',resgate:'Penalidade de resgate'},dest:'Destino',
  rec:'Baixar recibo assinado',sim:'Simulação: nesta demo o acesso do beneficiário não exige login.'},
 B:{lang:'en-US',h:'Beneficiary notice',intro:(f,x)=>`${x.nome}, you were named a beneficiary of ${f.titular} in the Glina Global Fund. This notice follows Fictional Jurisdiction B.`,
  none:'No succession event has been reported yet. You will be notified when there is one.',
  unaware:'Did not know? That is fine: the holder named you without telling you. Confirm you are aware to continue.',aware:'I am aware of the nomination',
  jt:'Your journey',steps:['Receive the news','Identify the investment','Prove the relationship','Choose the next step'],
  docs:'Proof of relationship and review',recv:'received',pend:'Pending items',pick:'Compare and choose how to receive your share',ok:'You are eligible. Please choose an option.',
  wait:'Choice recorded. Waiting for execution by an independent operator.',done:'Execution completed',val:'Your share (gross)',net:'Net',
  ex:{portabilidade:'Portability',resgate:'Redemption'},fee:{portabilidade:'Portability fee',resgate:'Redemption penalty'},dest:'Destination',
  rec:'Download signed receipt',sim:'Simulation: beneficiary access requires no login in this demo.'}};
const ESTADOS={sem_evento:'Sem evento',comunicado:'Comunicado',conferencia:'Em conferência',apto:'Apto à execução',contestado:'Contestado',negado:'Negado',concluido:'Concluído'};
/* Permissões por papel (segregação de funções): quem solicita ≠ quem confirma ≠ quem executa. */
const PERM={saveB:['titular'],revogar:['titular'],verif:['sistema','revisor'],rev:['revisor'],ciente:['beneficiario'],comunicar:['comunicante'],chk:['conferente'],confirmar:['testemunha'],avancar:['sistema'],contestar:['contestante'],analisar:['analista'],decidir:['analista'],solicitar:['beneficiario'],executar:['operador']};

/* ===== Identidade FICTÍCIA: FA-000000-0 / FB-000000-0; dígito = Σ(dígito_i × (i+1)) mod 10 ===== */
function docErr(k,s){s=String(s||'').trim();const m=/^F([AB])-(\d{6})-(\d)$/.exec(s);if(!m)return `ID fictício em formato inválido (esperado F${k}-000000-0)`;if(m[1]!=k)return 'ID fictício de outra jurisdição';
 let t=0;for(let i=0;i<6;i++)t+=+m[2][i]*(i+1);return t%10==+m[3]?'':'ID fictício com dígito verificador inválido'}

const now=()=>new Date().toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'});
const clip=(s,n)=>String(s==null?'':s).trim().slice(0,n);
const nrm=s=>String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
/* Pseudônimo estável do ator: a trilha nunca guarda nome, e-mail nem documento. */
/* O pseudônimo usa um segredo (sal) do servidor: sem ele, ninguém confirma por dicionário que uma pessoa conhecida participou do caso. */
let SALT=(()=>{try{const a=new Uint32Array(4);(globalThis.crypto||require('crypto').webcrypto).getRandomValues(a);return Array.from(a,x=>x.toString(16)).join('')}catch(e){return String(Math.random())+Date.now()}})();
const setSalt=s=>{if(s)SALT=String(s)};
const pseu=n=>'p-'+sha('d6|'+SALT+'|'+sha(SALT+'|'+nrm(n))).slice(0,10);
const hashE=e=>sha(JSON.stringify([e.i,e.at,e.caso,e.ator,e.papel,e.action,e.detail,e.ant,e.novo,e.regra,e.prev]));
function addLog(S,o){const p=S.log[S.log.length-1],e={i:S.log.length+1,at:new Date().toISOString(),caso:o.caso||'-',ator:o.ator||'sistema',papel:o.papel||'sistema',action:o.action,detail:o.detail||'',ant:o.ant||'-',novo:o.novo||'-',regra:o.regra||'global-1.0',prev:p?p.hash:PAD};e.hash=hashE(e);S.log.push(e);return e}
function verifyChain(log){let p=PAD;for(const e of log){if(e.prev!=p||hashE(e)!=e.hash)return {ok:false,broken:e.i,count:log.length};p=e.hash}return {ok:true,count:log.length}}

const b=(id,nome,rel,part,doc,email,o)=>Object.assign({id,nome,rel,part,doc,email,st:'pendente',mot:'',ciente:true,ver:[{v:1,at:now(),txt:'Cadastro inicial ('+part+'%)'}]},o||{});
function seed(){const S={v:4,fams:[
 {id:'almeida',nome:'Família Almeida',jur:'A',titular:'Carlos Almeida',cotas:1000,ev:null,rv:0,bens:[
  b('b1','Marina Almeida','Filha',50,'FA-104520-3','marina@exemplo.com'),
  b('b2','Pedro Almeida','Filho',30,'FA-208371-9','pedro@exemplo.com'),
  b('b3','Helena Costa','Sobrinha',20,'FA-312904-1','helena@exemplo.com',{ciente:false})]},
 {id:'whitfield',nome:'Família Whitfield',jur:'B',titular:'Eleanor Whitfield',cotas:2500,ev:null,rv:0,bens:[
  b('b4','James Whitfield','Filho',60,'FB-405128-2','james@example.com',{ver:[{v:1,at:now(),txt:'Cadastro inicial (35%)'},{v:2,at:now(),txt:'parte: 35 → 60 (revogação da indicação b6)'}]}),
  b('b5','Sofia Whitfield Reis','Neta',40,'FB-509263-8','sofia@exemplo.com'),
  b('b6','Henry Whitfield','Irmão',0,'FB-603847-9','henry@example.com',{st:'revogado',mot:'Indicação revogada pelo titular (versão 2).',ver:[{v:1,at:now(),txt:'Cadastro inicial (25%)'},{v:2,at:now(),txt:'Indicação revogada pelo titular (25% → 0%); parte realocada para b4'}]})]}],log:[]};
 const L=(caso,jur,ator,papel,action,detail,ant,novo)=>addLog(S,{caso,ator,papel,action,detail,ant,novo,regra:J[jur].v});
 L('-','A','sistema','sistema','ABERTURA','Livro de registros criado (dados fictícios; sem dados pessoais nos logs)','-','aberto');
 L('almeida','A','titular','titular','INDICAÇÃO','3 beneficiários indicados (b1, b2, b3); b3 ainda não foi avisado','-','indicado');
 L('whitfield','B','titular','titular','INDICAÇÃO','3 beneficiários indicados (b4, b5, b6)','-','indicado');
 L('whitfield','B','titular','titular','REVOGAÇÃO','b6 revogado (25% → 0%); parte realocada para b4 (v2)','indicado','revogado');
 return S}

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
 :[`Comunicação do evento. O titular fictício ${f.titular} é comunicado como falecido em ${d} (evento fictício). Solicitante: ${by}. Fundo: Fundo Glina Global (fictício). Regra: ${j.v}.`,
  `Comprovação de vínculo. O solicitante declara que ${n} (${r}) é beneficiário(a) indicado(a) por ${f.titular}. ID fictício ${x&&x.doc?'registrado':'pendente'}. Nenhum documento real anexado.`,
  `Termo de conferência. O conferente verificou que a comunicação e a comprovação são coerentes com a indicação registrada. Este termo atesta apenas a autenticidade; não decide validade da regra nem autorização.`];
 return j.docs.map((t,i)=>({t:en?t:(i==2?'Termo de conferência':t),txt:T[i]}))}
/* Comparativo Portabilidade × Resgate com a conta da penalidade simulada passo a passo. */
function compara(f,x,lang){const k=f.jur,g=gross(f,x),m=c=>fmt(c,lang);return ['portabilidade','resgate'].map(t=>{const r=J[k].pen[t],pv=half(g*r.bps,BPS_DEN),c=Math.min(g,pv+r.fixo);
 return {t,bps:r.bps,fixo:r.fixo,g,pv,fee:c,net:g-c,destino:J[k].destino[t],formula:`${pct(r.bps)} × ${lang=='en'?'gross':'bruto'} + ${m(r.fixo)}`,conta:`round(${m(g)} × ${r.bps}/10000) + ${m(r.fixo)} = ${m(pv)} + ${m(r.fixo)} = ${m(c)}`}})}

/* Única porta de entrada para mudanças de estado. Valida papel, versão e regras antes de alterar.
   Execução síncrona = atômica: pedidos simultâneos são serializados, nunca intercalados.
   Idempotência: repetir uma operação já aplicada devolve {dup:true} sem novo registro. */
function apply(S,type,p){p=p||{};const E=m=>({error:m}),DUP={dup:true};
 if(type=='reset'){const n=seed();Object.keys(S).forEach(k=>delete S[k]);Object.assign(S,n);return {}}
 if(type=='tamper'){if(!S.log[1])return E('Sem registro para adulterar.');S.log[1].detail+=' [ADULTERADO]';return {}}
 if(!PERM[type])return E('Ação desconhecida.');
 const papel=p.papel||PERM[type][0];if(!PERM[type].includes(papel))return E(`Papel "${papel}" não pode executar "${type}" (segregação de funções).`);
 const f=S.fams.find(y=>y.id==p.fam);if(!f)return E('Família inexistente.');
 if(p.rv!=null&&+p.rv!==f.rv)return E(`Conflito de versão: o caso mudou (rv ${f.rv}, esperado ${p.rv}). Recarregue e tente de novo.`);
 const x=f.bens.find(y=>y.id==p.id),k=f.jur,j=J[k],e=f.ev,ant=estado(f),st=['negado','concluido'];
 const lg=(action,detail,a,n,ator,pp)=>addLog(S,{caso:f.id,ator,papel:pp||papel,action,detail,ant:a,novo:n,regra:j.v});
 const caso=(action,detail,ator)=>{recalc(f);lg(action,detail,ant,estado(f),ator);return {}};
 const ator=clip(p.ator,80),ak=ator?pseu(ator):'';
 const done=r=>{if(!r.error&&!r.dup)f.rv++;return r};
 return done((()=>{switch(type){
 case 'saveB':{const v=p.v||{},d={nome:clip(v.nome,80),rel:clip(v.rel,40),part:Math.round(+v.part),doc:clip(v.doc,20),email:clip(v.email,80)};
  if(!d.nome||!d.rel||!(d.part>=1&&d.part<=100))return E('Preencha nome, parentesco e parte entre 1% e 100%.');if(e)return E('Há evento sucessório aberto: o cadastro está bloqueado (mudança após início da análise).');
  const dupl=ativos(f).some(y=>y.id!=p.id&&(nrm(y.nome)==nrm(d.nome)||(d.doc&&y.doc==d.doc)));if(dupl)return E('Beneficiário duplicado: mesmo nome ou documento já indicado nesta família.');
  if(p.id=='new'){const n=b('b'+Date.now().toString(36)+f.bens.length,d.nome,d.rel,d.part,d.doc,d.email,{ciente:false});f.bens.push(n);lg('INDICAÇÃO',`benef ${n.id} indicado (${d.part}%)`,'-','pendente','titular');return {}}
  if(!x)return E('Beneficiário inexistente.');if(x.st=='revogado')return E('Indicação revogada: crie uma nova indicação.');
  const ch=Object.keys(d).filter(c=>String(x[c])!=String(d[c]));
  if(ch.length){const a=x.st,t=ch.map(c=>c=='part'?`parte: ${x.part} → ${d.part}`:`campo ${c} alterado`).join('; ');Object.assign(x,d,{st:'pendente',mot:''});x.ver.push({v:x.ver.length+1,at:now(),txt:t});lg('ALTERAÇÃO',`benef ${x.id} · ${t}`,a,'pendente','titular')}return {}}
 case 'revogar':{if(e)return E('Evento aberto: revogação bloqueada (mudança após início da análise).');if(!x)return E('Beneficiário inexistente.');if(x.st=='revogado')return DUP;
  const d=f.bens.find(y=>y.id==p.dest);if(!d||d.id==x.id||d.st=='revogado')return E('Escolha outro beneficiário ativo para receber a parte revogada.');
  const old=+x.part,a=x.st;d.part=+d.part+old;d.st='pendente';d.mot='';d.ver.push({v:d.ver.length+1,at:now(),txt:`parte: ${d.part-old} → ${d.part} (revogação da indicação ${x.id})`});
  x.part=0;x.st='revogado';x.mot=`Indicação revogada pelo titular (versão ${x.ver.length+1}).`;x.ver.push({v:x.ver.length+1,at:now(),txt:`Indicação revogada pelo titular (${old}% → 0%); parte realocada para ${d.id}`});
  lg('REVOGAÇÃO',`benef ${x.id} revogado (${old}% → 0%); parte realocada para ${d.id}`,a,'revogado','titular');return {}}
 case 'verif':{if(!x||x.st=='revogado')return E('Beneficiário inexistente ou revogado.');if(!['pendente','rejeitado'].includes(x.st))return E('Beneficiário já verificado ou em revisão.');const r=[],de=docErr(k,x.doc),a=x.st;
  if(de)r.push(de);if(!/^\S+@\S+\.\S+$/.test(x.email))r.push('e-mail inválido');if(x.nome.split(/\s+/).length<2)r.push('nome incompleto');
  x.st=r.length?'revisão':'verificado';x.mot=r.length?'Automático: '+r.join('; ')+'. Encaminhado ao revisor humano.':'';lg('VERIFICAÇÃO',`benef ${x.id}: ${r.length?'enviado à revisão humana ('+r.length+' pendência(s))':'aprovado automaticamente'}`,a,x.st,'sistema','sistema');return {}}
 case 'rev':{if(!x||x.st!='revisão')return E('Não há revisão pendente.');x.st=p.ok?'verificado':'rejeitado';x.mot=p.ok?'Aprovado por revisor humano (demo).':'Rejeitado por revisor humano (demo). Corrija os dados e verifique de novo.';lg('REVISÃO HUMANA',`benef ${x.id}: ${x.st}`,'revisão',x.st,'revisor');return {}}
 case 'ciente':{if(!x||x.st=='revogado')return E('Beneficiário inexistente ou revogado.');if(x.ciente)return DUP;x.ciente=true;lg('CIÊNCIA',`benef ${x.id} tomou ciência da indicação`,'não ciente','ciente','benef:'+x.id);return {}}
 case 'comunicar':{if(e)return E('Evento já comunicado.');const d=clip(p.date,10),by=clip(p.by,80);if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||isNaN(Date.parse(d)))return E('Data do óbito inválida.');if(Date.parse(d)>Date.now())return E('A data do óbito não pode estar no futuro.');if(!by)return E('Informe quem comunica.');if(!comp(f))return E('As partes dos beneficiários ativos precisam somar 100%.');
  f.ev={date:d,by,byK:pseu(by),at:now(),docs:{},exit:{},req:{},conf:[],dias:0,cont:null,anal:null,hist:[],st:'comunicado'};lg('EVENTO SUCESSÓRIO',`óbito comunicado em ${d} (solicitante ${f.ev.byK})`,'sem_evento','comunicado',f.ev.byK);return {}}
 case 'chk':{if(!e||!x||x.st=='revogado')return E('Evento ou beneficiário inexistente.');if(e.exit[x.id])return E('Saída já executada.');if(st.includes(e.st))return E('Caso encerrado.');const d=String(p.doc);if(!j.docs.includes(d))return E('Documento não exigido.');e.docs[x.id+'|'+d]=!!p.on;return caso('CONFERÊNCIA',`benef ${x.id}: documento ${j.docs.indexOf(d)+1}/${j.docs.length} ${p.on?'recebido':'removido'}`,'conferente')}
 case 'confirmar':{if(!e)return E('Nenhum evento comunicado.');if(st.includes(e.st))return E('Caso encerrado.');if(e.st=='contestado')return E('Há contestação aberta: decida antes de confirmar.');if(!ak)return E('Informe quem confirma.');
  if(ak==e.byK)return E('Segregação de funções: quem comunicou o evento não pode confirmá-lo.');if(e.conf.some(c=>c.k==ak))return E('Esta pessoa já confirmou: a mesma pessoa não conta como duas testemunhas distintas.');if(e.conf.length>=10)return E('Limite de confirmações atingido.');
  e.conf.push({k:ak,at:now()});return caso('CONFIRMAÇÃO',`confirmação ${e.conf.length}/${j.conf} de ${ak}`,ak)}
 case 'avancar':{if(!e)return E('Nenhum evento comunicado.');if(st.includes(e.st))return E('Caso encerrado.');const n=Math.floor(+p.dias||1);if(!(n>=1&&n<=30))return E('Informe de 1 a 30 dias simulados.');if(e.dias>=j.prazo)return DUP;e.dias=Math.min(j.prazo,e.dias+n);return caso('PRAZO',`relógio simulado: ${e.dias}/${j.prazo} dias`,'sistema')}
 case 'contestar':{if(!e)return E('Nenhum evento comunicado.');if(st.includes(e.st))return E('Caso encerrado: contestação fora de cabimento.');if(!ak)return E('Informe quem contesta.');if(e.cont)return e.cont.k==ak?DUP:E('Já existe uma contestação aberta neste caso.');
  if(e.dias>=j.prazo)return E(`Prazo de contestação encerrado (item 3 da Regra ${k}).`);const m=clip(p.motivo,200);if(!m)return E('Informe o motivo da contestação.');
  e.cont={k:ak,motivo:m,at:now()};e.st='contestado';return lg('CONTESTAÇÃO',`contestação aberta por ${ak}; execução suspensa`,ant,'contestado',ak)}
 case 'analisar':{if(!e)return E('Nenhum evento comunicado.');if(!j.analista)return E(`A ${j.nome} não exige revisão de analista.`);if(st.includes(e.st)||e.st=='contestado')return E('Caso não está em conferência.');if(Object.keys(e.exit).length)return E('Já há saída executada.');
  if(!ak)return E('Informe o analista.');if(ak==e.byK||e.conf.some(c=>c.k==ak))return E('Segregação de funções: o analista deve ser independente de quem comunicou e de quem confirmou.');
  const ok=!!p.ok;if(e.anal&&e.anal.k==ak&&e.anal.ok==ok)return DUP;e.anal={k:ak,ok,at:now()};return caso('REVISÃO DE ANALISTA',`revisão ${ok?'aprovada':'reprovada'} por ${ak}`,ak)}
 case 'decidir':{if(!e||e.st!='contestado')return E('Não há contestação aberta.');const ok=!!p.ok;e.hist.push({...e.cont,res:ok?'improcedente':'procedente'});e.cont=null;
  if(ok){e.st='conferencia';return caso('DECISÃO',`contestação improcedente: caso retomado`,'analista')}e.st='negado';return lg('DECISÃO','contestação procedente: caso negado',ant,'negado','analista')}
 case 'solicitar':{if(!e||!x||x.st=='revogado')return E('Evento ou beneficiário inexistente.');if(e.exit[x.id])return E('Saída já executada.');if(!['portabilidade','resgate'].includes(p.t))return E('Tipo de saída inválido.');if(st.includes(e.st))return E('Caso encerrado.');
  const pr=parecer(f,x);if(pr.bloqSol.length)return E('Bloqueado: '+pr.bloqSol.join('; ')+'.');if(e.req[x.id]&&e.req[x.id].t==p.t)return DUP;const a=e.req[x.id]?e.req[x.id].t:'sem_pedido';e.req[x.id]={t:p.t,at:now()};lg('SOLICITAÇÃO',`benef ${x.id} escolheu ${p.t}`,a,p.t,'benef:'+x.id);return {}}
 case 'executar':{if(!e||!x||x.st=='revogado')return E('Evento ou beneficiário inexistente.');if(e.exit[x.id])return DUP;if(!e.req[x.id])return E('Sem solicitação do beneficiário.');
  const pr=parecer(f,x);if(pr.bloq.length)return E('Bloqueado: '+pr.bloq.join('; ')+'.');const o=ator||'Operador de plantão',ok_=pseu(o);
  if(ok_==e.byK||e.conf.some(c=>c.k==ok_)||(e.anal&&e.anal.k==ok_))return E('Segregação de funções: quem executa não pode ser quem solicitou, confirmou ou revisou.');
  const t=e.req[x.id].t,g=gross(f,x),c=fee(k,t,g),fim=ativos(f).every(y=>y.id==x.id||e.exit[y.id]),r=lg('EXECUÇÃO',`benef ${x.id} · ${t} · bruto ${fmt(g)} · custo ${fmt(c)}`,ant,fim?'concluido':ant,ok_,'operador');
  e.exit[x.id]={t,g,pen:c,n:g-c,at:r.at,logN:r.i,logHash:r.hash,por:ok_};if(fim)e.st='concluido';return {}}}
 return E('Ação desconhecida.')})())}
/* Impressão digital das regras: servidor e navegador comparam para garantir que rodam o mesmo motor. */
const rulesHash=sha([docErr,parecer,compara,apply,gross,fee,fmt,autorizado,recalc].map(f=>f.toString()).join('\u0001')+JSON.stringify([J,PERM,COTA_C]));
return {J,I18N,ESTADOS,PERM,COTA_C,sha,half,gross,fee,compara,fmt,pct,docErr,seed,parecer,comp,ativos,estado,autorizado,apply,verifyChain,docTexts,nrm,pseu,setSalt,rulesHash}});
