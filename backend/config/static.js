function createStaticCatalog(){
 const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png'},PAGES={'/':'index.html','/index.html':'index.html','/core.js':'core.js'};
 /* Imagens da Lina (mascote da Glina): lista fechada, sem navegação de diretórios. */
 for(const n of ['ola','explicando','comparando','alerta','comemorando'])PAGES['/assets/lina/lina-'+n+'.png']='assets/lina/lina-'+n+'.png';
 return {MIME,PAGES};
}

module.exports={createStaticCatalog};
