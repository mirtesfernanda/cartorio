O sistema utiliza arquitetura isomórfica baseada em `core.js` (núcleo puro sem dependências externas), consumido tanto pelo cliente estático (`index.html` no GitHub Pages) quanto pelo servidor Node.js (`backend/server.js` no Render).
- `index.html` & `assets/lina/`: Interface client-side e identidade visual da assistente Lina.
- `core.js`: Motor determinístico de regras (Jurisdições A e B), cálculo em centavos inteiros, controle de concorrência/idempotência e trilha de auditoria encadeada por SHA-256.
- `backend/server.js`: API REST stateless com isolamento de sessão (`x-sid`), cabeçalhos de segurança (CSP) e assinatura de recibos.
- `test/`: Suíte automatizada nativa (`node --test`) cobrindo domínio (`core.test.js`) e API (`server.test.js`).
- `docs/`: Documentação técnica e roteiro de avaliação.

## Regras de Jurisdição Fictícia
- **Jurisdição A (`A-1.0`):** Exige 3 documentos, 2 confirmações de pessoas distintas e prazo de contestação (3 dias simulados) sem contestação. Não exige analista; a ação de analista é recusada.
- **Jurisdição B (`B-1.0`):** Exige 4 documentos, 2 confirmações de pessoas distintas, prazo de 5 dias simulados sem contestação e parecer favorável de analista humano (item 4).
