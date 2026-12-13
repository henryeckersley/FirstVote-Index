import {chromium} from 'playwright-core';import assert from 'node:assert/strict';import {mkdir,readFile} from 'node:fs/promises';
await mkdir('live-screenshots',{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
try{
 for(const [name,url,source] of [['firstvote','https://firstvote-index.vercel.app/','https://vote.gov/register/georgia'],['civic-optics','https://henryeckersley.github.io/civic-optics-protocol/','https://www.usa.gov/passport']]){
  const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true});const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});
  await page.locator('#url').fill(source);await page.locator('#follow').uncheck();await page.getByRole('button',{name:'Scan page'}).click();
  await page.getByText('Scan finished.',{exact:false}).waitFor({timeout:35000});
  assert.ok(Number(await page.locator('#countText').innerText())>=1);
  assert.match(await page.locator('#sourceRegister').innerText(),/Source 1/);
  assert.match(await page.locator('#metadata').innerText(),/source/);
  const downloadEvent=page.waitForEvent('download');await page.getByRole('button',{name:'JSON',exact:true}).click();
  const download=await downloadEvent;const data=JSON.parse(await readFile(await download.path(),'utf8'));assert.ok(data.sources.length===1&&data.sources[0].url.startsWith('https://'));assert.ok(data.sources[0].sha256?.length===64);
  console.log(JSON.stringify({name,title:data.title,coverage:data.coverage,sources:data.sources.map(x=>({title:x.title,url:x.url,sha256:x.sha256}))}));
  await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:'live-screenshots/'+name+'-live-desktop.png',fullPage:true});
  await page.screenshot({path:'live-screenshots/'+name+'-live-viewport.png'});
  await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);await page.screenshot({path:'live-screenshots/'+name+'-live-mobile.png',fullPage:true});
  assert.deepEqual(errors,[]);await context.close();
 }
}finally{await browser.close()}
