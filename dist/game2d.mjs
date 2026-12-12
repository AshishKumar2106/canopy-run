import {bindQuality,renderRatio,showRenderSize} from './quality.mjs';
import {createGameSound} from './sound.mjs';
import {RUNNERS,landingPose} from './runners.mjs';
import {makeWardrobe} from './roster-ui.mjs';
import {COURSE_SEED,beatAt,branchOffset,sectionAt,worldAt} from './course.mjs';
import {GHOST_KEY,capture,validateGhost,sampleGhost} from './ghost.mjs';
import {updateRunHud,flashCourse,formatDistance} from './run-ui.mjs';
import {cornerMeters} from './route.mjs';
import {smooth} from './chase.mjs';
import {FAR,newRun,takeAction,step,jumpHeight,turnCue} from './engine.mjs';
const nodes=new Map();
const $=id=>{if(!nodes.has(id))nodes.set(id,document.getElementById(id));return nodes.get(id);};
const canvas=$('world'), ctx=canvas.getContext('2d',{alpha:false});
let renderMode='auto';
let W=1,H=1,D=1,C=0,R=0,HY=0,BY=0;
let run=newRun(COURSE_SEED), mode='menu', last=0, session=0, clock=0;
let shakes=0,flash=0,particles=[];
let best=0,ghost=null,track=[];
 try{ghost=validateGhost(localStorage.getItem(GHOST_KEY));}catch{}
 function updateGhostToggle(){
  $('ghost-toggle').disabled=!ghost;
  $('ghost-status').textContent=ghost?'Ghost score: '+ghost.score:'Finish a run on this course to save a ghost';
 }
 updateGhostToggle();
 function storeGhost(){
  if(track.length<2||ghost&&run.score<=ghost.score)return;
  ghost={score:run.score,frames:track};try{localStorage.setItem(GHOST_KEY,JSON.stringify(ghost));}catch{}
  updateGhostToggle();
 }
