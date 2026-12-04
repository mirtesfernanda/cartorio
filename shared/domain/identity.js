
/* ===== Identidade FICTÍCIA: FA-000000-0 / FB-000000-0; dígito = Σ(dígito_i × (i+1)) mod 10 ===== */
function docErr(k,s){s=String(s||'').trim();const m=/^F([AB])-(\d{6})-(\d)$/.exec(s);if(!m)return `ID fictício em formato inválido (esperado F${k}-000000-0)`;if(m[1]!=k)return 'ID fictício de outra jurisdição';
 let t=0;for(let i=0;i<6;i++)t+=+m[2][i]*(i+1);return t%10==+m[3]?'':'ID fictício com dígito verificador inválido'}

const now=()=>new Date().toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'});
const clip=(s,n)=>String(s==null?'':s).trim().slice(0,n);
const nrm=s=>String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
