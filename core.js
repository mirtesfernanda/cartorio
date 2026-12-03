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

/* ===== Dinheiro em centavos inteiros =====
   Toda quantia é um inteiro de centavos (US$ 10,00 = 1000). Alíquotas em pontos-base (bps; 800 = 8%).
   REGRA DE ARREDONDAMENTO: meio para cima (half-up) sobre valores não negativos, aplicado UMA única vez
   por operação: retenção = round(bruto × bps / 10000); conversão BRL = round(centavos USD × 5400 / 1000).
   O líquido é bruto − retenção (sem novo arredondamento), logo bruto = retenção + líquido sempre fecha. */
const COTA_C=1000,FX_MILL=5400,BPS_DEN=10000,MULTI_BPS=200;
const half=(num,den)=>Math.floor((num*2+den)/(den*2));
const gross=(f,x)=>f.cotas*x.part*(COTA_C/100);
const taxC=(g,bps)=>half(g*bps,BPS_DEN),fx=c=>half(c*FX_MILL,1000);
const pct=bps=>(+(bps/100).toFixed(2))+'%';
function fmt(c,cur,lang){const en=lang=='en',a=Math.abs(c),i=String(Math.floor(a/100)).replace(/\B(?=(\d{3})+(?!\d))/g,en?',':'.');return (cur=='BRL'?'R$ ':'US$ ')+(c<0?'-':'')+i+(en?'.':',')+String(a%100).padStart(2,'0')}

/* ===== Validação de identidade (somente formato e dígitos; dados de teste fictícios) ===== */
function cpfErr(s){s=String(s||'').trim();if(!/^(\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})$/.test(s))return 'CPF em formato inválido';
 const n=s.replace(/\D/g,'');if(/^(\d)\1{10}$/.test(n))return 'CPF com todos os dígitos iguais';
 const dv=len=>{let t=0;for(let i=0;i<len;i++)t+=+n[i]*(len+1-i);const r=(t*10)%11;return r==10?0:r};
 return dv(9)==+n[9]&&dv(10)==+n[10]?'':'CPF com dígitos verificadores inválidos'}
function ssnErr(s){const m=/^(\d{3})-?(\d{2})-?(\d{4})$/.exec(String(s||'').trim());if(!m)return 'SSN em formato inválido';
 const a=+m[1];if(a==0)return 'SSN com área 000';if(a==666)return 'SSN com área 666';if(a>=900)return 'SSN com área 900-999';if(+m[2]==0)return 'SSN com grupo 00';if(+m[3]==0)return 'SSN com série 0000';return ''}
const docErr=(pais,doc)=>pais=='BR'?cpfErr(doc):ssnErr(doc);

const J={
 BR:{nome:'Brasil',docLbl:'CPF',bps:400,regra:'Sucessão pelos herdeiros necessários; exige inventário ou escritura antes de qualquer saída. Tributo fictício de transmissão: 4%.',docs:['Certidão de óbito','Escritura ou alvará de inventário','Comprovante de parentesco']},
 US:{nome:'Estados Unidos',docLbl:'SSN',bps:800,regra:'Sucessão por probate; exige letters testamentary. Retenção fictícia sobre resgate: 8%.',docs:['Death certificate','Letters testamentary (probate)','Formulário W-8/W-9 do beneficiário']}};
const I18N={
 BR:{lang:'pt-BR',h:'Aviso ao beneficiário',intro:(f,x)=>`${x.nome}, você foi indicado(a) como beneficiário(a) de ${f.titular} no Fundo Glina Global. Este aviso segue as regras do Brasil.`,none:'Nenhum evento sucessório foi comunicado até agora. Você será avisado quando houver.',docs:'Documentos necessários',recv:'recebidos',pend:'Pendências',pick:'Escolha como receber sua parte',ok:'Você está apto(a). Escolha uma opção.',done:'Sua escolha foi registrada',val:'Sua parte (bruto)',net:'Líquido no resgate',ex:{portabilidade:'Portabilidade',resgate:'Resgate'},exd:{portabilidade:'Transfere as cotas para uma carteira aprovada, sem retenção.',resgate:'Converte as cotas em dinheiro, com retenção de'},rec:'Baixar recibo assinado',sim:'Simulação: nesta demo o acesso do beneficiário não exige login.'},
 US:{lang:'en-US',h:'Beneficiary notice',intro:(f,x)=>`${x.nome}, you were named a beneficiary of ${f.titular} in the Glina Global Fund. This notice follows United States rules.`,none:'No succession event has been reported yet. You will be notified when there is one.',docs:'Required documents',recv:'received',pend:'Pending items',pick:'Choose how to receive your share',ok:'You are eligible. Please choose an option.',done:'Your choice has been recorded',val:'Your share (gross)',net:'Net if redeemed',ex:{portabilidade:'Portability',resgate:'Redemption'},exd:{portabilidade:'Moves the shares to an approved wallet, with no withholding.',resgate:'Converts the shares to cash, subject to withholding of'},rec:'Download signed receipt',sim:'Simulation: beneficiary access requires no login in this demo.'}};
