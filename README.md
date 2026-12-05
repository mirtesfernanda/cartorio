# CartaFidelis · Cartório Digital de Beneficiários (Hacklab Glina, desafio D-6)

**Demo (sem login):** https://mirtesfernanda.github.io/cartorio/

Aplicação web com frontend em HTML + JavaScript puro e backend em Node.js (sem login e sem instalação para quem testa) que organiza **beneficiários, evidências e decisões de sucessão** em um fluxo auditável, com regras didáticas e revisão humana. A mascote **Lina** (kit Hacklab Glina 2026) guia as telas.

> Duas **jurisdições fictícias (A e B)** são hipóteses do laboratório. Nenhuma regra representa a lei de um país real, e nada aqui é aconselhamento jurídico.

## O que entrega (checklist do D-6)
- **Indicação, alteração e revogação versionadas:** cada mudança cria uma versão e exige nova verificação. A família Whitfield já traz uma **revogação de indicação anterior** (b6, v2); o botão **Revogar Indicação** repete o fluxo, realocando a parte.
- **Beneficiária que não sabia:** Helena Costa (Almeida) foi indicada sem aviso. O Portal mostra a jornada *receber a notícia → identificar o investimento → comprovar vínculo → escolher o próximo passo* e registra a ciência.
- **Evento sucessório e conferência:** comunicação, documentos textuais fictícios, confirmações independentes, prazo de contestação simulado, contestação e decisão.
- **Parecer justificado:** exibe os 3 pilares do guia D-6: **(1) autenticidade do documento** (verificação criptográfica/hash), **(2) validade da regra fictícia** (Jurisdição A ou B, versão e item aplicado) e **(3) autorização da operação** (solicitante, 2 testemunhas distintas e, no caso B, analista). Cada pendência cita o item da regra que impede o avanço. O software organiza evidências e **não substitui decisão judicial ou cartorária real**.
- **Documentos fictícios do caso:** botão **Ver Documentos Fictícios do Caso** (aba Evento e Portal) mostra os textos de Comunicação do Evento, Comprovação de Vínculo e Termo de Conferência, sem dados reais.
- **Portabilidade vs. Resgate lado a lado**, com a conta da penalidade simulada.
- **Segregação de funções:** quem solicita ≠ quem confirma ≠ quem revisa ≠ quem executa, validada no servidor.
- **Concorrência e idempotência:** pedidos simultâneos são serializados; no máximo uma execução por beneficiário.
- **Trilha de auditoria controlada:** caso, ator/papel (pseudônimo), ação, instante, estado anterior/novo e versão da regra, encadeados por SHA-256, sem dados pessoais.
- **Recibo assinado** (HMAC-SHA256) amarrado ao hash do registro de execução.
- **Roteiro de demonstração** que percorre as duas famílias, inclusive os bloqueios (mesma pessoa, prazo e analista).

## Arquitetura
```mermaid
flowchart LR
  subgraph Navegador
    UI["index.html<br/>(UI + Lina)"] --> CJ["core.js<br/>(motor de regras)"]
  end
  subgraph Servidor["server.js (Node)"]
    API["API REST<br/>/api/action · /api/state"] --> CS["core.js<br/>(mesmo módulo)"]
    CS --> LOG["Trilha SHA-256<br/>(sem dados pessoais)"]
    API --> REC["Recibo HMAC-SHA256"]
    STA["Estáticos<br/>assets/lina/*.png"]
  end
  UI -- "HTTP/JSON + x-sid" --> API
  UI -. "servidor fora: modo local" .-> CJ
  CJ -. "Core.rulesHash igual" .- CS
```

### Sequência ponta a ponta (Jurisdição B)
```mermaid
sequenceDiagram
  autonumber
  actor Ben as Beneficiário
  actor Com as Comunicante
  actor Tes as Testemunhas (2)
  actor Ana as Analista
  actor Op as Operador
  participant S as server.js / core.js
  participant L as Trilha SHA-256
  Com->>S: comunicar (data, solicitante)
  S->>L: EVENTO SUCESSÓRIO (sem_evento → comunicado)
  Com->>S: chk documentos fictícios
  Tes->>S: confirmar ×2 (pessoas distintas, ≠ comunicante)
  S->>L: CONFIRMAÇÃO 1/2 e 2/2
  Ben->>S: solicitar (portabilidade ou resgate)
  S->>L: SOLICITAÇÃO
  Op->>S: executar
  S-->>Op: bloqueado: Regra B · item 4 (analista pendente)
  S->>S: avancar prazo sem contestação
  Ana->>S: analisar (aprova)
  S->>L: REVISÃO DE ANALISTA (conferência → apto)
  Op->>S: executar (operador independente)
  S->>L: EXECUÇÃO (apto → concluído)
  S-->>Ben: recibo assinado
```

