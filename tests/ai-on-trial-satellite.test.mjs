import assert from 'node:assert/strict';
import test from 'node:test';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const channel='https://www.youtube.com/channel/UCuAQ86PilibVBs5jaZmSacw';
test('AI on Trial satellite preserves the constellation, opens YouTube and fits mobile',async()=>{
 const base=process.env.ATLAS_PORTFOLIO_URL||'http://127.0.0.1:4397';
 const child=process.env.ATLAS_PORTFOLIO_URL?null:spawn('./node_modules/.bin/vite',['preview','--host','127.0.0.1','--port','4397','--strictPort'],{stdio:'ignore'});
 let browser;
 try{
  for(let i=0;i<50;i++){try{if((await fetch(base)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  await page.context().route(channel,route=>route.fulfill({body:'Test channel destination'}));
  const err=[];page.on('pageerror',e=>err.push(e.message));
  await page.goto(base+'/');
  const satellite=page.getByRole('link',{name:'Watch AI on Trial on YouTube'});
  assert.equal(await satellite.getAttribute('href'),channel);
  assert.equal(await satellite.getAttribute('target'),'_blank');
  assert.equal(await satellite.getAttribute('rel'),'noopener noreferrer');
  assert.equal(await satellite.innerText(),'AI on Trial');
  assert.equal(await page.locator('.planet-surface').count(),6);
  assert.equal(await page.getByRole('link',{name:'AI agent audit on Upwork'}).getAttribute('href'),'https://www.upwork.com/services/product/2129755516643802954');
  assert.equal(await page.getByRole('link',{name:'GitHub profile'}).getAttribute('href'),'https://github.com/yavorcik');
  assert.equal(await page.locator('.card[data-project]').count(),6);
  for(const width of [320,390,430,768,850,851,1024,1440]){
   await page.setViewportSize({width,height:844});
   const state=await satellite.evaluate(el=>{
    const r=el.getBoundingClientRect();
    const targets=[...el.closest('.map').querySelectorAll('.card,.github-atom,.upwork-satellite')];
    return {width:r.width,height:r.height,left:r.left,right:r.right,animation:getComputedStyle(el).animationName,
      overlaps:targets.filter(x=>{const a=x.getBoundingClientRect();return r.left<a.right&&r.right>a.left&&r.top<a.bottom&&r.bottom>a.top;}).map(x=>x.dataset.project||x.className),
      viewport:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth,
      clickable:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('.trial-satellite')===el};
   });
   assert(state.width>=44&&state.height>=44&&state.left>=0&&state.right<=width,JSON.stringify({width,state}));
   assert.equal(state.animation,'none',width);
   assert.equal(await satellite.locator('.trial-craft').evaluate(el=>getComputedStyle(el).animationName),'none',width);
   assert(!state.overflow,JSON.stringify({width,state}));
   assert.deepEqual(state.overlaps,[],JSON.stringify({width,state}));
   await satellite.scrollIntoViewIfNeeded();
   assert(await satellite.evaluate(el=>{const r=el.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('.trial-satellite')===el}),width);
  }
  await page.emulateMedia({reducedMotion:'no-preference'});
  for(const width of [320,390,430,768,850,851,1024,1440]){
   await page.setViewportSize({width,height:844});
   await page.waitForFunction(w=>{
    const card=document.querySelector('.map [data-project="gatekeeper"]');
    const m=new DOMMatrix(getComputedStyle(card).transform);
    return w<=850?Math.abs(m.e+card.offsetWidth/2)<1&&Math.abs(m.f+card.offsetHeight/2)<1:Math.abs(m.e)<1&&Math.abs(m.f)<1;
   },width);
   const problems=await satellite.evaluate(el=>{
    const animation=el.getAnimations()[0];
    animation.pause();
    const errors=[];
    for(const phase of [0,.45,1]){
     animation.currentTime=7000*phase;
     const r=el.getBoundingClientRect();
     for(const x of el.closest('.map').querySelectorAll('.card,.github-atom,.upwork-satellite')){
      const a=x.getBoundingClientRect();
      if(r.left<a.right&&r.right>a.left&&r.top<a.bottom&&r.bottom>a.top)errors.push({phase,target:x.dataset.project||x.className,r:r.toJSON(),a:a.toJSON()});
     }
     if(r.left<0||r.right>innerWidth) errors.push({phase,target:'viewport'});
    }
    animation.play();
    return errors;
   });
   assert.deepEqual(problems,[],JSON.stringify({width,problems}));
  }
  assert.equal(await satellite.evaluate(el=>getComputedStyle(el).animationName),'trial-drift');
  const craft=satellite.locator('.trial-craft');
  assert.equal(await craft.evaluate(el=>getComputedStyle(el).animationName),'trial-tilt');
  const initial=await satellite.evaluate(el=>[getComputedStyle(el).transform,getComputedStyle(el.querySelector('.trial-craft')).transform]);
  await page.waitForFunction(old=>{
   const el=document.querySelector('.trial-satellite');
   const move=getComputedStyle(el).transform, tilt=getComputedStyle(el.querySelector('.trial-craft')).transform;
   return move!==old[0]&&tilt!==old[1];
  },initial);
  await satellite.focus();
  assert.equal(await satellite.evaluate(el=>getComputedStyle(el).animationPlayState),'paused');
  assert.equal(await craft.evaluate(el=>getComputedStyle(el).animationPlayState),'paused');
  const [popup]=await Promise.all([page.waitForEvent('popup'),page.keyboard.press('Enter')]);
  await popup.waitForURL(channel);await popup.close();
  assert.deepEqual(err,[]);
 }finally{await browser?.close();child?.kill('SIGTERM');}
});
