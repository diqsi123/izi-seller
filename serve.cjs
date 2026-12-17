// Run with node serve.cjs. Only serve the demo's public files on loopback.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const types = {html:'text/html; charset=utf-8', js:'text/javascript; charset=utf-8', css:'text/css; charset=utf-8', webp:'image/webp', png:'image/png', svg:'image/svg+xml', woff2:'font/woff2'};
const allowed = new Map();
for (const dir of ['','assets','assets/lots','vendor']) {
  for (const file of fs.readdirSync(path.join(__dirname,dir),{withFileTypes:true})) {
    const type = types[path.extname(file.name).slice(1)];
    if (!type || !file.isFile()) continue;
    const name=path.posix.join(dir,file.name);
    allowed.set('/'+name,{type,file:path.join(__dirname,name)});
  }
}
allowed.set('/',allowed.get('/index.html'));
http.createServer((req,res)=>{
  const item=allowed.get(req.url.split('?')[0]);
  if(!item || !['HEAD','GET'].includes(req.method))return res.writeHead(404).end();
  fs.readFile(item.file,(err,bytes)=>{
    if(err)return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':item.type,'Content-Length':bytes.length,'Cache-Control':'no-store'});
    res.end(req.method==='HEAD'?undefined:bytes);
  });
}).listen(4794,'127.0.0.1',()=>console.log('http://127.0.0.1:4794/?v=48'));
