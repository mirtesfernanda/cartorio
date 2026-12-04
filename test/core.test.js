const test=require('node:test'),assert=require('node:assert'),crypto=require('crypto'),C=require('../core.js');
const ok=(S,t,p)=>assert.ok(!C.apply(S,t,p).error,t+' '+JSON.stringify(p));
const err=(S,t,p,re)=>{const r=C.apply(S,t,p);assert.ok(r.error,t+' deveria falhar');if(re)assert.match(r.error,re);return r};
const nat=s=>crypto.createHash('sha256').update(s,'utf8').digest('hex');
/* Prepara um caso pronto até a conferência: verificados, evento comunicado, documentos recebidos e pedidos feitos. */
function caso(fam,ids,by){const S=C.seed(),f=S.fams.find(x=>x.id==fam);ids.forEach(id=>ok(S,'verif',{fam,id}));ok(S,'comunicar',{fam,date:'2026-11-01',by});
 for(const x of C.ativos(f))for(const d of C.J[f.jur].docs)ok(S,'chk',{fam,id:x.id,doc:d,on:true});return {S,f}}
const A=()=>caso('almeida',['b1','b2','b3'],'Marina Almeida'),B=()=>{const S=C.seed();ok(S,'saveB',{fam:'whitfield',id:'b4',v:{nome:'James Whitfield',rel:'Filho',part:60,doc:'FB-405128-1',email:'james@example.com'}});['b4','b5'].forEach(id=>ok(S,'verif',{fam:'whitfield',id}));
 ok(S,'comunicar',{fam:'whitfield',date:'2026-11-01',by:'James Whitfield'});const f=S.fams[1];for(const x of C.ativos(f))for(const d of C.J.B.docs)ok(S,'chk',{fam:'whitfield',id:x.id,doc:d,on:true});return {S,f}};

