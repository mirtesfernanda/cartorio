/* Matriz de acesso (OWASP Authorization): todo papel × toda ação, verificada no servidor de regras.
   Papel permitido nunca recebe a recusa de segregação; papel não permitido sempre recebe. */
const test=require('node:test'),assert=require('node:assert'),C=require('../core.js');
const PAPEIS=[...new Set(Object.values(C.PERM).flat())];
const base={fam:'almeida',id:'b1',dest:'b2',doc:'Comunicação do evento',on:true,date:'2026-11-01',by:'Marina Almeida',ator:'Pessoa Teste',t:'resgate',ok:true,dias:1,motivo:'m',v:{}};
test('matriz papel × ação: permitido não é barrado por papel; negado sempre é',()=>{
  let n=0;
  for(const [acao,permitidos] of Object.entries(C.PERM))for(const papel of PAPEIS){
    const S=C.seed(),r=C.apply(S,acao,{...base,papel}),barrado=!!r.error&&/segregação de funções/.test(r.error)&&/não pode executar/.test(r.error);
    assert.equal(barrado,!permitidos.includes(papel),`${papel} × ${acao}`);n++}
  assert.ok(n>=PAPEIS.length*Object.keys(C.PERM).length);
});
test('recusa por papel não altera estado nem a trilha',()=>{
  const S=C.seed(),antes=JSON.stringify(S);
  const r=C.apply(S,'executar',{...base,papel:'testemunha'});assert.match(r.error,/segregação/);assert.equal(JSON.stringify(S),antes);
});
test('pseudônimo: estável, sem nome e dependente do segredo do servidor',()=>{
  C.setSalt('segredo-a');const a=C.pseu('Marina Almeida'),a2=C.pseu('  marina   ALMEIDA ');C.setSalt('segredo-b');const b=C.pseu('Marina Almeida');
  assert.equal(a,a2);assert.notEqual(a,b);assert.ok(!/marina/i.test(a));assert.match(a,/^p-[0-9a-f]{10}$/);
});
