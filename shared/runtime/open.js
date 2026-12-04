/* Motor de regras compartilhado: roda no servidor (Node) e no navegador (modo local). Sem dependências. */
(function(g,f){if(typeof module=='object')module.exports=f();else g.Core=f()})(this,function(){
'use strict';
const PAD='0'.repeat(64);
