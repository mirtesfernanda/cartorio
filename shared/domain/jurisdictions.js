
/* ===== Jurisdições FICTÍCIAS (hipóteses do laboratório; não representam nenhum país real) =====
   Itens da regra: 1 documentos exigidos · 2 confirmações independentes · 3 prazo de contestação · 4 revisão de analista (só B). */
const J={
 A:{nome:'Jurisdição Fictícia A',lang:'pt-BR',v:'A-1.0',conf:2,analista:false,prazo:3,docLbl:'ID fictício',
  regra:'Execução exige 2 confirmações de pessoas distintas e prazo de contestação (3 dias simulados) encerrado sem contestação. Não exige analista.',
  docs:['Comunicação do evento','Comprovação de vínculo','Conferência documental'],
  destino:{portabilidade:'Carteira de custódia aprovada (A)',resgate:'Conta de liquidação (A)'},
  pen:{portabilidade:{bps:50,fixo:0},resgate:{bps:500,fixo:1000}}},
 B:{nome:'Jurisdição Fictícia B',lang:'en-US',v:'B-1.0',conf:2,analista:true,prazo:5,docLbl:'Fictional ID',
  regra:'Execução exige 2 confirmações de pessoas distintas, prazo de contestação (5 dias simulados) sem contestação e revisão de analista humano.',
  docs:['Event notice','Proof of relationship','Document review','Compliance statement'],
  destino:{portabilidade:'Carteira de custódia aprovada (B)',resgate:'Conta de liquidação (B)'},
  pen:{portabilidade:{bps:100,fixo:500},resgate:{bps:800,fixo:2500}}}};
const I18N={
 A:{lang:'pt-BR',h:'Aviso ao beneficiário',intro:(f,x)=>`${x.nome}, você foi indicado(a) como beneficiário(a) de ${f.titular} no Fundo Glina Global. Este aviso segue a Jurisdição Fictícia A.`,
  none:'Nenhum evento sucessório foi comunicado até agora. Você será avisado quando houver.',
  unaware:'Você não sabia? Tudo bem: o titular registrou a indicação sem avisar. Confirme a ciência para seguir a jornada.',aware:'Estou ciente da indicação',
  jt:'Sua jornada',steps:['Receber a notícia','Identificar o investimento','Comprovar vínculo','Escolher o próximo passo'],
  docs:'Comprovação de vínculo e conferência',recv:'recebidos',pend:'Pendências',pick:'Compare e escolha como receber sua parte',ok:'Você está apto(a). Escolha uma opção.',
  wait:'Escolha registrada. Aguardando execução por um operador independente.',done:'Execução concluída',val:'Sua parte (bruto)',net:'Líquido',
  ex:{portabilidade:'Portabilidade',resgate:'Resgate'},fee:{portabilidade:'Taxa de portabilidade',resgate:'Penalidade de resgate'},dest:'Destino',
  rec:'Baixar recibo assinado',sim:'Simulação: nesta demo o acesso do beneficiário não exige login.'},
 B:{lang:'en-US',h:'Beneficiary notice',intro:(f,x)=>`${x.nome}, you were named a beneficiary of ${f.titular} in the Glina Global Fund. This notice follows Fictional Jurisdiction B.`,
  none:'No succession event has been reported yet. You will be notified when there is one.',
  unaware:'Did not know? That is fine: the holder named you without telling you. Confirm you are aware to continue.',aware:'I am aware of the nomination',
  jt:'Your journey',steps:['Receive the news','Identify the investment','Prove the relationship','Choose the next step'],
  docs:'Proof of relationship and review',recv:'received',pend:'Pending items',pick:'Compare and choose how to receive your share',ok:'You are eligible. Please choose an option.',
  wait:'Choice recorded. Waiting for execution by an independent operator.',done:'Execution completed',val:'Your share (gross)',net:'Net',
  ex:{portabilidade:'Portability',resgate:'Redemption'},fee:{portabilidade:'Portability fee',resgate:'Redemption penalty'},dest:'Destination',
  rec:'Download signed receipt',sim:'Simulation: beneficiary access requires no login in this demo.'}};
const ESTADOS={sem_evento:'Sem evento',comunicado:'Comunicado',conferencia:'Em conferência',apto:'Apto à execução',contestado:'Contestado',negado:'Negado',concluido:'Concluído'};
/* Permissões por papel (segregação de funções): quem solicita ≠ quem confirma ≠ quem executa. */
const PERM={saveB:['titular'],revogar:['titular'],verif:['sistema','revisor'],rev:['revisor'],ciente:['beneficiario'],comunicar:['comunicante'],chk:['conferente'],confirmar:['testemunha'],avancar:['sistema'],contestar:['contestante'],analisar:['analista'],decidir:['analista'],solicitar:['beneficiario'],executar:['operador']};
