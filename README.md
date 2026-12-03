# Cartório Digital de Beneficiários (Hacklab Glina, desafio D-6)

Aplicação web com frontend em HTML + JavaScript puro e backend em Node.js (sem dependências, sem login, sem instalação para quem testa) para registrar beneficiários de uma estrutura fictícia e conduzir um evento sucessório entre países.

## O que entrega (checklist do D-6)
- **Cadastro e alteração com histórico:** cada mudança cria uma versão e exige nova verificação.
- **Comunicação do evento sucessório:** data do óbito, comunicante e checklist de documentos.
- **Verificação do beneficiário:** checagem automática (documento, e-mail, nome) e revisão humana para exceções. Na demo, James Whitfield tem SSN inválido (área 666), é rejeitado pelo revisor, corrige o cadastro e é verificado.
- **Motor de múltiplas jurisdições:** Brasil e Estados Unidos; une documentos, aplica a maior alíquota e emite parecer justificado com o cálculo passo a passo.
- **Duas saídas:** portabilidade ou resgate, com recibo assinado.
- **Portal do Beneficiário:** aba com aviso no idioma da jurisdição do beneficiário (pt-BR ou en-US) e escolha entre portabilidade e resgate. O acesso é simulado e não exige login.
- **Trilha de auditoria:** registros encadeados por SHA-256, com botões para simular adulteração e verificar a integridade.
- **Duas famílias fictícias:** Almeida (titular BR) e Whitfield (titular US), cada uma com um beneficiário em outro país.
- **Roteiro de demonstração:** o botão "Rodar roteiro de demonstração" reinicia os dados e percorre o fluxo completo das duas famílias, inclusive o caso James Whitfield, narrando cada passo.

## Arquitetura
```
Navegador (index.html)  ──HTTP/JSON──►  server.js (Node, sem dependências)
        │                                    │ autoridade das regras e da trilha
        └── core.js  ◄── mesmo módulo ──────┘ core.js (motor de regras, SHA-256, máquina de estados)
```
- **core.js:** motor compartilhado. Toda mudança de estado passa por uma única função (`apply`) que valida antes de alterar. Roda no servidor e, se ele cair, no navegador.
- **Regras idênticas nos dois lados:** o frontend usa o mesmo `core.js`. Servidor e navegador calculam a impressão digital das regras (`Core.rulesHash`, SHA-256 do código das regras e das tabelas). `GET /api/health` a expõe e a interface avisa se houver divergência.
- **server.js:** API REST, uma sessão isolada por visitante (cabeçalho `x-sid`, até 500 sessões, persistência em `data.json`), limite de 200 requisições por minuto por IP, corpo máximo de 100 KB, validação de entrada e cabeçalhos de segurança.
- **Recibo assinado:** cada saída gera um recibo JSON assinado com HMAC-SHA256 e amarrado ao hash do registro na trilha. Valores em centavos inteiros.
- **Modo local (resiliência):** se o servidor estiver fora do ar, a interface avisa e continua com o mesmo motor no navegador, sem perder o estado.
- **Servidor dormindo:** a API aguarda até 60 s. Após 2,5 s sem resposta, a interface mostra "Acordando servidor..." (selo e aviso) em vez de cair no modo local e perder o recibo assinado.

## Núcleo técnico
- **SHA-256 próprio (FIPS 180-4):** implementação em `core.js`, com constantes geradas por aritmética inteira exata (raízes cúbicas e quadradas dos primeiros primos) e comentadas no código. Validada em `test/core.test.js` contra `crypto.createHash('sha256')` (vetor NIST, bordas de bloco de 55 a 65 bytes, UTF-8 e 1 milhão de bytes).
- **Validação de identidade (apenas dígitos e estrutura):**
  - **CPF:** 11 dígitos, dois dígitos verificadores (módulo 11) e bloqueio de sequências iguais (`111.111.111-11`).
  - **SSN:** bloqueia área `000`, `666` e `900-999`, grupo `00` e série `0000`.
  - **Dados de teste:** todos fictícios, gerados para a demo. Nenhum dado real é usado.
- **Dinheiro em centavos inteiros:** nenhuma conta usa ponto flutuante. US$ 10,00 por cota = `1000` centavos; alíquotas em pontos-base (`800` = 8%).
- **Regra de arredondamento:** meio para cima (half-up), aplicado uma única vez por operação. Retenção = `round(bruto × bps / 10000)`; conversão para reais = `round(centavos USD × 5400 / 1000)` (US$ 1 = R$ 5,40). O líquido é `bruto − retenção`, sem novo arredondamento, então bruto = retenção + líquido sempre fecha.
- **Parecer detalhado:** o resultado traz o passo a passo, por exemplo: "Maior entre 4% e 8% = 8%", "Conformidade cambial: + 2 p.p.", "Alíquota final = 8% + 2 p.p. = 10%".