### Máquina de estados do caso
```mermaid
stateDiagram-v2
  [*] --> sem_evento
  sem_evento --> comunicado: comunicar
  comunicado --> conferencia: documento, confirmação, prazo ou análise
  conferencia --> apto: itens 2 a 3 (A) ou 2 a 4 (B) cumpridos
  apto --> concluido: executar (todos os beneficiários)
  comunicado --> contestado: contestar (dentro do prazo)
  conferencia --> contestado: contestar (dentro do prazo)
  contestado --> conferencia: decidir improcedente
  contestado --> negado: decidir procedente
  negado --> [*]
  concluido --> [*]
  note right of sem_evento: só aqui é possível alterar ou revogar indicações
```

## Regras A vs. B (fictícias)
| Item | Jurisdição Fictícia A (`A-1.0`) | Jurisdição Fictícia B (`B-1.0`) |
|---|---|---|
| 1 · Documentos exigidos | 3 textos fictícios: comunicação do evento, comprovação de vínculo, conferência | 4 textos fictícios: os três mais declaração de conformidade |
| 2 · Confirmações independentes | 2 pessoas distintas | 2 pessoas distintas |
| 3 · Prazo de contestação | 3 dias simulados, sem contestação | 5 dias simulados, sem contestação |
| 4 · Analista humano | Não exigido | **Obrigatório**: sem ele o caso fica pendente, mesmo com 2 confirmações |
| Destino | Carteira de custódia aprovada (A) / Conta de liquidação (A) | Carteira de custódia aprovada (B) / Conta de liquidação (B) |
| Taxa de portabilidade | 0,5% × bruto + GL$ 0,00 | 1% × bruto + GL$ 5,00 |
| Penalidade de resgate | 5% × bruto + GL$ 10,00 | 8% × bruto + GL$ 25,00 |

**Fórmula:** `custo(t) = mín(bruto, arred(bruto × bps[t] / 10000) + fixo[t])` e `líquido = bruto − custo(t)`. Valores em centavos inteiros da moeda fictícia GL$, com arredondamento meio para cima aplicado uma única vez. Exemplo (A, bruto GL$ 5.000,00, resgate): `arred(5000,00 × 500/10000) + 10,00 = 250,00 + 10,00 = GL$ 260,00`, líquido GL$ 4.740,00.

## Casos de uso
| ID | Caso de uso | Papel | Resultado esperado |
|---|---|---|---|
| UC-01 | Indicar, alterar e revogar indicação | Titular | Nova versão no histórico; soma dos ativos = 100%; duplicados recusados; bloqueado após o evento |
| UC-02 | Verificar beneficiário (automático + revisão humana) | Sistema / Revisor | ID fictício inválido vai à revisão; rejeitado corrige e verifica de novo |
| UC-03 | Receber a notícia e tomar ciência (quem não sabia) | Beneficiário | Jornada em 4 passos; ciência registrada uma única vez |
| UC-04 | Comunicar o evento e conferir | Comunicante / Conferente / Testemunhas | Documentos recebidos; 2 confirmações distintas; comunicante não confirma |
| UC-05 | Contestar e decidir | Contestante / Analista | Contestação dentro do prazo suspende a execução; decisão retoma ou nega |
| UC-06 | Escolher saída e executar (Portabilidade vs. Resgate) | Beneficiário / Operador | Parecer cita o item impeditivo; no máximo 1 execução; recibo assinado |

## Núcleo técnico
- **SHA-256 próprio (FIPS 180-4)** em `core.js`, validado em `test/core.test.js` contra `crypto.createHash('sha256')`.
- **Autorização a cada operação:** `Core.PERM` mapeia ação → papéis; o servidor recusa papel indevido (ver referência OWASP). Em produção o papel viria de sessão autenticada.
- **Atomicidade e idempotência:** `Core.apply` é síncrono, então pedidos simultâneos são serializados. O servidor também aceita `Idempotency-Key`. Repetir uma operação já aplicada devolve `{dup:true}` sem novo registro; `p.rv` (versão do caso) detecta conflito otimista.
- **Trilha:** `hash = SHA-256([i, instante, caso, ator, papel, ação, detalhe, estado anterior, estado novo, versão da regra, hash anterior])`. Atores são pseudônimos (`p-` + 10 hex de um hash do nome normalizado **com segredo do servidor**, então não dá para confirmar por dicionário que uma pessoa conhecida participou); a trilha não guarda nome, e-mail nem documento.
- **ID fictício:** `FA-000000-0` / `FB-000000-0`, dígito = Σ(dígito × posição) mod 10. Nenhum documento real é usado.
- **Impressão das regras:** `Core.rulesHash` é exposta em `GET /api/health`; a interface avisa se navegador e servidor divergirem.

