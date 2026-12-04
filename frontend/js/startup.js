(async()=>{try{const hl=await api('/api/health');if(hl.ok&&hl.d.regras&&hl.d.regras!==Core.rulesHash)toast('O motor de regras deste navegador difere do servidor. Recarregue com Ctrl+F5.',1);const r=await api('/api/state');if(r.ok&&r.d.state){S=r.d.state;MODE='servidor'}}catch(e){}
if(!S){try{S=JSON.parse(localStorage.getItem(K))}catch(e){}if(!S||S.v!==3||!S.fams)S=Core.seed()}R()})();
