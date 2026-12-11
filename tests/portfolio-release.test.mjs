import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import test from 'node:test';
import {chromium} from 'playwright';

test('public portfolio and dedicated Nuclear page preserve existing routes',async()=>{
 const base=process.env.ATLAS_PORTFOLIO_URL||'http://127.0.0.1:4391';
 const child=process.env.ATLAS_PORTFOLIO_URL?null:spawn('./node_modules/.bin/vite',['preview','--host','127.0.0.1','--port','4391','--strictPort'],{stdio:'ignore'});
 let browser;
 try{
  for(let i=0;i<60;i++){try{if((await fetch(base)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch({headless:true});
  const p=await browser.newPage({viewport:{width:1440,height:1000}});
  // Netlify injects its own review iframe only on Deploy Preview hosts.
  const preview=new URL(base).hostname.startsWith('deploy-preview-');
  const reviewFrame='https://app.netlify.com/cdp/';
  if(preview)await p.route(reviewFrame+'**',route=>route.fulfill({contentType:'text/html',body:''}));
  const beacon='https://static.cloudflareinsights.com/beacon.min.js';
  const production=new URL(base).hostname==='atlaseye.ai';
  if(production)await p.route(beacon+'**',route=>route.fulfill({contentType:'text/javascript',body:''}));
  const errors=[],external=[];p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&m.text().includes('Content Security Policy'))errors.push(m.text());});
  p.on('request',r=>{if(!r.url().startsWith(base)&&/^https?:/.test(r.url())&&!(preview&&r.url().startsWith(reviewFrame))&&!(production&&r.url().startsWith(beacon)))external.push(r.url());});
  await p.goto(base+'/');
  assert.equal(await p.title(),'AtlasEye | Project Portfolio');
  assert.equal(await p.locator('meta[name="robots"][content*="noindex"]').count(),0);
  assert.equal(await p.locator('.planet-surface').count(),5);
  const galaxyLayers=await p.locator('.galaxy-drift,.spacetime-field').evaluateAll(els=>els.map(el=>{
   const style=getComputedStyle(el);
   return [style.animationDuration,style.animationDirection];
  }));
  assert.deepEqual(galaxyLayers,[['60s','alternate'],['52s','alternate']]);

  assert.equal(await p.locator('.center image').getAttribute('href'),'/brand/portfolio-eye.png');
  assert((await p.request.get(base+'/brand/portfolio-eye.png')).ok());
  assert.equal(await p.locator('[data-project=nuclear]').getAttribute('href'),'/nuclear/');
  assert.equal(await p.locator('header,.banner,.wordmark').count(),0);
  const atom=p.getByRole('link',{name:'GitHub profile'});
  assert.equal(await atom.getAttribute('href'),'https://github.com/yavorcik');
  assert.equal(await atom.getAttribute('target'),'_blank');
  assert.equal(await atom.innerText(),'');
  assert(await atom.evaluate(el=>{
   const a=el.getBoundingClientRect(),map=el.closest('.map').getBoundingClientRect();
   return a.left>=0&&a.right<map.left+map.width*.25&&a.top<map.top+32;
  }));
  assert.equal(await atom.evaluate(el=>getComputedStyle(el).animationName),'atom-drift');
  const electrons=atom.locator('.atom-electron');
  assert.equal(await electrons.count(),3);
  const transforms=()=>electrons.evaluateAll(els=>els.map(el=>getComputedStyle(el).transform));
  const first=await transforms();
  assert(first.every(x=>x!=='none'));
  await p.waitForFunction(initial=>Array.from(document.querySelectorAll('.atom-electron')).every((el,i)=>getComputedStyle(el).transform!==initial[i]),first);
  await p.keyboard.press('Shift+P');
  assert.equal(await atom.evaluate(el=>getComputedStyle(el).animationPlayState),'paused');
  assert(await electrons.evaluateAll(els=>els.every(el=>getComputedStyle(el).animationPlayState==='paused')));
  await p.keyboard.press('Shift+P');
  assert.equal(await atom.evaluate(el=>getComputedStyle(el).animationPlayState),'running');
  await atom.focus();
  await p.context().route('https://github.com/yavorcik',route=>route.fulfill({body:'GitHub destination'}));
  const [githubTab]=await Promise.all([p.waitForEvent('popup'),p.keyboard.press('Enter')]);
  await githubTab.waitForURL('https://github.com/yavorcik');
  await githubTab.close();

  const offer='https://www.upwork.com/services/product/2129755516643802954';
  const satellite=p.getByRole('link',{name:'AI agent audit on Upwork'});
  assert.equal(await satellite.getAttribute('href'),offer);
  assert.equal(await satellite.getAttribute('target'),'_blank');
  assert.equal(await satellite.innerText(),'');
  assert(await satellite.evaluate(el=>{
   const a=el.getBoundingClientRect(),map=el.closest('.map').getBoundingClientRect();
   return a.left>map.left+map.width*.75&&a.right<=innerWidth&&a.top<map.top+32;
  }));
  const drift=await satellite.evaluate(el=>{
   const a=el.getAnimations().find(item=>item.animationName==='satellite-drift');
   return {duration:a.effect.getTiming().duration,positions:a.effect.getKeyframes().map(k=>k.transform)};
  });
  assert.deepEqual(drift,{duration:9000,positions:['translate(0px)','translate(-11px, 4px)','translate(-18px, 14px)']});
  await p.context().route(offer,route=>route.fulfill({body:'Upwork offer destination'}));
  await satellite.focus();
  const [upworkTab]=await Promise.all([p.waitForEvent('popup'),p.keyboard.press('Enter')]);
  await upworkTab.waitForURL(offer);
  await upworkTab.close();
  for(const [id,target,title] of [
   ['scout','/scout-demo/','Scout'],['moxie','/moxie-demo/','Moxie'],['legal','/atlas-legal/','Atlas Legal Workflows'],
  ]){
   await p.locator('[data-project='+id+']').focus();
   await p.keyboard.press('Enter');
   await p.waitForURL(base+target);
   assert((await p.title()).includes(title),id);
   if(id==='legal'){
    await p.getByRole('heading',{name:title,exact:true}).waitFor();
    assert.equal(await p.locator('.workflow li').count(),4);
    await p.getByRole('link',{name:'← AtlasEye portfolio'}).click();
    await p.waitForURL(base+'/');
   }else await p.goto(base+'/');
  }
  assert.deepEqual(external,[]);
  await p.emulateMedia({reducedMotion:'reduce'});
  assert(await p.locator('.planet-surface').evaluateAll(xs=>xs.every(x=>getComputedStyle(x).animationName==='none')));
  await p.locator('[data-project=nuclear]').focus();await p.keyboard.press('Enter');await p.waitForURL(url=>/^\/nuclear\/?$/.test(url.pathname));
  await p.locator('[data-historical-atlas-eye]').waitFor();
  assert.equal(await p.getByRole('link',{name:'← AtlasEye portfolio'}).getAttribute('href'),'/');
  await p.locator('[data-primary-cover-cta]').click();
  await p.waitForURL('**/mission-control/');
  assert.equal(await p.getByRole('link',{name:'AtlasEye Nuclear home'}).getAttribute('href'),'/nuclear/');
  for(const [path,title] of [['/privacy/','AtlasEye Nuclear inquiry privacy'],['/learn/','Atlas Learning'],['/scout-demo/','Scout'],['/moxie-demo/','Moxie'],['/rule-impact/','Atlas Nuclear Demo'],['/part53-workspace/','AtlasEye Nuclear']]){
   await p.goto(base+path);
   if(path==='/privacy/')await p.getByRole('heading',{name:title,exact:true}).waitFor();
   else assert((await p.title()).includes(title),path);
  }
  const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await mobile.goto(base+'/');
  assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const mobileAtom=mobile.getByRole('link',{name:'GitHub profile'});
  const rect=await mobileAtom.boundingBox();
  assert(rect && rect.width>=44 && rect.x>=0 && rect.x+rect.width<390*.3);
  assert.equal(await mobileAtom.evaluate(el=>getComputedStyle(el).animationName),'none');
  assert(await mobileAtom.locator('.atom-electron').evaluateAll(els=>els.every(el=>getComputedStyle(el).animationName==='none')));
  const mobileSatellite=mobile.getByRole('link',{name:'AI agent audit on Upwork'});
  const satelliteRect=await mobileSatellite.boundingBox();
  assert(satelliteRect&&satelliteRect.width>=44&&satelliteRect.x>390*.7&&satelliteRect.x+satelliteRect.width<=390);
  assert.equal(await mobileSatellite.evaluate(el=>getComputedStyle(el).animationName),'none');
  await mobile.locator('[data-project=legal]').tap();
  await mobile.waitForURL(base+'/atlas-legal/');
  assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const clients=await browser.newPage({javaScriptEnabled:false});
  await clients.goto(base+'/');
  await clients.route('https://limbianlaw.com/',route=>route.fulfill({body:'Limbian Law destination'}));
  await clients.locator('[data-project=clients]').click();
  await clients.waitForURL('https://limbianlaw.com/');
  assert.deepEqual(errors,[]);
 }finally{await browser?.close();child?.kill('SIGTERM');}
});
