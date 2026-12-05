const {J,parecer,comp,compara,ativos,I18N,ESTADOS}=Core;
const OPERADOR='0xB9c084Fd97B1d39B38daA92aC16c41a5D2d7B715',$=s=>document.querySelector(s),K='cartorio-d6-v3';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const gl=(c,l)=>Core.fmt(c,l);
let S,U={pb:null,sf:'all',q:'',tab:'fam',fam:'almeida',edit:null,hist:null,rev:null,msg:''};
const F=()=>S.fams.find(f=>f.id===U.fam),save=()=>{try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}};

const linaExplanations = new Map();
