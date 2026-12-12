import {test} from 'node:test';
import assert from 'node:assert/strict';
import {formatDistance} from '../dist/distance.mjs';
import {newRun,step} from '../dist/engine.mjs';
test('distance is whole metres, including zero and long runs',()=>{
 assert.equal(formatDistance(0),'0 m');
 assert.equal(formatDistance(12.9),'12 m');
 assert.equal(formatDistance(1000.7),'1000 m');
});
test('coin points do not inflate distance',()=>{
 const run=newRun(11);
 run.coins=2;step(run,0.04);
 assert.ok(run.meters>0);
 assert.equal(run.score-Math.floor(run.meters),50);
 assert.equal(formatDistance(run.meters),Math.floor(run.meters)+' m');
});
