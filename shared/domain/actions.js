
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
