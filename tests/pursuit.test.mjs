import {courseCue} from '../dist/course.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newRun,step,takeAction,turnCue,SAFE_GAP} from '../dist/engine.mjs';
import {getCorner,routePose,cornerMeters,chunkPose,nearCorner,BLOCK} from '../dist/route.mjs';
const empty=()=>Object.assign(newRun(73),{items:[],next:1e9});
function until(s,condition,limit=2000){
 const events=[];
 for(let i=0;i<limit&&!condition()&&!s.ended;i++)events.push(...step(s,.025));
 return events;
}
test('the first turn opens after the introductory log; left input queues a real turn',()=>{
 const s=empty();
 until(s,()=>turnCue(s));
 const cue=turnCue(s);assert.equal(cue.direction,'left');
 assert.ok(s.meters>89.55);
 assert.equal(takeAction(s,'left'),'queued');
 assert.equal(turnCue(s).queued,true);
 assert.ok(until(s,()=>s.corner===1).includes('turn'));
 assert.equal(s.ended,false);assert.equal(s.lane,0);assert.equal(s.visualLane,0);
 until(s,()=>courseCue(s)?.type==='bridge');takeAction(s,'jump');
 until(s,()=>turnCue(s));
 assert.equal(turnCue(s).direction,'right');
 takeAction(s,'right');
 assert.ok(until(s,()=>s.corner===2).includes('turn'));
});
test('early swipe moves lanes; wrong turn does not queue and a missed turn stops on the corner',()=>{
 const s=empty();
 takeAction(s,'left');assert.equal(s.lane,-1);assert.equal(s.turnQueued,false);
 until(s,()=>turnCue(s));
 takeAction(s,'right');assert.equal(s.turnQueued,false);
 const ev=until(s,()=>s.ended);
 assert.deepEqual(ev,['missed-turn','crash']);
 assert.equal(s.meters,cornerMeters(0));assert.match(s.reason,/Missed the left turn/);
});
test('two nearby mistakes let the guardian catch you; one is survivable',()=>{
 const s=empty();
 s.items=[{lane:0,z:9,type:'log'},{lane:0,z:40,type:'arch'}];
 const ev=until(s,()=>s.ended);
 assert.deepEqual(ev,['stumble','caught','crash']);
 assert.match(s.reason,/guardian caught/);
});
test('clean jump rebuilds the lead, which never exceeds the cap',()=>{
 const s=empty();s.gap=2.3;
 s.items=[{lane:0,z:15,type:'log'}];takeAction(s,'jump');
 assert.ok(until(s,()=>s.meters>=16).includes('clear'));assert.ok(s.gap>3.0);
 until(s,()=>turnCue(s));assert.ok(s.gap>4);
 s.gap=SAFE_GAP;step(s,.05);assert.equal(s.gap,SAFE_GAP);
});
test('road pieces meet at 90°, route smoothing stays continuous and failed turns face the wall',()=>{
 for(let i=0;i<140;i++){
  const c=getCorner(i),delta=2.55,n=c.end/BLOCK;
  assert.equal(chunkPose(n).turn,c.turn);
  const before=chunkPose(n-1),after=chunkPose(n+1);
  assert.ok(Math.abs((before.x-c.endX)*(after.x-c.endX)+(before.z-c.endZ)*(after.z-c.endZ))<1e-5);
  const p=routePose(c.end),q=routePose(c.end+.001);
  assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<.002);
  assert.ok(Math.abs(routePose(c.end+delta).angle-routePose(c.end-delta).angle-Math.PI/2*(-c.turn))<1e-8);
  assert.equal(routePose(c.end,{stopAt:i}).angle,c.angle);
 }
});
test('procedural obstacles never overlap the no-obstacle turn apron',()=>{
 const s=newRun(3);
 for(let i=0;i<8;i++){s.meters=i*260;s.time=i*6;step(s,.025);assert.ok(s.items.every(o=>o.type==='coin'||!nearCorner(o.z,19,8)));}
});

test('every generated hazard leaves a clear 40 m approach and 38 m exit around corners',()=>{
 const s=newRun(20444);
 const encountered=new Set();
 for(let i=0;i<32;i++){
  s.meters=i*310;s.time=i*7;s.ended=false;
  step(s,.02);
  for(const o of s.items)if(o.type!=='coin')encountered.add(o.z);
 }
 assert.ok(encountered.size>28);
 for(const z of encountered)assert.ok(!nearCorner(z,40,38),'Obstacle too close to a turn at '+z);
});
