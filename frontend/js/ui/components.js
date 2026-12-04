
/* Lina, mascote da Glina (kit Hacklab Glina 2026): poses otimizadas em assets/lina/ */
const LD={ola:[420,845],explicando:[420,648],comparando:[420,692],alerta:[420,771],comemorando:[420,731]},
 LA={ola:'Lina, mascote da Glina, acenando',explicando:'Lina, mascote da Glina, explicando',comparando:'Lina, mascote da Glina, comparando duas opções',alerta:'Lina, mascote da Glina, em sinal de alerta',comemorando:'Lina, mascote da Glina, comemorando'};
const lina=n=>`<img class="lina" src="assets/lina/lina-${n}.png" alt="${LA[n]}" width="${LD[n][0]}" height="${LD[n][1]}" decoding="async">`;

const ini=n=>n.split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase(),SC={verificado:'ok',revisão:'wa',pendente:'ne',rejeitado:'ba',revogado:'ba'};
const bd=(t,c)=>`<span class="bd ${c||'ne'}">${t}</span>`,stTag=x=>bd(x.st=='revisão'?'revisão humana':x.st,SC[x.st]),av=(x,k)=>`<span class="av ${k}" aria-hidden="true">${esc(ini(x.nome))}</span>`;
const opt=(k,v,l)=>`<button class="fl ${U[k]==v?'on':''}" aria-pressed="${U[k]==v}" onclick="U.${k}='${v}';R()">${l}</button>`;
const vis=f=>f.bens.filter(x=>(U.sf=='all'||x.st==U.sf)&&(!U.q||(x.nome+' '+x.rel).toLowerCase().includes(U.q.toLowerCase())));
const chips=()=>S.fams.map(x=>`<button class="ch ${x.id==U.fam?'on':''}" aria-pressed="${x.id==U.fam}" onclick="selF('${x.id}')">${x.nome}<small>${J[x.jur].nome}</small></button>`).join('');
const p2=n=>String(n).padStart(2,'0');
const stats=()=>{const b=S.fams.flatMap(f=>ativos(f));return [[b.length,'beneficiários'],[b.filter(x=>x.st=='verificado').length,'verificados'],[S.fams.filter(f=>f.ev).length,'eventos abertos'],[S.log.length,'registros']].map(([n,l])=>`<div><b>${p2(n)}</b><small>${l}</small></div>`).join('')};
const ledger=()=>{const c=Core.verifyChain(S.log),L=S.log.slice(-4).reverse();return `<div class="lg-h"><b>Livro de registros</b><span class="${c.ok?'ok':'bad'}"><i class="dot"></i>${c.ok?'Cadeia íntegra':'Quebrada no #'+c.broken}</span></div>${L.map(e=>`<div class="lg-r"><span class="n">#${e.i}</span><span class="a">${esc(e.action)}</span><code>${e.hash.slice(0,12)}</code></div>`).join('')}<p class="lg-f">${c.count} registros encadeados por SHA-256</p>`};
const TAGS={fam:'A sucessão chega a quem tem direito, em qualquer jurisdição.<b>Da indicação ao recibo assinado.</b>',ev:'Evento sucessório.<b>Parecer justificado, confirmações e execução.</b>',por:'Portal do beneficiário.<b>Jornada de quem recebe a notícia, comprova vínculo e escolhe.</b>',aud:'Trilha de auditoria.<b>Cada registro guarda o hash do anterior.</b>'};
