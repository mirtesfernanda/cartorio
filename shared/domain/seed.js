
const b=(id,nome,rel,part,doc,email,o)=>Object.assign({id,nome,rel,part,doc,email,st:'pendente',mot:'',ciente:true,ver:[{v:1,at:now(),txt:'Cadastro inicial ('+part+'%)'}]},o||{});
function seed(){const S={v:3,fams:[
 {id:'almeida',nome:'Família Almeida',jur:'A',titular:'Carlos Almeida',cotas:1000,ev:null,rv:0,bens:[
  b('b1','Marina Almeida','Filha',50,'FA-104520-3','marina@exemplo.com'),
  b('b2','Pedro Almeida','Filho',30,'FA-208371-9','pedro@exemplo.com'),
  b('b3','Helena Costa','Sobrinha',20,'FA-312904-1','helena@exemplo.com',{ciente:false})]},
 {id:'whitfield',nome:'Família Whitfield',jur:'B',titular:'Eleanor Whitfield',cotas:2500,ev:null,rv:0,bens:[
  b('b4','James Whitfield','Filho',60,'FB-405128-2','james@example.com',{ver:[{v:1,at:now(),txt:'Cadastro inicial (35%)'},{v:2,at:now(),txt:'parte: 35 → 60 (revogação da indicação b6)'}]}),
  b('b5','Sofia Whitfield Reis','Neta',40,'FB-509263-8','sofia@exemplo.com'),
  b('b6','Henry Whitfield','Irmão',0,'FB-603847-9','henry@example.com',{st:'revogado',mot:'Indicação revogada pelo titular (versão 2).',ver:[{v:1,at:now(),txt:'Cadastro inicial (25%)'},{v:2,at:now(),txt:'Indicação revogada pelo titular (25% → 0%); parte realocada para b4'}]})]}],log:[]};
 const L=(caso,jur,ator,papel,action,detail,ant,novo)=>addLog(S,{caso,ator,papel,action,detail,ant,novo,regra:J[jur].v});
 L('-','A','sistema','sistema','ABERTURA','Livro de registros criado (dados fictícios; sem dados pessoais nos logs)','-','aberto');
 L('almeida','A','titular','titular','INDICAÇÃO','3 beneficiários indicados (b1, b2, b3); b3 ainda não foi avisado','-','indicado');
 L('whitfield','B','titular','titular','INDICAÇÃO','3 beneficiários indicados (b4, b5, b6)','-','indicado');
 L('whitfield','B','titular','titular','REVOGAÇÃO','b6 revogado (25% → 0%); parte realocada para b4 (v2)','indicado','revogado');
 return S}
