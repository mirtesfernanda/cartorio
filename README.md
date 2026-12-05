# Carta Fidelis

**Cartório Digital de Beneficiários · Hacklab Glina — Desafio D-6**

Carta Fidelis organiza indicações de beneficiários, evidências e decisões de sucessão em um fluxo verificável. Em cada etapa, o sistema mostra a regra aplicada, o motivo de um bloqueio e o que ainda depende de revisão humana.

## Demonstração pública

**[Abra a demo em cartafidelis.vercel.app](https://cartafidelis.vercel.app)** · Sem login ou instalação.

Clique em **Rodar roteiro de demonstração** para acompanhar as famílias Almeida e Whitfield, comparar portabilidade e resgate e verificar um recibo de execução. O roteiro principal funciona sem credenciais. Para testar **Explicar com Lina**, use o código de demonstração fornecido pelo apresentador.

## Hacklab Glina — Desafio D-6

Quando uma pessoa descobre que foi indicada como beneficiária, ela precisa entender qual investimento está em jogo, como comprovar o vínculo e em que condições pode solicitar uma saída. Quem confere e executa o processo precisa distinguir a evidência apresentada, a regra aplicável e as autorizações pendentes.

Carta Fidelis propõe um fluxo de sucessão com indicações versionadas, conferência de evidências fictícias, segregação de papéis e decisões justificadas. O Portal do Beneficiário acompanha a jornada de quem recebe a notícia pela primeira vez. A trilha de auditoria permite conferir como o processo chegou à execução.

## Funcionalidades

| Área | O que a demonstração cobre |
| --- | --- |
| **Gestão de beneficiários** | Indicação, edição, revogação com realocação de cotas e histórico de versões. Um evento sucessório bloqueia alterações nas indicações. |
| **Verificação e revisão humana** | Validação de cadastro e de identificador fictício, com encaminhamento das pendências para revisão. |
| **Sucessão** | Comunicação do evento, conferência de documentos fictícios, duas confirmações independentes e tratamento de contestações. |
| **Portal do Beneficiário** | Registro de ciência da indicação, consulta à participação e solicitação de portabilidade ou resgate. A família Whitfield tem portal em inglês. |
| **Portabilidade e resgate** | Comparação de valores bruto, custo e líquido em moeda fictícia. Um operador independente executa a saída permitida. |
| **Auditoria e recibos** | Registro encadeado de ações, verificação de integridade, simulação de adulteração e download de recibos assinados em modo servidor. |

## Lina · Inteligência artificial

**Explicar com Lina** usa o Gemini para resumir o parecer em português. O backend calcula o parecer pelo núcleo determinístico e envia ao modelo somente a jurisdição, a versão da regra, os estados e os itens do parecer. Nomes, identificadores pessoais, documentos, contatos, valores e notas livres ficam fora da solicitação ao provedor.

O modelo devolve um resumo e referências aos itens, que o servidor valida antes de exibir. A saída é consultiva. O núcleo continua responsável pelos requisitos de execução, e as pessoas responsáveis decidem a revisão de cadastro, a análise da Jurisdição B e o resultado de uma contestação. O parecer determinístico continua disponível durante falhas do provedor. [Endpoint de explicação](backend/http/assessment.js) · [Cliente Gemini REST](backend/services/gemini.js)

## Blockchain e integridade criptográfica

| Mecanismo | Finalidade |
| --- | --- |
| **Trilha SHA-256** | Cada registro inclui o hash anterior. O verificador recompõe a cadeia e indica o primeiro elo inconsistente. A trilha usa pseudônimos para os atores. [Implementação](shared/crypto/audit.js) |
| **Recibo HMAC-SHA256** | O servidor assina o JSON do recibo, incluindo o número e o hash do registro de execução. A API verifica a assinatura e informa se o registro está presente na trilha da sessão. [Implementação](backend/server.js) |
| **Ancoragem opcional em Ethereum Sepolia** | O backend usa viem para enviar o hash SHA-256 de uma execução concluída como `bytes32`. O contrato Solidity `AuditRegistry` restringe o registro a um emissor autorizado, rejeita hashes nulos ou duplicados e emite `Anchored(bytes32)`. [Serviço de ancoragem](backend/services/anchors.js) · [Contrato](contracts/src/AuditRegistry.sol) |

A transação publica apenas o hash da execução. O contrato associa esse hash ao bloco de registro, sem armazenar documentos, nomes ou valores. Com o endereço do contrato e o hash do recibo, é possível verificar a publicação do digest na rede. A assinatura HMAC do recibo continua sendo validada pelo servidor.

**Status da submissão:** o fluxo de ancoragem foi validado no Anvil local. A demo pública mantém a Sepolia desabilitada e exibe uma mensagem de indisponibilidade ao tentar registrar uma execução. O livro e os recibos continuam verificáveis na própria aplicação.

## Arquitetura

```mermaid
flowchart LR
    Usuario["Navegador"]
    CDN["Vercel CDN"]
    UI["HTML, CSS e JavaScript"]
    Core["Núcleo determinístico compartilhado"]
    API["API Node.js<br/>Vercel Function"]
    Blob["Vercel Blob privado<br/>Sessões e trilhas"]
    Gemini["Gemini REST<br/>Explicação consultiva"]
    Sepolia["AuditRegistry em Sepolia<br/>Integração opcional"]

    CDN -->|"Entrega estática"| UI
    Usuario --> UI
    UI -->|"JSON e x-sid"| API
    UI -->|"Execução local"| Core
    API -->|"Aplica regras e verifica a trilha"| Core
    API <-->|"Lê e grava sessões"| Blob
    API -->|"Envia fatos do parecer"| Gemini
    API -.->|"Envia digest via viem"| Sepolia
```

```mermaid
sequenceDiagram
    actor Pessoa as Apresentador
    participant UI as Interface web
    participant API as API Node.js
    participant Core as Núcleo determinístico
    participant Blob as Vercel Blob privado
    participant Gemini
    participant Rede as Sepolia (opcional)

    Pessoa->>UI: Conduz o caso sucessório
    UI->>API: Envia ação da sessão
    API->>Blob: Lê estado e versão
    API->>Core: Valida e aplica a ação
    API->>Blob: Persiste estado e trilha
    API-->>UI: Retorna estado atualizado
    opt Explicação solicitada
        UI->>API: Solicita explicação
        API->>Core: Calcula o parecer
        API->>Gemini: Envia fatos selecionados
        Gemini-->>API: Retorna resumo e itens
        API-->>UI: Exibe explicação consultiva
    end
    opt Ancoragem habilitada após a execução
        UI->>API: Solicita ancoragem
        API->>Rede: Registra o hash da execução
        Rede-->>API: Retorna transação e evento
        API-->>UI: Exibe o link após confirmação
    end
```

O navegador e o backend usam o mesmo `core.js` gerado. O endpoint de saúde expõe `Core.rulesHash` para identificar divergências entre as versões. Sem acesso à API, o navegador pode continuar em modo local com `localStorage`, sem as integrações remotas e sem a emissão de recibos HMAC.

## Tecnologias por camada

| Camada | Tecnologias |
| --- | --- |
| Interface | HTML, CSS responsivo e JavaScript nativo |
| API e regras | Node.js, módulo HTTP nativo e núcleo JavaScript compartilhado |
| Criptografia | SHA-256 no núcleo compartilhado e HMAC-SHA256 no servidor com `node:crypto` |
| IA | Gemini REST com `fetch` nativo e resposta JSON estruturada |
| Sessões | Vercel Blob privado em produção. Em execução convencional, memória e persistência em `data.json` |
| Blockchain | Ethereum Sepolia, Solidity 0.8.30, viem 2.58.10, Foundry e Anvil |
| Build e entrega | Montagem por script Node, npm, GitHub Actions e Vercel. Manifesto Render disponível para execução convencional |

## Regras de negócio

As famílias Almeida e Whitfield representam jurisdições inteiramente fictícias. Os valores e prazos são de simulação. O sistema organiza evidências para fins educacionais e não oferece aconselhamento jurídico nem substitui decisões judiciais ou cartorárias.

| Regra | A · Almeida (`A-1.0`) | B · Whitfield (`B-1.0`) |
| --- | --- | --- |
| **1. Documentos** | Comunicação do evento, comprovação de vínculo e conferência documental | Os três documentos da A, mais declaração de conformidade |
| **2. Confirmações** | Duas pessoas distintas, independentes de quem comunicou | Mesmo requisito |
| **3. Contestação** | Três dias simulados e nenhuma contestação aberta | Cinco dias simulados e nenhuma contestação aberta |
| **4. Analista humano** | Dispensado | Aprovação de analista independente obrigatória |
| **Taxa de portabilidade** | 0,5% do bruto | 1% do bruto + GL$ 5,00 |
| **Penalidade de resgate** | 5% do bruto + GL$ 10,00 | 8% do bruto + GL$ 25,00 |

As cotas dos beneficiários ativos precisam somar 100% para comunicar o evento. A solicitação de saída exige cadastro verificado e conferência dos documentos. A execução exige a solicitação, os requisitos da jurisdição e um operador independente. Uma contestação dentro do prazo suspende a operação até decisão humana. O caso é concluído quando todos os beneficiários ativos têm uma saída executada.

Os cálculos usam centavos inteiros. O custo é o menor valor entre o bruto e a soma da parcela percentual arredondada com a parcela fixa. O líquido é o bruto menos o custo. Os destinos simulados são a carteira de custódia aprovada para portabilidade e a conta de liquidação para resgate. [Regras e parâmetros](shared/domain/jurisdictions.js) · [Ações do domínio](shared/domain/actions.js) · [Cálculos](shared/domain/money.js)

## Roteiro para avaliação

1. Abra a [demo pública](https://cartafidelis.vercel.app) e clique em **Rodar roteiro de demonstração**. O roteiro percorre as duas famílias e inclui bloqueios previstos, como confirmação duplicada, prazo pendente e ausência de aprovação do analista.
2. Observe **Whitfield (B)**. Mesmo após as duas confirmações e o encerramento do prazo, o item 4 impede a execução até a aprovação humana. Em **Evento sucessório**, consulte o **Parecer justificado** e **Ver Documentos Fictícios do Caso**.
3. Compare **Portabilidade vs. Resgate**. Para ver a jornada de quem não sabia da indicação, selecione **Almeida** e abra o **Portal do Beneficiário** de Helena Costa.
4. Se tiver o código do apresentador, clique em **Explicar com Lina** no parecer. O resumo é gerado a partir do estado atual do caso.
5. Após uma execução, baixe o **recibo assinado**. Na aba **Auditoria**, cole o JSON original no verificador de recibos e use **Verificar Integridade SHA-256**.
6. Por último, clique em **Simular Adulteração** e verifique novamente a cadeia para localizar a quebra. Use o roteiro outra vez para reiniciar a sessão de demonstração.

## Estrutura do repositório

| Caminho | Responsabilidade |
| --- | --- |
| [`frontend/`](frontend/) | Fontes HTML, estilos, estado do navegador, telas, cliente HTTP e roteiro |
| [`shared/`](shared/) | Regras de negócio, jurisdições, valores, dados fictícios e criptografia |
| [`backend/`](backend/) | Servidor HTTP, avaliação com Gemini, recibos, Sepolia e sessões Vercel |
| [`api/dispatch.js`](api/dispatch.js) | Entrada da Vercel Function para rotas `/api/*` |
| [`contracts/`](contracts/) | Contrato `AuditRegistry` e testes Solidity |
| [`test/`](test/) | Testes Node de domínio, autorização, API e integrações |
| [`assets/lina/`](assets/lina/) e [`docs/`](docs/) | Imagens da Lina e documentação complementar |
| [`config/delivery.json`](config/delivery.json) e [`scripts/assemble.cjs`](scripts/assemble.cjs) | Ordem de concatenação e verificação dos artefatos |
| [`index.html`](index.html) e [`core.js`](core.js) | Artefatos gerados e versionados |
| [`vercel.json`](vercel.json), [`render.yaml`](render.yaml) e [`foundry.toml`](foundry.toml) | Configurações de entrega e compilação do contrato |

## Execução local

Use **Node.js 18 ou superior** e npm para o servidor local. Para os testes de contrato, instale também o Foundry. A integração de armazenamento da Vercel usa o SDK do Blob, que exige Node.js 20 ou superior.

```sh
npm ci
node scripts/assemble.cjs --check
npm start
```

Abra [http://localhost:3000](http://localhost:3000). O fluxo determinístico funciona sem configuração externa. Depois de alterar fontes em `frontend/` ou `shared/`, rode `node scripts/assemble.cjs` para atualizar os artefatos correspondentes.

### Variáveis de ambiente

Defina os valores no ambiente do processo Node ou nas configurações do serviço hospedado. `npm start` lê as variáveis já exportadas. Use apenas dados fictícios e mantenha chaves, códigos e arquivos `.env` fora do Git.

| Variável | Uso |
| --- | --- |
| `PORT`, `DATA_DIR` | Porta local, padrão `3000`, e diretório para `data.json` |
| `SECRET` | Segredo estável para pseudônimos e assinaturas dos recibos. Obrigatório na Vercel |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Chave de servidor e identificador do modelo. A produção foi verificada com `gemini-3.8-flash` |
| `DEMO_INTEGRATION_CODE` | Código do apresentador para operações que consomem quota ou gás |
| `BLOB_READ_WRITE_TOKEN` ou `BLOB_STORE_ID` | Acesso ao Vercel Blob privado. A opção por ID usa a integração OIDC da Vercel |
| `SEPOLIA_RPC_URL`, `ANCHOR_PRIVATE_KEY`, `AUDIT_REGISTRY_ADDRESS` | Opcionais para ancoragem. RPC da Sepolia, chave do emissor autorizado e endereço do contrato implantado |

## Referência da API

A API usa JSON e o cabeçalho `x-sid` para identificar a sessão de demonstração. O identificador aceita de 8 a 64 letras, números ou hífens. `GET /api/health` também funciona sem sessão. As rotas de Gemini e de ancoragem exigem `x-demo-code` e aplicam limites de uso.

| Método e rota | Entrada e resultado |
| --- | --- |
| `GET /api/health` | Disponibilidade e hash das regras. Com sessão, inclui o resultado da verificação da cadeia. |
| `GET /api/state` | Retorna `{ state }` para a sessão. |
| `POST /api/action` | Recebe `{ type, p }`. Retorna o estado atualizado e `dup` em caso de sucesso. Aceita `Idempotency-Key` para repetir a resposta sem reaplicar a ação. |
| `POST /api/assessment/explain` | Recebe `{ familyId, beneficiaryId }`. Retorna `{ provider, model, summary, itemRefs }`. |
| `GET /api/audit/verify` | Retorna a integridade da cadeia, a quantidade de registros e o primeiro elo inconsistente quando aplicável. |
| `POST /api/audit/anchors` | Recebe `{ familyId, beneficiaryId }`. Após confirmar a transação, retorna `{ digest, chainId, registry, status, txHash }`. Sem configuração de rede, fica indisponível. |
| `GET /api/receipt/:familia/:beneficiario` | Retorna o recibo de uma saída executada com `payload`, `algoritmo` e `assinatura`. |
| `POST /api/receipt/verify` | Recebe o recibo original e retorna `{ ok, naTrilha }`. |
| `GET /assets/lina/lina-*.png` | Entrega as seis imagens usadas pela interface. |

As ações de `POST /api/action` são `saveB`, `revogar`, `verif`, `rev`, `ciente`, `comunicar`, `chk`, `confirmar`, `avancar`, `contestar`, `analisar`, `decidir`, `solicitar`, `executar`, `tamper` e `reset`. [API Node.js](backend/server.js)

## Testes e validação

```sh
npm test
node scripts/assemble.cjs --check
forge test
```

Na validação local, passaram 40 testes Node, incluindo a integração com Anvil, e 5 testes Foundry. O GitHub Actions executa a suíte Node nas versões 18, 20 e 22 e roda os testes de contrato em um job separado. A cobertura inclui cálculos em centavos, regras A e B, segregação de papéis, concorrência, idempotência, integridade da trilha, verificação de recibos, respostas Gemini simuladas e persistência de sessões da Vercel. [Pipeline de CI](.github/workflows/ci.yml)

Para o teste completo de ancoragem, rode `forge test` para compilar o contrato, inicie o Anvil em um terminal separado e execute o teste de integração. Ele usa apenas a rede local.

```sh
anvil --host 127.0.0.1 --port 18545 --chain-id 11155111
# Em outro terminal
RUN_ANVIL_TEST=1 node --test test/anchors.test.js
```

**Validação em produção:** o roteiro completo passou em Chromium nas duas jurisdições. O teste confirmou o bloqueio da B antes da aprovação humana, a persistência entre requisições, o download e a verificação do recibo, uma resposta real do Gemini e a continuidade do fluxo com a Sepolia indisponível.

## Produção na Vercel

1. Importe o repositório na Vercel e use [`vercel.json`](vercel.json). O build verifica os artefatos e prepara HTML, JavaScript e imagens para entrega estática. A Vercel encaminha `/api/*` à função Node.
2. Conecte um **Vercel Blob privado** e configure `SECRET`. As sessões persistem entre instâncias da função. Gravações condicionais por ETag evitam que atualizações concorrentes sobrescrevam o mesmo estado.
3. Configure as variáveis de Gemini no ambiente de produção e publique o projeto. Verifique `/api/health` e execute o roteiro no domínio público.
4. Se for habilitar a Sepolia, implante [`AuditRegistry`](contracts/src/AuditRegistry.sol) com o endereço do emissor autorizado e configure as três variáveis de rede e assinatura. Use uma conta de teste financiada e confirme a rede `11155111` antes de implantar. A configuração da demo pública mantém essa integração desabilitada.

<details>
<summary>Comandos para implantação opcional do contrato na Sepolia</summary>

Defina `SEPOLIA_RPC_URL` e `WRITER_ADDRESS` no terminal. `WRITER_ADDRESS` é o endereço público do emissor que o backend usará para ancoragem.

```sh
cast wallet import sepolia-deployer --interactive
test "$(cast chain-id --rpc-url "$SEPOLIA_RPC_URL")" = 11155111 &&
  forge create contracts/src/AuditRegistry.sol:AuditRegistry \
    --rpc-url "$SEPOLIA_RPC_URL" --account sepolia-deployer --broadcast \
    --constructor-args "$WRITER_ADDRESS"
```

Use o endereço implantado como `AUDIT_REGISTRY_ADDRESS`. Com a integração configurada, a aba **Auditoria** exibe o link do Etherscan após confirmar o evento do contrato.

</details>

## Limitações do MVP

- Papéis e identidades são simulados. O identificador de sessão não equivale à autenticação de uma pessoa, e o código do apresentador protege apenas os recursos de IA e ancoragem.
- Documentos e notificações são simulações. O fluxo não recebe arquivos reais, não executa OCR e não transfere ativos financeiros.
- A trilha detecta inconsistências no livro apresentado. A assinatura HMAC depende do servidor, e a ancoragem opcional comprova a publicação de um digest. Esses mecanismos não atestam a veracidade das declarações ou o valor jurídico dos documentos.
- O modelo de IA pode produzir imprecisões. O parecer determinístico e as etapas de revisão humana continuam visíveis para conferência.
- As jurisdições fictícias usam um relógio simulado e uma regra por família. A demonstração não trata conflitos entre leis reais.

## Contribuidores, uso de IA e licenças

- **Mirtes Fernanda Dutra da Silva** e **Tomás Araújo** constam no histórico de contribuições. [Histórico do projeto](https://github.com/mirtesfernanda/cartorio/graphs/contributors)
- **Uso de IA no desenvolvimento.** A declaração original registra apoio de Claude (Anthropic) na geração de código, estrutura e textos, com revisão pela autora. Codex também auxiliou na implementação, nos testes e na documentação. O Gemini é a integração de IA usada pelo aplicativo.
- **Licenças e créditos.** O código é declarado como MIT no projeto. A fonte Sora usa a SIL Open Font License 1.1. A mascote Lina e as imagens do kit Hacklab Glina 2026 seguem os termos do `LEIA-ME` do kit. [Metadados do pacote](package.json)

**Referências técnicas:** [OWASP Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) · [OWASP Logging Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) · [W3C Verifiable Credentials Data Model](https://www.w3.org/TR/vc-data-model/)
