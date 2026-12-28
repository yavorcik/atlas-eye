import assert from 'node:assert/strict';
import test from 'node:test';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
test('walkthrough faithfully renders captured checks, stays read-only, and works on phones',async()=>{
 const base=process.env.ATLAS_PORTFOLIO_URL||'http://127.0.0.1:4426';
 const child=process.env.ATLAS_PORTFOLIO_URL?null:spawn('./node_modules/.bin/vite',['preview','--host','127.0.0.1','--port','4426','--strictPort'],{stdio:'ignore'});
 let browser;
 try{
  for(let i=0;i<60;i++){try{if((await fetch(base)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch({headless:true});
  for(const width of [1440,390,320]){
   const p=await browser.newPage({viewport:{width,height:870},reducedMotion:'reduce'});
   const errors=[],nonReads=[],remote=[];
   p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!['GET','HEAD'].includes(r.method())&&!r.url().includes('/cdn-cgi/rum'))nonReads.push(r.url());if(/^https?:/.test(r.url())&&!r.url().startsWith(base)&&!r.url().startsWith('https://static.cloudflareinsights.com/beacon.min.js/'))remote.push(r.url());});
   await p.goto(base+'/praetor/');
   await p.getByRole('link',{name:'Start investigation walkthrough'}).click();
   await p.waitForURL(base+'/praetor/walkthrough/');
   await p.getByText('Investigation simulation.',{exact:true}).waitFor();
   const data=await (await p.request.get(base+'/praetor/walkthrough/replay.json')).json();
   assert.equal(data.investigator.model_status,'accepted suggestion');assert.equal(data.actual_blocks,0);
   await p.getByRole('button',{name:'Start demo'}).click();
   await p.getByRole('button',{name:'Pause'}).click();
   for(let step=0;step<6;step++){
    if(step>0)await p.getByRole('button',{name:'Next →'}).click();
    const expected=data.stages[Math.min(step,4)];
    assert.equal(await p.locator('#case-state').innerText(),step===5?'Review · advice recorded':expected.board_status);
    assert.equal(await p.locator('#receipts li').count(),expected.receipts.length);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width);
    if(step===3){assert.equal(await p.locator('[data-node=lookalike]').getAttribute('data-state'),'excluded');assert.match(await p.locator('#receipt-note').innerText(),/Missing: application/);}
    if(step===4)assert.match(await p.locator('#unknown').innerText(),/Intent, compromise/);
   }
   assert.equal(await p.locator('#next-check').innerText(),data.investigator.next_check);
   assert.match(await p.locator('#end-result').innerText(),/0 actual blocks/);
   await p.getByRole('button',{name:'Compare the approved control'}).click();
   assert.match(await p.locator('#compare-result').innerText(),/Approved — no case/);
   await p.getByRole('button',{name:'Next →'}).click();
   assert.equal(await p.locator('#case-state').innerText(),'THREAT CONFIRMED · scenario');
   assert(await p.locator('#scenario-note').isVisible());
   await p.getByRole('button',{name:'Next →'}).click();
   assert.equal(await p.locator('#case-state').innerText(),'SECURED · scenario');
   assert.match(await p.locator('#end-result').innerText(),/THREAT CONTAINED/);
   assert.equal(await p.locator('#receipt-note').innerText(),'All four source receipts arrived. Excluded: lookalike-d.');
   for(let i=0;i<3;i++)await p.getByRole('button',{name:'← Back'}).click();
   assert.equal(await p.locator('#case-state').innerText(),'Review');
   assert(await p.locator('#scenario-note').isHidden());
   assert(await p.locator('#end-result').isHidden());
   await p.getByRole('button',{name:'Restart demo'}).click();
   assert.equal(await p.locator('#case-state').innerText(),'No case');
   assert.deepEqual(nonReads,[]);assert.deepEqual(remote,[]);assert.deepEqual(errors,[]);
   await p.close();
  }
 }finally{await browser?.close();child?.kill('SIGTERM');}
});
