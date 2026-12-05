const saveB=()=>go('saveB',{id:U.edit,v:{nome:$('#fn').value.trim(),rel:$('#fr').value.trim(),part:+$('#fp').value,doc:$('#fd').value.trim(),email:$('#fe').value.trim()}},()=>{U.edit=null});
const verif=id=>go('verif',{id}),rev=(id,ok)=>go('rev',{id,ok:!!ok}),revogar=id=>go('revogar',{id,dest:$('#rd').value},()=>{U.rev=null}),ciente=id=>go('ciente',{id});
const comunicar=()=>go('comunicar',{date:$('#ed').value,by:$('#eb').value.trim()});
const chk=(id,i,on)=>go('chk',{id,doc:J[F().jur].docs[i],on});
const confirmar=()=>go('confirmar',{ator:$('#cn').value.trim()}),avancar=n=>go('avancar',{dias:n}),contestar=()=>go('contestar',{ator:$('#ctn').value.trim(),motivo:$('#ctm').value.trim()});
const analisar=ok=>go('analisar',{ok:!!ok,ator:'Analista de plantão'}),decidir=ok=>go('decidir',{ok:!!ok});
const solicitar=(id,t)=>go('solicitar',{id,t}),exec=id=>go('executar',{id,ator:'Operador de plantão'});
async function tamper(){await act('tamper',{});U.msg='O registro #2 foi alterado. Clique em Verificar Integridade SHA-256.';R()}
async function reset(){await act('reset',{});U.edit=U.hist=U.rev=null;U.msg='';R()}
async function chkLog(){const l=Core.verifyChain(S.log);let m=l.ok?`✓ Navegador: ${l.count} registros íntegros.`:`✗ Navegador: cadeia quebrada no registro #${l.broken}.`;
if(MODE=='servidor'){try{const r=await api('/api/audit/verify');m+=r.d.ok?` ✓ Servidor: ${r.d.count} registros íntegros.`:` ✗ Servidor: cadeia quebrada no registro #${r.d.broken}.`}catch(e){}}U.msg=m;R()}
async function recibo(id){try{const r=await api(`/api/receipt/${U.fam}/${id}`);if(!r.ok)return toast(r.d.error||'Falha ao gerar recibo.');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(r.d,null,2)],{type:'application/json'}));a.download=`recibo-${id}.json`;a.click()}catch(e){toast('Não foi possível gerar o recibo: servidor indisponível.')}}
async function vRec(){let j;try{j=JSON.parse($('#rj').value)}catch(e){U.msg='✗ JSON inválido.';return R()}let r;try{r=await api('/api/receipt/verify',{method:'POST',body:JSON.stringify(j)})}catch(e){return toast('Servidor indisponível para verificar o recibo.')}U.msg=r.d.ok?(r.d.naTrilha?'✓ Recibo autêntico: assinatura válida e registro presente na trilha.':'✗ Assinatura válida, mas o registro não está na trilha desta sessão.'):'✗ '+(r.d.error||'Recibo adulterado ou inválido.');R()}

async function explicarLina(form) {
  if (MODE !== 'servidor') return;
  const { family: familyId, beneficiary: beneficiaryId } = form.dataset;
  const key = `${familyId}/${beneficiaryId}`;
  if (linaExplanations.get(key)?.pending) return;

  const input = form.elements.demoCode;
  const credential = input.value.trim();
  input.value = '';
  const status = form.querySelector('[role="status"]');
  if (!credential || navigator.onLine === false) {
    status.textContent = credential ? 'Sem conexão. O parecer continua disponível.' : 'Informe o código da demonstração.';
    return;
  }

  const result = { pending: true, message: 'Lina está preparando a explicação…' };
  const snapshot = S;
  linaExplanations.set(key, result);
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  status.textContent = result.message;

  let message;
  try {
    const { ok, d } = await api('/api/assessment/explain', {
      method: 'POST',
      headers: { 'x-demo-code': credential },
      body: JSON.stringify({ familyId, beneficiaryId }),
    });
    if (ok && typeof d.summary === 'string') message = d.summary;
    else if (d.error === 'access_denied') message = 'Código da demonstração inválido.';
    else if (d.error === 'rate_limited') message = 'Limite de explicações atingido. Tente novamente em instantes.';
    else message = 'Lina está indisponível agora. Consulte o parecer acima.';
  } catch {
    message = 'Não foi possível conectar à Lina. Consulte o parecer acima.';
  }

  if (MODE !== 'servidor' || S !== snapshot || linaExplanations.get(key) !== result) {
    if (linaExplanations.get(key) === result) linaExplanations.delete(key);
    return;
  }
  result.pending = false;
  result.message = message;
  const current = [...document.querySelectorAll('form[data-beneficiary]')].find(
    element => element.dataset.family === familyId && element.dataset.beneficiary === beneficiaryId,
  );
  if (current) {
    current.querySelector('button[type="submit"]').disabled = false;
    current.querySelector('[role="status"]').textContent = message;
  }
}

async function registrarNaBlockchain(form) {
  if (MODE !== 'servidor') return;
  const { anchorDigest, family: familyId, beneficiary: beneficiaryId } = form.dataset;
  const existing = auditAnchors.get(anchorDigest);
  if (existing?.pending || existing?.txHash) return;
  const input = form.elements.demoCode;
  const credential = input.value.trim();
  input.value = '';
  if (!credential || navigator.onLine === false) {
    form.querySelector('[role="status"]').textContent = credential
      ? 'Sem conexão. A verificação local continua disponível.'
      : 'Informe o código da demonstração.';
    return;
  }

  const result = { pending: true, message: 'Aguardando confirmação na Sepolia…' };
  auditAnchors.set(anchorDigest, result);
  form.querySelector('button').disabled = true;
  form.querySelector('[role="status"]').textContent = result.message;
  try {
    const { ok, d } = await api('/api/audit/anchors', {
      method: 'POST',
      headers: { 'x-demo-code': credential },
      body: JSON.stringify({ familyId, beneficiaryId }),
    });
    if (ok && d.status === 'confirmed' && d.digest === `0x${anchorDigest}` && /^0x[0-9a-f]{64}$/i.test(d.txHash)) {
      result.txHash = d.txHash;
    } else {
      const messages = {
        access_denied: 'Código da demonstração inválido.',
        anchor_busy: 'Outra transação está em andamento. Aguarde alguns instantes.',
        anchor_rate_limited: 'Limite de registros atingido. Tente novamente em instantes.',
        anchor_unconfirmed: 'A transação ainda não foi confirmada. Aguarde antes de tentar novamente.',
        execution_not_anchorable: 'A execução não pôde ser validada no livro.',
      };
      result.message = messages[d.error] || 'Não foi possível confirmar o registro na blockchain.';
    }
  } catch {
    result.message = 'Não foi possível conectar ao servidor.';
  } finally {
    result.pending = false;
    const current = [...document.querySelectorAll('form[data-anchor-digest]')].find(
      element => element.dataset.anchorDigest === anchorDigest,
    );
    if (current) {
      current.querySelector('button').disabled = !!result.txHash;
      current.querySelector('[role="status"]').innerHTML = anchorMessage(result);
    }
  }
}
