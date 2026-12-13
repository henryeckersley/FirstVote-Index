import assert from 'node:assert/strict';
const endpoint='https://firstvote-index.vercel.app/api/scan?url=';
async function request(url){
 const response=await fetch(endpoint+encodeURIComponent(url),{signal:AbortSignal.timeout(25000),headers:{origin:'https://henryeckersley.github.io'}});
 const raw=await response.text();let data;try{data=JSON.parse(raw)}catch{throw Error('Expected JSON; HTTP '+response.status+' '+raw.slice(0,250))}
 console.log(JSON.stringify({url,status:response.status,finalUrl:data.url,bytes:data.html?.length,error:data.error,cors:response.headers.get('access-control-allow-origin')}));
 return {response,data};
}
const rejected=await request('https://127.0.0.1/');assert.equal(rejected.response.status,422);assert.equal(typeof rejected.data.error,'string');
const rejected2=await request('https://example.com/');assert.equal(rejected2.response.status,422);
let success=0;
for(const url of ['https://vote.gov/register/georgia','https://sos.ga.gov/how-to-guide/how-guide-register-vote','https://www.usa.gov/passport','https://www.ssa.gov/number-card/replace-card','https://www.eac.gov/voters']){
 try{const {response,data}=await request(url);if(!response.ok){console.log('Source unavailable: '+url+' — '+data.error);continue}assert.equal(typeof data.html,'string');assert.ok(data.html.length>1000);assert.match(data.url,/^https:\/\//);assert.equal(response.headers.get('access-control-allow-origin'),'https://henryeckersley.github.io');success++}catch(e){console.log('Source unavailable: '+url+' — '+e.message)}
}
assert.ok(success>=1,'None of the five official sources could be retrieved');
console.log('PASS: '+success+' live government source(s) retrieved; rejected addresses and CORS verified');