const now=()=>new Date().toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'});
const clip=(s,n)=>String(s==null?'':s).trim().slice(0,n);
function addLog(S,action,detail){const p=S.log[S.log.length-1],e={i:S.log.length+1,at:now(),action,detail,prev:p?p.hash:PAD};e.hash=sha(JSON.stringify([e.i,e.at,e.action,e.detail,e.prev]));S.log.push(e);return e}
function verifyChain(log){let p=PAD;for(const e of log){if(e.prev!=p||sha(JSON.stringify([e.i,e.at,e.action,e.detail,e.prev]))!=e.hash)return {ok:false,broken:e.i,count:log.length};p=e.hash}return {ok:true,count:log.length}}
const b=(id,nome,rel,part,pais,doc,email)=>({id,nome,rel,part,pais,doc,email,st:'pendente',mot:'',ver:[{v:1,at:now(),txt:'Cadastro inicial'}]});
function seed(){const S={v:2,fams:[
 {id:'almeida',nome:'Família Almeida',pais:'BR',titular:'Carlos Almeida',cotas:1000,ev:null,bens:[b('b1','Marina Almeida','Filha',50,'BR','284.917.356-82','marina@exemplo.com'),b('b2','Pedro Almeida','Filho',50,'US','512-48-3921','pedro@exemplo.com')]},
 {id:'whitfield',nome:'Família Whitfield',pais:'US',titular:'Eleanor Whitfield',cotas:2500,ev:null,bens:[b('b3','James Whitfield','Filho',60,'US','666-12-3456','james@example.com'),b('b4','Sofia Whitfield Reis','Neta',40,'BR','731.052.489-60','sofia@exemplo.com')]}],log:[]};
addLog(S,'ABERTURA','Livro de registros criado (dados fictícios). Operador: 0xB9c084Fd97B1d39B38daA92aC16c41a5D2d7B715');addLog(S,'CADASTRO','Família Almeida: 2 beneficiários (BR, US)');addLog(S,'CADASTRO','Família Whitfield: 2 beneficiários (US, BR)');return S}
const comp=f=>f.bens.reduce((s,x)=>s+ +x.part,0)==100;
/* Parecer: jurisdições, documentos, alíquota passo a passo (calc), justificativa (just) e pendências (bloq). */
function parecer(f,x){const D=(f.ev&&f.ev.docs)||{},js=[...new Set([f.pais,x.pais])],multi=js.length>1,just=js.map(k=>`<b>${J[k].nome}</b>: ${J[k].regra}`),docs=[...new Set(js.flatMap(k=>J[k].docs))],max=Math.max(...js.map(k=>J[k].bps)),calc=[];let bps=max;
 if(!multi)calc.push(`Alíquota única: ${J[js[0]].nome} ${pct(max)}.`);
 else{calc.push(`Alíquota de cada país: ${js.map(k=>`${J[k].nome} ${pct(J[k].bps)}`).join(' · ')}.`);calc.push(`Maior entre ${js.map(k=>pct(J[k].bps)).join(' e ')} = ${pct(max)}, para evitar bitributação.`);
  bps=max+MULTI_BPS;calc.push(`Conformidade cambial (multi-jurisdição): + ${MULTI_BPS/100} p.p.`);calc.push(`Alíquota final = ${pct(max)} + ${MULTI_BPS/100} p.p. = ${pct(bps)}.`);
  docs.push('Declaração de conformidade cambial');just.push('<b>Multi-jurisdição</b>: vale a união dos documentos exigidos pelos dois países.')}
 calc.push(`Resgate: retenção = bruto × ${pct(bps)}, arredondada uma única vez ao centavo (meio para cima). Portabilidade: sem retenção.`);
 const bloq=[];if(x.st!='verificado')bloq.push(`beneficiário não verificado (${x.st})`);const falta=docs.filter(d=>!D[x.id+'|'+d]);if(falta.length)bloq.push('faltam documentos: '+falta.join(', '));
 return {js,multi,just,docs,bps,calc,bloq}}
