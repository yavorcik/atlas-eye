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
    // Each planet gets its own curved stream, anchored to the visible sphere.
    const pr=tr.card.querySelector('.planet').getBoundingClientRect();
    const ex=er.left+er.width/2-mr.left, ey=er.top+er.height/2-mr.top;
    const px=pr.left+pr.width/2-tr.dx-mr.left, py=pr.top+pr.height/2-tr.dy-mr.top;
    const vx=px-ex,vy=py-ey,d=Math.hypot(vx,vy)||1,ux=vx/d,uy=vy/d;
    const eyeEdge=1/Math.hypot(ux/60,uy/44),planetEdge=pr.width/2+5;
    const bx=ex+ux*eyeEdge,by=ey+uy*eyeEdge;
    const tx=px-ux*planetEdge,ty=py-uy*planetEdge;
    const curl=Math.min(18,(d-eyeEdge-planetEdge)*.24);
    tr.path.setAttribute('d', `M${bx} ${by} Q${(bx+tx)/2-uy*curl} ${(by+ty)/2+ux*curl} ${tx} ${ty}`);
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
   const count=Math.max(mobile?3:7,Math.ceil(len/(mobile?11:i===0?14:12))), filamentCount=mobile||i===0?0:Math.max(4,Math.floor(count*.32));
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
  // Read interaction state before writing any SVG attributes.
  const reduced=reduce.matches;
  const focused=strands.map(tr=>tr.card.matches(':hover,:focus-visible'));
  const phase=reduced?0:time*Math.PI*2/36;
  for(const [i,tr] of strands.entries()){
   const active=focused[i];
   const theta=.071*Math.sin(phase), r=.67, gain=mobile?.14:1;
   if(!active||reduced){
    tr.dx=gain*(tr.rx*(Math.cos(theta)-1)-tr.ry*Math.sin(theta)/r);
    tr.dy=gain*(r*tr.rx*Math.sin(theta)+tr.ry*(Math.cos(theta)-1));
   }
   if(mobile){tr.dx=Math.max(-2.5,Math.min(2.5,tr.dx));tr.dy=Math.max(-2,Math.min(2,tr.dy));}
   tr.card.style.translate=tr.dx.toFixed(2)+'px '+tr.dy.toFixed(2)+'px';
   const pulse=.5+.5*Math.sin(time*1.31-i*.38);
   const travel=time*(.235+i*.009);
   const wave=mobile?1.5:i===0?6:10;
   for(const bit of tr.bits){
    const drift=travel+bit.j/bit.n+(bit.row+1)*.043;
    const q=drift%1,t=bit.row?q*.78:q;
    const sample=t*120,index=Math.min(119,Math.floor(sample)), f=sample-index;
    const a=tr.samples[index], b=tr.samples[index+1];
    const x=a[0]+(b[0]-a[0])*f, y=a[1]+(b[1]-a[1])*f;
    const nx=a[2]+(b[2]-a[2])*f, ny=a[3]+(b[3]-a[3])*f;
    const flex=wave*Math.pow(Math.sin(Math.PI*t),.85)*(Math.sin(time*2.15-t*7+i*.83)+.26*Math.sin(time*3+t*9));
    const taper=bit.row*(mobile?2:9)*(1-t)*(0.67+pulse*.5);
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
  if(last!==null)time+=Math.min(.2,(now-last)/1000);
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
