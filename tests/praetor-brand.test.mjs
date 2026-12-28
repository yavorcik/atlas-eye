import assert from 'node:assert/strict';
import test from 'node:test';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

test('Praetor brand, new and legacy routes, logo, and map replay',async()=>{
  const base=process.env.ATLAS_PORTFOLIO_URL||'http://127.0.0.1:4418';
  const child=process.env.ATLAS_PORTFOLIO_URL?null:spawn('./node_modules/.bin/vite',['preview','--host','127.0.0.1','--port','4418','--strictPort'],{stdio:'ignore'});
  let browser;
  try{
    for(let i=0;i<60;i++){try{if((await fetch(base)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
    browser=await chromium.launch({headless:true});
    for(const width of [1440,390,320]){
      const p=await browser.newPage({viewport:{width,height:900}});
      await p.goto(base+'/');
      const card=p.locator('[data-project=gatekeeper]');
      assert.equal(await card.getAttribute('href'),'/praetor/');
      assert.equal(await card.locator('h2').textContent(),'Praetor');
      await card.click();
      await p.waitForURL(base+'/praetor/');
      await p.getByRole('heading',{name:'Praetor',exact:true}).waitFor();
      assert(await p.getByText('AI against AI. Defense against adaptive threats.',{exact:true}).isVisible());
      assert.equal(await p.locator('.defense-loop li').count(),6);
      assert.equal(await p.locator('#defense-in-depth article').count(),6);
      assert.equal(await p.locator('.defense-framework dt').count(),4);
      assert(await p.getByRole('heading',{name:'Working read-only pilot'}).isVisible());
      assert(await p.getByText(/automated containment are not yet verified/).isVisible());
      assert(await p.getByRole('heading',{name:'AI works with us, not for us.'}).isVisible());
      const logo=p.locator('.praetor-mark img');
      await logo.waitFor();
      assert(await logo.evaluate(el=>el.complete&&el.naturalWidth===1536));
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await p.getByText('2. Watch',{exact:true}).click();
      assert(await p.getByRole('heading',{name:'Praetor follows this connection.'}).isVisible());
      assert.equal(await p.locator('.denied:visible').count(),0);
      await p.getByText('3. Review',{exact:true}).click();
      assert.equal(await p.locator('.denied:visible').count(),3);
      assert(await p.getByText(/No device was blocked by Praetor/).isVisible());
      await p.getByText('See the fictional evidence (JSON)').click();
      assert.equal(JSON.parse(await p.locator('pre').innerText()).containment,'none');
      const old=await p.request.get(base+'/gatekeeper/');
      assert(old.ok()&&(await old.text()).includes('<h1>Praetor</h1>'));
      await p.getByRole('link',{name:'View audit details'}).click();
      await p.getByRole('link',{name:'Praetor'}).click();
      await p.waitForURL(base+'/praetor/#gatecheck');
      await p.close();
    }
  }finally{await browser?.close();child?.kill('SIGTERM');}
});