try{best=Math.max(0,Number(localStorage.getItem('canopyrun-best'))||0);}catch{}
const numerals=n=>String(n).padStart(4,'0');
const wardrobe=makeWardrobe(open=>{canvas.parentElement.dataset.showroom=String(open);});
let activeRunner=wardrobe.equipped;
const audio=createGameSound($('audio'),canvas.parentElement);
let displayedScore=-1,shownCoins=-1,shownBest=-1;
function update(){
 const top=Math.max(best,run.score);
 if(displayedScore!==run.score){displayedScore=run.score;$('score').textContent=numerals(run.score);}
 if(shownCoins!==run.coins){shownCoins=run.coins;$('coins').textContent=run.coins;}
 if(shownBest!==top){shownBest=top;$('best').textContent=top;}
 $('pause').disabled=mode!=='running'&&mode!=='paused';
 $('pause').textContent=mode==='paused'?'▶':'II';
 $('pause').setAttribute('aria-label',mode==='paused'?'Resume':'Pause');
 $('wardrobe').hidden=mode==='paused';
 $('controls').hidden=mode!=='running';updateRunHud(run,mode);
}
function show(next){
 if(wardrobe.open)wardrobe.close();
 mode=next;audio.mode(next);canvas.parentElement.dataset.phase=mode;
 $('overlay').hidden=mode==='running';
 if(mode==='running'){canvas.focus({preventScroll:true});$('announcer').textContent='Run started.';}
 else if(mode==='paused'){$('headline').textContent='Paused';$('eyebrow').textContent='CATCH YOUR BREATH';$('intro').textContent='Resume when you’re ready to run again.';$('start').textContent='Resume';}
 else if(mode==='over'){
  storeGhost();
  best=Math.max(best,run.score);try{localStorage.setItem('canopyrun-best',String(best));}catch{}
  $('headline').textContent='Run over';$('eyebrow').textContent=formatDistance(run.meters)+'  /  '+run.score+' SCORE  /  '+run.coins+' COINS';$('intro').textContent=run.reason;
  $('start').textContent='Play again';$('announcer').textContent='Run over. Distance '+Math.floor(run.meters)+' metres. Score '+run.score+'.';
 }
 if(mode==='paused'||mode==='over')$('start').focus({preventScroll:true});
 update();
}
function start(){
 audio.prime();
 if(mode==='paused'){show('running');return;}
 audio.reset();activeRunner=wardrobe.equipped;session++;run=newRun(COURSE_SEED);track=[];capture(run,track);particles=[];flash=0;shakes=0;
 show('running');audio.play('start');
}
function togglePause(){if(mode==='running')show('paused');else if(mode==='paused'){audio.prime();show('running');}}
function act(x){
 if(mode!=='running')return;
 const prev=run.jump+run.slide,result=takeAction(run,x);
 if(result==='queued')audio.play('turn',{pan:x==='left'?-.30:.30});
 else if(result==='bridge-queued'||result==='shortcut-queued'||run.jump+run.slide>prev)audio.play(x==='slide'?'slide':'jump',{pan:run.visualLane*.20});
}
function resize(){
 const r=canvas.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);D=renderRatio(W,H,{mode:renderMode,device:devicePixelRatio,compact:W<720||matchMedia('(pointer: coarse)').matches,software:true});
 canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);
 showRenderSize(canvas,renderMode);
 C=W/2;R=Math.min(W*.47,H*.60);HY=H*.28;BY=H*.815;
}
canvas.dataset.renderer='2d';bindQuality(mode=>{renderMode=mode;resize();});
new ResizeObserver(resize).observe(canvas);canvas.tabIndex=-1;resize();
const hash=x=>{const a=Math.sin(x*96.173+37.19)*43758.5453;return a-Math.floor(a);};
function rgb(k){return k;}
function poly(points,color){ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.closePath();ctx.fillStyle=color;ctx.fill();}
function l(x,y,xx,yy,w,c){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.lineWidth=w;ctx.strokeStyle=c;ctx.lineCap='round';ctx.stroke();}
function oval(x,y,rx,ry,c){ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();}
function rect(x,y,w,h,r,c){ctx.beginPath();ctx.roundRect(x,y,w,h,Math.min(r,w/2,h/2));ctx.fillStyle=c;ctx.fill();}
function proj(d){
 const f=Math.max(0,1-d/FAR), p=f*f;
 const cue=turnCue(run),dir=cue?.direction==='left'?-1:1;
 const until=cornerMeters(run.corner)-run.meters;
 const next=cue?smooth((d-until)/45)*dir*R*1.65:0;
 const prev=run.corner?run.meters-cornerMeters(run.corner-1):99;
 const pan=run.lastTurn*smooth(1-prev/25)*smooth(d/90)*R*.88;
 return {x:C+next-pan,y:HY+(BY-HY)*p, r:R*(.055+.945*p), s:.075+.925*p};
}
function col(lane,p){return p.x+lane*p.r*.6;}
function sky(){
 if(sectionAt(worldAt(run.meters))==='cave'){
  ctx.fillStyle='#151d21';ctx.fillRect(0,0,W,H);
  poly([[0,0],[W,0],[W*.82,H],[W*.59,H*.35],[W*.40,H*.35],[W*.17,H],[0,H]],'#363737');
  return;
 }
 const g=ctx.createLinearGradient(0,0,0,H);
 g.addColorStop(0,'#193c34');g.addColorStop(.28,'#739366');g.addColorStop(.42,'#486944');g.addColorStop(1,'#102921');
 ctx.fillStyle=g;ctx.fillRect(-4,-4,W+8,H+8);
 const glow=ctx.createRadialGradient(W*.63,HY*.59,2,W*.63,HY*.59,H*.53);
 glow.addColorStop(0,'#fff2ac96');glow.addColorStop(.35,'#dbcb6d32');glow.addColorStop(1,'#a8b85b00');
 ctx.fillStyle=glow;ctx.fillRect(0,0,W,H*.7);
 for(let layer=0;layer<3;layer++){
  const points=[[0,H*.55]];
  for(let i=0;i<=35;i++){const x=W*i/35,y=HY+H*(-.075+layer*.041-.08*hash(i+layer*263))+.013*H*Math.sin(i*.75);points.push([x,y]);}
  points.push([W,H*.57],[0,H*.57]);poly(points,['#5c7953','#3b5d46','#254638'][layer]);
 }
 const floor=ctx.createLinearGradient(0,HY,0,H);
 floor.addColorStop(0,'#2f4f35');floor.addColorStop(1,'#10251b');
 ctx.fillStyle=floor;ctx.fillRect(0,HY+1,W,H-HY);
}
function road(d){


 for(let n=Math.floor((d+FAR)/9);n>=Math.floor((d-28)/9);n--){
  const z=n*9-d,a=proj(z),b=proj(z-9);
  if(b.y<=a.y)continue;
  poly([[a.x-a.r,a.y],[a.x+a.r,a.y],[b.x+b.r,b.y],[b.x-b.r,b.y]],'#4f4935');
  const world=worldAt(n*9),beat=beatAt(world),section=sectionAt(world);
  if(section==='bridge'&&world>beat.gapStart&&world<beat.gapEnd){
   poly([[a.x-a.r,a.y],[a.x+a.r,a.y],[b.x+b.r,b.y],[b.x-b.r,b.y]],'#1c3630');
   continue;
  }
  const hues=['#797259','#6c674e','#80775a','#71694e','#6c6651'];
  for(let lane=-1;lane<=1;lane++){
   const x=col(lane,a),y=col(lane,b), gap=Math.min(.8,a.r*.028);
   poly([[x-a.r*.3+gap,a.y],[x+a.r*.3-gap,a.y],[y+b.r*.3-gap,b.y-.6],[y-b.r*.3+gap,b.y-.6]],section==='bridge'?(n%2?'#82603d':'#966e47'):hues[Math.floor(hash(n*13+lane)*hues.length)]);
   if(b.s>.28&&hash(n*7+lane)>.40)l(y-b.r*.15,b.y-4*b.s,y+b.r*.04,b.y-8*b.s,Math.max(1,b.s*1.5),'#aca27650');
  }
  for(const side of [-1,1]){
   const e=a.r*.9,f=b.r*.9;
   poly([[a.x+side*e,a.y],[a.x+side*(e+a.r*.11),a.y],[b.x+side*(f+b.r*.11),b.y],[b.x+side*f,b.y]],n%2?'#9b9471':'#888264');
  }
 }
}
function fern(x,y,s,idx){
 if(s<.16)return; const k=H*.106*s,shade=idx%3?'#537343':'#769254';
 for(let i=0;i<5;i++){
  const a=(i-2)*.53+Math.sin(idx)*.29,xx=x+Math.sin(a)*k,yy=y-Math.cos(a)*k;
  const mx=x+(xx-x)*.62,my=y+(yy-y)*.57;
  poly([[x,y],[mx-7*s,my],[xx,yy],[mx+9*s,my+3*s]],shade);
 }
}
function decorations(d){
 for(let n=Math.floor((d+FAR)/15);n>=Math.floor((d-20)/15);n--){
  const p=proj(n*15-d);
  for(const side of [-1,1]){
   const j=n*5+side,x=p.x+side*(p.r*(1.12+hash(j)*.41)+5);
   if(n%3===0&&p.s>.10){
    const tall=H*(.28+hash(j+8)*.25)*p.s,wide=H*(.025+hash(j+7)*.027)*p.s;
    const lean=side*wide*.7;
    poly([[x-wide,p.y],[x+wide,p.y],[x+lean+wide*.46,p.y-tall],[x+lean-wide*.40,p.y-tall]],j%2?'#25392a':'#303c29');
    l(x-wide*.35,p.y-wide*.35,x+lean-wide*.15,p.y-tall*.91,Math.max(.7,wide*.16),'#6b704d');
    for(let k=0;k<5;k++){
      const dx=(hash(j*3+k)-.5)*tall*.75, yy=p.y-tall*(.82+hash(j+k+200)*.24);
      oval(x+dx,yy,tall*(.13+hash(j+k+73)*.07),tall*.079,['#213f2e','#3a5c37','#517344'][k%3]);
    }
   }else if(n%3===1)fern(x,p.y,p.s,j);
   else if(p.s>.2){poly([[x-18*p.s,p.y],[x+14*p.s,p.y],[x+8*p.s,p.y-17*p.s],[x-11*p.s,p.y-23*p.s]],'#667459');}
  }
 }
}
function item(o,p,t){
 const x=col(o.lane,p),y=p.y,k=H*.15*p.s;
 if(o.type==='coin'){
  const cx=x,cy=y-k*.24+Math.sin(t*6+o.z)*k*.026,taper=.24+.76*Math.abs(Math.sin(t*6+o.z*.16)),r=k*.103;
  oval(cx,cy,r*taper*1.65,r*1.40,'#ffd4683a');
  oval(cx,cy,r*taper,r,'#d89237');oval(cx,cy-r*.06,r*taper*.77,r*.79,'#f7cf65');oval(cx-r*.14*taper,cy-r*.13,r*taper*.19,r*.50,'#fff0a6');
  return;
 }
 if(o.type==='broken'){
  poly([[x-p.r*.23,y-2*k*.06],[x+p.r*.23,y-2*k*.06],[x+p.r*.30,y+k*.15],[x-p.r*.30,y+k*.15]],'#172822');
  l(x-p.r*.20,y-k*.12,x+p.r*.20,y-k*.12,k*.045,'#c68a58');return;
 }
 oval(x,y+2,k*.44,k*.10,'#0c1a1773');
 if(o.type==='arch'||o.type==='stalactite'){
  for(const dx of [-.34,.34]){rect(x+k*(dx-.06),y-k*.86,k*.12,k*.86,k*.02,'#62583d');rect(x+k*(dx-.065),y-k*.87,k*.14,k*.085,k*.02,'#ab9464');}
  rect(x-k*.44,y-k*.76,k*.88,k*.23,k*.03,'#978255');
  rect(x-k*.42,y-k*.78,k*.84,k*.065,k*.018,'#c0ac73');
  l(x-k*.32,y-k*.62,x+k*.32,y-k*.62,k*.033,'#d5bc7c');
 }else{
  rect(x-k*.42,y-k*.30,k*.84,k*.31,k*.13,'#644434');oval(x+k*.36,y-k*.145,k*.134,k*.154,'#b8794c');oval(x+k*.365,y-k*.147,k*.082,k*.096,'#8d573a');
  l(x-k*.37,y-k*.246,x+k*.25,y-k*.238,k*.035,'#b77549');l(x-k*.34,y-k*.15,x+k*.24,y-k*.13,k*.025,'#4f362b');
 }
}
function runner(t){
 const display=wardrobe.open,profile=RUNNERS[display?wardrobe.preview:mode==='menu'?wardrobe.equipped:activeRunner];
 const hex=v=>'#'+v.toString(16).padStart(6,'0');
 const k=display?Math.min(H*.32,W*.49):Math.min(H*.147,W*.216),x=display?(W>740?W*.68:W*.5):col(run.visualLane,proj(0))+(run.shortcut>=0?branchOffset(worldAt(run.meters),beatAt(worldAt(run.meters)))*R*.22:0),y=display?H*(W>740?.67:.53):BY+4;
 const j=display?0:jumpHeight(run),sl=!display&&run.slide>.065,h=j*k*.57,beat=run.ended||display?0:Math.sin(t*14)*k*.11*profile.motion.drive;
 oval(x,y,k*.30*(1-.31*j),k*.065,'#0b181ba8');
 ctx.save();ctx.translate(x,y-h);if(sl){ctx.translate(k*.05,k*.015);ctx.scale(1,.63);ctx.rotate(.17);}
 const q=sl?0:beat;
 if(run.landAt>=0&&!display&&!sl)ctx.scale(1,1-landingPose(run.time-run.landAt)*.14);
 for(const side of [-1,1]){
  const sy=side*q;
  l(side*k*.096,-k*.38,side*k*.129,-k*.17+sy*.36,k*.11,hex(profile.colors[1]));
  l(side*k*.129,-k*.17+sy*.36,side*k*.126+sy*.36,-k*.065-sy*.40,k*.081,'#333b33');
  l(side*k*.126+sy*.36,-k*.065-sy*.40,side*k*.13+sy*.36+k*.066,-k*.047-sy*.40,k*.060,'#222620');
  l(side*k*.15,-k*.64,side*k*.245,-k*.42-sy*.64,k*.085,'#ad6b48');
  oval(side*k*.246,-k*.419-sy*.64,k*.045,k*.056,'#cd925b');
 }
 rect(-k*.17,-k*.68,k*.34,k*.32,k*.082,hex(profile.colors[0]));
 rect(-k*.153,-k*.642,k*.306,k*.263,k*.06,hex(profile.colors[2]));
 rect(-k*.116,-k*.617,k*.232,k*.206,k*.042,'#9c6848');
 l(-k*.106,-k*.568,k*.107,-k*.568,k*.023,'#d0a269');
 rect(-k*.13,-k*.709,k*.26,k*.076,k*.029,hex(profile.colors[4]));
 poly([[k*.08,-k*.704],[k*.18,-k*.68],[k*.34+q*.49,-k*.57],[k*.22,-k*.60],[k*.13,-k*.65]],'#a7c373');
 oval(0,-k*.777,k*.105,k*.122,'#343327');
 oval(k*.018,-k*.795,k*.094,k*.102,'#4a3d2f');
 l(-k*.059,-k*.854,k*.043,-k*.873,k*.031,'#6e5437');
 if(profile===RUNNERS.scout)oval(k*.002,-k*.877,k*.052,k*.032,hex(profile.colors[4]));
 else if(profile===RUNNERS.hunter){oval(0,-k*.846,k*.16,k*.037,hex(profile.colors[2]));rect(k*.23,-k*.47,k*.088,k*.108,k*.02,'#eabb57');}
 else{oval(0,-k*.79,k*.101,k*.094,hex(profile.colors[3]));l(-k*.075,-k*.79,k*.063,-k*.786,k*.016,'#213c37');}
 ctx.restore();
}
function drawGuardian(){
 const danger=1-Math.max(0,Math.min(1,(run.gapVisual-1.2)/4));
 const k=Math.min(H*.16,W*.22)*(.78+danger*.28), t=run.time*14;
 const x=col(run.visualLane*.27-.76,proj(0)),y=BY+k*(1.04-danger*.50)+Math.sin(t*2)*k*.027;
 oval(x,y-k*.25,k*.60,k*.43,'#253e33');
 for(const side of [-1,1]){
  const swing=Math.sin(t+side*Math.PI*.5);
  l(x+side*k*.38,y-k*.45,x+side*k*.66,y+k*(.12+swing*.16),k*.25,'#253c32');
  oval(x+side*k*.34,y-k*.43,k*.21,k*.18,'#5b7456');
 }
 oval(x,y-k*.54,k*.31,k*.27,'#304b3e');
 oval(x,y-k*.66,k*.15,k*.09,'#75916a');
}
function particlesDraw(dt){
 particles=particles.filter(p=>p.life>0);
 for(const p of particles){p.life-=dt;p.x+=p.v*dt;p.y-=H*.18*dt;oval(p.x,p.y,p.r,p.r,'rgba(255,226,130,'+Math.max(0,p.life)+')');}
}
function paint(dt){
 ctx.setTransform(D,0,0,D,0,0);
 const motion=mode==='running'?run.time:clock*.45;
 const d=run.meters+(mode==='menu'?clock*3.5:0);
 sky(); ctx.save(); if(shakes>0)ctx.translate(Math.sin(clock*101)*shakes*9,Math.sin(clock*77)*shakes*4);
 road(d);decorations(d);
 const b=beatAt(worldAt(d));
 for(let q=Math.ceil(b.merge);q>b.join;q--){
  const distance=(q-worldAt(d))/.39;if(distance>FAR||distance<-18)continue;
  const a=proj(distance),v=proj(distance-1/.39),ax=col(1,a)+branchOffset(q,b)*a.r*.22,vx=col(1,v)+branchOffset(q-1,b)*v.r*.22;
  poly([[ax-a.r*.29,a.y],[ax+a.r*.29,a.y],[vx+v.r*.29,v.y],[vx-v.r*.29,v.y]],'#657e6e');
 }
 const echo=$('ghost-toggle').checked&&mode==='running'?sampleGhost(ghost,run.time):null;
 if(echo&&Math.abs(echo.meters-d)<26){
   const p=proj(echo.meters-d),x=p.x+echo.x*p.r*.23,k=Math.min(H*.13,W*.18)*p.s, y=p.y-echo.y*k*.24;
   ctx.globalAlpha=.57;oval(x,y-k*.68,k*.12,k*.14,'#a2f3ff');
   rect(x-k*.15,y-k*.54,k*.30,k*.36,k*.05,'#a2f3ff');
   for(const sign of [-1,1])l(x+sign*k*.08,y-k*.24,x+sign*k*.13,y,k*.10,'#a2f3ff');
   ctx.globalAlpha=1;
 }
 const list=run.items.filter(o=>!o.collected&&o.z>d-6&&o.z-d<FAR).sort((a,b)=>b.z-a.z);
 for(const o of list.filter(x=>x.z>=d-1.6))item(o,proj(o.z-d),motion);
 runner(motion);
 if(mode!=='menu'&&!wardrobe.open)drawGuardian();
 for(const o of list.filter(x=>x.z<d-1.6))item(o,proj(o.z-d),motion);
 particlesDraw(dt);
 ctx.restore();
 const w=ctx.createRadialGradient(C,H*.43,H*.12,C,H*.47,Math.max(H,W)*.66);
 w.addColorStop(0,'#102c1d00');w.addColorStop(.65,'#102c1d0e');w.addColorStop(1,'#071b16a4');ctx.fillStyle=w;ctx.fillRect(0,0,W,H);
 if(flash>0){ctx.fillStyle='rgba(234,133,78,'+(flash*.20)+')';ctx.fillRect(0,0,W,H);}
}
function tick(t){
 const dt=last?Math.min(.05,(t-last)/1000):0;last=t;clock+=dt;
 if(mode==='running'){
  const results=step(run,dt);
  if(!run.ended)capture(run,track);
  flashCourse(run,results);if(wardrobe.award(results).length)audio.play('unlocked');
  if(run.landAt>=0&&run.time-run.landAt<dt+.001)for(let i=0;i<7;i++)particles.push({x:col(run.visualLane,proj(0)),y:BY,v:(hash(i+24)-.5)*W*.25,life:.3,r:2+hash(i+32)*3});
  if(results.includes('bridge-leap')){shakes=.52;audio.play('bridge-leap');}
  if(results.includes('bonus'))audio.play('bonus');
  if(results.includes('coin')){
   audio.play('coin',{pan:run.visualLane*.23});for(let i=0;i<7;i++)particles.push({x:col(run.visualLane,proj(0)),y:BY-H*.10,v:(hash(i+run.coins*8)-.5)*H*.25,life:.59+hash(i)*.25,r:2+hash(i+1)*3});
  }
  if(results.includes('stumble')){flash=.75;shakes=.88;audio.play('stumble',{pan:run.visualLane*.22});$('announcer').textContent='You stumbled. The guardian is closer.';}
  if(results.includes('turn')){shakes=.23;audio.play('turn',{pan:run.lastTurn*.31});}
  if(results.includes('crash')){audio.play(results.includes('bridge-fall')?'bridge-fall':results.includes('caught')?'caught':'crash');shakes=1;flash=1;show('over');}
  update();
 }
 shakes=Math.max(0,shakes-dt*2.5);flash=Math.max(0,flash-dt*2.7);
 audio.frame(run,mode);paint(dt);requestAnimationFrame(tick);
}
$('start').onclick=start;$('pause').onclick=togglePause;
document.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||e.repeat)return;
 const m={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'jump',w:'jump',ArrowDown:'slide',s:'slide',' ':'jump'};
 const k=e.key.length===1?e.key.toLowerCase():e.key;
 if(e.target instanceof HTMLSelectElement&&k!=='Escape')return;
 if(k==='m'){e.preventDefault();audio.toggle();return;}
 if(wardrobe.open){if(k==='Escape'){e.preventDefault();wardrobe.close();}return;}
 if(k==='Escape'||k==='p'){e.preventDefault();togglePause();return;}
 if(mode==='running'&&m[k]){e.preventDefault();act(m[k]);}
 else if((k==='Enter'||k===' ')&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();start();}
});
for(const button of document.querySelectorAll('[data-move]'))button.onclick=()=>act(button.dataset.move);
let pointer=null;
canvas.addEventListener('pointerdown',e=>{if(mode==='running'&&e.isPrimary){pointer={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);}});
canvas.addEventListener('pointerup',e=>{
 if(!pointer||pointer.id!==e.pointerId)return;
 const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;pointer=null;
 if(Math.max(Math.abs(dx),Math.abs(dy))<16)return;
 act(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'slide':'jump');
});
canvas.addEventListener('pointercancel',()=>{pointer=null;});
document.addEventListener('visibilitychange',()=>{audio.mode(mode);if(document.hidden&&mode==='running')togglePause();});
$('start').disabled=false;update();requestAnimationFrame(tick);
