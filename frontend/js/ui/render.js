const modo=()=>$('#modo').innerHTML=WAKE?'<span class="dot wa"></span>Acordando servidor...':MODE=='servidor'?'<span class="dot ok"></span>Servidor<span class="xs"> conectado</span>':'<span class="dot wa"></span>Modo local';
function R(){modo();
$('#hero').classList.toggle('compact',U.tab!='fam');$('#tag').innerHTML=TAGS[U.tab];$('#chips').innerHTML=U.tab=='aud'?'':chips();$('#stats').innerHTML=stats();$('#ledger').innerHTML=ledger();
$('#app').innerHTML=U.tab=='aud'?vAud():U.tab=='fam'?vFam():U.tab=='por'?vPor():vEv();
document.querySelectorAll('nav button').forEach(x=>{const on=x.dataset.t==U.tab;x.classList.toggle('on',on);on?x.setAttribute('aria-current','page'):x.removeAttribute('aria-current')})}
