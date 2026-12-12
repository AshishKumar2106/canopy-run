import {jumpHeight} from './engine.mjs';
import {branchLift,branchOffset,beatAt,worldAt} from './course.mjs';
import {cornerMeters} from './route.mjs';
import {smooth} from './chase.mjs';
const STEP=.085, LIMIT=7200;
export const GHOST_KEY='canopyrun-ghost-v8';
const lerp=(a,b,t)=>a+(b-a)*t;
export function runnerPosition(s){
 const ahead=cornerMeters(s.corner)-s.meters;
 const behind=s.corner?s.meters-cornerMeters(s.corner-1):Infinity;
 const blend=smooth(Math.min(ahead,behind)/16);
 const d=worldAt(s.meters), b=beatAt(d), secret=s.shortcut>=0;
 return {x:s.visualLane*2.15*blend+(secret?branchOffset(d,b):0),y:jumpHeight(s)*1.38+(secret?branchLift(d,b):0)};
}
export function capture(s,track){
 if(track.length>=LIMIT||track.length&&s.time-track.at(-1)[0]<STEP)return;
 const p=runnerPosition(s);
 track.push([s.time,s.meters,p.x,p.y,s.slide>.04?1:0,s.turnQueued?1:0].map(v=>Math.round(v*1000)/1000));
}
export function validateGhost(raw){
 try{
  const best=typeof raw==='string'?JSON.parse(raw):raw;
  if(!best||!Number.isFinite(best.score)||best.score<0||!Array.isArray(best.frames)||best.frames.length<2||best.frames.length>LIMIT)return null;
  let time=-1,meters=-1;
  for(const f of best.frames){
   if(!Array.isArray(f)||f.length!==6||f.some(v=>!Number.isFinite(v))||f[0]<=time||f[1]<meters||Math.abs(f[2])>8||f[3]<0||f[3]>2.1)return null;
   time=f[0];meters=f[1];
  }
  return best;
 }catch{return null;}
}
export function sampleGhost(ghost,time){
 if(!ghost||time<0||time>ghost.frames.at(-1)[0])return null;
 const a=ghost.frames;
 let lo=0,hi=a.length-1;
 while(hi-lo>1){const mid=(hi+lo)>>1;if(a[mid][0]<=time)lo=mid;else hi=mid;}
 const u=a[lo],v=a[hi],t=Math.max(0,Math.min(1,(time-u[0])/(v[0]-u[0])));
 return {meters:lerp(u[1],v[1],t),x:lerp(u[2],v[2],t),y:lerp(u[3],v[3],t),slide:(t>.5?v[4]:u[4])===1};
}
