import test from 'node:test';
import assert from 'node:assert/strict';
import {humanStride,knuckleStride,limbAngles} from '../dist/locomotion.mjs';
const tau=Math.PI*2;
test('human plants a foot and swings the opposite arm forward',()=>{
 const a=humanStride(0,-1,.8),b=humanStride(0,1,.8);
 assert.equal(a.foot.planted,true);
 assert.equal(a.foot.lift,0);
 assert.ok(b.foot.lift>0);
 assert.ok(a.arm<b.arm);
 const near=humanStride(tau-1e-5,-1,.8);
 assert.ok(Math.abs(near.foot.forward-a.foot.forward)<.001);
});
test('gorilla reaches forward with grounded knuckles and lifts them on recovery',()=>{
 const planted=knuckleStride(0,-1,true);
 const lifted=knuckleStride(tau*.65,-1,true);
 assert.ok(planted.forward>.9);
 assert.equal(planted.lift,0);
 assert.ok(lifted.lift>.25);
 for(let i=0;i<120;i++){
  const t=i*tau/120;
  for(const side of [-1,1])for(const front of [true,false]){
   const current=knuckleStride(t,side,front);
   const after=knuckleStride(t+1e-5,side,front);
   assert.ok(Math.abs(current.forward-after.forward)<.001);
   assert.ok(current.lift>=0);
  }
 }
});
test('reverse elbow bends back but reaches the same contact target',()=>{
 const {hip,knee}=limbAngles(.47,1.14,.67,.74,true);
 assert.ok(knee>0);
 assert.ok(Math.abs(.67*Math.sin(hip)+.74*Math.sin(hip+knee)-.47)<1e-6);
 assert.ok(Math.abs(.67*Math.cos(hip)+.74*Math.cos(hip+knee)-1.14)<1e-6);
});