## API
| Método e rota | Função |
|---|---|
| `GET /api/health` | Estado do serviço e `regras`; com `x-sid`, inclui a cadeia da sessão |
| `GET /api/state` | Estado da sessão |
| `POST /api/action` | Aceita o cabeçalho opcional `Idempotency-Key`: repetir o pedido devolve a resposta original (`replay:true`) sem reaplicar; a mesma chave com outro corpo é recusada. Ações: `saveB`, `revogar`, `verif`, `rev`, `ciente`, `comunicar`, `chk`, `confirmar`, `avancar`, `contestar`, `analisar`, `decidir`, `solicitar`, `executar`, `tamper`, `reset` |
| `GET /api/audit/verify` | Verifica a cadeia SHA-256 no servidor |
| `POST /api/audit/anchors` | Registra o hash de uma execução na Sepolia. Recebe `familyId` e `beneficiaryId` e exige `x-demo-code`. |
| `GET /api/receipt/:familia/:beneficiario` | Recibo assinado (centavos) |
| `POST /api/receipt/verify` | Confere assinatura e presença na trilha |
| `GET /assets/lina/lina-*.png` | Seis poses da Lina, inclusive `lina-rosto.png` (lista fechada, `image/png`) |

## Como rodar e testar
```
npm ci            # Node 18+
npm start         # http://localhost:3000
npm test          # suíte Node
```
Os testes cobrem: matriz completa papel × ação (acesso permitido e negado), `Idempotency-Key`, pseudônimo com segredo, SHA-256, ID fictício, fórmula de penalidade, soma ≠ 100%, duplicados, mudança após o início da análise, revogação versionada e idempotente, papéis, cenários A e B (inclusive bloqueio pelo item 4), mesma pessoa não conta duas vezes, contestação e decisão, concorrência (uma execução), trilha sem dados pessoais e adulteração, rotas HTTP, recibo e arquivos estáticos.

## Submissão Hacklab Glina
**Resumo.** Cartório Digital de Beneficiários: duas famílias fictícias, duas jurisdições fictícias (A e B), decisão explicável com revisão humana, trilha SHA-256 e comparação Portabilidade vs. Resgate com penalidade simulada.

**Teste sem login.** Abra o link público (aba anônima), clique em **Rodar roteiro de demonstração** e acompanhe os bloqueios e as execuções. Manualmente: família Whitfield (Jurisdição B) → Evento sucessório → 2 confirmações → **Encerrar prazo** → tente executar (bloqueio do item 4) → **Aprovar** como analista → executar. Na aba Auditoria use **Verificar Integridade SHA-256** e **Simular Adulteração**. O Portal da Helena mostra a jornada de quem não sabia da indicação.

## O que segue para avaliação humana e o que não foi implementado
**Segue para avaliação humana (o sistema não decide sozinho):**
- Revisão de cadastro de beneficiário com ID fictício inválido ou rejeitado.
- Análise do caso da Jurisdição B (item 4): sem analista humano, a execução permanece bloqueada.
- Decisão sobre contestação (procedente ou improcedente).
- Qualquer valor jurídico: o parecer organiza evidências (autenticidade, validade da regra fictícia, autorização) e não substitui decisão judicial ou cartorária real.

**Não foi implementado:**
- Autenticação real de usuários (papéis simulados), banco com log somente de acréscimo e carimbo de tempo externo.
- Credenciais verificáveis (W3C VC), verificação de documentos reais e OCR.
- Notificação real ao beneficiário (e-mail, SMS) e múltiplos servidores.
- Conflito de leis entre jurisdições (cada família segue uma só regra) e qualquer regra de país real.

**Limitações e o que ficou para avaliação humana.**
- Sem autenticação: papéis e atores são simulados; o servidor controla o livro (quem o controla, controla a trilha). Produção pediria banco com log somente de acréscimo, perfis autenticados e ancoragem do hash em carimbo de tempo.
- Documentos e identidades são textos fictícios; autenticidade técnica não decide validade da regra nem autorização.
- Prazo de contestação é um relógio simulado; contestação e revogação concorrentes são serializados no processo único (sem banco distribuído).
- Não implementado: credenciais verificáveis, múltiplos servidores, notificação real ao beneficiário, conflito de leis entre jurisdições (cada família segue uma só regra).
- Decisões que continuam humanas: revisão de cadastro, análise do caso B e decisão sobre contestação.

