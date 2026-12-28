import assert from 'node:assert/strict';
import test from 'node:test';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';

test('recorded narration plays, follows stage transitions, and pauses without a browser voice',async()=>{
 const base=process.env.ATLAS_PORTFOLIO_URL||'http://127.0.0.1:4429';
 const child=process.env.ATLAS_PORTFOLIO_URL?null:spawn('./node_modules/.bin/vite',['preview','--host','127.0.0.1','--port','4429','--strictPort'],{stdio:'ignore'});
 let browser;
 try{
  for(let i=0;i<60;i++){try{if((await fetch(base)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch({headless:true,args:['--mute-audio']});
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  // Explicitly remove browser speech APIs: audio must still play as recorded media.
  await page.addInitScript(()=>{Object.defineProperty(window,'speechSynthesis',{value:undefined});Object.defineProperty(window,'SpeechSynthesisUtterance',{value:undefined});});
  // Simulate the earlier browser-cached script being unusable.
  await page.route('**/praetor/walkthrough/walkthrough.js',route=>route.fulfill({contentType:'application/javascript',body:'throw new Error("stale script");'}));
  await page.goto(base+'/praetor/walkthrough/');
  assert.equal(await page.locator('script[src*="walkthrough-audio"]').getAttribute('src'),'/praetor/walkthrough/walkthrough-audio-v4.js');
  assert(await page.locator('#narration-audio').evaluate(a=>a.controls));
  assert.equal(await page.locator('#direct-audio').getAttribute('href'),'/praetor/walkthrough/audio-command/step-1.mp3');
  await page.getByRole('button',{name:'Start demo'}).click();
  await page.waitForFunction(()=>{const a=document.querySelector('#narration-audio');return !a.paused&&a.currentTime>.15&&a.duration>10;});
  assert.equal(await page.getByRole('button',{name:'Audio on'}).getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('#playback-status').innerText(),'Playing recorded narration.');
  await page.getByRole('button',{name:'Pause'}).click();
  assert(await page.locator('#narration-audio').evaluate(a=>a.paused));
  await page.getByRole('button',{name:'Resume'}).click();
  await page.waitForFunction(()=>!document.querySelector('#narration-audio').paused);
  // Seek through the clip in testing only to verify automatic advance on its ended event.
  await page.locator('#narration-audio').evaluate(a=>a.currentTime=a.duration-.12);
  await page.getByRole('heading',{name:'02 · Connect the identity evidence'}).waitFor();
  await page.waitForFunction(()=>{const a=document.querySelector('#narration-audio');return !a.paused&&a.currentSrc.endsWith('/step-2.mp3')&&a.currentTime>.1;});
  await page.getByRole('button',{name:'Pause'}).click();
  for(let i=3;i<=6;i++){
   await page.getByRole('button',{name:'Next →'}).click();
   await page.waitForFunction(n=>{const a=document.querySelector('#narration-audio');return !a.paused&&a.currentSrc.endsWith('/step-'+n+'.mp3')&&a.currentTime>.1;},i);
  }
  await page.getByRole('button',{name:'Audio on'}).click();
  assert(await page.locator('#narration-audio').evaluate(a=>a.paused));
  assert(await page.getByRole('button',{name:'Audio off'}).isVisible());
  assert.match(await page.locator('#end-result').innerText(),/0 actual blocks/);
 }finally{await browser?.close();child?.kill('SIGTERM');}
});
