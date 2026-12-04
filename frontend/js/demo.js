
let demoOn=false;const sleep=ms=>new Promise(r=>setTimeout(r,reduce()?150:ms));
async function demo(){if(demoOn)return;demoOn=true;const Y=new Date(Date.now()-864e5-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10),
J2={nome:'James Whitfield',rel:'Filho',part:60,doc:'FB-405128-1',email:'james@example.com'},TA='Testemunha Alfa',TB='Testemunha Beta';
const seq=[['Reiniciando a demonstração com dados fictícios','fam','almeida','reset',{}],
['Família Almeida (Jurisdição A): Marina verificada','fam','almeida','verif',{id:'b1'}],['Pedro verificado','fam','almeida','verif',{id:'b2'}],['Helena nem sabia que era beneficiária: verificada','fam','almeida','verif',{id:'b3'}],
['Portal: Helena recebe a notícia e toma ciência','por','almeida','ciente',{id:'b3'}],
['Evento comunicado por Marina (solicitante)','ev','almeida','comunicar',{date:Y,by:'Marina Almeida (filha)'}],['Documentos fictícios conferidos','ev','almeida','docs',{}],
['Segregação: quem comunicou não pode confirmar','ev','almeida','confirmar',{ator:'Marina Almeida (filha)'},1],
['Testemunha Alfa confirma (1/2)','ev','almeida','confirmar',{ator:TA}],['A mesma pessoa de novo: não conta como 2ª testemunha','ev','almeida','confirmar',{ator:TA},1],['Testemunha Beta confirma (2/2)','ev','almeida','confirmar',{ator:TB}],
['Portal: Marina escolhe portabilidade','por','almeida','solicitar',{id:'b1',t:'portabilidade'}],['Portal: Pedro escolhe resgate (penalidade de 5% + GL$ 10,00)','por','almeida','solicitar',{id:'b2',t:'resgate'}],['Portal: Helena escolhe portabilidade','por','almeida','solicitar',{id:'b3',t:'portabilidade'}],
['Bloqueado: prazo de contestação ainda aberto (item 3 da Regra A)','ev','almeida','executar',{id:'b1'},1],
['Prazo de contestação encerra sem contestação','ev','almeida','avancar',{dias:30}],
['Operador executa a portabilidade de Marina','ev','almeida','executar',{id:'b1'}],['Operador executa o resgate de Pedro','ev','almeida','executar',{id:'b2'}],['Operador executa a portabilidade de Helena','ev','almeida','executar',{id:'b3'}],
['Família Whitfield (Jurisdição B): a indicação de Henry já foi revogada na versão 2','fam','whitfield','verif',{id:'b4'}],['O ID de James é inválido e vai à revisão humana','fam','whitfield','rev',{id:'b4',ok:false}],
['Cadastro corrigido: nova versão no histórico','fam','whitfield','saveB',{id:'b4',v:J2}],['James verificado','fam','whitfield','verif',{id:'b4'}],['Sofia verificada','fam','whitfield','verif',{id:'b5'}],
['Evento comunicado por James (solicitante)','ev','whitfield','comunicar',{date:Y,by:'James Whitfield (filho)'}],['Documentos fictícios conferidos','ev','whitfield','docs',{}],
['Testemunha Alfa confirma (1/2)','ev','whitfield','confirmar',{ator:TA}],['Testemunha Beta confirma (2/2)','ev','whitfield','confirmar',{ator:TB}],
['Portal (English): James chooses portability','por','whitfield','solicitar',{id:'b4',t:'portabilidade'}],['Portal: Sofia escolhe resgate','por','whitfield','solicitar',{id:'b5',t:'resgate'}],['Prazo de contestação encerra sem contestação','ev','whitfield','avancar',{dias:30}],
['Duas confirmações e prazo ok, mas B exige analista: item 4 bloqueia','ev','whitfield','executar',{id:'b4'},1],
['Analista independente aprova a revisão','ev','whitfield','analisar',{ok:true,ator:'Analista de plantão'}],['Operador executa a portabilidade de James','ev','whitfield','executar',{id:'b4'}],['Operador executa o resgate de Sofia','ev','whitfield','executar',{id:'b5'}]];
try{for(const [m,tab,fam,type,p,expectFail] of seq){U.tab=tab;U.fam=fam;U.msg='';U.edit=U.hist=U.rev=null;if(tab=='por')U.pb=(p&&p.id)||U.pb;toast(m,1);let ok=true;
 if(type=='docs'){const f=F();for(const x of ativos(f))for(const d of J[f.jur].docs)ok=ok&&await act('chk',{fam,id:x.id,doc:d,on:true})}else ok=await act(type,{fam,...p});
 R();if(expectFail){await sleep(2600);continue}if(!ok)return;await sleep(1100)}
U.tab='aud';await chkLog();toast('Roteiro concluído. Baixe os recibos na aba Portal ou verifique a trilha.')}finally{demoOn=false}}
