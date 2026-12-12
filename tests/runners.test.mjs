import test from 'node:test';
import assert from 'node:assert/strict';
import {awardRunners,normalizeRoster,landingPose,shoulderCheck,groundedTakeoff,RUNNERS} from '../dist/runners.mjs';
import {newRun,step,takeAction,turnCue} from '../dist/engine.mjs';
import {COURSE_SEED,courseBeat,courseCue,worldAt,metersAt} from '../dist/course.mjs';
test('invalid selections cannot equip locked runners; earned runners survive reload',()=>{
 assert.deepEqual(normalizeRoster({equipped:'hunter',unlocked:['bad']}),{equipped:'scout',unlocked:['scout']});
 const s=normalizeRoster(null);
 assert.deepEqual(awardRunners(s,['bonus']),['hunter']);
 s.equipped='hunter';
 assert.deepEqual(normalizeRoster(JSON.stringify(s)),s);
 assert.deepEqual(awardRunners(s,['bonus']),[]);
 assert.deepEqual(awardRunners(s,['cave-clean']),['escapee']);
 assert.equal(new Set(Object.values(RUNNERS).map(x=>x.colors[0])).size,3);
});
function cave(dirty){
 const run=Object.assign(newRun(COURSE_SEED),{items:dirty?[{lane:0,type:'log',z:metersAt(courseBeat(0).cave+10)}]:[],next:1e9});
 const events=[];
 for(let i=0;i<1300&&!run.ended&&worldAt(run.meters)<courseBeat(0).exit+1;i++){
  const turn=turnCue(run),feature=courseCue(run);
  if(turn&&!turn.queued)takeAction(run,turn.direction);
  else if(feature?.type==='bridge'&&!feature.queued)takeAction(run,'jump');
  events.push(...step(run,.025));
 }
 return events;
}
test('only a full stumble-free cave traversal earns the escapee',()=>{
 const clean=cave(false),dirty=cave(true);
 assert.ok(clean.includes('cave-land')&&clean.includes('cave-clean'));
 assert.ok(dirty.includes('cave-land')&&dirty.includes('stumble'));
 assert.ok(!dirty.includes('cave-clean'));
});
test('anticipation, landing and danger glance are time-bounded visual poses',()=>{
 assert.equal(landingPose(0),0);
 assert.equal(landingPose(.072),1);
 assert.equal(landingPose(.34),0);
 assert.equal(groundedTakeoff(0),0);
 assert.ok(groundedTakeoff(.78)>.65);
 assert.equal(shoulderCheck(.36,4.8),0);
 assert.ok(shoulderCheck(.36,2.6)>.75);
 assert.equal(shoulderCheck(1.4,2.6),0);
});
