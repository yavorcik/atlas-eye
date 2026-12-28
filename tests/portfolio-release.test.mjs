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
  assert.equal(await p.locator('.planet-surface').count(),6);
  const branch=p.locator('[data-feed=gatekeeper] .living-bit');
  assert(await branch.count()>=7);
  const x=await branch.first().getAttribute('x');
  await p.waitForFunction(previous=>document.querySelector('[data-feed=gatekeeper] .living-bit')?.getAttribute('x')!==previous,x);
  const galaxyLayers=await p.locator('.space-stars,.galaxy-drift,.spacetime-field').evaluateAll(els=>els.map(el=>{
   const style=getComputedStyle(el);
   return style.animationName;
  }));
  assert.deepEqual(galaxyLayers,['sky-axial','none','none']);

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

  assert.equal(await p.locator('[data-project=gatecheck]').count(),0);
  const satellite=p.getByRole('link',{name:'AI agent audit on Upwork'});
  const offer='https://www.upwork.com/services/product/2129755516643802954';
  assert.equal(await satellite.getAttribute('href'),offer);
  assert.equal(await satellite.getAttribute('target'),'_blank');
  assert.equal(await satellite.evaluate(el=>getComputedStyle(el).animationName),'satellite-drift');
  await p.context().route(offer,route=>route.fulfill({body:'Upwork offer'}));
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
  await p.locator('[data-project=gatekeeper]').focus();
  await p.keyboard.press('Enter');
  await p.waitForURL(base+'/praetor/');
  await p.getByRole('heading',{name:'Praetor',exact:true}).waitFor();
  assert(await p.locator('.praetor-mark img').isVisible());
  const legacy=await p.request.get(base+'/gatekeeper/');
  assert(legacy.ok()&&(await legacy.text()).includes('<h1>Praetor</h1>'));
  await p.getByRole('link',{name:'Try the map demo'}).click();
  await p.waitForURL('**/praetor/#demo');
  assert(await p.getByRole('heading',{name:/A device joined/}).isVisible());
  assert(await p.getByText('No feed connected').isVisible());
  await p.getByText('2. Watch',{exact:true}).click();
  assert(await p.getByRole('heading',{name:/follows this connection/}).isVisible());
  assert.equal(await p.locator('.denied:visible').count(),0);
  await p.getByText('3. Review',{exact:true}).click();
  assert(await p.getByRole('heading',{name:/Review opened/}).isVisible());
  assert.equal(await p.locator('.denied:visible').count(),3);
  assert(await p.getByText(/No device was blocked by Praetor/).isVisible());
  await p.getByText('See the fictional evidence (JSON)').click();
  assert.equal(JSON.parse(await p.locator('pre').innerText()).result,'review');
  assert.equal(await p.locator('form').count(),0);
  assert.match(await p.getByRole('link',{name:'Book Gatecheck on Upwork'}).getAttribute('href'),/2129755516643802954$/);
  await p.getByRole('link',{name:'View audit details'}).click();
  await p.waitForURL(base+'/gatecheck/');
  await p.getByRole('heading',{name:'Gatecheck',exact:true}).waitFor();
  assert.match(await p.locator('main').innerText(),/\$1,500 fixed/);
  const booking=p.getByRole('link',{name:'Book on Upwork'});
  assert.equal(new URL(await booking.getAttribute('href')).pathname.split('-').at(-1),'2129755516643802954');
  const pdf=await p.request.get(base+await p.getByRole('link',{name:'View sample report (PDF)'}).getAttribute('href'));
  assert(pdf.ok());
  assert.match(pdf.headers()['content-type'],/application\/pdf/);
  assert.equal((await pdf.body()).subarray(0,5).toString(),'%PDF-');
  const gatecheckEmbed = preview ? 'iframe:not([title="Netlify Drawer"][src^="https://app.netlify.com/cdp/?"])' : 'iframe';
  assert.equal(await p.locator('form,input,'+gatecheckEmbed).count(),0);
  await p.getByRole('link',{name:'Praetor'}).click();
  await p.waitForURL(base+'/praetor/#gatecheck');
  await p.getByRole('link',{name:'AtlasEye portfolio'}).click();
  await p.waitForURL(base+'/');
  assert.deepEqual(external,[]);
  await p.emulateMedia({reducedMotion:'reduce'});
  assert(await p.locator('.planet-surface').evaluateAll(xs=>xs.every(x=>getComputedStyle(x).animationName==='none')));
  await p.locator('[data-project=nuclear]').focus();await p.keyboard.press('Enter');await p.waitForURL(url=>/^\/nuclear\/?$/.test(url.pathname));
  await p.locator('[data-historical-atlas-eye]').waitFor();
  assert.equal(await p.getByRole('link',{name:'← AtlasEye portfolio'}).count(),0);
  assert.equal(await p.getByRole('heading',{name:'Atlas Nuclear',exact:true}).count(),1);
  await p.locator('[data-primary-cover-cta]').click();
  await p.waitForURL('**/mission-control/');
  assert.equal(await p.getByRole('link',{name:'AtlasEye Nuclear home'}).getAttribute('href'),'/nuclear/');
  for(const [path,title] of [['/privacy/','AtlasEye Nuclear inquiry privacy'],['/learn/','Atlas Learning'],['/scout-demo/','Scout'],['/moxie-demo/','Moxie'],['/rule-impact/','Atlas Nuclear Demo'],['/part53-workspace/','Atlas Nuclear']]){
   await p.goto(base+path);
   if(path==='/privacy/')await p.getByRole('heading',{name:title,exact:true}).waitFor();
   else assert((await p.title()).includes(title),path);
  }
  const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await mobile.goto(base+'/');
  const mobileSatellite=mobile.getByRole('link',{name:'AI agent audit on Upwork'});
  assert.equal(await mobileSatellite.evaluate(el=>getComputedStyle(el).animationName),'none');
  assert(await mobileSatellite.evaluate(el=>{
   const rect=el.getBoundingClientRect();
   return rect.left>=0&&rect.right<=innerWidth&&rect.width>=44
    && Boolean(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)?.closest('.upwork-satellite'));
  }));
  assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const mobileAtom=mobile.getByRole('link',{name:'GitHub profile'});
  const rect=await mobileAtom.boundingBox();
  assert(rect && rect.width>=44 && rect.x>=0 && rect.x+rect.width<390*.3);
  assert.equal(await mobileAtom.evaluate(el=>getComputedStyle(el).animationName),'none');
  assert(await mobileAtom.locator('.atom-electron').evaluateAll(els=>els.every(el=>getComputedStyle(el).animationName==='none')));
  for(const width of [320,390,430,768]){
   await mobile.setViewportSize({width,height:width===320?568:844});
   await mobile.waitForFunction(()=>{
    const map=document.querySelector('.map');
    return Math.abs(Number(document.querySelector('.connections').getAttribute('viewBox').split(' ')[2])-map.clientWidth)<1;
   });
   const layout=await mobile.evaluate(()=>{
    const rect=el=>el.getBoundingClientRect().toJSON();
    const eye=rect(document.querySelector('.eye-stage'));
    const points=[...document.querySelectorAll('[data-project]')].map(el=>({
     id:el.dataset.project, box:rect(el), planet:rect(el.querySelector('.planet')),
     label:rect(el.querySelector('h2')), hidden:getComputedStyle(el.querySelector('p')).clipPath
    }));
    const starts=[...document.querySelectorAll('.connections path')].map(p=>p.getAttribute('d').split(' Q')[0]);
    return {eye,points,starts,overflow:document.documentElement.scrollWidth>innerWidth};
   });
   assert(!layout.overflow,width);
   assert(Math.abs(layout.eye.x+layout.eye.width/2-width/2)<2,width);
   assert.equal(new Set(layout.starts).size,6,width);
   for(const {box,label,hidden} of layout.points){
    assert(box.width>=44&&box.height>=44&&box.left>=0&&box.right<=width,width);
    assert(label.left>=0&&label.right<=width,width);
    assert.equal(hidden,'inset(50%)');
    assert(label.bottom<= (width===320?568:844),width);
   }
   const [top,left,right,bottomLeft,bottomRight,gatecheck]=layout.points.map(p=>p.planet);
   assert(gatecheck.top>layout.eye.bottom&&gatecheck.top>bottomLeft.top&&gatecheck.top>bottomRight.top,width);
   assert(Math.abs(gatecheck.x+gatecheck.width/2-width/2)<2,width);
   assert(top.bottom<layout.eye.top&&left.left<layout.eye.left&&right.right>layout.eye.right,width);
   assert(bottomLeft.top>layout.eye.bottom&&bottomRight.top>layout.eye.bottom,width);
  }
  await mobile.setViewportSize({width:390,height:844});
  await mobile.route('https://limbianlaw.com/',route=>route.fulfill({body:'Limbian Law destination'}));
  for(const [id,target] of [['nuclear',base+'/nuclear/'],['legal',base+'/atlas-legal/'],
   ['clients','https://limbianlaw.com/'],['scout',base+'/scout-demo/'],['moxie',base+'/moxie-demo/'],['gatekeeper',base+'/praetor/']]){
   await mobile.locator('[data-project='+id+'] .planet').tap();
   await mobile.waitForURL(u=>u.href.replace(/\/$/,'')===target.replace(/\/$/,''));
   if(id==='gatekeeper'){
    await mobile.getByRole('link',{name:'Try the map demo'}).tap();
    await mobile.getByText('3. Review',{exact:true}).tap();
    assert.equal(await mobile.locator('.denied:visible').count(),3);
    assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   }
   if(id==='legal'){
    const law='https://yavorciklaw.com/';
    await mobile.context().route(law,route=>route.fulfill({body:'Yavorcik Law public site'}));
    const link=mobile.getByRole('link',{name:'Visit Yavorcik Law'});
    assert.equal(await link.getAttribute('href'),law);
    const bounds=await link.boundingBox();
    assert(bounds.height>=44&&bounds.x+bounds.width<=390);
    const [lawTab]=await Promise.all([mobile.waitForEvent('popup'),link.tap()]);
    await lawTab.waitForURL(law);
    await lawTab.close();
   }
   await mobile.goto(base+'/');
  const mobileSatellite=mobile.getByRole('link',{name:'AI agent audit on Upwork'});
  assert.equal(await mobileSatellite.evaluate(el=>getComputedStyle(el).animationName),'none');
  assert(await mobileSatellite.evaluate(el=>{
   const rect=el.getBoundingClientRect();
   return rect.left>=0&&rect.right<=innerWidth&&rect.width>=44
    && Boolean(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)?.closest('.upwork-satellite'));
  }));
  }
  for(const [width,height] of [[320,500],[375,600],[390,660],[430,740],[667,375]]){
   await mobile.setViewportSize({width,height});
   await mobile.goto(base+'/gatecheck/');
   assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width);
   assert.equal(await mobile.locator('.planet,.orbit').count(),0);
   const book=mobile.getByRole('link',{name:'Book on Upwork'});
   const sample=mobile.getByRole('link',{name:'View sample report'});
   const bookBounds=await book.boundingBox(),sampleBounds=await sample.boundingBox();
   for(const box of [bookBounds,sampleBounds]){
    assert(box&&box.height>=44&&box.x>=0&&box.x+box.width<=width&&box.y+box.height<=height,
     `Both CTAs should fit on the first screen at ${width}×${height}`);
   }

   assert.match(await book.getAttribute('href'),/2129755516643802954$/);
   assert.equal(await sample.getAttribute('href'),'/gatecheck/sample-audit.pdf');
   assert.equal(await mobile.getByRole('link',{name:'Praetor'}).getAttribute('href'),'/praetor/#gatecheck');
   await mobile.goto(base+'/praetor/');
   assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width);
   assert(await mobile.locator('.praetor-mark img').isVisible());
   assert(await mobile.locator('.praetor-mark img').evaluate(el=>el.complete&&el.naturalWidth>0));
   for(const button of ['Try the map demo','1. Join','2. Watch','3. Review']){
    const box=await mobile.getByText(button,{exact:true}).boundingBox();
    assert(box&&box.height>=44&&box.x>=0&&box.x+box.width<=width,button);
   }
  }
  for(const width of [320,390,430]){
   await mobile.setViewportSize({width,height:690});
   await mobile.goto(base+'/nuclear/');
   await mobile.locator('.launch-logo').waitFor();
   const logo=await mobile.locator('.launch-logo').boundingBox();
   assert(logo&&logo.x>=0&&logo.x+logo.width<=width,width);
   assert(!/atlaseye/i.test(await mobile.locator('.cover-panel').innerText()));
   assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await mobile.getByRole('link',{name:'ENTER MISSION CONTROL'}).tap();
   await mobile.waitForURL('**/mission-control/');
  }
  const clients=await browser.newPage({javaScriptEnabled:false});
  await clients.goto(base+'/');
  await clients.route('https://limbianlaw.com/',route=>route.fulfill({body:'Limbian Law destination'}));
  await clients.locator('[data-project=clients]').click();
  await clients.waitForURL('https://limbianlaw.com/');
  assert.deepEqual(errors,[]);
 }finally{await browser?.close();child?.kill('SIGTERM');}
});
