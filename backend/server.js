/* Servidor Node: API + arquivos estáticos. Uma sessão isolada por visitante (cabeçalho x-sid).
   Cada pedido de mudança é aplicado de forma síncrona por Core.apply: pedidos simultâneos são serializados (uma decisão consistente, no máximo uma execução). */
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto'),Core=require("../core.js");
const {explain}=require('./http/assessment.js');
const anchors=require('./services/anchors.js');
const isVercel = process.env.VERCEL === '1';
const store = isVercel ? require('./services/vercel-sessions.js').createSessionStore(require('@vercel/blob')) : null;
const FILE=path.join(process.env.DATA_DIR||require("path").resolve(__dirname, ".."),'data.json'),SES=new Map(),hits=new Map();let secret=process.env.SECRET,dirty=false;
if(!store)try{const d=JSON.parse(fs.readFileSync(FILE,'utf8'));secret=secret||d.secret;for(const[k,v]of Object.entries(d.sessions||{}))if(v&&v.v===4)SES.set(k,v)}catch(e){}
secret=secret||crypto.randomBytes(32).toString('hex');Core.setSalt(secret);
const IDEM=new Map();/* Idempotency-Key: repetir o mesmo pedido (mesma sessão e chave) devolve a resposta original, sem reaplicar. */
if(!store)setInterval(()=>{if(!dirty)return;dirty=false;try{fs.writeFileSync(FILE,JSON.stringify({secret,sessions:Object.fromEntries(SES)}))}catch(e){}},5000).unref();
setInterval(()=>{const t=Date.now();for(const[k,v]of hits)if(t-v.t>6e4)hits.delete(k)},6e4).unref();
const SID=/^[A-Za-z0-9-]{8,64}$/,sess=id=>{let s=SES.get(id);if(!s){if(SES.size>=500)SES.delete(SES.keys().next().value);s=Core.seed();SES.set(id,s)}return s};
const sign=o=>crypto.createHmac('sha256',secret).update(JSON.stringify(o)).digest('hex');
const sessionPath = sid => `sessions/${sign(sid)}.json`;
const readSession = async (sid, seedOnMiss = false) => store
  ? (await store.read(sessionPath(sid)))?.state || (seedOnMiss ? Core.seed() : undefined)
  : seedOnMiss ? sess(sid) : SES.get(sid);

function storedAction(sid, input, key) {
  const hash = key && sign([input.type, input.p || null]);
  return store.update(sessionPath(sid), (state, history) => {
    const previous = key && history.find(item => item.key === key);
    if (previous) {
      return previous.hash === hash
        ? { status: previous.status, response: { ...previous.response, replay: true } }
        : { status: 422, response: { error: 'Idempotency-Key reutilizada com outro pedido.' } };
    }
    const result = Core.apply(state, input.type, input.p);
    const status = result.error ? 422 : 200;
    const response = result.error ? { error: result.error } : { state, dup: !!result.dup };
    if (key) {
      if (history.length === 32) history.shift();
      history.push({ key, hash, status, response });
    }
    return { status, response, write: !!key || (!result.error && !result.dup) };
  });
}

/* Recibo: valores em centavos inteiros (ver fórmula de penalidade e arredondamento em core.js). Sem dados pessoais além do identificador do beneficiário. */
function receipt(S,fam,ben){const f=S.fams.find(x=>x.id==fam),x=f&&f.bens.find(y=>y.id==ben),e=f&&f.ev&&f.ev.exit[ben];if(!e)return null;
 const j=Core.J[f.jur],payload={fundo:'Fundo Fictício Glina Global',caso:f.id,jurisdicao:j.nome,regra:j.v,beneficiario:x.id,saida:e.t,brutoCentavos:e.g,penalidadeCentavos:e.pen,liquidoCentavos:e.n,em:e.at,registroN:e.logN,registroHash:e.logHash};return {payload,algoritmo:'HMAC-SHA256',assinatura:sign(payload)}}
