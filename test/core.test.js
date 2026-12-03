const test=require('node:test'),assert=require('node:assert'),crypto=require('crypto'),C=require('../core.js');
const ok=(S,t,p)=>assert.deepEqual(C.apply(S,t,p),{});
const nat=s=>crypto.createHash('sha256').update(s,'utf8').digest('hex');
test('SHA-256 próprio idêntico ao crypto do Node (vetores NIST, bordas de bloco, UTF-8)',()=>{
 assert.equal(C.sha('abc'),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
 for(const n of [0,1,54,55,56,57,63,64,65,119,120,121,128,1000,10007])for(const ch of ['a','ç','€'])assert.equal(C.sha(ch.repeat(n)),nat(ch.repeat(n)),`n=${n} ${ch}`);
 assert.equal(C.sha('a'.repeat(1e6)),nat('a'.repeat(1e6)))});
test('CPF: dígitos verificadores e sequências iguais',()=>{
 for(const s of ['284.917.356-82','28491735682','731.052.489-60'])assert.equal(C.cpfErr(s),'');
 assert.match(C.cpfErr('284.917.356-83'),/verificadores/);assert.match(C.cpfErr('111.111.111-11'),/iguais/);assert.match(C.cpfErr('00000000000'),/iguais/);assert.match(C.cpfErr('123'),/formato/);assert.match(C.cpfErr('284.917.35682'),/formato/)});
test('SSN: bloqueia 000, 666, 900-999, grupo 00 e série 0000',()=>{
 for(const s of ['512-48-3921','314276085'])assert.equal(C.ssnErr(s),'');
 for(const [s,r] of [['000-12-3456',/000/],['666-12-3456',/666/],['900-12-3456',/900/],['999-12-3456',/900/],['123-00-4567',/grupo/],['123-45-0000',/série/],['12-345-6789',/formato/]])assert.match(C.ssnErr(s),r)});
test('centavos inteiros: bruto exato, arredondamento half-up e fechamento bruto = retenção + líquido',()=>{
 assert.equal(C.half(5,10),1);assert.equal(C.half(4,10),0);assert.equal(C.half(15,10),2);assert.equal(C.taxC(1005,1000),101);assert.equal(C.taxC(1004,1000),100);
 assert.equal(C.fx(1000),5400);assert.equal(C.fx(1),5);assert.equal(C.fmt(123456,'USD'),'US$ 1.234,56');assert.equal(C.fmt(123456,'USD','en'),'US$ 1,234.56');assert.equal(C.fmt(5,'BRL'),'R$ 0,05');assert.equal(C.pct(1000),'10%');assert.equal(C.pct(250),'2.5%');
 const S=C.seed();for(const f of S.fams)for(const x of f.bens){const g=C.gross(f,x);assert.ok(Number.isInteger(g));const t=C.taxC(g,1000);assert.equal(t+(g-t),g)}
 assert.equal(C.gross(S.fams[0],S.fams[0].bens[0]),500000)});
test('parecer detalha a alíquota passo a passo',()=>{const S=C.seed(),f=S.fams[0],m=C.parecer(f,f.bens[1]),s=C.parecer(f,f.bens[0]);
 assert.equal(m.bps,1000);assert.ok(m.calc.some(t=>t.includes('Maior entre 4% e 8% = 8%')));assert.ok(m.calc.some(t=>t.includes('Alíquota final = 8% + 2 p.p. = 10%')));assert.equal(m.docs.length,7);
 assert.equal(s.bps,400);assert.equal(s.multi,false);assert.ok(s.calc[0].includes('Alíquota única'))});
test('cadeia detecta adulteração e a impressão das regras é estável',()=>{const S=C.seed();assert.ok(C.verifyChain(S.log).ok);C.apply(S,'tamper');assert.equal(C.verifyChain(S.log).broken,2);assert.match(C.rulesHash,/^[0-9a-f]{64}$/)});
test('máquina de estados: bloqueios, revisão humana (James) e fluxo completo',()=>{const S=C.seed();ok(S,'comunicar',{fam:'almeida',date:'2026-11-01',by:'Marina'});assert.ok(C.apply(S,'saida',{fam:'almeida',id:'b1',t:'resgate'}).error);
 const S2=C.seed();ok(S2,'verif',{fam:'whitfield',id:'b3'});assert.equal(S2.fams[1].bens[0].st,'revisão');assert.match(S2.fams[1].bens[0].mot,/666/);ok(S2,'rev',{fam:'whitfield',id:'b3',ok:false});
 ok(S2,'saveB',{fam:'whitfield',id:'b3',v:{nome:'James Whitfield',rel:'Filho',part:60,pais:'US',doc:'314-27-6085',email:'james@example.com'}});ok(S2,'verif',{fam:'whitfield',id:'b3'});assert.equal(S2.fams[1].bens[0].st,'verificado');assert.equal(S2.fams[1].bens[0].ver.length,2);
 const S3=C.seed();ok(S3,'verif',{fam:'almeida',id:'b1'});ok(S3,'verif',{fam:'almeida',id:'b2'});ok(S3,'comunicar',{fam:'almeida',date:'2026-11-01',by:'Marina'});const f=S3.fams[0];
 for(const x of f.bens)for(const d of C.parecer(f,x).docs)ok(S3,'chk',{fam:'almeida',id:x.id,doc:d,on:true});
 ok(S3,'saida',{fam:'almeida',id:'b2',t:'resgate'});assert.equal(f.ev.exit.b2.tx,50000);assert.equal(f.ev.exit.b2.n,450000);assert.ok(C.verifyChain(S3.log).ok)});
test('rejeita data futura e partes que não somam 100%',()=>{const S=C.seed();assert.ok(C.apply(S,'comunicar',{fam:'almeida',date:'2999-01-01',by:'x'}).error);ok(S,'saveB',{fam:'almeida',id:'new',v:{nome:'Ana Lima',rel:'Neta',part:10,pais:'BR',doc:'1',email:'a@b.co'}});assert.ok(C.apply(S,'comunicar',{fam:'almeida',date:'2026-11-01',by:'x'}).error)});
