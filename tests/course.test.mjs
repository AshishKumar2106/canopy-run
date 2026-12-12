import test from 'node:test';
import assert from 'node:assert/strict';
import {COURSE_SEED,courseBeat,courseCue,sectionAt,worldAt,metersAt,branchOffset,safeApron} from '../dist/course.mjs';
import {newRun,step,takeAction,jumpHeight,turnCue} from '../dist/engine.mjs';
import {capture,sampleGhost,validateGhost,runnerPosition} from '../dist/ghost.mjs';
const empty=()=>Object.assign(newRun(COURSE_SEED),{items:[],next:1e9});
function advance(s,stop,fn=()=>{}){
 const e=[];
 for(let i=0;i<2500&&!s.ended&&!stop();i++){fn();e.push(...step(s,.025));}
 return e;
}
function follow(s,shortcut){
 const c=turnCue(s),f=courseCue(s);
 if(c&&!c.queued)takeAction(s,c.direction);
 else if(f?.type==='bridge'&&!f.queued)takeAction(s,'jump');
 else if(shortcut&&f?.type==='shortcut'){
  if(!f.ready)takeAction(s,'right');else if(!f.queued)takeAction(s,'jump');
 }
}
test('bridge falls without a leap; cue queues a real jump and landing in cave',()=>{
 const b=courseBeat(0),s=empty();
 const e=advance(s,()=>s.ended,()=>{const c=turnCue(s);if(c&&!c.queued)takeAction(s,c.direction);});
 assert.deepEqual(e.slice(-2),['bridge-fall','crash']);
 assert.equal(s.meters,metersAt(b.gapStart));
 const q=empty();
 const u=advance(q,()=>q.bridgeLeap>=0&&jumpHeight(q)>.5,()=>follow(q,false));
 assert.ok(u.includes('bridge-leap'));assert.ok(jumpHeight(q)>.5);
 const v=advance(q,()=>q.bridgeLeap<0,()=>follow(q,false));
 assert.ok(v.includes('cave-land'));assert.equal(sectionAt(worldAt(q.meters)),'cave');
});
test('the secret branch is optional, moves the runner off the main lane and pays once at merge',()=>{
 const b=courseBeat(0),s=empty();
 const e=advance(s,()=>worldAt(s.meters)>=b.hidden,()=>follow(s,true));
 assert.ok(e.includes('shortcut'));assert.ok(runnerPosition(s).x>5.8);
 const reward=advance(s,()=>worldAt(s.meters)>b.merge+3,()=>follow(s,true));
 assert.deepEqual(reward,['bonus']);assert.equal(s.coins,6);
 assert.equal(branchOffset(b.join,b),0);assert.equal(branchOffset(b.merge,b),0);
 const n=empty();const normal=advance(n,()=>worldAt(n.meters)>b.merge+3,()=>follow(n,false));
 assert.equal(n.ended,false);assert.ok(!normal.includes('shortcut'));assert.equal(n.coins,0);
});
test('obstacle aprons are clear and identical seeds generate the same course across input histories',()=>{
 const a=newRun(COURSE_SEED),b=newRun(COURSE_SEED);
 for(let i=0;i<800&&!a.ended&&!b.ended;i++){
  for(const s of [a,b]){follow(s,false);step(s,.02);}
  if(i%27===0)takeAction(b,'right');
  const pending=s=>s.items.filter(o=>!o.done&&o.z>Math.max(a.meters,b.meters)+1.45&&o.z<Math.min(a.next,b.next)-13).map(({lane,z,type})=>({lane,z,type}));
  assert.deepEqual(pending(a),pending(b));
  assert.ok(a.items.every(x=>x.z<=143||x.type==='coin'||!safeApron(x.z)));
 }
});
test('ghost data round-trips, shows recorded lane and timing, and rejects invalid data',()=>{
 const frames=[],s=empty();capture(s,frames);takeAction(s,'right');
 advance(s,()=>s.time>1.2,()=>capture(s,frames));
 const ghost=validateGhost(JSON.stringify({score:108,frames}));
 assert.ok(ghost);assert.ok(sampleGhost(ghost,.62).x>1.8);assert.ok(sampleGhost(ghost,.62).meters>20);
 assert.equal(sampleGhost(ghost,400),null);assert.equal(validateGhost('bad'),null);
 assert.equal(validateGhost({score:5,frames:[frames[1],frames[0]]}),null);
});
