// Minimal local-only static server. No unauthenticated audit API or filesystem routing.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';

const ROOT=dirname(fileURLToPath(import.meta.url));
const PORT=Number(process.env.PORT||3000);
if(!Number.isInteger(PORT)||PORT<1||PORT>65535)throw new Error('PORT must be 1–65535');
const FILES=new Map([
  ['/','index.html'],['/index-ui.css','index-ui.css'],['/index-ui.mjs','index-ui.mjs'],['/index-core.mjs','index-core.mjs'],['/index-data.json','index-data.json'],['/research.html','research.html'],['/index.html','index.html'],['/scan.html','scan.html'],['/research.css','research.css'],['/research.mjs','research.mjs'],['/pilot.json','pilot.json'],['/workbench.html','workbench.html'],['/scan.css','scan.css'],['/scan.mjs','scan.mjs'],['/scan-core.mjs','scan-core.mjs'],['/styles.css','styles.css'],
  ['/app.mjs','app.mjs'],['/core.mjs','core.mjs']
]);
const TYPES={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8'};
createServer(async(req,res)=>{
  const headers={
    'X-Content-Type-Options':'nosniff',
    'Referrer-Policy':'no-referrer',
    'Cache-Control':'no-store',
    'Content-Security-Policy':"default-src 'self'; connect-src 'self' https://firstvote-index.vercel.app; script-src 'self'; style-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
  };
  if(!['GET','HEAD'].includes(req.method)){
    res.writeHead(405,{...headers,'Content-Type':'text/plain; charset=utf-8','Allow':'GET, HEAD'}).end('Method not allowed');
    return;
  }
  let pathname;
  try{pathname=new URL(req.url,'http://localhost').pathname}
  catch{res.writeHead(400,headers).end();return}
  const file=FILES.get(pathname);
  if(!file){res.writeHead(404,{...headers,'Content-Type':'text/plain; charset=utf-8'}).end('Not found');return}
  try{
    const body=await readFile(join(ROOT,file));
    const ext=file.slice(file.lastIndexOf('.'));
    res.writeHead(200,{...headers,'Content-Type':TYPES[ext]||'application/octet-stream','Content-Length':body.length});
    res.end(req.method==='HEAD'?undefined:body);
  }catch{
    res.writeHead(500,{...headers,'Content-Type':'text/plain; charset=utf-8'}).end('Cannot read application file');
  }
}).listen(PORT,'127.0.0.1',()=>process.stdout.write('FirstVote Index: http://127.0.0.1:'+PORT+'\n'));
