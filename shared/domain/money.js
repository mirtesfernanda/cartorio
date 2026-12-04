

/* ===== Dinheiro em centavos inteiros (moeda fictícia GL$) =====
   Toda quantia é um inteiro de centavos (GL$ 10,00 = 1000). Taxas em pontos-base (bps; 500 = 5%).
   REGRA DE ARREDONDAMENTO: meio para cima (half-up) sobre valores não negativos, aplicado UMA única vez por operação.
   PENALIDADE/TAXA SIMULADA (explícita, por jurisdição e tipo de saída t):
     custo(t) = min( bruto , round( bruto × bps[t] / 10000 ) + fixo[t] )      líquido = bruto − custo(t)
   Portabilidade e resgate usam a mesma fórmula com parâmetros diferentes (tabela J[k].pen). Bruto = custo + líquido sempre fecha. */
const COTA_C=1000,BPS_DEN=10000;
const half=(num,den)=>Math.floor((num*2+den)/(den*2));
const gross=(f,x)=>f.cotas*x.part*(COTA_C/100);
const pct=bps=>(+(bps/100).toFixed(2))+'%';
function fmt(c,lang){const en=lang=='en',a=Math.abs(c),i=String(Math.floor(a/100)).replace(/\B(?=(\d{3})+(?!\d))/g,en?',':'.');return 'GL$ '+(c<0?'-':'')+i+(en?'.':',')+String(a%100).padStart(2,'0')}
const fee=(k,t,g)=>{const r=J[k].pen[t];return Math.min(g,half(g*r.bps,BPS_DEN)+r.fixo)};
