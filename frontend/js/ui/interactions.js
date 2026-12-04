const reduce=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function T(t){U.tab=t;U.msg='';R();window.scrollTo({top:0,behavior:reduce()?'auto':'smooth'})}
function selF(id){U.fam=id;U.edit=U.hist=U.rev=null;R()}
function openP(k,v){['edit','hist','rev'].forEach(y=>U[y]=y==k?v:null);R();const p=$('[data-panel]');if(p){p.scrollIntoView({block:'center',behavior:reduce()?'auto':'smooth'});const i=p.querySelector('input,select');if(i)i.focus({preventScroll:true})}}
let tt;function toast(m,sticky){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);if(!sticky)tt=setTimeout(()=>t.classList.remove('on'),5500)}
const untoast=()=>{clearTimeout(tt);$('#toast').classList.remove('on')};
