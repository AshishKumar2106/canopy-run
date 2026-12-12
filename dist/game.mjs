import {bindQuality} from './quality.mjs';
import {createGameSound} from './sound.mjs';
import {makeWardrobe} from './roster-ui.mjs';
import {COURSE_SEED} from './course.mjs';
import {GHOST_KEY,capture,validateGhost,sampleGhost} from './ghost.mjs';
import {updateRunHud,flashCourse,formatDistance} from './run-ui.mjs';
import {createScene} from './scene3d.mjs';
import {newRun,takeAction,step} from './engine.mjs';
import {INTRO} from './chase.mjs';
const nodes=new Map();
const $=id=>{if(!nodes.has(id))nodes.set(id,document.getElementById(id));return nodes.get(id);};
const canvas=$('world'), graphics=createScene(canvas);
canvas.tabIndex=-1;
bindQuality(graphics.setQuality);
let run=newRun(COURSE_SEED), mode='menu', last=0, session=0, clock=0;
let shakes=0;
let introTime=0, introBeat=false;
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
 mode=next;audio.mode(next);
 $('overlay').hidden=mode==='running'||mode==='intro';
 $('chase').hidden=mode!=='intro';
 $('replay-intro').hidden=mode!=='over';
 canvas.parentElement.dataset.phase=mode;
 if(mode==='running'){canvas.focus({preventScroll:true});$('announcer').textContent='Run started.';}
 else if(mode==='intro'){$('skip').focus({preventScroll:true});$('announcer').textContent='Chase intro. Skip or wait to start running.';}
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
function start(forceIntro=false){
 if(mode==='intro'||mode==='running')return;
 audio.prime();
 if(mode==='paused'){show('running');return;}
 audio.reset();activeRunner=wardrobe.equipped;session++;run=newRun(COURSE_SEED);track=[];capture(run,track);shakes=0;introBeat=false;
 const cinematic=forceIntro||session===1;
 introTime=cinematic?0:INTRO;
 show(cinematic?'intro':'running');audio.play('start');
}
function skip(){if(mode==='intro'){introTime=INTRO;show('running');audio.play('start');}}
function togglePause(){if(mode==='running')show('paused');else if(mode==='paused'){audio.prime();show('running');}}
function act(x){
 if(mode!=='running')return;
 const prev=run.jump+run.slide,result=takeAction(run,x);
 if(result==='queued')audio.play('turn',{pan:x==='left'?-.30:.30});
 else if(result==='bridge-queued'||result==='shortcut-queued'||run.jump+run.slide>prev)audio.play(x==='slide'?'slide':'jump',{pan:run.visualLane*.20});
}
function tick(t){
 const dt=last?Math.min(.15,(t-last)/1000):0;last=t;clock+=dt;
 if(mode==='intro'&&!document.hidden){
  introTime=Math.min(INTRO,introTime+dt);
  $('chase-track').style.transform='scaleX('+(introTime/INTRO)+')';
  $('chase-label').textContent=introTime<1.37?'THE GUARDIAN WAKES':'RUN!';
  if(!introBeat&&introTime>1.37){introBeat=true;shakes=.65;audio.play('chase');}
  if(introTime===INTRO)skip();
 }else if(mode==='running'){
  const results=[];let remaining=dt;
  while(remaining>0){const delta=Math.min(.025,remaining);remaining-=delta;results.push(...step(run,delta));if(run.ended)break;}
  if(!run.ended)capture(run,track);
  flashCourse(run,results);if(wardrobe.award(results).length)audio.play('unlocked');
  if(results.includes('bridge-leap')){shakes=.52;audio.play('bridge-leap');}
  if(results.includes('bonus'))audio.play('bonus');
  if(results.includes('coin'))audio.play('coin',{pan:run.visualLane*.23});
  if(results.includes('stumble')){shakes=.88;audio.play('stumble',{pan:run.visualLane*.22});$('announcer').textContent='You stumbled. The guardian is closer.';}
  if(results.includes('turn')){shakes=.23;audio.play('turn',{pan:run.lastTurn*.31});}
  if(results.includes('crash')){audio.play(results.includes('bridge-fall')?'bridge-fall':results.includes('caught')?'caught':'crash');shakes=1;show('over');}
  update();
 }
 canvas.parentElement.dataset.danger=String(mode==='running'&&run.gap<3.5);
 canvas.parentElement.dataset.speed=mode==='intro'?'chase':mode==='running'&&run.speed>47?'fast':'normal';
 shakes=Math.max(0,shakes-dt*2.5);
 audio.frame(run,mode,introTime);
 graphics.draw(run,mode,clock,shakes,introTime,mode==='running'&&$('ghost-toggle').checked?sampleGhost(ghost,run.time):null,wardrobe.open?wardrobe.preview:mode==='menu'?wardrobe.equipped:activeRunner,wardrobe.open);requestAnimationFrame(tick);
}
$('start').onclick=()=>start();$('pause').onclick=togglePause;
$('skip').onclick=skip;$('replay-intro').onclick=()=>start(true);
document.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||e.repeat)return;
 const m={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'jump',w:'jump',ArrowDown:'slide',s:'slide',' ':'jump'};
 const k=e.key.length===1?e.key.toLowerCase():e.key;
 if(e.target instanceof HTMLSelectElement&&k!=='Escape')return;
 if(k==='m'){e.preventDefault();audio.toggle();return;}
 if(wardrobe.open){if(k==='Escape'){e.preventDefault();wardrobe.close();}return;}
 if(k==='Escape'||k==='p'){e.preventDefault();if(mode==='intro')skip();else togglePause();return;}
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