/* Única porta de entrada para mudanças de estado. Valida tudo antes de alterar. */
function apply(S,type,p){p=p||{};const E=m=>({error:m}),f=S.fams.find(x=>x.id==p.fam);
 if(type=='reset'){const n=seed();Object.keys(S).forEach(k=>delete S[k]);Object.assign(S,n);return {}}
 if(type=='tamper'){if(!S.log[1])return E('Sem registro para adulterar.');S.log[1].detail+=' [ADULTERADO]';return {}}
 if(!f)return E('Família inexistente.');const x=f.bens.find(y=>y.id==p.id);
 switch(type){
 case 'saveB':{const v=p.v||{},d={nome:clip(v.nome,80),rel:clip(v.rel,40),part:Math.round(+v.part),pais:v.pais,doc:clip(v.doc,20),email:clip(v.email,80)};
  if(!d.nome||!d.rel||!(d.part>=1&&d.part<=100))return E('Preencha nome, parentesco e parte entre 1% e 100%.');if(!J[d.pais])return E('País não suportado.');if(f.ev)return E('Há evento sucessório aberto: o cadastro está bloqueado.');
  if(p.id=='new'){f.bens.push({id:'b'+Date.now().toString(36)+f.bens.length,...d,st:'pendente',mot:'',ver:[{v:1,at:now(),txt:'Cadastro inicial'}]});addLog(S,'CADASTRO',`${f.nome}: ${d.nome} (${d.part}%)`);return {}}
  if(!x)return E('Beneficiário inexistente.');const ch=Object.keys(d).filter(k=>String(x[k])!=String(d[k])).map(k=>`${k}: ${x[k]} → ${d[k]}`);
  if(ch.length){Object.assign(x,d,{st:'pendente',mot:''});x.ver.push({v:x.ver.length+1,at:now(),txt:ch.join('; ')});addLog(S,'ALTERAÇÃO',`${f.nome}: ${x.nome} · ${ch.join('; ')}`)}return {}}
 case 'verif':{if(!x)return E('Beneficiário inexistente.');if(!['pendente','rejeitado'].includes(x.st))return E('Beneficiário já verificado ou em revisão.');const r=[],de=docErr(x.pais,x.doc);
  if(de)r.push(de);if(!/^\S+@\S+\.\S+$/.test(x.email))r.push('e-mail inválido');if(x.nome.split(/\s+/).length<2)r.push('nome incompleto');
  x.st=r.length?'revisão':'verificado';x.mot=r.length?'Automático: '+r.join('; ')+'. Encaminhado ao revisor humano.':'';addLog(S,'VERIFICAÇÃO',`${x.nome}: ${r.length?'enviado à revisão humana ('+r.join('; ')+')':'aprovado automaticamente'}`);return {}}
 case 'rev':{if(!x||x.st!='revisão')return E('Não há revisão pendente.');x.st=p.ok?'verificado':'rejeitado';x.mot=p.ok?'Aprovado por revisor humano (demo).':'Rejeitado por revisor humano (demo). Corrija os dados e verifique de novo.';addLog(S,'REVISÃO HUMANA',`${x.nome}: ${x.st}`);return {}}
 case 'comunicar':{if(f.ev)return E('Evento já comunicado.');const d=clip(p.date,10),by=clip(p.by,80);if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||isNaN(Date.parse(d)))return E('Data do óbito inválida.');if(Date.parse(d)>Date.now())return E('A data do óbito não pode estar no futuro.');if(!by)return E('Informe quem comunica.');if(!comp(f))return E('As partes dos beneficiários precisam somar 100%.');
  f.ev={date:d,by,docs:{},exit:{}};addLog(S,'EVENTO SUCESSÓRIO',`${f.nome}: óbito de ${f.titular} em ${d}, comunicado por ${by}`);return {}}
 case 'chk':{if(!f.ev||!x)return E('Evento ou beneficiário inexistente.');if(f.ev.exit[x.id])return E('Saída já concluída.');const d=String(p.doc);if(!parecer(f,x).docs.includes(d))return E('Documento não exigido.');f.ev.docs[x.id+'|'+d]=!!p.on;addLog(S,'DOCUMENTO',`${x.nome}: ${d} ${p.on?'recebido':'removido'}`);return {}}
 case 'saida':{if(!f.ev||!x)return E('Evento ou beneficiário inexistente.');if(f.ev.exit[x.id])return E('Saída já concluída.');if(!['portabilidade','resgate'].includes(p.t))return E('Tipo de saída inválido.');const pr=parecer(f,x);if(pr.bloq.length)return E('Bloqueado: '+pr.bloq.join('; ')+'.');
  const g=gross(f,x),tx=p.t=='resgate'?taxC(g,pr.bps):0,e=addLog(S,'SAÍDA',`${f.nome}: ${x.nome} · ${p.t} · bruto ${fmt(g,'USD')} · retenção ${fmt(tx,'USD')}`);f.ev.exit[x.id]={t:p.t,g,tx,n:g-tx,at:e.at,logN:e.i,logHash:e.hash};return {}}}
 return E('Ação desconhecida.')}
/* Impressão digital das regras: servidor e navegador comparam para garantir que rodam o mesmo motor. */
const rulesHash=sha([cpfErr,ssnErr,parecer,apply,gross,taxC,fx,fmt].map(f=>f.toString()).join('\u0001')+JSON.stringify([J,COTA_C,FX_MILL,MULTI_BPS]));
return {J,I18N,COTA_C,FX_MILL,MULTI_BPS,sha,half,gross,taxC,fx,fmt,pct,cpfErr,ssnErr,docErr,seed,parecer,comp,apply,verifyChain,rulesHash}});
