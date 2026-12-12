import {humanStride,knuckleStride,limbAngles} from './locomotion.mjs';
import {artNoise as hash,DECK,CROWN,FERNS,strata,crown,fern} from './world-art.mjs';
import {renderRatio,normalizeQuality,showRenderSize} from './quality.mjs';
import {bankAngle,flameMotion,waterRill} from './atmosphere.mjs';
import {RUNNERS,landingPose,shoulderCheck,groundedTakeoff} from './runners.mjs';
import * as T from './vendor/three.module.js';
import {jumpHeight,FAR} from './engine.mjs';
import {software3d} from './software3d.mjs';
import {INTRO,chaseCamera,introDistance,solveLeg,smooth} from './chase.mjs';
import {WORLD,BLOCK,START_OFFSET,chunkPose,routePose,getCorner,cornerMeters} from './route.mjs';
import {beatAt,sectionAt,branchOffset,branchLift,worldAt} from './course.mjs';
import {runnerPosition} from './ghost.mjs';
const LANE=2.15, BANK=11;
const C=(hex)=>new T.Color(hex);
const gBox=new T.BoxGeometry(1,1,1), gSphere=new T.SphereGeometry(1,12,8), gGem=new T.IcosahedronGeometry(1,0),gLeaf=new T.ConeGeometry(1,1,5),gStone=new T.DodecahedronGeometry(1,0);
const gFoundation=new T.BoxGeometry(1,1,1);
// Deck slabs cover the top. Removing that hidden face also avoids CPU painter overlap.
const top=gFoundation.groups.find(g=>g.materialIndex===2);
gFoundation.setIndex(Array.from(gFoundation.index.array).filter((_,i)=>i<top.start||i>=top.start+top.count));
gFoundation.clearGroups();
const gTrunk=new T.CylinderGeometry(.56,1,1,7),gLog=new T.CylinderGeometry(.75,1,1,10);
const gCoin=new T.CylinderGeometry(1,1,.14,18),gCoinRing=new T.TorusGeometry(.75,.062,5,18);
const V=(...a)=>new T.Vector3(...a);
const tailoring=(points,segments=9)=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),segments);
const gJacket=tailoring([[0,-.52],[.80,-.51],[.90,-.42],[.82,-.07],[.94,.20],[1,.32],[.92,.42],[.54,.48],[0,.50]]);
const gLimb=tailoring([[0,-.52],[.66,-.49],[.78,-.35],[.91,-.17],[1,.13],[.94,.32],[.72,.47],[0,.50]],8);
const gPak=tailoring([[0,-.50],[.71,-.50],[.94,-.39],[1,.25],[.86,.44],[.57,.50],[0,.50]],8);
const maskOutline=new T.Shape();
maskOutline.moveTo(-.132,.093);maskOutline.lineTo(-.085,.154);maskOutline.lineTo(.079,.168);
maskOutline.lineTo(.140,.100);maskOutline.lineTo(.123,-.053);maskOutline.lineTo(.070,-.126);
maskOutline.lineTo(-.030,-.144);maskOutline.lineTo(-.119,-.071);maskOutline.closePath();
const gMask=new T.ExtrudeGeometry(maskOutline,{depth:.029,bevelEnabled:true,bevelSegments:1,bevelSize:.021,bevelThickness:.014});
gMask.rotateY(Math.PI);
const gBrim=tailoring([[0,-.5],[.83,-.5],[.99,-.29],[1,.02],[.92,.17],[.58,.38],[0,.5]],14);
const gSole=new T.BoxGeometry(1,1,1),gContact=new T.CircleGeometry(1,16);
const gCloth=tailoring([[0,-.5],[.9,-.48],[1,-.44],[.99,-.28],[.86,.15],[.54,.42],[.22,.49],[0,.50]],10);
function material(color,extras={}){return new T.MeshStandardMaterial({color,roughness:.9,...extras});}
function mesh(parent,geo,mat,x,y,z,sx=1,sy=1,sz=1){
 const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;
}
const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;};
const gStrata=strata(),gCrown=crown(),gFern=fern();
function paintedStone(){
 const c=document.createElement('canvas'),size=512;c.width=c.height=size;
 const a=c.getContext('2d');a.fillStyle='#c7b99d';a.fillRect(0,0,size,size);
 for(let i=0;i<7400;i++){
  const x=hash(i*3)*size,y=hash(i*3+1)*size,w=1+hash(i*3+2)*8;
  a.fillStyle=i%3?'rgba(58,49,35,.082)':'rgba(249,235,195,.17)';a.fillRect(x,y,w,w*.71);
 }
 for(let i=0;i<65;i++){
  const x=hash(i+64)*size,y=hash(i+158)*size,r=7+hash(i+511)*34;
  const cloud=a.createRadialGradient(x,y,0,x,y,r);
  cloud.addColorStop(0,i%2?'#6c71442e':'#84704f3c');cloud.addColorStop(1,'#75654900');
  a.fillStyle=cloud;a.fillRect(x-r,y-r,r*2,r*2);
 }
 for(let k=0;k<43;k++){
  const x=hash(k+80)*size,y=hash(k+109)*size,l=6+hash(k+23)*26;a.beginPath();a.moveTo(x,y);a.lineTo(x+l*.47,y+l*.21);a.lineTo(x+l*.85,y+l*.80);a.lineTo(x+l,y+l);
  a.strokeStyle='#6c634e48';a.lineWidth=.65+hash(k+109)*1.3;a.stroke();
 }
 const g=a.createLinearGradient(0,0,size,size);g.addColorStop(0,'#fbf3ce42');g.addColorStop(.68,'#7e795700');g.addColorStop(1,'#47422b47');a.fillStyle=g;a.fillRect(0,0,size,size);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
}
function timberGrain(){
 const c=document.createElement('canvas');c.width=256;c.height=256;const a=c.getContext('2d');
 a.fillStyle='#cfb393';a.fillRect(0,0,256,256);
 for(let i=0;i<330;i++){
  const x=hash(i*7)*256,y=hash(i*7+1)*256,w=12+hash(i*7+2)*103;
  a.beginPath();a.moveTo(x,y);a.bezierCurveTo(x+w*.25,y-2,x+w*.68,y+4,x+w,y+1);
  a.lineWidth=.35+hash(i*7+3)*1.4;a.strokeStyle=i%3?'#533c2e3c':'#f5dcab55';a.stroke();
 }
 for(let k=0;k<9;k++){
  const x=18+hash(k*7+40)*219,y=15+hash(k*7+41)*225;
  for(let j=1;j<5;j++){a.beginPath();a.ellipse(x,y,j*3.6,j*1.05,.02,0,Math.PI*2);a.strokeStyle='#68483168';a.lineWidth=.7;a.stroke();}
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
}
const M={};
function init(){
 M.stone=material(0xffffff,{map:paintedStone()});M.leaf=material(0xffffff,{flatShading:true});
 M.bark=material(0xffffff,{flatShading:true});M.moss=material(0xffffff);
 M.dark=material(0x223027);M.edge=material(0x817756);
 M.understory=material(0xffffff,{side:T.DoubleSide,vertexColors:true});
 M.wood=material(0x744328);M.end=material(0xbf8152);
 M.plank=material(0x927656,{map:timberGrain()});
 M.copper=material(0xb97a3b,{metalness:.35});M.glow=material(0xffdd72,{metalness:.38,roughness:.36,emissive:0x523000});
 M.goldEdge=material(0xffe29a,{metalness:.45,roughness:.38});M.fire=new T.MeshBasicMaterial({color:0xffaa3f});
 M.suit=material(0xd19a54);M.darkSuit=material(0x3e756f);M.skin=material(0xb67446);M.boot=material(0x312821);
 M.bag=material(0x7e492b);M.seam=material(0xc98d56);M.scarf=material(0xc8502b);M.hair=material(0x26221e);M.brass=material(0xe2be76,{metalness:.45});
 M.fur=material(0x2e463c);M.darkFur=material(0x192c28);M.furTip=material(0x3c5949);
 M.plate=material(0x6d8a62,{flatShading:true});M.muzzle=material(0x566456);
 M.ghost=new T.MeshBasicMaterial({color:0x91f1ff,transparent:true,opacity:.56,depthWrite:false});
 M.cave=material(0xffffff,{flatShading:true});M.ember=new T.MeshBasicMaterial({color:0xffb14e});
 M.orange=new T.MeshBasicMaterial({color:0xe87835});M.rune=new T.MeshBasicMaterial({color:0xa4fdcd});
 M.waterDetail=new T.MeshBasicMaterial({color:0xffffff});
 M.waterSpark=new T.MeshBasicMaterial({color:0xe5f1e8,transparent:true,opacity:.80,depthWrite:false});
 M.waterFoam=new T.MeshBasicMaterial({color:0xc2e2d7,transparent:true,opacity:.30,depthWrite:false});
 M.flameCore=new T.MeshBasicMaterial({color:0xffedb9});
 M.torchPool=new T.MeshBasicMaterial({color:0xf4a251,transparent:true,opacity:.095,depthWrite:false});
 M.contact=new T.MeshBasicMaterial({color:0x1d231b,transparent:true,opacity:.23,depthWrite:false});
 M.eye=new T.MeshBasicMaterial({color:0xffbf64});M.ink=material(0x242720);
}
function bact(p,geo,mat,list,receive=false){
 if(!list.length)return;
 const b=new T.InstancedMesh(geo,mat,list.length), o=new T.Object3D();
 list.forEach(([x,y,z,a,bsize,c,col,rx=0,ry=0,rz=0],i)=>{
  o.position.set(x,y,z);o.scale.set(a,bsize,c);o.rotation.set(rx,ry,rz);o.updateMatrix();b.setMatrixAt(i,o.matrix);
  if(col!==undefined)b.setColorAt(i,C(col));
 });
 b.receiveShadow=receive;p.add(b);return b;
}
function archWork(stones,moss,fire,z,mode){
 const sand=mode?0x837673:0x9d9572, dark=0x766f56;
 for(const sign of [-1,1]){
  const x=sign*3.92;
  stones.push([x,.18,z,1.52,.36,1.62,dark],[x,.52,z,1.34,.34,1.34,sand]);
  for(let j=0;j<5;j++)stones.push([x+(j%2)*.024,.96+j*.65,z,1.05,.63,1.22,j%3?0xaca184:sand,0,sign*.016*(j%2)]);
  stones.push([x,4.18,z,1.37,.29,1.37,dark],[x,4.43,z,1.60,.28,1.50,sand]);
  for(let d=0;d<3;d++)stones.push([x,.86+d*.77,z+.62,.58,.12,.09,dark]);
  if(!mode){
    const x2=x+sign*1.36;
    stones.push([x2,.52,z+.68,1.28,1.03,1.28,dark],[x2,1.31,z+.68,.91,.61,.94,sand]);
    stones.push([x2,2.19,z+.68,.92,1.2,.9,sand],[x2,3.02,z+.72,.73,.52,.73,dark]);
    for(const e of [-1,1])stones.push([x2+.21*e,2.38,z+1.17,.21,.12,.08,dark]);
    stones.push([x2,2.22,z+1.17,.14,.22,.15,0xaaa174],[x2,2.02,z+1.15,.45,.10,.08,dark]);
    fire.push([sign*2.96,1.61,z+.7,.10,.16,.11,0xffffff]);
  }
  for(let j=0;j<8;j++)moss.push([x+sign*.35,.2+j*.37,z+.64,.14,.3,.055,j%2?0x657e46:0x547444,0,0,sign*(.04+j*.014)]);
 }
 if(!mode){
  stones.push([0,4.75,z,9.07,.40,1.65,sand],[0,5.04,z,9.35,.18,1.72,dark],[0,5.27,z,8.6,.27,1.38,sand]);
  for(let j=-4;j<=4;j++)stones.push([j*.88,5.53,z,.73,.25,1.10,0x95845f]);
  for(let j=-3;j<=3;j++)stones.push([j*.7,4.72,z+.87,.33,.19,.095,0xc8ad76]);
  stones.push([0,5.85,z,2.5,.33,1.2,dark],[0,6.08,z,1.92,.29,1.01,sand],[0,6.44,z,1.04,.55,.78,dark]);
  for(const sign of [-1,1]){
   stones.push([sign*2.85,5.72,z,.96,.22,.88,0x827957],[sign*2.85,5.96,z,.65,.28,.72,0x908366]);
   stones.push([sign*1.39,4.73,z+.91,.40,.34,.10,0x615941],[sign*1.39,4.73,z+.97,.19,.18,.058,0xcda76b,0,0,.78]);
  }
  stones.push([0,4.82,z+.90,.79,.59,.10,0x665b47],[0,4.83,z+.97,.40,.39,.086,0xbd945d,0,0,Math.PI/4]);
  const vine=[[-3.1,1.32],[-1.25,.76],[1.03,1.1],[2.87,1.46]];
  for(const [x,length] of vine){
   for(let k=0;k<7;k++){
    const u=k/6,dx=Math.sin(u*5+x)*.16;
    moss.push([x+dx,5.36-u*length,z+.91,.135+u*.04,.27,.09,k%2?0x627e44:0x425d35,0,k*.46,Math.sin(k+x)*.4]);
   }
  }
 }else{
  stones.push([-2.8,4.59,z,2.39,.30,1.32,sand,0,0,-.13],[2.98,4.57,z,2.04,.33,1.28,sand,0,0,.10]);
 }
}
function buildChunk(scene,j){
 const g=group(scene);const stones=[],rocks=[],leaves=[],trunks=[],moss=[],fire=[],roots=[],water=[],falls=[],ferns=[];
 const gorge=j===4||j===5||j===6;
 const shades=DECK;
 for(let k=0;k<6;k++){
  const p=k*2.16-1.1;
  for(let lane=-1;lane<2;lane++){
    const i=hash(j*98+k*4+lane+3),x=lane*2.20;
    stones.push([x,-.15+hash(k*8+lane+j)*.018,-p,2.16,.31,2.11,shades[Math.floor(i*6)],0,(i-.5)*.017]);
    if(i>.79&&lane!==0){
      moss.push([x+lane*.67,.018,-p-.58,.30,.055,.57,0x4b663a,0,i*6],[x+lane*.77,.031,-p-.72,.22,.035,.44,0x6c7a45,0,i*7]);
    }
    if(i>.63)moss.push([x+(i-.83)*1.8,.013,-p+(i-.8),.50+i*.13,.034,.57+i*.25,0x6b7a41,0,i*3]);
  }
  for(const sign of [-1,1]){
    if((k+j)%4!==2&&(!gorge||sign===1||k%3!==1))stones.push([3.54*sign,.098,-p,.39,.28,2.11,k%2?0xa69b7d:0x7c8062]);
    if(gorge&&sign===-1&&(k===0||k===3)){
      stones.push([-3.35,.18,-p+.17,.72,.35,.59,0x7c795c,0,-.21,-.15]);
      moss.push([-3.47,-.35,-p+.32,.22,.64,.15,0x506d3f,0,.3,.18]);
    }
    if((k+j)%5===1){
      stones.push([3.64*sign,.47,-p,.55,.87,.56,0x9f9275],[3.64*sign,.92,-p,.73,.20,.73,0xb5a482]);
      if((k+j)%3===0)roots.push([3.65*sign,1.13,-p,.074,.40,.074,0x744f35]);
    }
  }
 }
 stones.push([0,-.73,-4.5,7.25,.88,13,0x6f7361],[0,-1.8,-4.5,6.76,1.2,13,0x556355]);
 for(const s of [-1,1]){
  if(gorge&&s<0){
   for(let l=0;l<5;l++){
    const z=-l*2.85-1.1,u=j*16+l;
    rocks.push([-4.46-hash(u)*.38,-2.98,z,1.02,1.89+hash(u)*.30,1.65,0x655e55,.12,hash(u+1)*3,.14]);
    rocks.push([-5.21-hash(u+4)*.66,-5.35,z+.55,1.66,2.97,1.78,0x515943,.07,hash(u+2)*3,-.2]);
    if(l%2===0)moss.push([-4.08,-1.13,z,.48,1.20,.45,0x69804b,0,hash(u)*2,.19]);
   }
   if(j===5||j===6){
    // Vertical ribbons and foamy streaks reveal the depth beyond the broken parapet.
    for(let a=0;a<4;a++){
     const u=j*71+a, x=-12.4+a*.94, z=-7.4-hash(u)*.62;
     rocks.push([x,-1.53,z-1.02,1.69,4.2,1.45,0x607568,.04,hash(u+2)*.74,-.16]);
     falls.push([x,z+.54,a]);
     water.push([x,-1.60,z+.30,.48+hash(u)*.18,6.8,.14,0x8baeb0,-.13,0,-.11],
                [x+.19,-1.96,z+.42,.115,5.3,.095,0xb9cdc0,-.13,0,-.09],
                [x-.24,-4.89,z+.76,.78,.085,1.61,0x9cbdad,-.01,hash(u+8),0]);
    }
   }
   continue;
  }
  for(let l=0;l<7;l++){
   const i=j*612+l*37+s, zz=-l*1.82+hash(i)*1.2;
   const x=s*(4.75+hash(i*3)*2.2);
   rocks.push([x,-3.2+hash(i)*1.10,zz,1.7+hash(i*2)*1.8,2+hash(i*4)*2.4,1.6+hash(i*9)*1.7,[0x365243,0x4f6148,0x596953,0x354d43][Math.floor(hash(i+15)*4)],0,i,1.2]);
   if(l%2===0){
    const bx=x+s*(hash(i+75)*1.9),base=-2.3+hash(i+4)*1.1,h=4.7+hash(i+7)*8.0;
    trunks.push([bx,base+h/2,zz,.20+h*.024,h,.27,0x4d4634,0,0,s*.077]);
    for(let b=0;b<3;b++){
     const by=base+h*(.64+.1*b),bSide=hash(i+b+4)>.5?-1:1;
     trunks.push([bx+bSide*.55,by,zz+.19*b,.13,2.15,.14,0x514a37,.21,0,-bSide*.76]);
    }
    for(let q=0;q<6;q++){
     const off=(hash(i+q*11)-.5)*4.2;
     leaves.push([bx+off,base+h+.1+hash(i+q)*1.2,zz+(hash(i-q*3)-.5)*3.5,1.4+hash(i+q*7),.59+hash(i+q*18)*.65,1.3+hash(i-q),CROWN[q%5],.04,i*.85,.1]);
    }
   }
   const fx=s*(4.06+hash(i+37)*.62), size=.38+hash(i+50)*.48;
   ferns.push([fx,-.06+hash(i+16)*.16,zz+.65,size,size*.80,size,FERNS[Math.floor(hash(i+20)*4)],.04,hash(i)*6,s*.13]);
   if(l%3===1){
     const by=-.15-hash(i)*.31;
     roots.push([s*3.77,by,zz,.09,.84,.09,0x64573b,.5,0,s*.68],[s*3.99,by-.63,zz-.25,.071,1.37,.08,0x65583d,.18,0,s*.36]);
   }
  }
  for(let a=0;a<3;a++){
   const u=j*180+s+a*28,z=-hash(u)*13,x=s*(10+hash(u+5)*8);
   rocks.push([x,-2+hash(u+8)*.5,z,3.5,4+hash(u+2)*3,3.6,0x3b5e4a,0,hash(u)*2,.08]);
   trunks.push([x,2,z,.39,9,.44,0x444653,0,0,-s*.1]);
   leaves.push([x+.6,6,z,3.3,1.9,3.4,0x305c43,0,hash(u+3)*6,0]);
  }
 }
 if(j%3===0)archWork(stones,moss,fire,-6.7,j===6?1:0);
 bact(g,gBox,M.stone,stones.filter(s=>s[1]>-.6),true);
 bact(g,gFoundation,M.stone,stones.filter(s=>s[1]<=-.6),true);bact(g,gStrata,M.leaf,rocks);bact(g,gCrown,M.leaf,leaves);bact(g,gFern,M.understory,ferns);
 bact(g,gTrunk,M.bark,trunks);bact(g,gStone,M.moss,moss);bact(g,gTrunk,M.bark,roots);bact(g,gGem,M.fire,fire);bact(g,gBox,M.waterDetail,water);
 if(falls.length){
  const colors=falls.flatMap(([x,z])=>[
   [x,0,z,.12,.42,.11,0xe0f0e8],
   [x+.16,0,z+.026,.060,.54,.09,0xe0f0e8],
   [x-.18,0,z-.036,.075,.35,.08,0xd7f0ec]]);
  const glints=bact(g,gBox,M.waterSpark,colors);
  glints.frustumCulled=false;glints.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const foam=bact(g,gContact,M.waterFoam,falls.map(([x,z])=>[x,-4.85,z+.52,.83,.72,1,0xffffff,-Math.PI/2,0,0]));
  foam.frustumCulled=false;foam.instanceMatrix.setUsage(T.DynamicDrawUsage);
  g.userData.falls={falls,glints,foam};
 }
 g.position.z=4.5;
 return g;
}
function makeCorner(scene,dir){
 const g=group(scene), stone=[],edges=[],fire=[],leaf=[];
 const slab=(x,z,sx,sz)=>stone.push([x,-.14,z,sx,.28,sz,0xa59a7b]);
 for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++)slab(x*2.43,z*2.43,2.40,2.40);
 const tail=(BLOCK/2-3.64), mid=3.64+tail/2;
 for(let i=-1;i<=1;i++){
  slab(i*2.43,mid,2.40,tail+.10);
  slab(dir*mid,i*2.43,tail+.10,2.40);
 }
 for(const [x,z,w,l] of [[0,0,7.35,7.35],[0,mid,7.34,tail+.08],[dir*mid,0,tail+.08,7.34]]){
  stone.push([x,-.74,z,w,.93,l,0x736e57],[x,-1.73,z,w*.97,1.2,l*.97,0x525f53]);
 }
 for(let i=-2;i<=2;i++){
  const x=i*1.38;
  edges.push([x,.57,-3.58,1.37,1.14,.55,0x98896b]);
  edges.push([x,1.22,-3.58,1.37,.19,.72,0xb7a481]);
  edges.push([-dir*3.57,.34,i*1.37,.58,.68,1.33,0x887b62]);
  if(i%2===0)leaf.push([x,.04,-2.86,.60,.08,.28,0x637f46]);
 }
 for(const x of [-2.98,2.98]){
  edges.push([x,1.18,-3.44,.48,2.36,.53,0x978665],[x,2.38,-3.44,.66,.22,.65,0xcbb291]);
  fire.push([x,2.62,-3.44,.10,.24,.10,0xffffff],[x+.08,2.59,-3.44,.09,.16,.11,0xffffff]);
 }
 edges.push([0,1.69,-3.57,3.5,.76,.31,0x6c664e]);
 for(const side of [-1,1]){
  edges.push([dir*mid,.36,side*3.57,tail,.72,.33,0x9e8b65]);
 }
 // Broad amber arrow on the stone wall faces the approach.
 mesh(g,gBox,M.fire,-dir*.12,1.68,-3.384,1.90,.14,.045);
 for(const s of [-1,1]){
  const f=mesh(g,gBox,M.fire,dir*.76,1.68+s*.185,-3.38,.61,.145,.045);
  f.rotation.z=-s*dir*.68;
 }
 bact(g,gBox,M.stone,stone.filter(s=>s[1]>-.6),true);
 bact(g,gFoundation,M.stone,stone.filter(s=>s[1]<=-.6),true);bact(g,gBox,M.stone,edges,true);
 bact(g,gGem,M.fire,fire);bact(g,gStone,M.moss,leaf);
 return g;
}
function buildBridge(parent,center,gap){
 const g=group(parent),slabs=[],wood=[],metal=[];
 for(let k=0;k<8;k++){
  const d=(k-3.5)*1.625, edge=Math.abs(center+d-gap);
  if(edge<3.60)continue;
  for(let lane=-1;lane<=1;lane++){
   const piece=group(g,lane*2.15,0,-d);
   mesh(piece,gBox,M.plank,0,-.12,0,2.12,.24,1.58);
   mesh(piece,gBox,M.end,0,.003,.42,2.08,.018,.055);
   mesh(piece,gBox,M.end,0,.004,-.51,2.08,.018,.043);
   slabs.push({piece,d,lane});
  }
  if(k%2===0)for(const side of [-1,1]){
   wood.push([side*3.38,.49,-d,.16,1,.21,0xffffff],[side*3.38,.76,-d,.093,.078,1.63,0xffffff]);
  }
 }
 for(const side of [-1,1]){
  wood.push([side*3.31,-2.5,-6.35,.34,4.75,.36,0xffffff],[side*3.31,-2.52,6.28,.34,4.75,.36,0xffffff]);
 }
 if(Math.abs(center-gap)<.05){
  for(const x of [-2.95,2.95]){
   mesh(g,gBox,M.edge,x,.74,3.75,.42,1.54,.47);
   mesh(g,gGem,M.ember,x,1.60,3.75,.21,.32,.21);
   mesh(g,gBox,M.edge,x,.48,-3.65,.38,1.04,.46);
   mesh(g,gGem,M.ember,x,1.10,-3.65,.15,.27,.16);
  }
  for(let x=-2.6;x<=2.6;x+=.65)mesh(g,gBox,M.orange,x,.012,3.53,.34,.023,.14).rotation.y=.55;
 }
 bact(g,gBox,M.end,wood);
 return {g,slabs};
}
function caveTunnel(parent,n,turn,secretSide=0){
 const g=group(parent),rock=[],stone=[],coal=[],torches=[];

 const wall=[0x444848,0x455153,0x55534d,0x525a54];
 if(!turn){
  for(let i=0;i<6;i++){
   const z=(i-2.5)*BLOCK/6;
   for(let l=-1;l<=1;l++)stone.push([l*2.16,-.17,z,2.15,.34,2.17,[0x65594d,0x796757,0x7a6956][(i+l+3)%3]]);
  }
  stone.push([0,-.77,0,7.20,1.01,13.08,0x3b4340]);
 }
 for(const side of [-1,1]){
  if(turn&&side===turn||side===secretSide)continue;
  for(let k=0;k<4;k++){
   const u=n*173+side*29+k, z=-5.20+k*3.30;
   rock.push([side*(4.89+hash(u)*.60),1.63,z,1.35+hash(u)*.9,3.7,2.75,wall[k],0,hash(u)*6,side*.11]);
   if(k%2===0&&!turn){
    const x=side*3.05,zz=z+.63;
    coal.push([x,1.65,zz,.36,.19,.34,0xffffff],[x,1.29,zz,.15,.61,.16,0xffffff]);
    const flame=group(g,x,1.69,zz);
    const outer=mesh(flame,gGem,M.ember,0,.17,0,.157,.28,.152);
    const inner=mesh(flame,gGem,M.flameCore,.014,.125,.028,.077,.142,.086);
    const pool=mesh(g,gContact,M.torchPool,side*2.68,.048,zz,.78,1.37,1);
    pool.rotation.x=-Math.PI/2;
    torches.push({flame,outer,inner,pool,phase:n*1.37+k*.95+side});

   }
  }
 }
 if(turn){
  rock.push([-turn*4.03,4.86,-1.5,4.6,1.27,4.05,wall[1],0,.18,.02]);
 }else for(let k=0;k<4;k++){
  const z=(k-1.5)*3.19;
  rock.push([(hash(n+k)-.5)*2.33,5.59,z,5.6,1.55,3.01,wall[k],0,n+k,.03]);
  if(k%2===0)rock.push([1.06*(k-1),4.55,z+.21,.47,1.10,.40,0x615847,0,k*.7,.11]);
 }
 bact(g,gStrata,M.cave,rock);bact(g,gBox,M.stone,stone.filter(s=>s[1]>-.6),true);bact(g,gFoundation,M.stone,stone.filter(s=>s[1]<=-.6),true);
 bact(g,gBox,M.wood,coal);g.userData.torches=torches;
 return g;
}
function buildShortcut(parent,d,b){
 const result=group(parent),floor=[],marks=[];
 const pos=w=>2.15*b.side+branchOffset(w,b);
 for(let k=0;k<8;k++){
  const seg=BLOCK/8,w=d+(k-3.5)*seg;
  if(w<b.join||w>b.merge)continue;
  const x=pos(w),rise=branchLift(w,b), tilt=-Math.atan2(pos(w+.6)-pos(w-.6),1.2);
  floor.push([x,-.16+rise,-(w-d),2.46,.32,seg*1.4,0x667761,0,tilt]);
  marks.push([x,.13+rise,-(w-d),.106,.23,.107,0xffffff]);
 }
 if(b.hidden===d){
  const x=pos(d);
  for(const side of [-1,1]){
   for(let j=0;j<4;j++)floor.push([x+side*1.17,j*.57+.48,0,.39,.55,.76,0x798b6d]);
   marks.push([x+side*1.19,2.95,.03,.18,.28,.18,0xffffff]);
  }
  floor.push([x,2.63,0,2.77,.48,.85,0x879574],[x,2.98,0,2.32,.26,.75,0x6f8068]);
  mesh(result,gGem,M.rune,x,2.65,.46,.21,.18,.08);
 }
 bact(result,gBox,M.stone,floor,true);bact(result,gGem,M.rune,marks);
 return result;
}
function hero(scene,id='scout'){
 const root=group(scene),body=group(root), design=RUNNERS[id];
 const [top,pants,bag,trim,accent]=design.colors;
 const P={...M,suit:material(top),darkSuit:material(pants),bag:material(bag),seam:material(trim),scarf:material(accent)};
 const cloth=material(top,{flatShading:true}),stoneMask=material(0x669083,{flatShading:true});
 const scout=id==='scout', hunter=id==='hunter',escapee=id==='escapee';
 const coatLining=material(scout?0x594b36:hunter?0x70827a:0x56495d), wool=material(0x805a46);
 const leather=material(scout?0x4e3b2b:hunter?0x594032:0x3d4543), cuffs=material(scout?0x6a755b:hunter?0x6a6752:0x4f7970), graphite=material(0x24231e);
 const trimShadow=material(hunter?0xc39762:0x5b8f7e);
 const [iris,eyeWhite,blush,jaw]=[0x704734,0xf1dbc4,0xc37e60,0xb87853].map(c=>material(c));
 let lantern=null;
 const cast=[];
 const sm=(p,geo,mat,x,y,z,a,b,c)=>{const m=mesh(p,geo,mat,x,y,z,a,b,c);m.castShadow=true;cast.push(m);return m;};
 sm(body,gSphere,P.darkSuit,0,.97,.01,scout?.217:.25,.193,.15);
 if(scout){
  sm(body,gJacket,coatLining,0,1.012,0,.24,.165,.152);
  sm(body,gJacket,P.suit,0,1.288,-.011,.281,.59,.177);
  sm(body,gJacket,leather,0,1.055,0,.235,.065,.168);
  sm(body,gBox,P.seam,.012,1.25,-.166,.017,.37,.020).rotation.z=.015;
  sm(body,gBox,P.brass,.010,1.058,-.163,.061,.033,.018);
  sm(body,gPak,P.bag,0,1.301,.191,.217,.514,.133).rotation.x=-.05;
  sm(body,gJacket,coatLining,0,1.445,.241,.202,.151,.089);
  for(const side of [-1,1]){
   sm(body,gBox,leather,side*.13,1.348,-.156,.121,.105,.034).rotation.z=side*.13;
   sm(body,gBox,P.seam,side*.139,1.405,-.162,.120,.025,.038).rotation.z=side*.13;
   sm(body,gBox,cuffs,side*.203,1.432,-.142,.033,.066,.033).rotation.z=-side*.56;
  }
 }else if(hunter){
  sm(body,gJacket,P.suit,0,1.273,-.004,.284,.634,.172);
  for(const side of [-1,1])sm(body,gBox,coatLining,side*.075,1.478,-.171,.070,.114,.035).rotation.z=side*.32;
  sm(body,gBox,leather,.011,1.27,-.177,.032,.365,.028).rotation.z=-.035;
  sm(body,gJacket,leather,0,1.087,.010,.230,.073,.160);
  sm(body,gBox,P.brass,.016,1.088,-.149,.061,.040,.025);
  sm(body,gPak,P.bag,.107,1.273,.186,.179,.448,.109).rotation.z=.20;
  sm(body,gBox,leather,.104,1.35,.290,.295,.108,.041).rotation.z=.20;
  sm(body,gBox,P.brass,.081,1.312,.323,.071,.064,.028).rotation.z=.20;
  for(const side of [-1,1]){
   sm(body,gBox,leather,side*.124,1.222,-.151,.121,.122,.036).rotation.z=side*.09;
   sm(body,gBox,trimShadow,side*.133,1.284,-.157,.122,.027,.04).rotation.z=side*.11;
  }
  sm(body,gBox,leather,-.034,1.303,-.192,.054,.482,.026).rotation.z=-.57;
 }else{
  sm(body,gJacket,P.suit,0,1.283,.006,.269,.586,.156);
  sm(body,gJacket,coatLining,0,1.106,.006,.240,.183,.155);
  sm(body,gJacket,cuffs,0,1.064,.004,.242,.085,.164).rotation.z=-.11;
  sm(body,gBox,trimShadow,.109,1.243,-.173,.091,.313,.043).rotation.z=-.49;
  sm(body,gPak,P.bag,-.062,1.275,.172,.134,.355,.088).rotation.z=-.16;
  for(const side of [-1,1]){
   sm(body,gStone,stoneMask,side*.196,1.435,-.041,.104,.096,.137).rotation.z=side*.21;
   sm(body,gBox,leather,side*.172,1.154,-.106,.091,.156,.044).rotation.z=side*.12;
  }
 }
 if(scout){
  sm(body,gBox,P.boot,0,1.24,.296,.32,.048,.023);
  sm(body,gBox,P.brass,0,1.236,.313,.064,.064,.020);
 }
 let straps=[];
 for(const sign of [-1,1]){
  let m=sm(body,gBox,P.bag,sign*.176,1.34,.255,.049,.43,.055);m.rotation.z=sign*-.13;straps.push(m);
  sm(body,gBox,P.seam,sign*.176,1.11,.277,.057,.089,.018);
 }
 sm(body,gSphere,P.skin,0,1.63,.01,.092,.16,.087);
 const head=group(body,0,1.79,-.014);head.scale.set(scout?.98:hunter?.96:.99,1.04,.98);
 sm(head,gSphere,P.skin,0,.035,-.008,.151,.200,.145);
 sm(head,gSphere,jaw,0,-.076,-.032,.112,.088,.111);
 sm(head,gSphere,P.hair,0,.106,.014,.163,.146,.151);
 sm(head,gSphere,P.hair,0,.059,.088,.152,.137,.078);
 if(id==='scout'){
   sm(head,gCloth,cloth,0,.166,.011,.18,.235,.175);
   sm(head,gJacket,wool,0,.119,.010,.186,.062,.182);
   for(let j=0;j<2;j++)sm(body,gCoinRing,P.seam,-.11,1.258+j*.050,.329+j*.011,.174,.151,1.06).rotation.z=.41;
   sm(body,gBox,P.scarf,-.026,1.264,.356,.045,.279,.024).rotation.z=-.29;
   sm(body,gLimb,leather,.179,1.144,.265,.057,.178,.039).rotation.z=-.19;
 }else if(hunter){
   sm(head,gCloth,leather,0,.183,-.008,.164,.201,.169);
   sm(head,gBrim,P.bag,0,.127,-.018,.247,.066,.244).rotation.z=.082;
   sm(head,gJacket,trimShadow,0,.150,-.008,.170,.039,.176);
   sm(head,gBox,P.brass,-.128,.152,-.106,.047,.032,.017).rotation.y=.54;
 }else{
   sm(head,gCloth,cloth,0,.141,.026,.191,.303,.166).rotation.x=-.20;
   for(const side of [-1,1])sm(head,gLimb,coatLining,side*.144,.049,.028,.062,.264,.151).rotation.z=side*.25;
   sm(body,gStone,stoneMask,-.074,1.338,.252,.116,.144,.045).rotation.z=-.24;
   sm(body,gBox,P.scarf,-.072,1.324,.302,.032,.129,.018).rotation.z=.74;
 }
 for(const s of [-1,1])sm(head,gSphere,P.skin,s*.147,.026,.005,.027,.048,.034);
 if(!escapee)for(const s of [-1,1]){
  const eye=group(head,s*.061,.046,-.135);eye.rotation.y=-s*.22;eye.rotation.z=s*.073;
  sm(eye,gSphere,P.hair,0,.002,-.002,.043,.024,.019);
  sm(eye,gSphere,eyeWhite,0,-.003,-.010,.035,.016,.015);
  sm(eye,gSphere,iris,-s*.004,-.001,-.021,.015,.016,.010);
  sm(eye,gSphere,P.ink,-s*.004,-.002,-.027,.008,.011,.005);
  sm(eye,gSphere,eyeWhite,-.004,.005,-.030,.005,.004,.003);
  sm(head,gLimb,P.hair,s*.066,.087,-.137,.010,.086,.010).rotation.z=s*1.42;
  sm(head,gSphere,blush,s*.102,-.013,-.118,.027,.012,.012).rotation.y=-s*.40;
 }
 if(scout)for(const [x,y,z,w,l,tilt] of [[-.060,.098,-.137,.037,.111,-.48],[-.021,.127,-.155,.044,.127,-.53],[.031,.130,-.149,.051,.108,-.73],[.108,.105,-.114,.034,.121,.44]]){
  sm(head,gLimb,P.hair,x,y,z,w,l,.022).rotation.z=tilt;
 }
 sm(head,gSphere,P.skin,0,.003,-.151,.024,.028,.027);
 sm(head,gSphere,P.ink,0,-.061,-.143,.033,.005,.009);
 if(id==='escapee'){
  sm(head,gMask,stoneMask,0,-.028,-.168,1,1,1);
  sm(head,gStone,trimShadow,0,.019,-.201,.034,.099,.035).rotation.z=.12;
  for(const s of [-1,1]){
   sm(head,gBox,P.ink,s*.061,.023,-.210,.084,.040,.025).rotation.z=s*.19;
   sm(head,gBox,P.rune,s*.061,.024,-.227,.044,.010,.012).rotation.z=s*.19;
   sm(head,gBox,P.scarf,s*.107,-.035,-.203,.014,.062,.016).rotation.z=s*.30;
  }
  sm(head,gBox,P.ink,-.007,-.101,-.207,.064,.018,.017);
 }
 sm(body,gJacket,P.scarf,0,1.594,.020,scout?.16:.139,scout?.076:.055,.139);
 const scarf=group(body,.097,1.60,.104);
 const scarfMesh=sm(scarf,gBox,P.scarf,.09,-.04,.15,.126,.028,.33);scarfMesh.rotation.y=.55;scarfMesh.rotation.x=.30;
 if(id==='escapee'){
   sm(scarf,gBox,cloth,.01,-.27,.118,.178,.39,.031).rotation.z=.29;
   sm(scarf,gBox,P.scarf,.083,-.36,.14,.031,.34,.029).rotation.z=.23;
 }
 const arms=[],legs=[];
 for(const side of [-1,1]){
  const a=group(body,side*.289,1.44,0),el=group(a,0,-.247,0);
  if(scout){
   sm(a,gLimb,P.suit,0,-.101,0,.090,.295,.092);
   sm(a,gJacket,cuffs,0,-.218,.001,.078,.072,.077);
   sm(el,gLimb,P.skin,0,-.105,0,.069,.237,.071);
   sm(el,gJacket,leather,0,-.217,-.001,.069,.048,.071);
  }else{
   sm(a,gLimb,P.suit,0,-.102,0,hunter?.092:.084,.282,.093);
   sm(a,gJacket,coatLining,0,-.213,.005,.077,.078,.082);
   sm(el,gLimb,hunter?P.skin:leather,0,-.104,0,.062,.235,.063);
   if(escapee)for(let j=0;j<3;j++)sm(el,gJacket,cuffs,0,-.09-j*.036,0,.066-j*.003,.020,.068-j*.003).rotation.z=side*(.25-j*.10);
  }
  sm(el,gSphere,P.skin,0,-.246,.014,.071,.084,.061);
  sm(el,gSphere,P.bag,0,-.208,.007,.074,.038,.067);
  if(id==='hunter'&&side===1){
   lantern=group(el,.008,-.278,-.026);
   sm(lantern,gCoinRing,P.brass,0,-.047,0,.069,.064,.30);
   sm(lantern,gBox,P.brass,0,-.104,0,.137,.038,.104);
   sm(lantern,gBox,P.brass,0,-.249,0,.146,.045,.119);
   sm(lantern,gGem,P.ember,0,-.175,0,.047,.073,.043);
   sm(lantern,gBox,trimShadow,0,-.221,0,.128,.018,.107);
   for(const sx of [-1,1])for(const sz of [-1,1])sm(lantern,gBox,P.brass,sx*.058,-.177,sz*.044,.018,.142,.017);
  }
  arms.push({a,el,side});
  const leg=group(root,side*.136,1.006,0), knee=group(leg,0,-.423,0);
  sm(knee,gSphere,P.darkSuit,0,-.004,.001,.081,.091,.080);
  if(scout){
   sm(leg,gLimb,P.darkSuit,0,-.175,0,.111,.472,.106);
   sm(leg,gBox,cuffs,side*.103,-.193,.016,.027,.163,.102).rotation.z=side*.12;
   sm(knee,gLimb,P.darkSuit,0,-.139,.006,.086,.312,.084);
   sm(knee,gJacket,leather,0,-.329,.013,.073,.247,.077);
   sm(knee,gJacket,coatLining,0,-.249,.012,.077,.071,.081);
  }else{
   sm(leg,gLimb,P.darkSuit,0,-.175,0,.108,.472,.104);
   sm(leg,gBox,coatLining,side*.101,-.215,.016,.021,.137,.108).rotation.z=side*.11;
   sm(knee,gLimb,P.darkSuit,0,-.133,.006,.084,.319,.084);
   sm(knee,gJacket,leather,0,-.343,.014,.078,.218,.083);
   sm(knee,gJacket,hunter?P.seam:cuffs,0,-.254,.014,.080,.044,.087);
   if(escapee)sm(knee,gJacket,cuffs,0,-.29,.012,.079,.032,.085).rotation.z=side*.27;
  }
  const foot=group(knee,0,-.449,0);
  if(scout){
   sm(foot,gSphere,leather,0,-.001,-.073,.084,.065,.148);
   sm(foot,gSole,graphite,0,-.065,-.056,.158,.048,.253);
   sm(foot,gBox,cuffs,0,-.042,-.061,.163,.020,.259);
   for(let k=0;k<2;k++)sm(foot,gBox,P.seam,0,.053-k*.012,-.085-k*.037,.104,.011,.015).rotation.z=k?-.21:.19;
  }else{
   sm(foot,gSphere,leather,0,-.001,-.072,hunter?.092:.079,.065,.150);
   sm(foot,gSole,graphite,0,-.064,-.057,hunter?.175:.151,.047,.254);
   sm(foot,gBox,cuffs,0,-.041,-.057,hunter?.174:.153,.020,.253);
   sm(foot,gBox,hunter?P.seam:cuffs,0,.049,-.101,.104,.017,.018).rotation.z=side*.15;
  }
  legs.push({leg,knee,foot,side});
 }
 return {root,body,arms,legs,scarf,head,lantern,id,socket:V(),motion:design.motion};
}
function guardian(scene){
 const root=group(scene),torso=group(root),head=group(torso,0,1.38,-.73);
 const fur=material(0x39423f),dark=material(0x252c2c),silver=material(0x535a54);
 const skin=material(0x414642),brow=material(0x2b3030),pupil=material(0x271a12),eye=material(0xb98147);
 const sm=(p,geo,mat,x,y,z,sx,sy,sz)=>{
  const m=mesh(p,geo,mat,x,y,z,sx,sy,sz);m.castShadow=true;return m;
 };
 // Broad forward shoulders, narrow high hips, and a head tucked into the chest.
 sm(torso,gSphere,fur,0,1.08,.12,.60,.52,.78);
 sm(torso,gSphere,dark,0,1.38,-.30,.77,.49,.61);
 sm(torso,gSphere,silver,0,1.33,.25,.62,.39,.56);
 sm(torso,gSphere,skin,0,1.05,-.55,.57,.43,.39);
 sm(head,gSphere,dark,0,.15,.036,.37,.38,.34);
 sm(head,gSphere,brow,0,.35,-.03,.288,.23,.26);
 sm(head,gSphere,skin,0,.004,-.267,.273,.184,.193);
 sm(head,gSphere,brow,0,.070,-.410,.148,.084,.059);
 sm(head,gSphere,skin,0,-.121,-.234,.212,.087,.148);
 sm(head,gSphere,dark,0,-.104,-.362,.123,.018,.035);
 for(const side of [-1,1]){
  sm(head,gSphere,skin,side*.324,.109,.045,.072,.101,.079);
  sm(head,gSphere,brow,side*.127,.188,-.284,.156,.074,.099).rotation.z=side*.20;
  sm(head,gSphere,dark,side*.131,.143,-.320,.094,.058,.057);
  sm(head,gSphere,eye,side*.121,.137,-.362,.035,.026,.017);
  sm(head,gSphere,pupil,side*.121,.137,-.375,.015,.020,.008);
  sm(head,gSphere,M.ink,side*.056,.056,-.453,.029,.014,.009);
 }
 const arms=[],legs=[];
 for(const s of [-1,1]){
  const a=group(root),el=group(a,0,-.67,0),fist=group(el,0,-.74,0);
  sm(a,gSphere,fur,0,-.24,0,.267,.49,.271);
  sm(el,gSphere,dark,0,-.30,0,.213,.43,.205);
  sm(fist,gSphere,skin,0,.024,.012,.178,.125,.202);
  for(let k=0;k<4;k++)sm(fist,gSphere,brow,(k-1.5)*.076,-.058,-.101,.045,.076,.081);
  sm(fist,gSphere,skin,-s*.150,.024,.061,.072,.079,.105);
  const leg=group(root),knee=group(leg,0,-.41,0),foot=group(knee,0,-.46,0);
  sm(leg,gSphere,fur,0,-.19,0,.240,.338,.232);
  sm(knee,gSphere,dark,0,-.18,.002,.159,.262,.158);
  sm(foot,gSphere,skin,0,-.004,-.065,.154,.084,.173);
  arms.push({a,el,fist,s});legs.push({leg,knee,foot,s});
 }
 return {root,torso,head,arms,legs,socket:V()};
}
function animateGuardian(beast,t,distance=null,air=0){
 beast.root.visible=true;
 const rhythm=(distance===null?introDistance(t)*.73:distance)*.49;
 const rise=Math.sin(rhythm*2+.36)*.059;
 beast.root.position.set(Math.sin(t*3.2)*.14,.02,2.20+Math.pow(Math.max(0,t-.40),1.62)*1.39);
 beast.torso.position.y=rise;
 beast.torso.rotation.set(-.092+Math.sin(rhythm*2)*.043-.13*air,Math.sin(rhythm)*.079,Math.cos(rhythm)*.062);
 beast.torso.updateMatrix();
 beast.head.rotation.set(.14+Math.sin(rhythm*2+.4)*.047,-beast.torso.rotation.y*.57,-beast.torso.rotation.z*.69);
 for(const {a,el,fist,s} of beast.arms){
  const c=knuckleStride(rhythm,s,true);
  a.position.copy(beast.socket.set(s*.59,1.34,-.36).applyMatrix4(beast.torso.matrix));
  const q=limbAngles(c.forward+a.position.z, a.position.y-(.112+c.lift+air*.33),.67,.74,true);
  a.rotation.x=q.hip;el.rotation.x=q.knee;fist.rotation.x=-q.hip-q.knee+(c.planted?0:-Math.sin(c.u*Math.PI)*.41);
 }
 for(const {leg,knee,foot,s} of beast.legs){
  const c=knuckleStride(rhythm,s,false);
  leg.position.copy(beast.socket.set(s*.32,.81,.54).applyMatrix4(beast.torso.matrix));
  const q=limbAngles(c.forward+leg.position.z,leg.position.y-(.067+c.lift+air*.21),.41,.46);
  leg.rotation.x=q.hip;knee.rotation.x=q.knee;foot.rotation.x=-q.hip-q.knee+(c.planted?0:Math.sin(c.u*Math.PI)*.28);
 }
}
function makeItem(scene,type){
 const g=group(scene);
 if(type==='coin'){
  const m=mesh(g,gCoin,M.glow,0,0,0,.24,.22,.24);m.rotation.x=Math.PI/2;
  mesh(g,gCoinRing,M.goldEdge,0,0,.018,.24,.24,.24);
 }else if(type==='log'){
  const log=mesh(g,gLog,M.wood,0,.33,0,.33,1.67,.34);log.rotation.z=Math.PI/2;
  for(const side of [-1,1]){const end=mesh(g,gCoin,M.end,side*.80,.34,0,.30,.28,.30);end.rotation.z=Math.PI/2;
   const ring=mesh(g,gCoinRing,M.wood,side*.825,.34,0,.30,.30,.30);ring.rotation.y=Math.PI/2;}
  const m=mesh(g,gTrunk,M.wood,.31,.49,-.04,.075,.49,.08);m.rotation.z=-.61;
  mesh(g,gStone,M.edge,-.24,.59,-.036,.23,.06,.19);
 }else if(type==='stalactite'){
  const head=group(g,0,2.12,0);g.userData.spike=head;
  for(const x of [-.69,0,.69]){
   const spike=mesh(head,gLeaf,M.edge,x,0,0,.38,1.20,.40);spike.rotation.z=Math.PI;
  }
  mesh(head,gStone,M.dark,0,.55,0,1.10,.32,.42);
  mesh(g,gBox,M.orange,0,.008,0,1.78,.016,.16);
  for(const x of [-.9,.9])mesh(g,gGem,M.ember,x,.17,0,.10,.18,.10);
 }else if(type==='arch'){
  for(const side of [-1,1]){
   mesh(g,gBox,M.edge,side*.92,.61,0,.24,1.23,.54);
   mesh(g,gBox,M.stone,side*.92,.18,0,.37,.33,.68);
   mesh(g,gBox,M.edge,side*.92,1.26,0,.40,.24,.66);
  }
  mesh(g,gBox,M.edge,0,1.13,0,2.17,.39,.65);
  mesh(g,gBox,M.copper,0,1.17,.33,1.86,.10,.024);
  for(const a of [-.55,0,.55])mesh(g,gBox,M.stone,a,1.38,0,.31,.11,.50);
 }else{
  mesh(g,gBox,M.dark,0,.025,0,1.99,.046,1.43);
  for(let i=0;i<7;i++){const a=(i-3)*.275,m=mesh(g,gStone,M.edge,a,.08,i%2?.64:-.61,.21,.11,.18);m.rotation.y=i*.73;}
 }
 return g;
}
export function createScene(canvas){
 const compact=matchMedia('(pointer: coarse)').matches||window.innerWidth<720;
 const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const attrib={antialias:!compact,alpha:false,powerPreference:'high-performance'};
 const gl=canvas.getContext('webgl2',attrib);
 const renderer=gl?new T.WebGLRenderer({canvas,context:gl,...attrib}):software3d(canvas);
 if(gl){
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 }
 canvas.dataset.renderer=gl?'webgl':'software-3d';
 init();
 const scene=new T.Scene(), river=material(0x263e3a,{metalness:.12,roughness:.62});
 scene.background=C(0x778e6b);scene.fog=new T.FogExp2(0x778e6b,.023);
 scene.add(new T.HemisphereLight(0xe9efda,0x4b6151,2.4));
 const glow=new T.PointLight(0xffad60,0,8.3,2);
 scene.add(glow);
 const sun=new T.DirectionalLight(0xffd6a5,3.2);
 sun.position.set(-9,13,6);sun.target.position.set(0,0,-3);scene.add(sun,sun.target);
 sun.castShadow=!compact;sun.shadow.mapSize.set(compact?512:1024,compact?512:1024);sun.shadow.camera.left=-6;sun.shadow.camera.right=6;sun.shadow.camera.top=8;sun.shadow.camera.bottom=-6;sun.shadow.camera.near=1;sun.shadow.camera.far=29;sun.shadow.normalBias=.022;
 const bounce=new T.DirectionalLight(0x9ed9b4,1.02);bounce.position.set(8,4,-10);scene.add(bounce);
 const gPlane=new T.PlaneGeometry(256,256);
 const water=mesh(scene,gPlane,river,0,-5.2,-55);water.rotation.x=-Math.PI/2;
 const rocks=[];
 for(let i=0;i<36;i++){const s=i%2?-1:1, x=s*(15+hash(i)*30), y=-1+hash(i+47)*12;rocks.push([x,y,-42-hash(i*12)*50,5+hash(i+17)*7,5+hash(i*8)*12,5+hash(i+8)*10,0x467058,0,i*.61,.12]);}
 const backdrop=group(scene);
 bact(backdrop,gStone,M.leaf,rocks);
 const chunks=Array.from({length:BANK},(_,j)=>{
  const parent=group(scene);
  return {parent,body:buildChunk(parent,j),left:makeCorner(parent,-1),right:makeCorner(parent,1),n:null,variants:new Map()};
 });
 function useVariant(chunk,key,make){
  let v=chunk.variants.get(key);
  if(!v){v=make();chunk.variants.set(key,v);}
  (v.g??v).visible=true;
  return v;
 }
 const actors=Object.fromEntries(Object.keys(RUNNERS).map(id=>[id,hero(scene,id)])), echo=hero(scene), beast=guardian(scene), camera=new T.PerspectiveCamera(60,1,.24,160);
 echo.root.traverse(o=>{if(o.isMesh){o.material=M.ghost;o.castShadow=false;}});
 echo.root.visible=false;
 const contact=mesh(scene,gContact,M.contact,0,.026,0,.37,.45,1);
 contact.rotation.x=-Math.PI/2;
 const contactCore=mesh(scene,gContact,M.contact.clone(),0,.034,0,.26,.34,1);
 contactCore.rotation.x=-Math.PI/2;
 const beastShadow=mesh(scene,gContact,M.contact.clone(),0,.026,0,.49,.62,1);
 beastShadow.rotation.x=-Math.PI/2;
 const fxMatrix=new T.Object3D(),lampWorld=new T.Vector3();let lastFx=-1;
 const dust=Array.from({length:10},()=>mesh(scene,gGem,material(0xb3a67a,{flatShading:true,transparent:true,opacity:.0,depthWrite:false}),0,0,0));
 const items=new Map(),pool=new Map(); let oldW=0,oldH=0;
 let prevFrame=0,heavyFrame=0,lowered=false,quality='auto',appliedQuality=null,settingsDirty=true;
 const setQuality=(mode)=>{quality=normalizeQuality(mode);settingsDirty=true;};
 function applyGraphics(W,H){
  const ratio=renderRatio(W,H,{mode:quality,device:devicePixelRatio,compact,software:!gl,lowered:quality==='auto'&&lowered});
  renderer.setPixelRatio(ratio);renderer.setSize(W,H,false);
  if(gl){
   const high=quality==='hd';
   sun.castShadow=high||quality==='auto'&&!compact&&!lowered;
   const res=high?(compact?1024:1536):compact?512:1024;
   if(sun.shadow.mapSize.x!==res){
    sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(res,res);
   }
   if(appliedQuality!==quality){
    for(const tex of [M.stone.map,M.plank.map]){
     tex.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),high?12:compact?1:4);
     tex.needsUpdate=true;
    }
   }
  }
  appliedQuality=quality;settingsDirty=false;showRenderSize(canvas,quality);
 }
 function draw(run,mode,clock,shake,introTime=0,ghost=null,runner='scout',showroom=false){
  const H=canvas.clientHeight,W=canvas.clientWidth;
  if(W<2||H<2)return;
  if(oldW!==W||oldH!==H||settingsDirty){oldW=W;oldH=H;
   applyGraphics(W,H);camera.aspect=W/H;camera.updateProjectionMatrix();
  }
  const isIntro=mode==='intro', moving=mode==='running'||isIntro;
  const frame=clock-prevFrame;prevFrame=clock;
  if(quality==='auto'&&gl&&!lowered&&moving&&frame>0&&frame<.12){
   heavyFrame=frame>.026?heavyFrame+frame:Math.max(0,heavyFrame-frame*.65);
   if(heavyFrame>1.15){
    lowered=true;
    applyGraphics(W,H);
    canvas.dataset.performance='smooth';
   }
  }
  const travelDist=showroom?0:run.meters+(mode==='menu'?0:introDistance(introTime));
  const traveled=travelDist*WORLD;
  const place=routePose(traveled,{stopAt:(run.turnQueued?-1:run.corner)});
  function local(x,y,z,at=place){return [at.x+Math.cos(at.angle)*x+Math.sin(at.angle)*z,y,at.z-Math.sin(at.angle)*x+Math.cos(at.angle)*z];}
  const front=Math.floor(traveled/BLOCK);
  const beat=beatAt(traveled),section=sectionAt(traveled);
  const fxTick=Math.floor((reduceMotion?0:clock)*(compact?15:24));
  const addEffects=lastFx!==fxTick;lastFx=fxTick;
  let lamp=null,lampRange=Infinity;
  const dim=section==='cave'?smooth(Math.min(traveled-beat.cave,beat.exit-traveled)/4):0;
  scene.background.setRGB(.193-.153*dim,.248-.201*dim,.169-.112*dim);
  scene.fog.color.copy(scene.background);scene.fog.density=.021+.017*dim;
  sun.intensity=3.2-1.85*dim;
  scene.userData.cave=dim>.5;
  backdrop.visible=dim<.54;
  const inGorge=front>=4&&front<=6;
  scene.userData.gorge=inGorge;
  if(inGorge)scene.fog.color.setRGB(.231,.294,.252);
  const dive=section==='bridge'?smooth((traveled-beat.bridge)/8):section==='cave'?1-smooth((traveled-beat.cave)/7):0;
  for(let n=front-2;n<front-2+BANK;n++){
   const chunk=chunks[(n%BANK+BANK)%BANK];
   const d=n*BLOCK, part=sectionAt(d),b=beatAt(d);
   if(n!==chunk.n){
    if(chunk.extra)chunk.extra.visible=false;
    if(chunk.branch)chunk.branch.visible=false;
    chunk.extra=null;chunk.branch=null;chunk.slabs=null;
    chunk.n=n;const p=chunkPose(n);
    chunk.parent.position.set(p.x,0,p.z);chunk.parent.rotation.y=p.angle;
    chunk.body.visible=!p.turn&&part==='jungle';chunk.left.visible=p.turn===-1;chunk.right.visible=p.turn===1;
    if(part==='bridge'){
     const gap=d===b.gap;
     const v=useVariant(chunk,'bridge:'+gap,()=>buildBridge(chunk.parent,0,gap?0:Infinity));
     chunk.extra=v.g;chunk.slabs=v.slabs;
    }
    if(part==='cave'){
     const side=Math.abs(d-b.hidden)<=BLOCK?b.side:0;
     chunk.extra=useVariant(chunk,'cave:'+p.turn+':'+side,()=>caveTunnel(chunk.parent,(n%BANK+BANK)%BANK,p.turn,side));
    }
    if(Math.abs(d-b.hidden)<=BLOCK)chunk.branch=useVariant(chunk,'branch:'+(d-b.hidden),()=>buildShortcut(chunk.parent,d,b));
   }
   // Terrain off-camera still advances logically; skip rendering its meshes.
   const range=showroom||isIntro?8:quality==='smooth'?4:quality==='hd'&&gl?8:compact||!gl?5:7;
   chunk.parent.visible=n>=front-2&&n<=front+range;
   if(chunk.parent.visible&&Math.abs(n-front)<=4){
    const falls=chunk.body.visible?chunk.body.userData.falls:null;
    if(addEffects&&falls){
     for(let i=0;i<falls.falls.length;i++){
      const [x,z]=falls.falls[i];
      for(let j=0;j<3;j++){
       const r=waterRill(reduceMotion?0:clock,i*3+j);
       fxMatrix.position.set(x+(j-1)*.16-r.fall*.35,1.64-r.fall*6.43,z+.026*j+r.fall*.08);
       fxMatrix.scale.set(r.width*r.fade,r.length*r.fade,.070);
       fxMatrix.rotation.set(-.075,0,-.089);fxMatrix.updateMatrix();falls.glints.setMatrixAt(i*3+j,fxMatrix.matrix);
      }
      const r=waterRill(reduceMotion?0:clock,i+12);
      fxMatrix.position.set(x-.46,-5.04,z+.47+r.fall*.81);
      fxMatrix.scale.set(.67+r.fall*.61,.78+r.fall*.42,1);
      fxMatrix.rotation.set(-Math.PI/2,0,.03*i);fxMatrix.updateMatrix();
      falls.foam.setMatrixAt(i,fxMatrix.matrix);
     }
     falls.foam.instanceMatrix.needsUpdate=falls.glints.instanceMatrix.needsUpdate=true;
    }
    for(const t of chunk.extra?.userData.torches??[]){
     const {burn,lean}=flameMotion(reduceMotion?0:clock,t.phase);
     if(addEffects){
      t.flame.rotation.z=lean;
      t.outer.scale.y=.25*burn;t.inner.scale.y=.139*burn;
      t.pool.scale.set(.78+burn*.13,1.25+burn*.16,1);
     }
     if(gl&&!compact&&!lowered&&dim>.05&&Math.abs(n-front)<=1){
      const dist=Math.abs(n*BLOCK-t.flame.position.z-traveled);
      if(dist<lampRange){lampRange=dist;lamp={t,burn};}
     }
    }
   }
   if(chunk.slabs)for(const {piece,d:offset,lane} of chunk.slabs){
    const fall=Math.max(0,(traveled-d-offset-1.45-Math.abs(lane)*.34)/5.2);
    piece.position.y=-Math.min(9,fall*fall*1.4);
    piece.rotation.set(fall*.46,fall*.10*lane,fall*.33*(lane||.8));
    piece.visible=fall<2.25;
   }
  }
  if(lamp){
   lamp.t.flame.getWorldPosition(lampWorld);glow.position.copy(lampWorld);
   glow.intensity=dim*lamp.burn*Math.max(0,11.6-lampRange*.85);
  }else glow.intensity=0;
  backdrop.position.set(place.x,0,place.z);backdrop.rotation.y=place.angle;
  water.position.set(place.x,-5.2,place.z);
  sun.position.set(...local(-9,13,6));sun.target.position.set(...local(0,0,-3));
  bounce.position.set(...local(8,4,-10));
  const seen=new Set();
  for(const o of isIntro||showroom?[]:run.items){
   const dz=(o.z-run.meters)*WORLD;
   if(o.collected||dz>FAR*WORLD||dz<-5)continue;
   seen.add(o);let m=items.get(o);
   if(!m){m=pool.get(o.type)?.pop()??makeItem(scene,o.type);m.visible=true;items.set(o,m);}
   const pose=routePose((o.z+START_OFFSET)*WORLD,{rounded:false});
   m.position.set(...local(o.lane*LANE,o.type==='coin'?.85+Math.sin(clock*5+o.z)*.10:0,0,pose));
   m.rotation.y=pose.angle+(o.type==='coin'?clock*4.5+o.z*.08:0);
   if(m.userData.spike)m.userData.spike.position.y=2.4-1.27*smooth(1-dz/8.5);
  }
  for(const [o,m] of items)if(!seen.has(o)){m.visible=false;const a=pool.get(o.type)??[];a.push(m);pool.set(o.type,a);items.delete(o);}
  const h=jumpHeight(run), movingPosition=runnerPosition(run), px=movingPosition.x, phase=travelDist*.407;
  const pace=T.MathUtils.clamp((run.speed-25)/53,0,1), movingGhost=ghost&&Math.abs(ghost.meters-run.meters)<57;
  function animate(actor,at,px,y,slide,phase,pace,bank,stumble,moving,style={}){
   const h=y/1.38,m=actor.motion;
   const {land=0,windup=0,look=0,corner=0,gesture=0}=style;
  const sway=moving?Math.sin(phase)*.029:0;
  const pelvis=slide?-.285:moving?-.175+.037*Math.abs(Math.sin(phase))-.147*land-.083*windup:-.053+.010*Math.sin(clock*2.2);
  actor.root.position.set(...local(px+sway,y,0,at));
  actor.root.rotation.y=at.angle;
  actor.root.rotation.z=bank*.17+sway*.72+stumble*Math.sin(clock*22)*.20-corner*.30;
  actor.body.position.y=pelvis;actor.body.scale.y=slide?.61:1;
  actor.body.rotation.x=slide?-.66:moving?(-.16-pace*.07)*m.lean+Math.cos(phase*2)*.036-stumble*.23-.29*land-.19*windup:0;
  actor.body.rotation.y=moving?Math.sin(phase)*.11*m.counter-bank*.11+look*.18:gesture*.09;
  actor.body.rotation.z=moving?Math.sin(phase)*.042:0;
  actor.body.updateMatrix();
  actor.head.rotation.x=-actor.body.rotation.x*.72-gesture*.22;
  actor.head.rotation.y=-actor.body.rotation.y*.58+look*1.13+gesture*.36;
  actor.scarf.rotation.x=-.14+Math.sin(clock*15)*.27;actor.scarf.rotation.y=Math.sin(clock*12)*.34+bank*.29;
  if(actor.lantern)actor.lantern.rotation.x=moving?Math.sin(phase+1.1)*.48:Math.sin(clock*2.3)*.16;
  for(const {leg,knee,foot,side} of actor.legs){
   leg.position.copy(actor.socket.set(side*.136,1.006,0).applyMatrix4(actor.body.matrix));
   const stride=humanStride(phase,side,pace);
   let forward=moving?stride.foot.forward+.085:side*.043;
   let lift=moving?stride.foot.lift:0,toe=moving?stride.toe:0;
   if(slide){forward=side===1?.47:.21;lift=side===1?.003:.035;toe=-.12;}
   else if(h>.04){forward=side===1?.36:-.16;lift=side===1?.31:.24;toe=.25;}
   else if(land>.05){forward=forward*(1-land)+side*.079*land;lift*=1-land;toe*=1-land;}
   const joint=solveLeg(forward+leg.position.z,leg.position.y-(.091+lift));
   leg.rotation.x=joint.hip;knee.rotation.x=joint.knee;foot.rotation.x=toe-joint.hip-joint.knee;
  }
  for(const {a,el,side} of actor.arms){
   const stride=humanStride(phase,side,pace);
   a.rotation.z=side*(slide?.37:m.width*.65+pace*.024+land*.15)+bank*.08;
   a.rotation.x=h>.06?-.28+side*.44:slide?.44:moving?stride.arm*m.drive:-.07;
   el.rotation.x=slide?-.39:h>.06?-1.05:moving?stride.elbow:-.52;
   if(gesture&&side===(actor.id==='scout'?-1:1)){
    a.rotation.x-=gesture*(actor.id==='hunter'?.81:1.17);
    a.rotation.z+=gesture*side*(actor.id==='hunter'?.10:.33);
    el.rotation.x-=gesture*(actor.id==='escapee'?1.14:.71);
   }
  }
  }
  const actor=actors[runner]??actors.scout;
  for(const a of Object.values(actors))a.root.visible=a===actor;
  const landingT=run.landAt<0?99:run.time-run.landAt;
  const lean=run.lastTurn*smooth(1-(run.time-run.turnAt)/.58);
  const flourish=isIntro&&introTime<1.28?Math.sin(Math.PI*introTime/1.28):0;
  const preparing=run.bridgeQueued===beat.i&&traveled<beat.gapStart?smooth(1-(beat.gapStart-traveled)/4):0;
  const glance=isIntro?flourish*.7:mode==='running'?shoulderCheck(run.time,run.gap):0;
  animate(actor,place,showroom?0:px,showroom?0:movingPosition.y,!showroom&&run.slide>.035,phase,pace,showroom?0:(run.visualLane-run.lane),showroom?0:run.stumble/.59,moving&&!showroom,
    showroom?{gesture:(Math.sin(clock*1.45)*.5+.5)*.65}:{land:landingPose(landingT),look:glance,corner:lean,windup:Math.max(groundedTakeoff(run.jump),preparing),gesture:flourish});
  if(showroom)actor.root.rotation.y=Math.sin(clock*.85)*.36;
  const spread=Math.min(1,h),showContact=!isIntro&&section!=='bridge';
  contact.visible=showContact;contactCore.visible=showContact;
  const shadowY=run.shortcut>=0?branchLift(traveled,beat):0;
  contact.position.set(...local(showroom?0:px,.033+shadowY,showroom?0:.047));
  contactCore.position.set(...local(showroom?0:px,.041+shadowY,showroom?0:.075));
  contact.scale.set(.43+spread*.061,.51+spread*.07,1);
  contactCore.scale.set(.235+.039*spread,.28+.047*spread,1);
  contact.material.opacity=.112-.060*spread;contactCore.material.opacity=.24-.16*spread;
  beastShadow.visible=false;
  for(let i=0;i<dust.length;i++){
   const p=dust[i],alpha=(1-landingT/.42)*.75;
   p.visible=!showroom&&mode==='running'&&landingT>=0&&landingT<.42;
   if(!p.visible)continue;
   const point=routePose(worldAt(run.landMeters)),side=i%2?-1:1;
   p.position.set(...local(run.landLane*LANE+side*(.20+landingT*(1+hash(i)*2)),.043+landingT*(.32+hash(i+4)*.95),landingT*(.4+hash(i+9)*.80),point));
   p.scale.setScalar((.044+hash(i)*.041)*(1+landingT*1.9));p.material.opacity=alpha;
  }
  echo.root.visible=!showroom&&Boolean(movingGhost)&&mode==='running';
  if(echo.root.visible){
   const at=routePose(worldAt(ghost.meters));
   animate(echo,at,ghost.x+.34,ghost.y,ghost.slide,(ghost.meters+START_OFFSET)*.407,pace,0,0,true);
  }
  beast.root.visible=!showroom&&(isIntro||mode!=='menu');
  if(isIntro){
   animateGuardian(beast,introTime);
   const {x,y,z}=beast.root.position;
   beast.root.position.set(...local(x,y,z));beast.root.rotation.y=place.angle;
   beast.root.scale.setScalar(1);
  }else if(!showroom&&mode!=='menu'){
   const gap=run.ended&&run.reason.startsWith('The guardian')?1.22:run.gapVisual;
   const follower=routePose(traveled-gap,{stopAt:run.turnQueued?-1:run.corner});
   const lateral=-1.35+px*.28+Math.sin(run.time*3.1)*.29;
   const fd=traveled-gap, fb=beatAt(fd);
   const lift=fd>=fb.gapStart-1&&fd<=fb.gapEnd+2?Math.sin(Math.PI*(fd-fb.gapStart+1)/(fb.gapEnd-fb.gapStart+3))*1.28:0;
   animateGuardian(beast,run.time,travelDist-gap/WORLD,Math.min(1,lift));
   beast.root.position.set(...local(lateral,.02+lift,0,follower));
   if(sectionAt(fd)!=='bridge'){
    beastShadow.visible=true;beastShadow.position.set(...local(lateral,.039,.06,follower));
    beastShadow.material.opacity=.23;
   }
   beast.root.rotation.y=follower.angle;
   beast.root.scale.setScalar(.83);
  }
  const nx=W/H<.70?8.6:7.22;
  const wiggle=moving?Math.sin(phase*2)*.048:0;
  const fov=showroom?48:isIntro?chaseCamera(introTime,nx).fov:60+smooth(run.time/25)*8;
  if(Math.abs(fov-camera.fov)>.06){camera.fov=fov;camera.updateProjectionMatrix();}
  camera.up.set(0,1,0);
  if(showroom){
    const narrow=W<=740;
    const x=narrow?.04:W/H*1.00;
    camera.position.set(x+.28,narrow?1.52:1.86,narrow?-4.3:-3.75);
    camera.lookAt(x,narrow?.26:1.09,0);
  }else if(isIntro){
    const cam=chaseCamera(introTime,nx);
    camera.position.set(...local(cam.x,cam.y,cam.z));camera.lookAt(...local(0,cam.aimY,cam.aimZ));
  }else{
    const kick=run.time<.28?.13*(1-run.time/.28):0;
    if(mode==='running'){
     const prev=run.corner?run.meters-cornerMeters(run.corner-1):99;
     const next=cornerMeters(run.corner)-run.meters;
     const roll=run.turnQueued?bankAngle(getCorner(run.corner).turn,next,reduceMotion):bankAngle(run.lastTurn,prev,reduceMotion);
     camera.up.set(Math.cos(place.angle)*roll,1,-Math.sin(place.angle)*roll);
    }
    camera.position.set(...local(px*.47+.27+Math.sin(clock*90)*shake*.16,3.30+wiggle+h*.36-dive*.80,nx+kick));
    camera.lookAt(...local(px*.34,1.33+h*.06-dive*.36,-15.0));
  }
  renderer.render(scene,camera);
 }
 return {draw,setQuality};
}
