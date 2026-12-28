'use strict';
const $=id=>document.getElementById(id);
let replay=null, current=-1, playing=false, audio=true, timer=null, generation=0;
const player=$('narration-audio');
player.addEventListener('playing',()=>{
  $('playback-status').textContent='Playing recorded narration.';
  if(current>=0&&!audio){
    if(timer!==null){clearTimeout(timer);timer=null;}
    audio=true;$('audio').textContent='Audio on';$('audio').setAttribute('aria-pressed','true');
    const id=generation;
    player.onended=()=>{if(id===generation&&playing&&current<5)timer=setTimeout(()=>{if(id===generation)render(current+1);},900);};
  }
});
player.addEventListener('pause',()=>{if(!player.ended)$('playback-status').textContent='Narration paused.';});
player.addEventListener('ended',()=>{$('playback-status').textContent='Narration complete.';});
const narratives=[
  {title:'01 · An unexpected connection',focus:'entry',text:'One suspicious trail. Four independent sources. No assumptions. This is a controlled test replay: fictional devices and identities, real defensive code and a real local AI investigator. A network observation arrives first. Praetor records the exact fictional trace and request, but this does not establish who is behind the connection or whether it is dangerous.',proved:'A network entry observation exists for this trace.',unknown:'Identity, policy authorization, application decision and intent.',check:'Wait for the identity provider’s independent binding.'},
  {title:'02 · Connect the identity evidence',focus:'identity',text:'The identity source independently links the request to its destination session. Praetor follows the verified request trail instead of guessing from an IP address or attributing multiple accounts to the same person.',proved:'A matching identity receipt has arrived for the destination session.',unknown:'Whether the destination permitted the requested action; the human actor’s identity.',check:'Check the policy receipt for the exact destination and request.'},
  {title:'03 · The policy forbids it',focus:'policy',text:'A matching policy record says the requested action is forbidden. Praetor opens a pending review, not a confirmed incident. It still needs the application’s actual access decision.',proved:'The network, identity and independent policy records align; a review is awaiting evidence.',unknown:'Did the application accept or deny the action?',check:'Request the missing application decision for this exact request and session.'},
  {title:'04 · The evidence is late',focus:'app',text:'A different network observation appears nearby. Praetor excludes it because the trace was not verified. The application receipt is overdue, so the existing case remains open and unverified. It does not fill the gap with an AI guess.',proved:'The unrelated observation is outside the verified chain; the original application receipt is still missing.',unknown:'Application outcome, device attribution and intent.',check:'Keep the same case open and request the missing receipt. Do not block on this incomplete record.'},
  {title:'05 · The application receipt arrives',focus:'app',text:'The application finally reports that it accepted the request even though the recorded policy forbade it. Praetor uses the event time and original lease, not the later arrival time, to associate the destination session. That is an evidence-backed policy mismatch, not proof of a particular hacker.',proved:'Four verified source receipts link cross-service access outside recorded approval to session-c.',unknown:'Intent, compromise and whether an authorized exception or stale policy explains the mismatch.',check:'Dispatch a scoped AI investigator to suggest the next permitted verification.'},
  {title:'06 · AI investigates the mismatch',focus:'investigator',text:'The local AI investigator receives only the verified facts and a list of approved next checks. It does not rewrite the evidence. The application and policy receipts support the review; the model contributes a proposed next step. No device was blocked. The suggested next step: check which policy version applied to the exact request. A difference between the deployed and recorded policy could explain the mismatch. Compare the approved control to see why legitimate activity should not open an incident.',proved:'The deterministic evidence gate established the mismatch. The model’s suggested check passed its validation.',unknown:'Whether the mismatch was malicious. Neither compromise nor intent is established.',check:''}
];
function clearTimer(){if(timer!==null){clearTimeout(timer);timer=null;}generation++;player.onended=null;player.onerror=null;player.pause();}
function setNode(name,state,label){document.querySelector('[data-node="'+name+'"]').dataset.state=state;$(name+'-status').textContent=label;}
function renderNodes(i){
  document.querySelector('.network').dataset.stage=String(i+1);
  setNode('entry',i===0?'focus':i>0?'observed':'idle',i>=0?'Network receipt linked':'Waiting for observation');
  setNode('identity',i===1?'focus':i>1?'observed':'idle',i>=1?'Destination session linked':'No verified binding');
  setNode('policy',i>=2?'alert':'idle',i>=2?'Action forbidden by policy':'No decision received');
  setNode('app',i>=4?'alert':i===3?'focus':'idle',i>=4?'Accepted · policy mismatch':i===3?'Receipt overdue · not verified':i===2?'Awaiting independent receipt':'Outcome not verified');
  setNode('lookalike',i>=3?'excluded':'idle',i>=3?'Excluded · trace not verified':'Not linked');
  setNode('investigator',i===5?'focus':i>=2?'observed':'idle',i===5?'Next check validated':i>=2?'Pending review desk':'Standing by');
}
function render(i){
  clearTimer();
  if(!replay||i<0||i>=narratives.length)return;
  current=i;
  const url='/praetor/walkthrough/audio/step-'+(i+1)+'.mp3';
  if(player.getAttribute('src')!==url)player.src=url;
  else player.currentTime=0;
  $('direct-audio').href=url;
  $('playback-status').textContent=audio?'Loading recorded audio…':'Narration muted.';
  const n=narratives[i], r=replay.stages[Math.min(i,4)], ai=replay.investigator;
  $('step-counter').textContent='STEP '+(i+1)+' / 6 · '+(i===5?'LOCAL INVESTIGATOR':'FIXTURE TIME +'+r.time+'S');
  $('stage-title').textContent=n.title;
  $('case-state').textContent=i===5?'Review · advice recorded':r.board_status;
  $('progress-fill').style.width=((i+1)/narratives.length*100)+'%';
  $('progress-fill').parentElement.setAttribute('aria-valuenow',String(i+1));
  $('narration').textContent=n.text;
  $('proved').textContent=i===5?ai.verified_fact+' '+(ai.model_status==='accepted suggestion'?'A permitted model suggestion was accepted.':'The deterministic check was retained; model unavailable or rejected.'):n.proved;
  $('unknown').textContent=i===5?ai.unverified:n.unknown;
  $('next-check').textContent=i===5?ai.next_check:n.check;
  $('agent-limit').textContent=i===5?'Local model result: '+ai.model_status+'. Possible benign explanation: '+ai.benign_explanation:'The agent cannot change the network or its own permissions.';
  renderNodes(i);
  const list=$('receipts');list.replaceChildren();
  for(const rec of r.receipts){const li=document.createElement('li');li.textContent=rec.source+' · '+rec.ref+' · event +'+rec.event_second+'s, received +'+rec.received_second+'s';list.append(li);}
  $('receipt-note').textContent=(r.missing_sources.length?'Missing: '+r.missing_sources.join(', '):'All four source receipts arrived.')+(r.outside_chain.length?' Excluded: '+r.outside_chain.join(', ')+'.':'');
  $('previous').disabled=i===0;
  $('next').disabled=i===5;
  $('start').textContent='Restart demo';
  $('pause').disabled=i===5;
  $('pause').textContent=playing?'Pause':'Resume';
  $('end-result').hidden=i!==5;
  $('control-example').hidden=i!==5;
  $('compare-result').hidden=true;
  if(i===5){$('end-result').textContent='RESULT: review recorded · '+r.receipts.length+' linked receipts · '+replay.actual_blocks+' actual blocks · no proof of compromise.';playing=false;}
  schedule();
}
function schedule(){
  const id=generation;
  if(current<0)return;
  const next=()=>{if(id!==generation||!playing||current>=5)return;render(current+1);};
  if(audio){
    const unavailable=()=>{
      if(id!==generation)return;
      player.pause();
      player.onended=null;
      player.onerror=null;
      audio=false;
      $('audio').textContent='Audio off';
      $('audio').setAttribute('aria-pressed','false');
      $('audio-note').textContent='Audio could not play automatically. Press play on the audio controls below, or open the current narration directly.';
      $('playback-status').textContent='Audio unavailable or blocked.';
      if(playing&&current<5)timer=setTimeout(next,14000);
    };
    player.onended=()=>{if(id===generation&&playing&&current<5)timer=setTimeout(next,900);};
    player.onerror=unavailable;
    if(player.ended)player.currentTime=0;
    player.play().catch(unavailable);
    return;
  }
  if(playing&&current<5)timer=setTimeout(next,14000);
}
$('start').disabled=true;
$('start').addEventListener('click',()=>{playing=true;render(0);});
$('previous').addEventListener('click',()=>{playing=false;render(current-1);});
$('next').addEventListener('click',()=>{playing=false;render(current+1);});
$('pause').addEventListener('click',()=>{if(current<0||current>=5)return;if(playing){playing=false;clearTimer();$('pause').textContent='Resume';}else{playing=true;$('pause').textContent='Pause';schedule();}});
$('audio').addEventListener('click',()=>{clearTimer();audio=!audio;$('audio').textContent=audio?'Audio on':'Audio off';$('audio').setAttribute('aria-pressed',String(audio));$('audio-note').textContent='Recorded narration plays automatically when you start. Audio can be turned off; every stage also has written narration.';if(current>=0)schedule();});
$('compare').addEventListener('click',()=>{$('compare-result').hidden=false;$('compare-result').textContent=replay.comparison.approved_policy+' · Same test evidence with an approved policy. No incident case was created. Ambiguous device attribution was also tested separately: '+replay.comparison.ambiguous_device_link+'.';});
window.addEventListener('pagehide',clearTimer);
fetch('/praetor/walkthrough/replay.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('replay unavailable');return r.json();}).then(data=>{
  if(data.evidence_kind!=='fictional receipt fixture'||data.stages?.length!==5||data.actual_blocks!==0)throw new Error('unexpected replay');
  replay=data;
  $('start').disabled=false;
  $('test-summary').textContent='12 correlation and dispatcher unit tests passed. Captured local model verification: '+data.investigator.model_status+'. Duplicate and out-of-order receipt replay kept the same case: '+(data.comparison.duplicate_and_reordered_same_case?'yes':'no')+'. Actual blocks: '+data.actual_blocks+'.';
  $('control-text').textContent='Compare the same fictional request with a matching policy that permitted it. A separate test also checks ambiguous attribution.';
}).catch(()=>{$('test-summary').textContent='Captured evidence could not be loaded. The walkthrough is paused rather than displaying unverified results.';});
