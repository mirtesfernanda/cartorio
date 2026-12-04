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