**Referências consultadas (28/10/2026; podem mudar).**
- [OWASP · Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html): verificação de permissão a cada operação, aplicada em `Core.PERM` e testada.
- [OWASP · Logging Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html): o que registrar e o que excluir; a trilha usa pseudônimos e nunca grava senhas, tokens ou documentos.
- [W3C · Verifiable Credentials Data Model](https://www.w3.org/TR/vc-data-model/): inspirou os papéis emissor, titular e verificador; uma credencial verificável não decide a validade jurídica da sucessão (não implementado).

**Licenças.** Código do projeto: MIT. Fonte Sora: SIL OFL 1.1 (Google Fonts). Lina e kit Hacklab Glina: usados conforme o `LEIA-ME` do kit (poses redimensionadas e otimizadas, proporções e cores mantidas).

## Design e responsividade
Hero escuro, selos, contadores, livro de registros, cards claro/escuro e FAQ. Breakpoints em 980, 720 e 480 px; navegação inferior no celular; foco visível, `aria-current`, regiões `role=status`/`alert`, alvos de toque de 44 px, `prefers-reduced-motion` e tema escuro automático. Imagens da Lina com texto alternativo e dimensões declaradas.

## Dados fictícios
Fundo, famílias, beneficiários, IDs, e-mails, jurisdições, regras e penalidades são fictícios e simplificados. O identificador do operador na aba Auditoria é informativo. Quando a Sepolia está configurada, o servidor usa a conta autorizada do contrato para registrar hashes.

## Declaração de uso de IA
O código, a estrutura e os textos deste projeto foram gerados com apoio do Claude (Anthropic) e revisados pela autora, que é responsável pelo conteúdo submetido. Ajuste este texto se a sua participação for diferente.

### Explicar com Lina

No modo servidor, abra o parecer de um evento sucessório e use **Explicar com Lina**. A explicação é consultiva e usa apenas os estados e itens do parecer. O fluxo sucessório continua disponível quando a IA está indisponível.

Configure `GEMINI_API_KEY`, `GEMINI_MODEL` (um identificador de modelo disponível para a chave) e `DEMO_INTEGRATION_CODE` nas variáveis do processo Node ou no painel do serviço hospedado. O apresentador informa o código no formulário. As credenciais do Gemini ficam no servidor. O modo estático mantém o parecer determinístico.

### Registrar uma execução na Sepolia

O contrato registra somente o hash SHA-256 de uma execução e o número do bloco. O livro local e o recibo assinado continuam verificáveis pelo fluxo existente.

1. Use uma conta de teste autorizada e com ETH da Sepolia. Importe a conta de implantação no keystore local com `cast wallet import sepolia-deployer --interactive`. A conta autorizada a registrar hashes pode ser a mesma ou outra conta de teste financiada.
2. Com o RPC da Sepolia configurado em `SEPOLIA_RPC_URL` e o endereço **público** da conta autorizada em `WRITER_ADDRESS`, execute:

   ```sh
   test "$(cast chain-id --rpc-url "$SEPOLIA_RPC_URL")" = 11155111 &&
     forge create contracts/src/AuditRegistry.sol:AuditRegistry \
       --rpc-url "$SEPOLIA_RPC_URL" --account sepolia-deployer --broadcast \
       --constructor-args "$WRITER_ADDRESS"
   ```

3. Configure no servidor `SEPOLIA_RPC_URL`, `AUDIT_REGISTRY_ADDRESS` com o endereço implantado, `ANCHOR_PRIVATE_KEY` com a chave da conta autorizada e `DEMO_INTEGRATION_CODE` com o código do apresentador. Instale com `npm ci` e inicie com `npm start`. No Render, cadastre os valores no painel **Environment**.
4. Conclua uma execução em modo servidor. Em **Auditoria**, informe o código, clique em **Registrar na blockchain** e aguarde o link para a transação confirmada. Se a confirmação demorar, aguarde antes de tentar novamente. Uma nova consulta reaproveita o registro quando ele já aparece no contrato.

Para verificar tudo localmente, execute `forge test`, inicie `anvil --host 127.0.0.1 --port 18545 --chain-id 11155111` em outro terminal e rode `RUN_ANVIL_TEST=1 node --test test/anchors.test.js`. O teste usa somente a rede local e a conta pública de desenvolvimento padrão do Anvil.

### Produção na Vercel

A Vercel entrega o HTML, o núcleo e as imagens como arquivos estáticos. As rotas `/api/*` usam o mesmo servidor de regras por meio de uma função Node. Conecte um armazenamento **Vercel Blob privado** ao projeto para compartilhar as sessões entre instâncias. Configure `SECRET` com um valor estável e use `BLOB_READ_WRITE_TOKEN` ou a integração OIDC do Blob com `BLOB_STORE_ID`. O armazenamento local e o fluxo do Render seguem usando o servidor Node.

Defina `GEMINI_API_KEY`, `GEMINI_MODEL` e `DEMO_INTEGRATION_CODE` no ambiente de produção do projeto. Sem a configuração da Sepolia, o parecer, o verificador da trilha e os recibos continuam disponíveis.
