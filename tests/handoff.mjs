import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--no-sandbox']})
try {
 const page=await browser.newPage({viewport:{width:360,height:800}})
 page.setDefaultTimeout(5000)
 await page.goto('http://127.0.0.1:3000/?county=fulton')
 await page.getByText('Fulton County',{exact:true}).waitFor()
 const task='View sample ballot'
 await page.selectOption('#checkpoint',task)
 const url=new URL(await page.locator('.audit a').getAttribute('href'))
 assert.equal(url.origin+url.pathname,'https://henryeckersley.github.io/civic-optics-protocol/')
 const source=await page.locator('#detail .source').getAttribute('href')
 let requests=0
 await page.route('**/api/scan**',route=>{requests++;return route.abort()})
 await page.goto('http://127.0.0.1:8765/'+url.hash)
 assert.equal(await page.inputValue('#task'),task)
 assert.equal(await page.inputValue('#url'),source)
 assert.equal(requests,0)
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await page.click('#run')
 await page.fill('#paste','Find your sample ballot. Enter your county and address to see the races on your ballot. Contact the county election office for help with your registration or your polling location.')
 await page.click('#pasteRun')
 await page.click('#notesPanel summary')
 for(const id of ['json','export']){
  const [file]=await Promise.all([page.waitForEvent('download'),page.click('#'+id)])
  const report=await readFile(await file.path(),'utf8')
  assert.ok(report.includes(task)&&report.includes(source))
 }
 await page.goto('http://127.0.0.1:8765/?new#page=https://example.com&task=invalid')
 assert.equal(await page.inputValue('#url'),'')
 assert.equal(requests,1)
} finally {await browser.close()}
