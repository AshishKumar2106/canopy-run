import test from 'node:test';
import assert from 'node:assert/strict';
import {INTRO,chaseCamera,introDistance,gait,solveLeg} from '../dist/chase.mjs';
test('opening camera starts in front, passes side, and settles behind',()=>{
 const front=chaseCamera(0), side=chaseCamera(1.35), rear=chaseCamera(INTRO,6.35);
 assert.ok(front.z<0&&front.aimZ>0);assert.ok(side.x>4);assert.equal(rear.z,6.35);
 assert.equal(rear.x,0);assert.equal(rear.aimZ,-15);
});
test('cutscene travel is continuous, clamped and carried into gameplay',()=>{
 assert.equal(introDistance(0),0);assert.ok(introDistance(INTRO) > introDistance(INTRO-.01));assert.equal(introDistance(10),introDistance(INTRO));
});
test('stance is level while the opposite foot lifts and swings forward',()=>{
 const stance=gait(1,-1,.8), swing=gait(1,1,.8);
 assert.equal(stance.stance,true);assert.equal(stance.lift,0);assert.ok(swing.lift>.12);
});
test('leg pose reaches its ground target and bends the knee backwards',()=>{
 const f=.25,d=.70,{hip,knee}=solveLeg(f,d);
 assert.ok(knee<0);assert.ok(Math.abs(.423*Math.sin(hip)+.449*Math.sin(hip+knee)-f)<1e-6);
 assert.ok(Math.abs(.423*Math.cos(hip)+.449*Math.cos(hip+knee)-d)<1e-6);
 assert.ok(Number.isFinite(solveLeg(1,5).hip));
});
