import test from 'node:test';
import assert from 'node:assert/strict';
import {waterRill,flameMotion,depthFog,bankAngle} from '../dist/atmosphere.mjs';
test('falling water has offset streaks and fades at both ends',()=>{
 assert.equal(waterRill(0,0).fade,0);
 assert.notEqual(waterRill(.5,1).fall,waterRill(.5,2).fall);
 for(let i=0;i<100;i++){
  const r=waterRill(i*.071,i%12);
  assert.ok(r.fall>=0&&r.fall<1&&r.fade>=0&&r.fade<=1);
 }
});
test('torch movement stays restrained and cave fog gets deeper with distance',()=>{
 for(let i=0;i<120;i++){const f=flameMotion(i*.02,i%4);assert.ok(f.burn>.64&&f.burn<1.1&&Math.abs(f.lean)<.27);}
 assert.equal(depthFog(0),0);
 assert.ok(depthFog(24,true)>depthFog(24,false));
 assert.ok(depthFog(49)>depthFog(27));
});
test('banking is small, local to the turn, and respects reduced motion',()=>{
 assert.equal(bankAngle(-1,0,true),0);
 assert.equal(bankAngle(-1,18),-0);
 assert.equal(bankAngle(1,0),.046);
 assert.ok(Math.abs(bankAngle(-1,7))<.01);
});
