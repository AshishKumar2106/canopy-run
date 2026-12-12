import {worldAt,metersAt,beatAt,safeApron,courseCue,sectionAt} from './course.mjs';
import {getCorner,cornerMeters,nearCorner} from './route.mjs';
export const FAR=150;
export const obstacleKinds=['log','arch','broken'];
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const SAFE_GAP=5.1;
const CAUGHT_GAP=1.25;
export function turnCue(s){
 const distance=cornerMeters(s.corner)-s.meters;
 return !s.ended&&distance<=s.speed*1.06&&distance>=-.001
  ?{direction:getCorner(s.corner).turn<0?'left':'right',distance,queued:s.turnQueued}:null;
}
export function newRun(seed=(Math.random()*2**32)>>>0){
  const s={seed,meters:0,time:0,speed:38,lane:0,visualLane:0,jump:0,slide:0,coins:0,score:0,ended:false,reason:'',items:[],next:143,row:0,corner:0,turnQueued:false,lastTurn:0,gap:4.62,stumble:0,gapVisual:4.62,bridgeQueued:-1,bridgeLeap:-1,shortcutQueued:-1,shortcut:-1,caveEntry:-1,caveClean:false,landAt:-1,landMeters:0,landLane:0,turnAt:-10};
  for(let i=0;i<5;i++)s.items.push({lane:0,z:24+i*9,type:'coin'});
  s.items.push({lane:0,z:91,type:'log'},{lane:-1,z:111,type:'coin'},{lane:-1,z:121,type:'coin'});
  return s;
}
function rnd(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/2**32;}
export function takeAction(s, action){
  if(s.ended)return;
  const cue=turnCue(s);
  if(cue&&action===cue.direction&&!cue.queued){
    s.turnQueued=true;
    return 'queued';
  }
  if(s.shortcut>=0||s.bridgeLeap>=0)return;
  if(action==='left')s.lane=Math.max(-1,s.lane-1);
  if(action==='right')s.lane=Math.min(1,s.lane+1);
  if(action==='jump'){
    const feature=courseCue(s),beat=beatAt(worldAt(s.meters));
    if(feature?.type==='bridge'){
      if(!feature.queued){s.bridgeQueued=beat.i;s.slide=0;return 'bridge-queued';}
      return;
    }
    if(feature?.type==='shortcut'&&feature.ready){
      if(!feature.queued){s.shortcutQueued=beat.i;s.slide=0;return 'shortcut-queued';}
      return;
    }
    if(!s.jump&&!s.slide&&s.bridgeLeap<0)s.jump=.86;
  }
  if(action==='slide'&&!s.jump&&!s.slide)s.slide=.72;
}
export const jumpHeight=s=>{
 if(s.bridgeLeap>=0){
   const b=beatAt(worldAt(s.meters));
   return 1.25*Math.sin(Math.PI*clamp((worldAt(s.meters)-b.gapStart)/(b.gapEnd-b.gapStart+4.4),0,1));
 }
 return s.jump?Math.sin(Math.PI*(.86-s.jump)/.86):0;
};
function spawn(s){
  const z=s.next,safe=Math.floor(rnd(s)*3)-1;
  if(nearCorner(z)||safeApron(z)){s.next+=12;return;}
  const danger=[-1,0,1].filter(x=>x!==safe);
  if(rnd(s)<.50)danger.reverse();
  const count=s.row>3&&rnd(s)>.42?2:1;
  for(const lane of danger.slice(0,count)){
    let type=obstacleKinds[Math.floor(rnd(s)*3)];
    if(type==='arch'&&sectionAt(worldAt(z))==='cave')type='stalactite';
    s.items.push({lane,z,type});
  }
  for(let j=-1;j<=1;j++)s.items.push({lane:safe,z:z+j*8,type:'coin'});
  s.next+=Math.max(42,43+Math.min(42,z*.015))+rnd(s)*15;s.row++;
}
export function step(s, dt){
  if(s.ended||!Number.isFinite(dt)||dt<=0)return [];
  dt=Math.min(dt,.06);
  const events=[];
  s.speed=Math.min(88,38+(1-Math.exp(-s.time/4))*9+s.time*.69)*(1-.27*clamp(s.stumble/.54,0,1));
  s.stumble=Math.max(0,s.stumble-dt);
  s.gap=Math.min(SAFE_GAP,s.gap+dt*(s.stumble?0:.38));
  s.gapVisual+=(s.gap-s.gapVisual)*(1-Math.exp(-9*dt));
  const before=s.meters, after=before+s.speed*dt, since=s.time;
  s.visualLane+=(s.lane-s.visualLane)*(1-Math.exp(-16*dt));
  const jump=s.jump, slide=s.slide;
  s.time+=dt;s.meters=after;
  s.jump=Math.max(0,jump-dt);
  if(jump&&!s.jump){s.landAt=s.time;s.landMeters=after;s.landLane=s.visualLane;}
  s.slide=Math.max(0,slide-dt);
  while(s.next<after+FAR)spawn(s);
  const w0=worldAt(before),w=worldAt(after),beat=beatAt(w);
  const crosses=d=>w0<d&&w>=d;
  if(crosses(beat.gapStart)){
    if(s.bridgeQueued===beat.i){
      s.bridgeLeap=beat.i;s.lane=0;s.jump=0;s.slide=0;
      events.push('bridge-leap');
    }else{
      s.ended=true;s.meters=metersAt(beat.gapStart);s.time=since+(s.meters-before)/s.speed;
      s.reason='The bridge collapsed. Jump when the LEAP cue appears.';
      events.push('bridge-fall','crash');
    }
  }
  if(s.bridgeLeap>=0&&w>=beat.gapEnd+4.4){
    s.bridgeLeap=-1;s.landAt=s.time;s.landMeters=after;s.landLane=s.visualLane;
    s.caveEntry=beat.i;s.caveClean=true;
    s.gap=Math.min(SAFE_GAP,s.gap+.68);
    events.push('cave-land');
  }
  if(crosses(beat.join)&&s.shortcutQueued===beat.i&&s.lane===beat.side){
    s.shortcut=beat.i;s.jump=0;s.slide=0;events.push('shortcut');
  }
  const onShortcut=s.shortcut>=0;
  if(onShortcut&&w>=beat.merge){
    s.shortcut=-1;s.lane=0;
    s.coins+=6;s.gap=Math.min(SAFE_GAP,s.gap+1.55);
    events.push('bonus');
  }
  const corner=cornerMeters(s.corner);
  if(!s.ended&&after>=corner){
    if(!s.turnQueued){
      s.ended=true;s.meters=corner;s.time=since+(corner-before)/s.speed;
      s.reason=getCorner(s.corner).turn<0?'Missed the left turn. Swipe left when the turn cue appears.':'Missed the right turn. Swipe right when the turn cue appears.';
      events.push('missed-turn','crash');
    }else{
      s.lastTurn=getCorner(s.corner).turn;s.turnAt=s.time;s.corner++;s.turnQueued=false;s.lane=0;s.visualLane=0;
      s.gap=Math.min(SAFE_GAP,s.gap+.49);
      events.push('turn');
    }
  }
  for(const x of s.items){
    if(s.ended)break;
    if(x.done||x.z>after+1.45||x.z<=before+1.45)continue;
    x.done=true;
    if(onShortcut||x.lane!==s.lane)continue;
    const t=clamp((x.z-1.45-before)/s.speed,0,dt);
    const j=Math.max(0,jump-t), d=Math.max(0,slide-t);
    const h=j?Math.sin(Math.PI*(.86-j)/.86):0;
    if(x.type==='coin'){s.coins++;x.collected=true;events.push('coin');continue;}
    const safe=x.type==='arch'||x.type==='stalactite'?d>.08:x.type==='broken'?h>.5:h>.39;
    if(!safe){
      if(s.caveEntry===beat.i)s.caveClean=false;
      if(x.type!=='broken'){
        s.stumble=.59;s.gap=Math.max(.8,s.gap-2.55);s.slide=0;s.jump=0;
        if(s.gap>CAUGHT_GAP){events.push('stumble');continue;}
        s.reason='The guardian caught you. Clear obstacles to build your lead.';
        events.push('caught');
      }else s.reason='The bridge gave way. Jump over broken path tiles.';
      s.ended=true;
      s.meters=x.z-1.45;s.time=since+t;
      events.push('crash');break;
    }
    s.gap=Math.min(SAFE_GAP,s.gap+.77);
    events.push('clear');
  }
  if(!s.ended&&crosses(beat.exit)&&s.caveEntry===beat.i){
    if(s.caveClean)events.push('cave-clean');
    s.caveEntry=-1;s.caveClean=false;
  }
  s.items=s.items.filter(x=>x.z>after-6);
  s.score=Math.floor(s.meters)+s.coins*25;
  return events;
}