## API
| Método e rota | Função |
|---|---|
| `GET /api/health` | Estado do serviço e `regras` (impressão digital do motor); com `x-sid`, inclui a cadeia da sessão |
| `GET /api/state` | Estado da sessão |
| `POST /api/action` | `saveB`, `verif`, `rev`, `comunicar`, `chk`, `saida`, `tamper`, `reset` |
| `GET /api/audit/verify` | Verifica a cadeia SHA-256 no servidor |
| `GET /api/receipt/:familia/:beneficiario` | Recibo assinado (valores em centavos) |
| `POST /api/receipt/verify` | Confere assinatura e presença na trilha |

## Como rodar e testar
```
node server.js    # http://localhost:3000 (Node 18+; não precisa de npm install)
node --test       # 15 testes
```
- **test/core.test.js:** SHA-256 contra o `crypto` do Node, CPF, SSN, centavos e arredondamento, parecer, cadeia de auditoria, máquina de estados e fluxo completo (inclui James Whitfield).
- **test/server.test.js:** rotas HTTP (health, sessão, ações, isolamento de sessões, recibo assinado e adulterado, trilha, arquivos estáticos e CSP).
- **CI:** `.github/workflows/ci.yml` roda os testes no Node 18, 20 e 22 a cada push e pull request.

Roteiro manual: botão "Rodar roteiro de demonstração" ou família Almeida > Verificar os dois > Evento sucessório > comunicar óbito > marcar documentos > aba Portal > escolher a saída > baixar o recibo > aba Auditoria (verificar integridade, simular adulteração, verificar recibo).

## Publicar (link público, sem login)
**Opção A, recomendada: tudo no Render.** Crie um Web Service a partir do repositório (o `render.yaml` já configura). O mesmo link serve a interface e a API. O plano gratuito pode levar cerca de 1 minuto para acordar: abra o link antes da banca testar.
**Opção B, mais resiliente:** interface no GitHub Pages e API no Render. No `index.html`, troque `window.API_BASE=""` pela URL do Render e mantenha `core.js` igual ao do servidor (a interface avisa se divergirem). Se o servidor falhar, a interface cai no modo local.
Em ambos os casos, teste os links em aba anônima.

## Design e responsividade
Hero escuro com título bicolor, selos de fatos, contadores, painel do livro de registros, faixa de passos, cards claro/escuro, FAQ, banner de CTA e rodapé escuro.
- **Tipografia:** Sora, licenciada sob a SIL Open Font License 1.1 (OFL), carregada do Google Fonts com fallback para fontes do sistema. O `server.js` libera `fonts.googleapis.com` e `fonts.gstatic.com` na CSP.
- **Breakpoints:** 980 px (colunas viram uma), 720 px (navegação vira barra inferior fixa) e 480 px (grades de uma coluna).
- **Acessibilidade:** link "Ir para o conteúdo", foco visível, `aria-current`, `aria-pressed`, regiões `role=status`/`alert`, alvos de toque de 44 px, `prefers-reduced-motion` e tema escuro automático.
- **Avisos:** mensagens não bloqueantes (toast) no lugar de `alert()`.

## Dados fictícios
Fundo, famílias, beneficiários, CPFs, SSNs, e-mails, regras jurídicas e alíquotas são fictícios e simplificados, criados para a demonstração. Não constituem aconselhamento jurídico, tributário ou financeiro. O endereço de carteira exibido na aba Auditoria é apenas um identificador informativo do operador: a aplicação não conecta carteiras nem envia transações.

## Limites e próximos passos
A trilha é encadeada por SHA-256 e os recibos são assinados pelo servidor, mas quem controla o servidor controla o livro. Em produção: banco de dados com log somente de acréscimo, perfis e autenticação de revisores e beneficiários, validação documental real e ancoragem periódica do hash da cadeia em uma rede pública ou serviço de carimbo de tempo. Não há blockchain nesta versão.

## Declaração de uso de IA
O código, a estrutura e os textos deste projeto foram gerados com apoio do Claude (Anthropic) e revisados pela autora, que é responsável pelo conteúdo submetido. Nenhum código de terceiros foi reaproveitado. As ferramentas de IA foram usadas para: escrita e refatoração do código, testes automatizados, documentação e sugestões de interface. Ajuste este texto se a sua participação for diferente.
