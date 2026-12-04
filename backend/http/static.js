const fs=require('fs'),path=require('path');

function serveStatic(u,res,root,MIME,PAGES){
 const f=PAGES[u.pathname];if(!f){res.writeHead(404);return res.end('Não encontrado')}
 let data;try{data=fs.readFileSync(path.join(root,f))}catch(e){res.writeHead(500);return res.end('Arquivo indisponível')}
 res.writeHead(200,{'content-type':MIME[path.extname(f)],'x-content-type-options':'nosniff','cache-control':f.endsWith('.png')?'public, max-age=86400':'no-cache','content-security-policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; connect-src *"});res.end(data)
}

module.exports={serveStatic};
