/* Servidor Node sem dependências: API + arquivos estáticos. Uma sessão isolada por visitante (cabeçalho x-sid).
   Cada pedido de mudança é aplicado de forma síncrona por Core.apply: pedidos simultâneos são serializados (uma decisão consistente, no máximo uma execução). */
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto'),Core=require("../core.js");
const FILE=path.join(process.env.DATA_DIR||require("path").resolve(__dirname, ".."),'data.json'),SES=new Map(),hits=new Map();let secret=process.env.SECRET,dirty=false;
try{const d=JSON.parse(fs.readFileSync(FILE,'utf8'));secret=secret||d.secret;for(const[k,v]of Object.entries(d.sessions||{}))if(v&&v.v===3)SES.set(k,v)}catch(e){}
secret=secret||crypto.randomBytes(32).toString('hex');
setInterval(()=>{if(!dirty)return;dirty=false;try{fs.writeFileSync(FILE,JSON.stringify({secret,sessions:Object.fromEntries(SES)}))}catch(e){}},5000).unref();
setInterval(()=>{const t=Date.now();for(const[k,v]of hits)if(t-v.t>6e4)hits.delete(k)},6e4).unref();
const SID=/^[A-Za-z0-9-]{8,64}$/,sess=id=>{let s=SES.get(id);if(!s){if(SES.size>=500)SES.delete(SES.keys().next().value);s=Core.seed();SES.set(id,s)}return s};
const sign=o=>crypto.createHmac('sha256',secret).update(JSON.stringify(o)).digest('hex');
/* Recibo: valores em centavos inteiros (ver fórmula de penalidade e arredondamento em core.js). Sem dados pessoais além do identificador do beneficiário. */
function receipt(S,fam,ben){const f=S.fams.find(x=>x.id==fam),x=f&&f.bens.find(y=>y.id==ben),e=f&&f.ev&&f.ev.exit[ben];if(!e)return null;
 const j=Core.J[f.jur],payload={fundo:'Fundo Fictício Glina Global',caso:f.id,jurisdicao:j.nome,regra:j.v,beneficiario:x.id,saida:e.t,brutoCentavos:e.g,penalidadeCentavos:e.pen,liquidoCentavos:e.n,em:e.at,registroN:e.logN,registroHash:e.logHash};return {payload,algoritmo:'HMAC-SHA256',assinatura:sign(payload)}}
const {body}=require('./http/body.js');
const TYPES=[...Object.keys(Core.PERM),'tamper','reset'];
const {createStaticCatalog}=require('./config/static.js');
const {MIME,PAGES}=createStaticCatalog();
const {serveStatic}=require('./http/static.js');
const root=path.resolve(__dirname, "..");
const app=http.createServer(async(req,res)=>{const u=new URL(req.url,'http://x'),ip=String(req.headers['x-forwarded-for']||'').split(',').pop().trim()||req.socket.remoteAddress,sid=req.headers['x-sid'];
 const send=(c,o)=>{res.writeHead(c,{'content-type':'application/json; charset=utf-8','access-control-allow-origin':'*','access-control-allow-headers':'content-type,x-sid','x-content-type-options':'nosniff'});res.end(JSON.stringify(o))};
 if(req.method=='OPTIONS')return send(204,{});
 if(u.pathname.startsWith('/api/')){const h=hits.get(ip)||{n:0,t:Date.now()};if(Date.now()-h.t>6e4){h.n=0;h.t=Date.now()}if(++h.n>200)return send(429,{error:'Muitas requisições. Aguarde um minuto.'});hits.set(ip,h);
  if(u.pathname=='/api/health'&&!SID.test(sid||''))return send(200,{ok:true,sessoes:SES.size,regras:Core.rulesHash});
  if(!SID.test(sid||''))return send(400,{error:'Sessão inválida (cabeçalho x-sid).'});const S=sess(sid);
  if(u.pathname=='/api/health')return send(200,{ok:true,sessoes:SES.size,regras:Core.rulesHash,cadeia:Core.verifyChain(S.log)});
  if(u.pathname=='/api/state'&&req.method=='GET')return send(200,{state:S});
  if(u.pathname=='/api/audit/verify')return send(200,Core.verifyChain(S.log));
  const m=u.pathname.match(/^\/api\/receipt\/([\w-]+)\/([\w-]+)$/);if(m){const r=receipt(S,m[1],m[2]);return r?send(200,r):send(404,{error:'Saída ainda não concluída para este beneficiário.'})}
  if(u.pathname=='/api/receipt/verify'&&req.method=='POST'){const b=await body(req);if(!b||!b.payload||typeof b.payload!='object'||typeof b.assinatura!='string')return send(422,{ok:false,error:'Recibo malformado.'});const a=Buffer.from(sign(b.payload)),c=Buffer.from(b.assinatura);
   return send(200,{ok:a.length==c.length&&crypto.timingSafeEqual(a,c),naTrilha:S.log.some(l=>l.hash==b.payload.registroHash&&l.i==b.payload.registroN)})}
  if(u.pathname=='/api/action'&&req.method=='POST'){const b=await body(req);if(!b||!TYPES.includes(b.type))return send(422,{error:'Ação inválida.'});const r=Core.apply(S,b.type,b.p);if(r.error)return send(422,{error:r.error});dirty=true;return send(200,{state:S,dup:!!r.dup})}
  return send(404,{error:'Rota inexistente.'})}
 return serveStatic(u,res,root,MIME,PAGES);
});
if(require.main===module){const PORT=process.env.PORT||3000;app.listen(PORT,()=>console.log('Cartório Digital em http://localhost:'+PORT))}
module.exports={app,receipt};
