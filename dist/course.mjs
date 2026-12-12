import {BLOCK,WORLD,START_OFFSET,getCorner} from './route.mjs';
import {smooth} from './chase.mjs';

export const COURSE_SEED=20444;
export const metersAt=d=>d/WORLD-START_OFFSET;
export const worldAt=meters=>(meters+START_OFFSET)*WORLD;
const cache=[];
export function courseBeat(i){
 if(!cache[i]){
  const base=getCorner(i*4).end, after=getCorner(i*4+1), exit=getCorner(i*4+2).end;
  const gate=base+4*BLOCK, hidden=after.end+3*BLOCK;
  cache[i]={i,bridge:base+2*BLOCK-BLOCK/2,gap:gate,gapStart:gate-3.15,gapEnd:gate+3.15,
    cave:base+5*BLOCK-BLOCK/2,exit:exit-BLOCK/2,
    hidden,join:hidden-10,merge:hidden+10,side:1};
 }
 return cache[i];
}
export function beatAt(d){
 if(!cache.length)courseBeat(0);
 while(cache.at(-1).bridge-15<=d)courseBeat(cache.length);
 let lo=0,hi=cache.length-1;
 while(lo<hi){const mid=(lo+hi+1)>>1;if(cache[mid].bridge-15<=d)lo=mid;else hi=mid-1;}
 return courseBeat(lo);
}
export function sectionAt(d){
 const b=beatAt(d);
 return d<b.bridge||d>=b.exit?'jungle':d<b.cave?'bridge':'cave';
}
export function safeApron(meters){
 const w=worldAt(meters),b=beatAt(w);
 return w>=b.bridge-4&&w<b.cave+6||w>=b.join-13&&w<b.merge+6;
}
export const branchOffset=(d,b)=>d<b.join||d>b.merge?0:
 b.side*4.4*smooth(Math.min((d-b.join)/8,(b.merge-d)/8));
export const branchLift=(d,b)=>Math.abs(branchOffset(d,b))*.10;
export function courseCue(s){
 if(s.ended)return null;
 const w=worldAt(s.meters),b=beatAt(w),delta=b.gapStart-w;
 if(delta>=0&&delta<=s.speed*WORLD*1.13)return {type:'bridge',queued:s.bridgeQueued===b.i};
 const branch=b.join-w;
 if(branch>=0&&branch<=s.speed*WORLD*1.3)return {type:'shortcut',side:b.side,ready:s.lane===b.side,queued:s.shortcutQueued===b.i};
 return null;
}
