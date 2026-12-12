import {formatDistance} from './distance.mjs';
export {formatDistance};
import {courseCue,sectionAt,worldAt} from './course.mjs';
import {SAFE_GAP,turnCue} from './engine.mjs';
const nodes=new Map();
const $=id=>{if(!nodes.has(id))nodes.set(id,document.getElementById(id));return nodes.get(id);};
const directional=[...document.querySelectorAll('[data-move=left],[data-move=right]')];
const jumpButton=document.querySelector('[data-move=jump]');
export function flashCourse(run,results){
 if(results.includes('bonus')){run.courseNotice='SHORTCUT FOUND · +6 COINS';run.noticeEnd=run.time+2.2;$('announcer').textContent='Shortcut complete. Six bonus coins and a better lead.';}
 else if(results.includes('cave-land')){run.courseNotice='UNDERGROUND TEMPLE';run.noticeEnd=run.time+2.0;$('announcer').textContent='You reached the underground temple.';}
}
let shownMeters=-1;
export function updateRunHud(run,mode){
 const meters=Math.floor(run.meters);
 if(meters!==shownMeters){$('distance').textContent=formatDistance(meters);shownMeters=meters;}
 const running=mode==='running',cue=running?turnCue(run):null;
 const extra=running&&!cue?courseCue(run):null, feature=$('feature-cue'), zone=$('zone-hud');
 const play=extra?.type??'';
 const featureState=extra?play+(extra.queued?'--ready':extra.ready?'--lane':''):'';
 if(feature.dataset.state!==featureState){
  feature.dataset.state=featureState;feature.hidden=!extra;
  if(extra){
   $('feature-title').textContent=play==='bridge'?(extra.queued?'LEAP LOCKED IN':'LEAP!'):(extra.queued?'SECRET PATH LOCKED IN':'HIDDEN ARCH');
   $('feature-help').textContent=extra.queued?'KEEP RUNNING':play==='bridge'?'SWIPE UP OR PRESS ↑':extra.ready?'JUMP TO ENTER':'MOVE RIGHT, THEN JUMP';
   $('announcer').textContent=$('feature-title').textContent+'. '+$('feature-help').textContent;
  }
 }
 const notice=running&&run.noticeEnd>run.time?run.courseNotice:running&&run.shortcut>=0?'SECRET PASSAGE':running&&sectionAt(worldAt(run.meters))==='bridge'?'COLLAPSING BRIDGE':'';
 zone.hidden=!notice;
 if(notice&&zone.textContent!==notice)zone.textContent=notice;
 const turn=$('turn-cue'),meter=$('pursuit');
 const state=cue?(cue.queued?'ready':cue.direction):'';
 if(turn.dataset.state!==state){
  turn.dataset.state=state;
  turn.hidden=!cue;
  if(cue){
   $('turn-arrow').classList.toggle('right',cue.direction==='right');
   $('turn-text').textContent=cue.queued?'TURN LOCKED IN':cue.direction==='left'?'TURN LEFT':'TURN RIGHT';
   $('announcer').textContent=cue.queued?'Turn queued.':cue.direction==='left'?'Turn left now.':'Turn right now.';
  }
 }
 if(cue)$('turn-timer').style.transform='scaleX('+Math.max(0,Math.min(1,cue.distance/(run.speed*1.06)))+')';
 meter.hidden=!running;
 if(running){
  const danger=run.gap<3.5;
  if(meter.dataset.danger!==String(danger)){
   meter.dataset.danger=String(danger);
   $('pursuit-state').textContent=danger?'GUARDIAN CLOSE':'GUARDIAN BEHIND';
  }
  $('pursuit-fill').style.transform='scaleX('+Math.max(.03,(run.gapVisual-1.2)/(SAFE_GAP-1.2))+')';
 }
 for(const button of directional){
  button.classList.toggle('turn-active',Boolean(cue&&cue.direction===button.dataset.move||extra?.type==='shortcut'&&!extra.ready&&button.dataset.move==='right'));
 }
 jumpButton.classList.toggle('turn-active',Boolean(extra&&(extra.type==='bridge'||extra.ready)));
}
