const stage = document.querySelector('.eye-stage');
const links=document.querySelector('.connections'), map=document.querySelector('.map');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const resetEye = () => { stage.style.removeProperty('--x'); stage.style.removeProperty('--y'); };
const respectMotion = () => {
 const paused=stage.hasAttribute('data-paused');
 map.toggleAttribute('data-paused',paused||reduce.matches);
 if(paused||reduce.matches)resetEye();
 map.dispatchEvent(new Event('motionchange'));
};
respectMotion(); reduce.addEventListener('change', respectMotion);
document.addEventListener('keydown', e => {
 if(e.code!=='KeyP'||!e.shiftKey||e.ctrlKey||e.metaKey||e.altKey||e.repeat||reduce.matches||e.target instanceof HTMLElement&&e.target.closest('input, textarea, [contenteditable]'))return;
 stage.toggleAttribute('data-paused');respectMotion();
});
stage.addEventListener('pointermove', e => {
 if (e.pointerType !== 'mouse' || reduce.matches || stage.hasAttribute('data-paused')) return;
 const rect = stage.getBoundingClientRect();
 stage.style.setProperty('--x', ((e.clientX - rect.left)/rect.width - .5) * 9 + 'px');
 stage.style.setProperty('--y', ((e.clientY - rect.top)/rect.height - .5) * 7 + 'px');
});
stage.addEventListener('pointerleave', resetEye);
const projects = {
 nuclear:{name:'AtlasEye Nuclear', problem:'Project teams need to know what is ready, what is missing, and what evidence supports the next decision.',build:'A readiness workspace that links requirements to evidence and exposes the gaps before a decision is made.',see:'Nuclear gets a dedicated page, with the existing workspace separate from the portfolio home.',url:'https://atlaseye.ai/',cta:'View existing Nuclear site ↗'},
 legal:{name:'Atlas Legal Workflows',problem:'Small firms need to move from first contact to a finished client matter without losing track of details.',build:'An intake workflow that keeps individual interviews separate and brings submissions back for attorney review.',see:'Fictional example: a couple completes two private interviews. Atlas flags each submission for review. The attorney approves each document set before secure delivery. No client records are part of this preview.'},
 clients:{name:'Client Builds',problem:'A caller facing a charge needs a clear next step, not a maze of site menus.',build:'Limbian Law’s public site puts the office number, practice areas and court case finder within easy reach.',see:'See the live website. The phone receptionist and appointment booking are separate and still in testing.',url:'https://limbianlaw.com/',cta:'Visit Limbian Law ↗'},
 scout:{name:'Scout',problem:'A legal answer is hard to trust without a source you can check.',build:'A legal research workflow focused on original authorities and checking what a source actually supports.',see:'Watch the narrated Chapter 7 intake walkthrough using fictional data.',url:'/scout-demo/',cta:'Watch the Scout walkthrough ↗'},
 moxie:{name:'Moxie',problem:'After a transplant, it can be hard to keep track of questions and know what to raise with your care team.',build:'A transplant companion prototype that helps organize questions and prepare for conversations with clinicians.',see:'Watch the transplant follow-up walkthrough with fictional data. It is not medical advice.',url:'/moxie-demo/',cta:'Watch the Moxie walkthrough ↗'},
};
const dialog=document.querySelector('dialog'), title=document.querySelector('#project-title'), content=document.querySelector('#project-content'), action=document.querySelector('#project-action');
const nuclear=document.querySelector('[data-project=nuclear]');
function show(id){
 const p=projects[id]; if(!p)return;
 title.textContent=p.name; content.replaceChildren();
 for(const [label,value] of [['The problem',p.problem],['What I built',p.build],['See it for yourself',p.see]]){
  const h=document.createElement('h3'), copy=document.createElement('p');h.textContent=label;copy.textContent=value;content.append(h,copy);
 }
 action.hidden=!p.url;
 if(p.url){action.href=p.url;action.textContent=p.cta;if(p.url.startsWith('https://')){action.target='_blank';action.rel='noopener noreferrer';}else{action.removeAttribute('target');action.removeAttribute('rel');}}else {action.removeAttribute('href');action.textContent='';action.removeAttribute('target');action.removeAttribute('rel');}
 if(!dialog.open)dialog.showModal();
}
for(const card of document.querySelectorAll('[data-project]')){
 card.addEventListener('click',e=>{if(card===nuclear||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();show(card.dataset.project);});
}
if(location.hash.startsWith('#') && projects[location.hash.slice(1)]) show(location.hash.slice(1));
// Decorative only: each frame paints upright 0/1 glyphs along a living, tapered curve.
{
 const ns='http://www.w3.org/2000/svg', narrow=matchMedia('(max-width:850px)');
 const strands=[...links.querySelectorAll('[data-feed]')].map(group=>{
  const path=group.querySelector('path');
  return {group,path,card:map.querySelector('[data-project='+group.dataset.feed+']'), dx:0,dy:0,original:path.getAttribute('d'),bits:[]};
 });
 const noise=(a,b)=>((Math.imul(a+1657,1103515245)^Math.imul(b+4927,1664525))>>>13)&1;
 function sample(track,len){
  return Array.from({length:121},(_,i)=>{
   const t=i/120, d=t*len, p=track.path.getPointAtLength(d);
   const a=track.path.getPointAtLength(Math.max(0,d-1)), b=track.path.getPointAtLength(Math.min(len,d+1));
   const mag=Math.hypot(b.x-a.x,b.y-a.y)||1;
   return [p.x,p.y,-(b.y-a.y)/mag,(b.x-a.x)/mag];
  });
 }
 let frame=0,time=0,last=null, sx=1,sy=1, mobile=false;
 function layout(){
  const mr=map.getBoundingClientRect(), er=stage.getBoundingClientRect();
  mobile=narrow.matches; sx=mobile?1:1200/mr.width; sy=mobile?1:650/mr.height;
  links.setAttribute('viewBox',mobile?'0 0 '+mr.width+' '+mr.height:'0 0 1200 650');
  for(const [i,tr] of strands.entries()){
   const cr=tr.card.getBoundingClientRect();
   tr.rx=cr.left+cr.width/2-tr.dx-(er.left+er.width/2);
   tr.ry=cr.top+cr.height/2-tr.dy-(er.top+er.height/2);
   if(mobile){
    const x=er.left+er.width*.25-mr.left, y=er.bottom-mr.top-29, ex=cr.left-mr.left+10, ey=cr.top-tr.dy-mr.top+26;
    const lane=6+i*3.5, gutter=Math.min(ey-10,y+97+i*5);
    tr.path.setAttribute('d',`M${x} ${y} C${x-34} ${y+11} ${lane} ${y+30+i*5} ${lane} ${gutter} C${lane-5} ${gutter+(ey-gutter)*.39} ${lane+6} ${ey-20} ${lane} ${ey-8} Q${lane} ${ey} ${ex} ${ey}`);
   }else{
    const ex=(er.left+er.width/2-mr.left)*sx, ey=(er.top+er.height/2-mr.top)*sy;
    const pr=tr.card.querySelector('.planet').getBoundingClientRect();
    const px=(pr.left+pr.width/2-tr.dx-mr.left)*sx, py=(pr.top+pr.height/2-tr.dy-mr.top)*sy;
    const vx=px-ex, vy=py-ey, d=Math.hypot(vx,vy)||1, ux=vx/d,uy=vy/d;
    const bx=ex+ux*(i===0?68:56),by=ey+uy*(i===0?66:44);
    const endX=px-ux*(pr.width/2+5)*sx,endY=py-uy*(pr.height/2+5)*sy;
    const curl=(i===0?14:i%2?-35:35);
    const cx1=bx+(endX-bx)*.35-uy*curl,cy1=by+(endY-by)*.35+ux*curl;
    const cx2=bx+(endX-bx)*.66+uy*curl*.86,cy2=by+(endY-by)*.66-ux*curl*.86;
    tr.path.setAttribute('d',`M${bx} ${by} C${cx1} ${cy1} ${cx2} ${cy2} ${endX} ${endY}`);
   }
   const len=tr.path.getTotalLength();
   tr.samples=sample(tr,len);
   const count=Math.max(7,Math.ceil(len/(mobile?12:i===0?14:12))), filamentCount=mobile||i===0?0:Math.max(4,Math.floor(count*.32));
   tr.group.querySelectorAll('.living-bit').forEach(el=>el.remove());
   tr.bits=[];
   for(const row of [0,-1,1]){
    const n=row===0?count:filamentCount;
    for(let j=0;j<n;j++){
     const el=document.createElementNS(ns,'text');el.setAttribute('class','living-bit');
     if(row)el.setAttribute('data-filament','');
     tr.group.append(el);tr.bits.push({el,row,j,n,value:null});
    }
   }
  }
 }
 function paint(){
  for(const [i,tr] of strands.entries()){
   const active=tr.card.matches(':hover,:focus-visible');
   const phase=reduce.matches?0:time*Math.PI*2/62;
   const theta=.071*Math.sin(phase), r=.67, gain=mobile?.14:1;
   if(!active||reduce.matches){
    tr.dx=gain*(tr.rx*(Math.cos(theta)-1)-tr.ry*Math.sin(theta)/r);
    tr.dy=gain*(r*tr.rx*Math.sin(theta)+tr.ry*(Math.cos(theta)-1));
   }
   if(mobile){tr.dx=Math.max(-2.5,Math.min(2.5,tr.dx));tr.dy=Math.max(-2,Math.min(2,tr.dy));}
   tr.card.style.translate=tr.dx.toFixed(2)+'px '+tr.dy.toFixed(2)+'px';
   const pulse=.5+.5*Math.sin(time*1.31-i*.38);
   for(const bit of tr.bits){
    const travel=time*(.153+i*.006);
    const drift=travel+bit.j/bit.n+(bit.row+1)*.043;
    const q=drift%1,t=bit.row?q*.78:q;
    const sample=t*120,index=Math.min(119,Math.floor(sample)), f=sample-index;
    const a=tr.samples[index], b=tr.samples[index+1];
    const [x,y,nx,ny]=a.map((v,j)=>v+(b[j]-v)*f);
    const wave=narrow.matches?1.5:i===0?6:10;
    const flex=wave*Math.pow(Math.sin(Math.PI*t),.85)*(Math.sin(time*2.15-t*7+i*.83)+.26*Math.sin(time*3+t*9));
    const taper=bit.row*(narrow.matches?2:9)*(1-t)*(0.67+pulse*.5);
    const delta=flex+taper+Math.sin(t*20+time*2+bit.row)*1.45;
    const carry=t*t*(3-2*t);
    bit.el.setAttribute('x',(x+nx*delta+tr.dx*sx*carry).toFixed(1));
    bit.el.setAttribute('y',(y+ny*delta+tr.dy*sy*carry).toFixed(1));
    const band=Math.pow(.5+.5*Math.sin(t*10-time*3.4+i*2.39),2.5);
    const fade=Math.min(1,.36+t*12,.24+(1-q)*18);
    bit.el.setAttribute('opacity',((bit.row?.16+.25*band:i===0?.75+.24*band:.47+.43*band)*fade*(active?1:.89)).toFixed(2));
    const value=noise(bit.j+bit.row*101+i*87,Math.floor(drift)*17);
    if(value!==bit.value){bit.value=value;bit.el.textContent=String(value);}
   }
  }
 }
 function tick(now){
  if(last!==null)time+=Math.min(.045,(now-last)/1000);
  last=now;paint();frame=requestAnimationFrame(tick);
 }
 function sync(){
  cancelAnimationFrame(frame);last=null;paint();
  if(!map.hasAttribute('data-paused')&&!document.hidden)frame=requestAnimationFrame(tick);
 }
 layout();sync();
 map.addEventListener('motionchange',sync);
 document.addEventListener('visibilitychange',sync);
 new ResizeObserver(()=>{layout();paint();}).observe(map);
}