test('SHA-256 próprio idêntico ao crypto do Node (vetores NIST, bordas de bloco, UTF-8)',()=>{
 assert.equal(C.sha('abc'),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
 for(const n of [0,1,54,55,56,57,63,64,65,119,120,121,128,1000,10007])for(const ch of ['a','ç','€'])assert.equal(C.sha(ch.repeat(n)),nat(ch.repeat(n)),`n=${n} ${ch}`);
 assert.equal(C.sha('a'.repeat(1e6)),nat('a'.repeat(1e6)))});
test('ID fictício: formato, jurisdição e dígito verificador',()=>{
 assert.equal(C.docErr('A','FA-104520-3'),'');assert.equal(C.docErr('B','FB-405128-1'),'');
 assert.match(C.docErr('B','FB-405128-2'),/dígito/);assert.match(C.docErr('A','FB-405128-1'),/outra jurisdição/);assert.match(C.docErr('A','123'),/formato/)});
test('centavos inteiros e fórmula de penalidade: custo = min(bruto, round(bruto×bps/10000)+fixo)',()=>{
 assert.equal(C.half(5,10),1);assert.equal(C.half(4,10),0);assert.equal(C.half(15,10),2);assert.equal(C.fmt(123456),'GL$ 1.234,56');assert.equal(C.fmt(123456,'en'),'GL$ 1,234.56');assert.equal(C.pct(500),'5%');assert.equal(C.pct(50),'0.5%');
 const S=C.seed(),f=S.fams[0],x=f.bens[0],g=C.gross(f,x);assert.equal(g,500000);
 assert.equal(C.fee('A','resgate',g),25000+1000);assert.equal(C.fee('A','portabilidade',g),2500);assert.equal(C.fee('B','resgate',g),40000+2500);assert.equal(C.fee('B','portabilidade',g),5000+500);
 assert.equal(C.fee('B','resgate',100),100,'o custo nunca passa do bruto');
 const [p,r]=C.compara(f,x);assert.equal(p.net,g-2500);assert.equal(r.net,g-26000);assert.equal(p.g,p.fee+p.net);assert.match(r.conta,/= GL\$ 250,00 \+ GL\$ 10,00 = GL\$ 260,00/)});
test('seed: 2 famílias, 100%, revogação versionada e beneficiário que não sabia',()=>{const S=C.seed();assert.equal(S.fams.length,2);assert.deepEqual(S.fams.map(f=>f.jur),['A','B']);
 for(const f of S.fams)assert.ok(C.comp(f));const h=S.fams[1].bens.find(x=>x.id=='b6');assert.equal(h.st,'revogado');assert.equal(h.part,0);assert.equal(h.ver.length,2);assert.match(h.ver[1].txt,/revogada/);
 assert.equal(S.fams[0].bens.find(x=>x.id=='b3').ciente,false);assert.ok(C.verifyChain(S.log).ok);assert.ok(!JSON.stringify(S.log).match(/Almeida|Whitfield|exemplo|example|FA-|FB-/),'trilha sem dados pessoais')});
test('soma ≠ 100%, beneficiário duplicado e mudança após início da análise',()=>{const S=C.seed();
 ok(S,'saveB',{fam:'almeida',id:'new',v:{nome:'Ana Lima',rel:'Neta',part:10,doc:'FA-999999-9',email:'a@b.co'}});err(S,'comunicar',{fam:'almeida',date:'2026-11-01',by:'x'},/100%/);
 err(S,'saveB',{fam:'almeida',id:'new',v:{nome:'  ana   LIMA ',rel:'Neta',part:5,doc:'',email:'a@b.co'}},/duplicado/);err(S,'saveB',{fam:'almeida',id:'new',v:{nome:'Outra Pessoa',rel:'Neta',part:5,doc:'FA-104520-3',email:'a@b.co'}},/duplicado/);
 const {S:S2}=A();err(S2,'saveB',{fam:'almeida',id:'b1',v:{nome:'Marina Almeida',rel:'Filha',part:40,doc:'FA-104520-3',email:'m@e.co'}},/bloqueado/);err(S2,'revogar',{fam:'almeida',id:'b3',dest:'b1'},/bloqueada/);
 err(C.seed(),'comunicar',{fam:'almeida',date:'2999-01-01',by:'x'},/futuro/)});
test('revogação: versiona, realoca a parte, é idempotente e exige nova verificação do destinatário',()=>{const S=C.seed(),f=S.fams[0];
 err(S,'revogar',{fam:'almeida',id:'b3',dest:'b3'},/outro beneficiário/);ok(S,'revogar',{fam:'almeida',id:'b3',dest:'b1'});
 const b1=f.bens[0],b3=f.bens[2];assert.equal(b3.st,'revogado');assert.equal(b1.part,70);assert.equal(b1.st,'pendente');assert.equal(b3.ver.length,2);assert.ok(C.comp(f));
 assert.deepEqual(C.apply(S,'revogar',{fam:'almeida',id:'b3',dest:'b1'}),{dup:true});assert.equal(S.log.filter(e=>e.action=='REVOGAÇÃO'&&e.caso=='almeida').length,1);assert.equal(f.rv,1)});
test('papéis: ações recusadas para o papel errado (segregação de funções)',()=>{const S=C.seed();err(S,'revogar',{fam:'almeida',id:'b3',dest:'b1',papel:'beneficiario'},/segregação/);err(S,'executar',{fam:'almeida',id:'b1',papel:'testemunha'},/segregação/);
 for(const [t,roles] of Object.entries(C.PERM))assert.ok(roles.length>0,t)});
test('cenário A: 2 testemunhas distintas + prazo sem contestação; mesma pessoa não conta duas vezes',()=>{const {S,f}=A();
 ok(S,'solicitar',{fam:'almeida',id:'b1',t:'portabilidade'});err(S,'executar',{fam:'almeida',id:'b1'},/item 2/);
 err(S,'confirmar',{fam:'almeida',ator:'Marina Almeida'},/quem comunicou/);ok(S,'confirmar',{fam:'almeida',ator:'Testemunha Alfa'});
 err(S,'confirmar',{fam:'almeida',ator:'  testemunha ALFA '},/mesma pessoa/);assert.equal(f.ev.conf.length,1);err(S,'executar',{fam:'almeida',id:'b1'},/item 2/);
 ok(S,'confirmar',{fam:'almeida',ator:'Testemunha Beta'});assert.equal(f.ev.st,'conferencia');const e=err(S,'executar',{fam:'almeida',id:'b1'},/item 3/);assert.ok(!/item 4/.test(e.error),'A não exige analista');
 ok(S,'avancar',{fam:'almeida',dias:30});assert.equal(f.ev.dias,3);assert.equal(f.ev.st,'apto');ok(S,'executar',{fam:'almeida',id:'b1'});assert.equal(f.ev.exit.b1.pen,2500);assert.equal(f.ev.exit.b1.n,497500);
 assert.ok(C.verifyChain(S.log).ok)});
test('cenário B: com 2 confirmações e prazo, falta de analista bloqueia e cita o item 4',()=>{const {S,f}=B();
 ok(S,'confirmar',{fam:'whitfield',ator:'Testemunha Alfa'});ok(S,'confirmar',{fam:'whitfield',ator:'Testemunha Beta'});ok(S,'avancar',{fam:'whitfield',dias:30});
 ok(S,'solicitar',{fam:'whitfield',id:'b4',t:'resgate'});const e=err(S,'executar',{fam:'whitfield',id:'b4'},/Regra B · item 4 \(Revisão de analista humano\): pendente/);assert.ok(!/item 2|item 3/.test(e.error));
 const p=C.parecer(f,f.bens[0]);assert.ok(p.just.some(t=>/permanece <b>pendente<\/b>.*item 4/.test(t)));assert.equal(f.ev.st,'conferencia');
 err(S,'analisar',{fam:'whitfield',ator:'Testemunha Alfa',ok:true},/independente/);err(S,'analisar',{fam:'almeida',ator:'Z',ok:true},/não exige|não está|inexistente|Nenhum/);
 ok(S,'analisar',{fam:'whitfield',ator:'Analista de plantão',ok:true});assert.equal(f.ev.st,'apto');err(S,'executar',{fam:'whitfield',id:'b4',ator:'Analista de plantão'},/Segregação/);
 ok(S,'executar',{fam:'whitfield',id:'b4',ator:'Operador de plantão'});assert.equal(f.ev.exit.b4.pen,40000*0+C.fee('B','resgate',f.ev.exit.b4.g))});
test('análise reprovada mantém o bloqueio; Jurisdição A não aceita analista',()=>{const {S}=B();ok(S,'confirmar',{fam:'whitfield',ator:'T1'});ok(S,'confirmar',{fam:'whitfield',ator:'T2'});ok(S,'avancar',{fam:'whitfield',dias:9});ok(S,'analisar',{fam:'whitfield',ator:'An',ok:false});
 ok(S,'solicitar',{fam:'whitfield',id:'b5',t:'portabilidade'});err(S,'executar',{fam:'whitfield',id:'b5'},/reprovada/);const a=A();err(a.S,'analisar',{fam:'almeida',ator:'An',ok:true},/não exige/)});
test('contestação dentro do prazo suspende; decisão improcedente retoma; procedente nega; fora do prazo é recusada',()=>{
 let {S,f}=A();ok(S,'confirmar',{fam:'almeida',ator:'T1'});ok(S,'confirmar',{fam:'almeida',ator:'T2'});ok(S,'solicitar',{fam:'almeida',id:'b1',t:'resgate'});
 ok(S,'contestar',{fam:'almeida',ator:'Terceiro',motivo:'Vínculo questionado'});assert.equal(f.ev.st,'contestado');assert.deepEqual(C.apply(S,'contestar',{fam:'almeida',ator:'terceiro',motivo:'x'}),{dup:true});err(S,'contestar',{fam:'almeida',ator:'Outro',motivo:'x'},/xiste/);
 ok(S,'avancar',{fam:'almeida',dias:30});err(S,'executar',{fam:'almeida',id:'b1'},/item 3.*contestação aberta/);ok(S,'decidir',{fam:'almeida',ok:true});assert.equal(f.ev.st,'apto');ok(S,'executar',{fam:'almeida',id:'b1'});
 ({S,f}=A());ok(S,'contestar',{fam:'almeida',ator:'Terceiro',motivo:'m'});ok(S,'decidir',{fam:'almeida',ok:false});assert.equal(f.ev.st,'negado');err(S,'confirmar',{fam:'almeida',ator:'T'},/encerrado/);
 ({S,f}=A());ok(S,'avancar',{fam:'almeida',dias:30});err(S,'contestar',{fam:'almeida',ator:'Tarde',motivo:'m'},/encerrado/)});
test('concorrência: no máximo uma execução e uma decisão consistente (idempotência)',()=>{const {S,f}=A();ok(S,'confirmar',{fam:'almeida',ator:'T1'});ok(S,'confirmar',{fam:'almeida',ator:'T2'});ok(S,'avancar',{fam:'almeida',dias:30});ok(S,'solicitar',{fam:'almeida',id:'b1',t:'resgate'});
 const r=[1,2,3,4,5].map(()=>C.apply(S,'executar',{fam:'almeida',id:'b1'}));assert.equal(r.filter(x=>!x.error&&!x.dup).length,1);assert.equal(r.filter(x=>x.dup).length,4);assert.equal(S.log.filter(e=>e.action=='EXECUÇÃO').length,1);
 const s2=A();ok(s2.S,'confirmar',{fam:'almeida',ator:'T1'});const [c1,c2]=[C.apply(s2.S,'confirmar',{fam:'almeida',ator:'T1'}),C.apply(s2.S,'confirmar',{fam:'almeida',ator:'T1'})];assert.ok(c1.error&&c2.error);assert.equal(s2.f.ev.conf.length,1);
 const s3=A();const rv=s3.f.rv;ok(s3.S,'avancar',{fam:'almeida',dias:1,rv});err(s3.S,'avancar',{fam:'almeida',dias:1,rv},/Conflito de versão/)});
test('revogação e evento concorrentes: quem chega primeiro vence e a soma segue 100%',()=>{let S=C.seed();ok(S,'revogar',{fam:'almeida',id:'b3',dest:'b1'});ok(S,'comunicar',{fam:'almeida',date:'2026-11-01',by:'Marina Almeida'});err(S,'revogar',{fam:'almeida',id:'b2',dest:'b1'},/bloqueada/);
 S=C.seed();ok(S,'comunicar',{fam:'almeida',date:'2026-11-01',by:'Marina Almeida'});err(S,'revogar',{fam:'almeida',id:'b3',dest:'b1'},/bloqueada/);assert.ok(C.comp(S.fams[0]));assert.ok(C.verifyChain(S.log).ok)});
test('trilha: caso, ator/papel, ação, instante, estados e versão da regra, sem dados pessoais; adulteração é detectada',()=>{const {S}=A();ok(S,'confirmar',{fam:'almeida',ator:'Testemunha Alfa'});const e=S.log[S.log.length-1];
 for(const k of ['i','at','caso','ator','papel','action','ant','novo','regra','prev','hash'])assert.ok(e[k]!==undefined,k);assert.equal(e.caso,'almeida');assert.equal(e.papel,'testemunha');assert.equal(e.regra,'A-1.0');assert.equal(e.ant,'conferencia');assert.equal(e.novo,'conferencia');assert.match(e.ator,/^p-[0-9a-f]{10}$/);assert.equal(e.hash,nat(JSON.stringify([e.i,e.at,e.caso,e.ator,e.papel,e.action,e.detail,e.ant,e.novo,e.regra,e.prev])));
 assert.ok(!JSON.stringify(S.log).match(/Alfa|Marina|marina@|FA-1/));assert.ok(C.verifyChain(S.log).ok);C.apply(S,'tamper');assert.equal(C.verifyChain(S.log).broken,2);assert.match(C.rulesHash,/^[0-9a-f]{64}$/)});
test('verificação com revisão humana: ID inválido vai ao revisor, é corrigido e verificado',()=>{const S=C.seed();ok(S,'verif',{fam:'whitfield',id:'b4'});const x=S.fams[1].bens[0];assert.equal(x.st,'revisão');assert.match(x.mot,/dígito/);ok(S,'rev',{fam:'whitfield',id:'b4',ok:false});
 ok(S,'saveB',{fam:'whitfield',id:'b4',v:{nome:'James Whitfield',rel:'Filho',part:60,doc:'FB-405128-1',email:'james@example.com'}});ok(S,'verif',{fam:'whitfield',id:'b4'});assert.equal(x.st,'verificado');assert.equal(x.ver.length,3)});
test('beneficiário que não sabia: ciência é idempotente e registrada',()=>{const S=C.seed();ok(S,'ciente',{fam:'almeida',id:'b3'});assert.deepEqual(C.apply(S,'ciente',{fam:'almeida',id:'b3'}),{dup:true});assert.equal(S.log.filter(e=>e.action=='CIÊNCIA').length,1)});
test('portabilidade e resgate: valores da conta fecham (bruto = custo + líquido) e a execução exige solicitação',()=>{const {S,f}=A();ok(S,'confirmar',{fam:'almeida',ator:'T1'});ok(S,'confirmar',{fam:'almeida',ator:'T2'});ok(S,'avancar',{fam:'almeida',dias:30});
 err(S,'executar',{fam:'almeida',id:'b2'},/Sem solicitação/);ok(S,'solicitar',{fam:'almeida',id:'b2',t:'resgate'});ok(S,'executar',{fam:'almeida',id:'b2'});const e=f.ev.exit.b2;assert.equal(e.g,300000);assert.equal(e.pen,15000+1000);assert.equal(e.g,e.pen+e.n);
 ok(S,'solicitar',{fam:'almeida',id:'b1',t:'portabilidade'});ok(S,'solicitar',{fam:'almeida',id:'b3',t:'resgate'});ok(S,'executar',{fam:'almeida',id:'b1'});ok(S,'executar',{fam:'almeida',id:'b3'});assert.equal(f.ev.st,'concluido');assert.equal(S.log.filter(x=>x.action=='EXECUÇÃO').length,3)});
