/* collAGE A5 | P163 integration candidate. Release HOLD until safety/runtime approval.
 * No media, no opacity changes, no navigation interception, no scroll manipulation.
 * A5 geometry/easing extracted verbatim from P162; only lifecycle is new. */
(()=>{'use strict';
const body=document.body,grid=document.querySelector('.p157-nine');
if(!body||!grid)return;
const status=s=>{body.dataset.caA5State=s;};
if(body.dataset.caA5!=='enabled'){status('hold');return;}
const tiles=[...grid.querySelectorAll('img')],strips=[...grid.querySelectorAll('.p161-strip')];
if(tiles.length!==9||strips.length!==3||!window.IntersectionObserver||!Element.prototype.animate||!window.matchMedia){status('unsupported');return;}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
if(reduced.matches){status('reduced');return;}
const key='collage.home.a5.v1';let storage;
try{storage=window.sessionStorage;if(storage.getItem(key)!==null){status('seen');return;}}catch(_){status('storage-unavailable');return;}
let observer=null,active=[],done=false,token=0;
function stop(reason){if(done&&!active.length)return;done=true;token++;observer?.disconnect();active.forEach(a=>a.cancel());active=[];status(reason);}
function specs(){const w=tiles[0].getBoundingClientRect().width;
  const duration=2700,timing={registerStart:90,registerEnd:460,foldStart:560,foldEnd:1010,holdEnd:1900,closeEnd:2460};
  const perspective=Math.max(360,grid.getBoundingClientRect().width*2.4);
  const move=Math.min(40,w*.26),vertical=Math.min(6,w*.04);
  const register=[1,-1,.55],yaw=[-30,36,-23],pitch=[-8,5,9];
  const easeIn='cubic-bezier(.42,0,.52,1)',easeOut='cubic-bezier(.53,0,.24,1)';
  return strips.map((node,r)=>{
   const lag=r*65,reverse=(2-r)*65;
   const pose=(dx,dy,rx,ry,sc)=>`perspective(${perspective}px) translate3d(${dx}px,${dy}px,0px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${sc})`;
   const base=pose(0,0,0,0,1),offset=pose(register[r]*move,(r-1)*vertical,0,0,.93),fold=pose(register[r]*move*.82,(r-1)*vertical,pitch[r],yaw[r],.89);
   const k=(t,transform,easing='linear')=>({offset:t/duration,transform,easing});
   return {node,delay:0,duration,frames:[k(0,base),k(timing.registerStart+lag,base,easeIn),k(timing.registerEnd+lag,offset),k(timing.foldStart+lag,offset,easeIn),k(timing.foldEnd+lag,fold),k(timing.holdEnd+reverse,fold,easeOut),k(timing.closeEnd+reverse,base),k(duration,base)]};
  });
}
function fraction(){const b=grid.getBoundingClientRect();return b.width&&b.height?Math.max(0,Math.min(b.bottom,innerHeight)-Math.max(b.top,0))*Math.max(0,Math.min(b.right,innerWidth)-Math.max(b.left,0))/(b.width*b.height):0;}
function attempt(){if(done||active.length||document.hidden||!document.hasFocus()||reduced.matches||fraction()<.5||!tiles.every(x=>x.complete&&x.naturalWidth>0))return;
 // Consume before playback; storage failure must leave the complete static image visible.
 try{if(storage.getItem(key)!==null){stop('seen');return;}storage.setItem(key,'1');if(storage.getItem(key)!=='1'){stop('storage-unavailable');return;}}catch(_){stop('storage-unavailable');return;}
 const seq=specs();const gen=++token;status('running');
 try{for(const s of seq)active.push(s.node.animate(s.frames,{duration:s.duration,delay:s.delay||0,iterations:1,easing:'linear',fill:'none'}));}catch(_){stop('animation-unavailable');return;}
 Promise.allSettled(active.map(a=>a.finished)).then(()=>{if(gen!==token)return;active=[];done=true;observer?.disconnect();status('complete');});
}
status('waiting');observer=new IntersectionObserver(()=>{if(active.length&&fraction()===0)stop('offscreen');else attempt();},{threshold:[0,.5]});observer.observe(grid);
for(const img of tiles)if(!img.complete){img.addEventListener('load',attempt,{once:true});img.addEventListener('error',()=>stop('asset-unavailable'),{once:true});}
reduced.addEventListener('change',()=>{if(reduced.matches)stop('reduced');});
window.addEventListener('focus',attempt);
window.addEventListener('blur',()=>{if(active.length)stop('blur');});
window.addEventListener('resize',()=>{if(active.length)stop('resize');else attempt();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(active.length)stop('hidden');}else attempt();});
window.addEventListener('pagehide',()=>stop('pagehide'));
document.addEventListener('keydown',e=>{if(e.key==='Escape')stop('escape');});
attempt();
})();
