import test from 'node:test';
import assert from 'node:assert/strict';
import {renderRatio,normalizeQuality} from '../dist/quality.mjs';
test('HD renders real Full HD buffers in both standard orientations',()=>{
 assert.equal(renderRatio(1280,720,{mode:'hd'}),1.5);
 assert.equal(renderRatio(360,640,{mode:'hd',compact:true,device:1}),3);
 assert.equal(renderRatio(2560,1440,{mode:'hd'}),.75);
 assert.equal(renderRatio(500,1000,{mode:'hd'})*1000,1920);
});
test('Smooth and Auto keep render pixels bounded and Auto can lower the budget',()=>{
 const common={compact:true,device:3};
 const smooth=renderRatio(420,900,{...common,mode:'smooth'});
 const auto=renderRatio(420,900,{...common,mode:'auto'});
 const lower=renderRatio(420,900,{...common,mode:'auto',lowered:true});
 assert.ok(smooth<auto&&lower<auto);
 assert.ok(renderRatio(2560,1440,{device:2})*2560<=1920);
 assert.equal(normalizeQuality('invalid'),'auto');
});