const body=req=>new Promise(r=>{let b='';req.on('data',c=>{b+=c;if(b.length>1e5){b='';req.destroy()}});req.on('end',()=>{try{r(JSON.parse(b||'{}'))}catch(e){r(null)}})});
const TYPES=[...Object.keys(Core.PERM),'tamper','reset'],MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png'},PAGES={'/':'index.html','/index.html':'index.html','/core.js':'core.js'};
/* Imagens da Lina (mascote da Glina): lista fechada, sem navegação de diretórios. */
const LINA=['ola','explicando','comparando','alerta','comemorando','rosto'];/* as 6 poses, incluindo o rosto do hero */
for(const n of LINA)PAGES['/assets/lina/lina-'+n+'.png']='assets/lina/lina-'+n+'.png';
async function handleRequest(req,res){const u=new URL(req.url,'http://x'),ip=String(req.headers['x-forwarded-for']||'').split(',').pop().trim()||req.socket.remoteAddress,sid=req.headers['x-sid'];
 const send=(c,o)=>{res.writeHead(c,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','access-control-allow-origin':'*','access-control-allow-headers':'content-type,x-sid,idempotency-key,x-demo-code','x-content-type-options':'nosniff'});res.end(JSON.stringify(o))};
 if(req.method=='OPTIONS')return send(204,{});
 if(u.pathname.startsWith('/api/')){const h=hits.get(ip)||{n:0,t:Date.now()};if(Date.now()-h.t>6e4){h.n=0;h.t=Date.now()}if(++h.n>200)return send(429,{error:'Muitas requisições. Aguarde um minuto.'});hits.set(ip,h);
  try {
  if(store&&(!process.env.SECRET||!(process.env.BLOB_READ_WRITE_TOKEN||process.env.BLOB_STORE_ID)))return send(503,{error:'Armazenamento de sessões indisponível.'});
  if(u.pathname=='/api/health'&&!SID.test(sid||''))return send(200,{ok:true,sessoes:SES.size,regras:Core.rulesHash});
  if(!SID.test(sid||''))return send(400,{error:'Sessão inválida (cabeçalho x-sid).'});
  if(u.pathname=='/api/assessment/explain'&&req.method=='POST')return await explain(req,send,sid,()=>readSession(sid));
  if(u.pathname=='/api/audit/anchors'&&req.method=='POST'){
   const code=process.env.DEMO_INTEGRATION_CODE?.trim(),provided=req.headers['x-demo-code'];
   if(!code)return send(503,{error:'blockchain_unavailable'});
   if(typeof provided!=='string'||provided.length>256||!crypto.timingSafeEqual(Buffer.from(sign(provided)),Buffer.from(sign(code))))return send(403,{error:'access_denied'});
   const input=await body(req),id=/^[A-Za-z0-9-]{1,64}$/;
   if(!input||Object.keys(input).length!==2||typeof input.familyId!=='string'||!id.test(input.familyId)||typeof input.beneficiaryId!=='string'||!id.test(input.beneficiaryId))return send(400,{error:'invalid_input'});
   try{return send(200,await anchors.anchorExecution(await readSession(sid),input.familyId,input.beneficiaryId))}
   catch(error){if(error instanceof anchors.AnchorError)return send(error.status,{error:error.message});return send(502,{error:'blockchain_unavailable'})}
  }
  if(store&&u.pathname=='/api/action'&&req.method=='POST'){
   const b=await body(req);if(!b||!TYPES.includes(b.type))return send(422,{error:'Ação inválida.'});
   const key=String(req.headers['idempotency-key']||'');
   const {status,response}=await storedAction(sid,b,/^[\w-]{8,64}$/.test(key)?key:'');
   return send(status,response);
  }
  const S=await readSession(sid,true);
  if(u.pathname=='/api/health')return send(200,{ok:true,sessoes:SES.size,regras:Core.rulesHash,cadeia:Core.verifyChain(S.log)});
  if(u.pathname=='/api/state'&&req.method=='GET')return send(200,{state:S});
  if(u.pathname=='/api/audit/verify')return send(200,Core.verifyChain(S.log));
  const m=u.pathname.match(/^\/api\/receipt\/([\w-]+)\/([\w-]+)$/);if(m){const r=receipt(S,m[1],m[2]);return r?send(200,r):send(404,{error:'Saída ainda não concluída para este beneficiário.'})}
  if(u.pathname=='/api/receipt/verify'&&req.method=='POST'){const b=await body(req);if(!b||!b.payload||typeof b.payload!='object'||typeof b.assinatura!='string')return send(422,{ok:false,error:'Recibo malformado.'});const a=Buffer.from(sign(b.payload)),c=Buffer.from(b.assinatura);
   return send(200,{ok:a.length==c.length&&crypto.timingSafeEqual(a,c),naTrilha:S.log.some(l=>l.hash==b.payload.registroHash&&l.i==b.payload.registroN)})}
  if(u.pathname=='/api/action'&&req.method=='POST'){const b=await body(req);if(!b||!TYPES.includes(b.type))return send(422,{error:'Ação inválida.'});
   const ik=String(req.headers['idempotency-key']||''),kk=/^[\w-]{8,64}$/.test(ik)?sid+'|'+ik:'';
   if(kk&&IDEM.has(kk)){const c=IDEM.get(kk);if(c.h!=sign([b.type,b.p||null]))return send(422,{error:'Idempotency-Key reutilizada com outro pedido.'});return send(c.s,{...c.o,replay:true})}
   const r=Core.apply(S,b.type,b.p),s=r.error?422:200,o=r.error?{error:r.error}:{state:S,dup:!!r.dup};if(!r.error)dirty=true;
   if(kk){if(IDEM.size>=2000)IDEM.delete(IDEM.keys().next().value);IDEM.set(kk,{s,o:r.error?o:{dup:!!r.dup,state:JSON.parse(JSON.stringify(S))},h:sign([b.type,b.p||null])})}
   return send(s,o)}
  return send(404,{error:'Rota inexistente.'});
  } catch (error) {
   if(!res.headersSent)return send(503,{error:'Serviço temporariamente indisponível.'});
   res.destroy();
  }
 }
 const f=PAGES[u.pathname];if(!f){res.writeHead(404);return res.end('Não encontrado')}
 let data;try{data=fs.readFileSync(path.join(require("path").resolve(__dirname, ".."),f))}catch(e){res.writeHead(500);return res.end('Arquivo indisponível')}
 res.writeHead(200,{'content-type':MIME[path.extname(f)],'x-content-type-options':'nosniff','cache-control':f.endsWith('.png')?'public, max-age=86400':'no-cache','content-security-policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; connect-src *"});res.end(data)
}
const app=http.createServer(handleRequest);
if(require.main===module){const PORT=process.env.PORT||3000;app.listen(PORT,()=>console.log('Cartório Digital em http://localhost:'+PORT))}
module.exports={app,receipt,handleRequest};
