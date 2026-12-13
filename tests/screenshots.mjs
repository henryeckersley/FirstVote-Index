import {chromium} from 'playwright-core';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
 await page.goto('http://127.0.0.1:3000/workbench.html');
 await page.getByRole('button',{name:'Try an example'}).click();
 await page.getByText(/Fictional example loaded/).waitFor();
 await mkdir('screenshots',{recursive:true});
 await page.screenshot({path:'screenshots/firstvote-filled-form.png',fullPage:true});
 await page.getByRole('button',{name:'Save local audit'}).click();
 await page.getByText(/Saved locally/).waitFor();
 await page.locator('#records').scrollIntoViewIfNeeded();
 await page.screenshot({path:'screenshots/firstvote-records.jpg',type:'jpeg',quality:75});
 await page.screenshot({path:'screenshots/firstvote-desktop.png',fullPage:true});
 for(const width of [390,320]){
   await page.setViewportSize({width,height:844});
   if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))throw Error('Horizontal overflow at '+width+'px');
   if(width===390)await page.screenshot({path:'screenshots/firstvote-mobile.png',fullPage:true});
 }
}finally{await browser.close()}
