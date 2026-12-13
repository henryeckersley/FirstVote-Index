import https from 'node:https';
import {resolve4} from 'node:dns/promises';
import {isIP} from 'node:net';
const MAX=750000;
export function publicIPv4(address){
 if(isIP(address)!==4)return false;
 const [a,b,c]=address.split('.').map(Number);
 return !(a===0||a===10||a===127||a>=224||(a===100&&b>=64&&b<=127)||(a===169&&b===254)||(a===172&&b>=16&&b<=31)||(a===192&&(b===168||b===0||b===88))||(a===198&&(b===18||b===19||b===51&&c===100))||(a===203&&b===0&&c===113));
}
export function allowedURL(value){
 let u;try{u=new URL(value)}catch{throw Error('Enter a valid HTTPS government page URL.')}
 if(u.protocol!=='https:'||u.username||u.password||u.port&&u.port!=='443'||isIP(u.hostname)||!(/^[a-z0-9.-]+\.gov$/i.test(u.hostname)||/^[a-z0-9.-]+\.[a-z]{2}\.us$/i.test(u.hostname))||u.href.length>2000)throw Error('Automatic retrieval supports public HTTPS .gov and state .us websites. For other domains, paste the page text or HTML.');
 u.hash='';return u;
}
async function retrieve(value,deadline,redirects=0){
 const url=allowedURL(value);
 if(redirects>3)throw Error('Too many redirects.');
 const left=deadline-Date.now();if(left<500)throw Error('Source retrieval timed out.');
 let timeout;
 const addresses=await Promise.race([resolve4(url.hostname),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('DNS lookup timed out.')),Math.min(left,3500))})]).finally(()=>clearTimeout(timeout));
 if(!addresses.length||addresses.some(x=>!publicIPv4(x)))throw Error('Source does not resolve to public internet addresses.');
 const ip=addresses[0];
 const response=await new Promise((resolve,reject)=>{
  const remaining=deadline-Date.now();if(remaining<300){reject(Error('Source retrieval timed out.'));return}
  let timer;
  const req=https.request(url,{method:'GET',agent:false,servername:url.hostname,lookup:(_hostname,options,callback)=>{if(options?.all)callback(null,[{address:ip,family:4}]);else callback(null,ip,4)},headers:{'User-Agent':'CivicEvidenceScanner/1.0 (single public page retrieval)','Accept':'text/html,application/xhtml+xml,text/plain;q=0.8','Accept-Encoding':'identity'}},res=>{
   const status=res.statusCode||0;
   if([301,302,303,307,308].includes(status)){res.resume();if(!res.headers.location){reject(Error('Source redirected without a location.'));return}resolve({redirect:res.headers.location});return}
   if(status<200||status>=300){res.resume();reject(Error('The source returned HTTP '+status+'.'));return}
   const type=String(res.headers['content-type']||'');
   if(!/^(?:text\/html|application\/xhtml\+xml|text\/plain)(?:;|$)/i.test(type)){res.resume();reject(Error('The source is not HTML or plain text.'));return}
   if(res.headers['content-encoding']&&res.headers['content-encoding']!=='identity'){res.resume();reject(Error('The source returned an unsupported encoding.'));return}
   let bytes=0;const parts=[];
   res.on('data',chunk=>{bytes+=chunk.length;if(bytes>MAX){res.destroy(Error('Page exceeds 750 KB. Paste a relevant excerpt instead.'));return}parts.push(chunk)});
   res.on('error',reject);res.on('end',()=>resolve({html:Buffer.concat(parts).toString('utf8'),url:url.href}));
  });
  timer=setTimeout(()=>req.destroy(Error('Source retrieval timed out.')),remaining);
  req.on('error',reject);req.on('close',()=>clearTimeout(timer));req.end();
 });
 if(response.redirect)return retrieve(new URL(response.redirect,url).href,deadline,redirects+1);
 return response;
}
const origins=new Set(['https://henryeckersley.github.io','https://firstvote-index.vercel.app','https://firstvote-index-sameckersley-7888.vercel.app','http://127.0.0.1:3000','http://localhost:3000','http://127.0.0.1:8765','http://localhost:8765']);
export default async function handler(req,res){
 const origin=req.headers.origin;
 if(origin&&origins.has(origin))res.setHeader('Access-Control-Allow-Origin',origin);
 res.setHeader('Vary','Origin');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','no-store');
 if(req.method==='OPTIONS'){res.setHeader('Access-Control-Allow-Methods','GET, OPTIONS');return res.status(204).end()}
 if(req.method!=='GET')return res.status(405).json({error:'Only GET is allowed.'});
 if(origin&&!origins.has(origin))return res.status(403).json({error:'Origin not supported.'});
 const url=typeof req.query?.url==='string'?req.query.url:'';
 try{const data=await retrieve(url,Date.now()+10500);return res.status(200).json({...data,capturedAt:new Date().toISOString()})}
 catch(e){return res.status(422).json({error:String(e.message||'Source retrieval failed.').slice(0,220)})}
}
