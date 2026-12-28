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
    player.onended=()=>{if(id===generation&&playing&&current<narratives.length-1)timer=setTimeout(()=>{if(id===generation)render(current+1);},900);};
  }
});
player.addEventListener('pause',()=>{if(!player.ended)$('playback-status').textContent='Narration paused.';});
player.addEventListener('ended',()=>{$('playback-status').textContent='Narration complete.';});
const narratives=[
  {title:'01 · An unexpected connection',focus:'entry',text:"Commander, movement at the perimeter. An unfamiliar connection has entered our network. Network Praetor, deploy. Follow that signal and bring me its trail. Legion, stand ready. We have a potential threat.",proved:'A network entry observation exists for this trace.',unknown:'Identity, policy authorization, application decision and intent.',check:'Wait for the identity provider’s independent binding.'},
  {title:'02 · Connect the identity evidence',focus:'identity',text:"Network Praetor, return to command. Identity Praetor, your turn. Find the session behind that request. We have a match. The signal is moving toward a restricted application. Keep eyes on it.",proved:'A matching identity receipt has arrived for the destination session.',unknown:'Whether the destination permitted the requested action; the human actor’s identity.',check:'Check the policy receipt for the exact destination and request.'},
  {title:'03 · The policy forbids it',focus:'policy',text:"Policy Praetor, move in. Check the target against our authorization rules. Access forbidden! Application Praetor, deploy and find out whether the request got through. All stations, follow that same session.",proved:'The network, identity and independent policy records align; a review is awaiting evidence.',unknown:'Did the application accept or deny the action?',check:'Request the missing application decision for this exact request and session.'},
  {title:'04 · The evidence is late',focus:'app',text:"Commander, we have lost the application receipt. Another signal just appeared, but it belongs to a different trail. Leave it alone. Stay on our target. Application Praetor, recover the missing evidence.",proved:'The unrelated observation is outside the verified chain; the original application receipt is still missing.',unknown:'Application outcome, device attribution and intent.',check:'Keep the same case open and request the missing receipt. Do not block on this incomplete record.'},
  {title:'05 · The application receipt arrives',focus:'app',text:"Receipt recovered! The restricted application let the request through even though policy forbade it. Network, identity, policy, and application evidence all match. Investigator, deploy. Find out why that door opened.",proved:'Four verified source receipts link cross-service access outside recorded approval to session-c.',unknown:'Intent, compromise and whether an authorized exception or stale policy explains the mismatch.',check:'Dispatch a scoped AI investigator to suggest the next permitted verification.'},
  {title:'06 · AI investigates the mismatch',focus:'investigator',text:"Investigator reporting. The next check is the exact policy version that applied to this request. Verify it against the approved activity record. We need to distinguish a configuration error from hostile activity before we close the gates.",proved:'The deterministic evidence gate established the mismatch. The model’s suggested check passed its validation.',unknown:'Whether the mismatch was malicious. Neither compromise nor intent is established.',check:''},
  {title:'07 · Threat confirmed',focus:'investigator',text:"Commander, independent security records confirm unauthorized access through that session. The active policy is correct and no approved exception exists. We have confirmed the threat. Command approval received. Praetors, secure the restricted application. Revoke only the compromised session. Do not touch the rest of the network.",proved:'Scenario: independent endpoint evidence confirms unauthorized access; the active policy and absence of an approved exception are verified.',unknown:'The person behind the session is not identified.',check:'Authorized commander orders scoped session revocation.'},
  {title:'08 · Threat contained',focus:'app',text:"Command, containment confirmed. The hostile session has lost access and the follow-up check confirms the gate is closed. Other authorized sessions remain operational. Legion, return to command. Preserve the evidence and keep watch. Praetor. Detect. Investigate. Defend.",proved:'Scenario: the targeted session was revoked and a follow-up access attempt was denied; legitimate sessions remain available.',unknown:'Individual identity remains unverified.',check:'Preserve the evidence and continue monitoring.'}
];

