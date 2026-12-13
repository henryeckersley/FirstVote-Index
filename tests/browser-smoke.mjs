import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';

const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
const context=await browser.newContext({acceptDownloads:true});
const page=await context.newPage();
const exceptions=[];
page.on('pageerror',e=>exceptions.push(e.message));
const BASE=process.env.BASE_URL||'http://127.0.0.1:3000/';
try{
  await page.goto(BASE+'workbench.html',{waitUntil:'networkidle'});
  assert.match(await page.title(),/FirstVote Index/);
  assert.equal(await page.locator('#recordCount').innerText(),'0');
  assert.equal(await page.locator('#reportGrid .report-card').count(),0);
  await page.locator('[name=jurisdiction]').fill('Example County');
  await page.locator('[name=state]').fill('Georgia');
  await page.locator('[name=task]').fill('Find out how to register');
  await page.locator('[name=officialUrl]').fill('https://example.gov/official-election-office');
  await page.locator('[name=registration]').selectOption('4');
  await page.locator('[name=absentee]').selectOption('3');
  await page.locator('[name=education]').selectOption('5');
  await page.locator('[name=usability]').selectOption('4');
  await page.locator('[name=notes]').fill('I inspected the official page and independently verified the application steps.');
  await page.locator('[name=reviewed]').check();
  await page.getByRole('button',{name:'Save local audit'}).click();
  assert.equal(await page.locator('#recordCount').innerText(),'1');
  assert.equal(await page.locator('#reviewCount').innerText(),'1');
  assert.equal(await page.locator('.report-card').count(),1);
  assert.match(await page.locator('.report-card').innerText(),/4.00 \/ 5/);
  assert.equal(await page.locator('.report-card .chip').innerText(),'Reviewed');

  await page.reload({waitUntil:'networkidle'});
  assert.equal(await page.locator('#recordCount').innerText(),'1','Storage must survive reload');
  await page.getByRole('button',{name:'Edit',exact:true}).click();
  await page.locator('[name=registration]').selectOption('5');
  await page.getByRole('button',{name:'Save changes'}).click();
  assert.match(await page.locator('.report-card .card-score').innerText(),/^4\.25 \/ 5\s+Four equally weighted criteria$/);

  const downloadJson=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export JSON'}).click();
  const archive=await downloadJson;
  const exported=JSON.parse(await readFile(await archive.path(),'utf8'));
  assert.equal(exported.schema,'firstvote-index/2');
  assert.equal(exported.audits.length,1);
  assert.equal(exported.audits[0].registration,5);

  const downloadedCSV=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export CSV'}).click();
  const csv=await downloadedCSV;
  const csvText=await readFile(await csv.path(),'utf8');
  assert.match(csvText,/Reviewed/);

  await page.getByRole('button',{name:'Clear all'}).click();
  page.once('dialog',d=>d.accept());
  await page.getByRole('button',{name:'Clear all'}).click();
  assert.equal(await page.locator('#recordCount').innerText(),'0');

  page.once('dialog',d=>d.accept());
  await page.locator('#importFile').setInputFiles({name:'archive.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(exported))});
  await page.getByText(/Imported 1 records/).waitFor();
  assert.equal(await page.locator('#recordCount').innerText(),'1');

  // Script-looking text must be rendered as literal text, never as HTML.
  await page.locator('[name=jurisdiction]').fill('<img src=x onerror=alert(1)>');
  await page.locator('[name=state]').fill('Georgia');
  await page.locator('[name=task]').fill('Test untrusted form content');
  await page.locator('[name=registration]').selectOption('1');
  await page.locator('[name=absentee]').selectOption('1');
  await page.locator('[name=education]').selectOption('1');
  await page.locator('[name=usability]').selectOption('1');
  await page.locator('[name=reviewed]').uncheck();
  await page.getByRole('button',{name:'Save local audit'}).click();
  assert.equal(await page.locator('#recordCount').innerText(),'2');
  assert.equal(await page.locator('.report-card img').count(),0);
  assert.match(await page.locator('#reportGrid').innerText(),/<img src=x onerror=alert\(1\)>/);
  assert.equal(await page.locator('.report-card .chip.draft').count(),1);

  await page.locator('#search').fill('Example County');
  assert.equal(await page.locator('.report-card').count(),1);
  await page.locator('#search').fill('');
  await page.locator('#filter').selectOption('draft');
  assert.equal(await page.locator('.report-card').count(),1);
  await page.locator('#filter').selectOption('all');

  await page.locator('.report-card').first().getByRole('button',{name:'Delete'}).click();
  page.once('dialog',d=>d.accept());
  await page.locator('.report-card').first().getByRole('button',{name:'Delete'}).click();
  assert.equal(await page.locator('#recordCount').innerText(),'1');

  const forbidden=await context.request.get(BASE+'../README.md');
  assert.ok([403,404].includes(forbidden.status()));
  const api=await context.request.post(BASE+'api/audits',{data:{malicious:true}});
  assert.equal(api.status(),405);
  for(const width of [390,320]){
    await page.setViewportSize({width,height:844});
    const extent=await page.evaluate(()=>({document:document.documentElement.scrollWidth,window:window.innerWidth}));
    assert.ok(extent.document<=extent.window+1,'Horizontal overflow at '+width+'px: '+JSON.stringify(extent));
    assert.equal(await page.locator('#auditForm').isVisible(),true);
    assert.equal(await page.locator('#reportGrid').isVisible(),true);
  }
  await page.setViewportSize({width:1280,height:720});
  assert.deepEqual(exceptions,[]);
  process.stdout.write('PASS: browser save, persistence, edit, export, import, safe rendering, filters, deletion and server boundaries\n');
} finally {await browser.close()}
