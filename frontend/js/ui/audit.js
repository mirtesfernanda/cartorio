
function verDocs(id){const f=F(),A=ativos(f),x=A.find(y=>y.id==id)||A[0],en=f.jur=='B',d=$('#dd');
$('#ddc').innerHTML=`<h3>${en?'Fictional case documents':'Documentos fictícios do caso'}</h3><p class="m">${esc(f.titular)} · ${esc(J[f.jur].nome)} · ${esc(x.nome)}</p>`+Core.docTexts(f,x).map(t=>`<article><b>${esc(t.t)}</b>${esc(t.txt)}</article>`).join('')+`<p class="m">${en?'Educational simulation: no real data, and not legal advice.':'Simulação didática: nenhum dado real e nenhum aconselhamento jurídico.'}</p>`;
if(d.showModal)d.showModal();else d.setAttribute('open','')}
const fdt=s=>{const d=new Date(s);return isNaN(d)?s:d.toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})};
const auditAnchors = new Map();

function anchorMessage(result) {
  if (!result?.txHash) return esc(result?.message || '');
  const hash = esc(result.txHash);
  return `Transação confirmada: <span class="hash">${hash}</span>
    <a href="https://sepolia.etherscan.io/tx/${hash}" target="_blank" rel="noopener noreferrer">Ver no Etherscan da Sepolia</a>`;
}

function anchorControl(entry, intact) {
  if (MODE !== 'servidor' || !intact || entry.action !== 'EXECUÇÃO') return '';
  const family = S.fams.find(item => item.id === entry.caso);
  const beneficiary = family?.bens.find(item => {
    const execution = family.ev?.exit[item.id];
    return execution?.logN === entry.i && execution.logHash === entry.hash;
  });
  if (!beneficiary) return '';
  const result = auditAnchors.get(entry.hash);
  return `<form onsubmit="event.preventDefault(); registrarNaBlockchain(this)"
      data-anchor-digest="${esc(entry.hash)}" data-family="${esc(family.id)}" data-beneficiary="${esc(beneficiary.id)}">
    <label>Código da demonstração<input name="demoCode" type="password" autocomplete="off" maxlength="256" required></label>
    <button class="sec" type="submit" ${result?.pending || result?.txHash ? 'disabled' : ''}>Registrar na blockchain</button>
    <p class="m" role="status">${anchorMessage(result)}</p>
  </form>`;
}

function vAud(){const c=Core.verifyChain(S.log),hd=S.log.length?S.log[S.log.length-1].hash:'';
return `<section class="au"><div class="rs">${lina(c.ok?'explicando':'alerta')}<div><h2>Verifique a integridade do livro</h2><p>Cada registro guarda caso, ator/papel, ação, instante, estado anterior/novo e versão da regra, encadeados por SHA-256. Alterar uma linha quebra a cadeia e a verificação aponta o ponto exato. Atores aparecem como pseudônimo: nenhum nome, e-mail ou documento entra no livro.</p></div></div><p>Operador do livro (identificador informativo):<br><span class="hash">${OPERADOR}</span></p><p>Cabeça da cadeia (SHA-256):<br><span class="hash">${hd}</span></p><div class="acts"><button onclick="chkLog()">Verificar Integridade SHA-256</button><button class="sec" onclick="tamper()">Simular Adulteração</button></div><div id="msg" role="status" aria-live="polite">${U.msg?`<b class="${U.msg[0]=='✓'?'ok':'bad'}">${U.msg}</b>`:''}</div>
${MODE=='servidor'?`<h4>Verificador de recibo assinado</h4><textarea id="rj" rows="4" class="hash" aria-label="JSON do recibo" placeholder="Cole o JSON do recibo baixado após uma execução"></textarea><button class="sec" onclick="vRec()">Verificar recibo</button>`:''}</section><div class="lh"><h2>Registros</h2><p class="m">${S.log.length} no livro, do mais recente ao mais antigo</p></div><div class="tl">${S.log.map(e=>{const x=/ADULTERADO/.test(e.detail);return `<div class="ev ${x?'x':''}"><div class="top2">${bd(esc(e.action),x?'ba':'in')}<b>#${e.i}</b><span class="m">${esc(fdt(e.at))}</span></div>${esc(e.detail)}<p class="m" style="margin-top:4px">caso <b>${esc(e.caso)}</b> · ${esc(e.ator)} / ${esc(e.papel)} · ${esc(e.ant)} → ${esc(e.novo)} · regra ${esc(e.regra)}</p><details><summary class="m">hash ${e.hash.slice(0,16)}…</summary><span class="hash">${e.hash}<br>anterior ${e.prev}</span></details>${anchorControl(e,c.ok)}</div>`}).reverse().join('')}</div>`}