const specialistRoles=[
 {id:'network',label:'Network Praetor',code:'N-01',x:152,y:110},
 {id:'identity',label:'Identity Praetor',code:'I-02',x:648,y:110},
 {id:'policy',label:'Policy Praetor',code:'P-03',x:152,y:410},
 {id:'application',label:'Application Praetor',code:'A-04',x:648,y:410}
];
const scenes=[
 {order:'Network Praetor — establish the trail.',seal:'DEPLOY',radio:'N-01: Network receipt linked. Actor and intent unknown.',states:['dispatch','idle','idle','idle'],sorties:['network'],signal:'network'},
 {order:'Identity Praetor — bind the request to its session.',seal:'TRACE',radio:'I-02: Independent destination-session receipt matched.',states:['returned','dispatch','idle','idle'],sorties:['identity'],signal:'identity'},
 {order:'Policy Praetor — establish authority. Application Praetor — watch for the outcome.',seal:'REVIEW',radio:'P-03: Forbidden. A-04: Awaiting application receipt.',states:['returned','returned','dispatch','waiting'],sorties:['policy','application'],hold:['application'],signal:'policy'},
 {order:'Hold position. Do not follow the unrelated signal.',seal:'HOLD',radio:'A-04: Receipt overdue. Lookalike excluded from verified chain.',states:['returned','returned','returned','waiting'],sorties:['application'],hold:['application'],signal:'application'},
 {order:'Application Praetor — recover the decision. Return with evidence.',seal:'CORRELATE',radio:'A-04: Accepted despite forbidden policy. Four receipts linked.',states:['returned','returned','returned','dispatch'],sorties:['application'],signal:'application'},
 {order:'AI investigator — cross-check the evidence. Report to command.',seal:'ASSESS',radio:'AI: Check the exact policy version. No proof of compromise; no blocks.',states:['returned','returned','returned','returned'],sorties:['investigator'],signal:null},
 {order:'Threat confirmed. Command authorizes targeted containment.',seal:'CONTAIN',radio:'AI-05: Threat corroborated. P-03 and A-04: revoke affected session only.',states:['returned','returned','dispatch','dispatch'],sorties:['policy','application'],signal:'application'},
 {order:'Containment verified. Legion, return to command.',seal:'SECURED',radio:'A-04: Session revoked. Access denied. Authorized services operational.',states:['returned','returned','returned','dispatch'],sorties:['application'],signal:null}
];
const svgNS='http://www.w3.org/2000/svg';
const theater=$('theater'), fleet=$('agent-fleet'), squad=$('squad');
const statusLabels={idle:'Standby',dispatch:'Dispatched',returned:'Receipt returned',waiting:'Holding · awaiting receipt'};
let dispatchEpoch=0;
function svg(name,attributes){const el=document.createElementNS(svgNS,name);for(const [key,value] of Object.entries(attributes))el.setAttribute(key,value);return el;}
function renderCommand(i,r){
 const epoch=++dispatchEpoch;
 const scene=scenes[i]||{order:'Stand by. Await a verified observation.',seal:'WATCH',radio:'All stations standing by.',states:['idle','idle','idle','idle'],sorties:[],signal:null};
 theater.dataset.scene=String(i+1);theater.dataset.paused='false';
 $('mission-clock').textContent=i<0?'STANDBY':i>=6?'CONTAINMENT SCENARIO':i===5?'AI REVIEW · CAPTURED':'+ '+r.time+'s · REPLAY';
 $('command-order').textContent=scene.order;$('command-seal').textContent=scene.seal;$('radio-line').textContent=scene.radio;
 $('proof-count').textContent=(r?.receipts.length||0)+' / 4 receipts linked';
 squad.replaceChildren();fleet.replaceChildren();
 const roles=[...specialistRoles,{id:'investigator',label:'AI Investigator',code:'AI-05',x:560,y:355}];
 const cards=new Map();
 let active=scene.sorties.length;
 $('squad-count').textContent=active+' deployed · illustrated';
 roles.forEach((role,index)=>{
   const card=document.createElement('div');card.className='specialist';
   card.dataset.state=index===4?(i===5?'dispatch':'idle'):scene.states[index];
   const name=document.createElement('strong');name.textContent=role.code+' · '+role.label;
   const state=document.createElement('span');state.textContent=statusLabels[card.dataset.state];
   const portrait=document.createElement('img');portrait.src='/praetor/walkthrough/legion/specialist.webp';portrait.alt='';portrait.className='specialist-portrait';
   const copy=document.createElement('div');copy.className='specialist-copy';copy.append(name,state);
   card.dataset.role=role.id;card.append(portrait,copy);squad.append(card);cards.set(role.id,{card,state});
   if(index<4){
     const station=document.querySelector('[data-station="'+role.id+'"]');
     station.dataset.verified=String(!!r?.receipts.some(rec=>rec.source===role.id));
     station.dataset.alert=String((role.id==='policy'&&i>=2)||(role.id==='application'&&i>=4));
     document.querySelector('[data-route="'+role.id+'"]').dataset.active=String(scene.sorties.includes(role.id));
   }
 });
 const signal=$('signal');const anchor=roles.find(role=>role.id===scene.signal);
 signal.dataset.visible=String(!!anchor);
 if(anchor)signal.setAttribute('transform','translate('+anchor.x+' '+anchor.y+')');
 scene.sorties.forEach((id,index)=>{
   const role=roles.find(item=>item.id===id);
   const holding=scene.hold?.includes(id);
   const wrapper=svg('g',{transform:'translate(400 260)'});
   const token=svg('g',{class:'agent-token'+(holding?' hold':''),'data-agent':id});
   token.style.setProperty('--dx',(role.x-400)+'px');
   token.style.setProperty('--dy',(role.y-260)+'px');
   token.style.setProperty('--delay',(index*.8)+'s');
   const platform=svg('ellipse',{class:'guard-platform',cx:'0',cy:'19',rx:'30',ry:'8'});
   const streak=svg('path',{class:'guard-transit',d:'M0-74 V17'});
   const guard=svg('g',{class:'guard-figure'});
   guard.append(svg('image',{href:'/praetor/walkthrough/legion/specialist.webp',x:'-26',y:'-77',width:'52',height:'96',preserveAspectRatio:'xMidYMax meet'}));
   token.append(platform,streak,guard);
   const label=svg('text',{y:'42'});label.textContent=role.code;token.append(label);wrapper.append(token);fleet.append(wrapper);
   token.addEventListener('animationend',()=>{
     if(epoch!==dispatchEpoch||holding)return;
     const {card,state}=cards.get(id);
     card.dataset.state='returned';state.textContent=id==='investigator'?'Recommendation returned':'Receipt returned';
     active--; $('squad-count').textContent=active+' deployed · illustrated';
     if(active===0)$('command-seal').textContent=i===7?'SECURED':i===6?'ORDER EXECUTED':i===5?'REPORT READY':'RETURNED';
   },{once:true});
 });
}
renderCommand(-1,null);

