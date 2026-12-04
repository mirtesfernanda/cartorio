
function vPor(){const f=F(),j=J[f.jur],L=I18N[f.jur],en=f.jur=='B'?'en':'',A=ativos(f);if(!A.some(y=>y.id==U.pb))U.pb=A[0].id;const x=A.find(y=>y.id==U.pb),E=f.ev,pt=!en;
const tb=`<div class="tb" role="group" aria-label="Beneficiário"><div class="fg"><span>Beneficiário</span>${A.map(y=>`<button class="fl ${y.id==U.pb?'on':''}" aria-pressed="${y.id==U.pb}" onclick="U.pb='${y.id}';R()">${esc(y.nome)}</button>`).join('')}</div></div>`;
const head=`<div class="ph">${av(x,f.jur)}<div><h3>${L.h}</h3><p class="m">${esc(x.nome)} · ${j.nome}</p></div></div><p>${esc(L.intro(f,x))}</p>`;
const p=E?parecer(f,x):null,ex=E&&E.exit[x.id],rq=E&&E.req[x.id],d3=!!E&&j.docs.every(d=>E.docs[x.id+'|'+d]),dn=[x.ciente,x.ciente,d3,!!(ex||rq)],cur=dn.indexOf(false);
const jr=`<ol class="st" aria-label="${L.jt}">${L.steps.map((s,i)=>`<li class="${dn[i]?'d':i==cur?'c':''}">${s}</li>`).join('')}</ol>`;
const un=x.ciente?'':`<div class="res ap rs">${lina('explicando')}<div><b>${L.unaware}</b><div class="acts"><button onclick="ciente('${x.id}')">${L.aware}</button></div></div></div>`;
const inv=`<div class="kp"><div><small>${pt?'Investimento':'Investment'}</small><b>${pt?'Fundo Glina Global':'Glina Global Fund'}</b><small>${pt?'fictício':'fictional'}</small></div><div><small>${pt?'Sua indicação':'Your nomination'}</small><b>${x.part}%</b><small>${pt?'das cotas de':'of the shares of'} ${esc(f.titular)}</small></div><div><small>${L.val}</small><b>${gl(Core.gross(f,x),en)}</b></div></div>`;
if(!E)return tb+`<article class="pn" lang="${L.lang}">${head}${jr}${un}${inv}<p class="m">${L.none}</p><p class="m">${L.sim}</p></article>`;
const rc=j.docs.filter(d=>E.docs[x.id+'|'+d]).length,docs=`<div class="dk"><h4>${L.docs}<small>${rc}/${j.docs.length} ${L.recv}</small></h4><div class="dl">${j.docs.map(d=>`<label><input type="checkbox" disabled ${E.docs[x.id+'|'+d]?'checked':''}>${d}</label>`).join('')}</div></div>`;
let out;
if(ex)out=`<div class="res okr rs">${lina('comemorando')}<div><b class="ok">${L.done}: ${L.ex[ex.t]}</b> · ${esc(fdt(ex.at))}<br>${gl(ex.g,en)} → ${gl(ex.n,en)}${MODE=='servidor'?`<div><button class="sec" onclick="recibo('${x.id}')">${L.rec}</button></div>`:''}</div></div>`;
else if(p.bloqSol.length)out=`<div class="res bq rs">${lina('alerta')}<div><b class="bad">${L.pend}:</b> ${p.bloqSol.map(esc).join('; ')}.</div></div>`;
else if(rq)out=`<div class="res ap"><b>${L.wait}</b></div>${p.bloq.length?`<div class="res bq rs" style="margin-top:10px">${lina('alerta')}<div><b class="bad">${L.pend}:</b> ${p.bloq.map(esc).join('; ')}.</div></div>`:''}`;
else out=`<div class="res ap"><b>${L.ok}</b><div class="acts">${['portabilidade','resgate'].map((t,i)=>`<button class="${i?'sec':''}" onclick="solicitar('${x.id}','${t}')">${L.ex[t]}</button>`).join('')}</div></div>`;
return tb+`<article class="pn" lang="${L.lang}">${head}${jr}${un}${inv}<div class="par-g">${docs}<div><h4>${L.pick}</h4><p class="m">${esc(j.nome)} · ${j.v}</p></div></div>${vs(f,x,en||'pt',rq&&rq.t)}${out}<p class="m" style="margin-top:12px">${L.sim}</p></article>`}
