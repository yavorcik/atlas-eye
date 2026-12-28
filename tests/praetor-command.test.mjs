import assert from 'node:assert/strict';
import test from 'node:test';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
test('command theater dispatches and returns agents, preserves evidence and works on desktop and mobile',async()=>{
 const base=process.env.ATLAS_PORTFOLIO_URL||'http://127.0.0.1:4432';
 const child=process.env.ATLAS_PORTFOLIO_URL?null:spawn('./node_modules/.bin/vite',['preview','--host','127.0.0.1','--port','4432','--strictPort'],{stdio:'ignore'});
 let browser;
 try{
  for(let i=0;i<60;i++){try{if((await fetch(base)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch({headless:true,args:['--mute-audio']});
  for(const width of [1440,390]){
   const p=await browser.newPage({viewport:{width,height:950}});
   await p.goto(base+'/praetor/walkthrough/?legion=5');
   await p.getByRole('button',{name:'Start demo'}).click();
   assert.equal(await p.locator('[data-agent=network]').count(),1);
   assert.equal(await p.locator('#commander-character').getAttribute('href'),'/praetor/walkthrough/legion/commander.webp');
   assert.equal(await p.locator('[data-agent=network] image').getAttribute('href'),'/praetor/walkthrough/legion/specialist.webp');
   await p.waitForFunction(()=>Array.from(document.querySelectorAll('.specialist-portrait')).every(i=>i.complete&&i.naturalWidth>0));
   assert.equal(await p.locator('.specialist-portrait').count(),5);
   assert.match(await p.locator('#squad-count').innerText(),/1 deployed/);
   await p.waitForFunction(()=>document.querySelector('#squad-count').textContent.startsWith('0 deployed'),{},{timeout:8000});
   assert.equal(await p.locator('#proof-count').innerText(),'1 / 4 receipts linked');
   await p.getByRole('button',{name:'Next →'}).click();
   assert.equal(await p.locator('[data-agent=identity]').count(),1);
   await p.getByRole('button',{name:'Next →'}).click();
   assert.equal(await p.locator('#agent-fleet .agent-token').count(),2);
   assert.equal(await p.locator('#proof-count').innerText(),'3 / 4 receipts linked');
   await p.getByRole('button',{name:'Next →'}).click();
   assert.match(await p.locator('#command-order').innerText(),/unrelated signal/);
   await p.getByRole('button',{name:'Next →'}).click();
   assert.equal(await p.locator('#proof-count').innerText(),'4 / 4 receipts linked');
   await p.getByRole('button',{name:'Next →'}).click();
   assert.equal(await p.locator('[data-agent=investigator]').count(),1);
   await p.waitForFunction(()=>document.querySelector('#command-seal').textContent==='REPORT READY',{},{timeout:8000});
   assert.match(await p.locator('#end-result').innerText(),/0 actual blocks/);
   await p.getByRole('button',{name:'Next →'}).click();
   assert.equal(await p.locator('#case-state').innerText(),'THREAT CONFIRMED · scenario');
   assert.equal(await p.locator('#agent-fleet .agent-token').count(),2);
   await p.getByRole('button',{name:'Next →'}).click();
   assert.equal(await p.locator('#case-state').innerText(),'SECURED · scenario');
   assert.match(await p.locator('#end-result').innerText(),/THREAT CONTAINED/);
   assert(await p.locator('#scenario-note').isVisible());
   await p.waitForFunction(()=>document.querySelector('#command-seal').textContent==='SECURED',{}, {timeout:8000});
   await p.waitForFunction(()=>getComputedStyle(document.querySelector('#containment-lock')).opacity==='1',{}, {timeout:3000});
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width);
   await p.close();
  }
 }finally{await browser?.close();child?.kill('SIGTERM');}
});
