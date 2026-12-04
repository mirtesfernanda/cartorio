const body=req=>new Promise(r=>{let b='';req.on('data',c=>{b+=c;if(b.length>1e5){b='';req.destroy()}});req.on('end',()=>{try{r(JSON.parse(b||'{}'))}catch(e){r(null)}})});

module.exports={body};