function clearTimer(){if(timer!==null){clearTimeout(timer);timer=null;}generation++;player.onended=null;player.onerror=null;player.pause();}
function setNode(name,state,label){document.querySelector('[data-node="'+name+'"]').dataset.state=state;$(name+'-status').textContent=label;}
function renderNodes(i){
  document.querySelector('.network').dataset.stage=String(i+1);
  setNode('entry',i===0?'focus':i>0?'observed':'idle',i>=0?'Network receipt linked':'Waiting for observation');
  setNode('identity',i===1?'focus':i>1?'observed':'idle',i>=1?'Destination session linked':'No verified binding');
  setNode('policy',i>=2?'alert':'idle',i>=2?'Action forbidden by policy':'No decision received');
  setNode('app',i===7?'observed':i>=4?'alert':i===3?'focus':'idle',i===7?'Session revoked · access denied (scenario)':i>=4?'Accepted · policy mismatch':i===3?'Receipt overdue · not verified':i===2?'Awaiting independent receipt':'Outcome not verified');
  setNode('lookalike',i>=3?'excluded':'idle',i>=3?'Excluded · trace not verified':'Not linked');
  setNode('investigator',i===5?'focus':i>=2?'observed':'idle',i===7?'Containment verified (scenario)':i===6?'Threat corroborated (scenario)':i===5?'Next check validated':i>=2?'Pending review desk':'Standing by');
}
function render(i){
  clearTimer();
  if(!replay||i<0||i>=narratives.length)return;
  current=i;
  const url='/praetor/walkthrough/audio-story/step-'+(i+1)+'.mp3';
  if(player.getAttribute('src')!==url)player.src=url;
  else player.currentTime=0;
  $('direct-audio').href=url;
  $('playback-status').textContent=audio?'Loading recorded audio…':'Narration muted.';
  const n=narratives[i], r=replay.stages[Math.min(i,4)], ai=replay.investigator;
  $('step-counter').textContent='STEP '+(i+1)+' / '+narratives.length+' · '+(i>=6?'CONTAINMENT SCENARIO':i===5?'LOCAL INVESTIGATOR':'FIXTURE TIME +'+r.time+'S');
  $('stage-title').textContent=n.title;
  $('case-state').textContent=i===7?'SECURED · scenario':i===6?'THREAT CONFIRMED · scenario':i===5?'Review · advice recorded':r.board_status;
  $('progress-fill').style.width=((i+1)/narratives.length*100)+'%';
  $('progress-fill').parentElement.setAttribute('aria-valuenow',String(i+1));
  $('narration').textContent=n.text;
  $('proved').textContent=i===5?ai.verified_fact+' '+(ai.model_status==='accepted suggestion'?'A permitted model suggestion was accepted.':'The deterministic check was retained; model unavailable or rejected.'):n.proved;
  $('unknown').textContent=i===5?ai.unverified:n.unknown;
  $('next-check').textContent=i===5?ai.next_check:n.check;
  $('agent-limit').textContent=i>=6?'Illustrative outcome, not a captured enforcement result.':i===5?'Local model result: '+ai.model_status+'. Possible benign explanation: '+ai.benign_explanation:'The agent cannot change the network or its own permissions.';
  renderNodes(i);
  renderCommand(i,r);
  const list=$('receipts');list.replaceChildren();
  for(const rec of r.receipts){const li=document.createElement('li');li.textContent=rec.source+' · '+rec.ref+' · event +'+rec.event_second+'s, received +'+rec.received_second+'s';list.append(li);}
  $('receipt-note').textContent=(r.missing_sources.length?'Missing: '+r.missing_sources.join(', '):'All four source receipts arrived.')+(r.outside_chain.length?' Excluded: '+r.outside_chain.join(', ')+'.':'');
  $('scenario-note').hidden=i<6;
  $('mission-limit').textContent=i>=6?'Simulated containment':'Read-only evidence';
  $('previous').disabled=i===0;
  $('next').disabled=i===narratives.length-1;
  $('start').textContent='Restart demo';
  $('pause').disabled=i===narratives.length-1;
  $('pause').textContent=playing?'Pause':'Resume';
  $('end-result').hidden=i!==5&&i!==7;
  $('control-example').hidden=i!==5&&i!==7;
  $('compare-result').hidden=true;
  if(i===5){$('end-result').textContent='CAPTURED EVIDENCE: review recorded · '+r.receipts.length+' linked receipts · '+replay.actual_blocks+' actual blocks · no proof of compromise.';}
  if(i===7){$('end-result').textContent='SCENARIO RESULT: THREAT CONTAINED · targeted session revoked · access denied · authorized services operational.';playing=false;}
  schedule();
}
function schedule(){
  const id=generation;
  if(current<0)return;
  const next=()=>{if(id!==generation||!playing||current>=narratives.length-1)return;render(current+1);};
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
      if(playing&&current<narratives.length-1)timer=setTimeout(next,14000);
    };
    player.onended=()=>{if(id===generation&&playing&&current<narratives.length-1)timer=setTimeout(next,900);};
    player.onerror=unavailable;
    if(player.ended)player.currentTime=0;
    player.play().catch(unavailable);
    return;
  }
  if(playing&&current<narratives.length-1)timer=setTimeout(next,14000);
}
$('start').disabled=true;
$('start').addEventListener('click',()=>{playing=true;render(0);});
$('previous').addEventListener('click',()=>{playing=false;render(current-1);});
$('next').addEventListener('click',()=>{playing=false;render(current+1);});
$('pause').addEventListener('click',()=>{if(current<0||current>=narratives.length-1)return;if(playing){playing=false;clearTimer();theater.dataset.paused='true';$('pause').textContent='Resume';}else{playing=true;theater.dataset.paused='false';$('pause').textContent='Pause';schedule();}});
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
