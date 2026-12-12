import * as T from './vendor/three.module.js';

// Shared scenery geometry. No new objects are created per frame.
export const artNoise=x=>{const a=Math.sin(x*91.731+12.43)*43758.545312;return a-Math.floor(a);};
export const DECK=[0x837f6d,0xa19a81,0x908b77,0xa8a087,0x7f806c,0xb2a58b];
export const CROWN=[0x294936,0x405f3b,0x3a5537,0x617048,0x395b43];
export const FERNS=[0x426944,0x657744,0x3d6651,0x557543];

function shape(base,move){
 const p=base.attributes.position;
 for(let i=0;i<p.count;i++)p.setXYZ(i,...move(p.getX(i),p.getY(i),p.getZ(i)));
 p.needsUpdate=true;base.computeVertexNormals();base.computeBoundingSphere();return base;
}
export function strata(){
 return shape(new T.DodecahedronGeometry(1,0),(x,y,z)=>{
  const scale=.91+.12*artNoise(x*7+y*11+z*13);
  return [x*scale+y*.18,y*(1+.08*Math.sin(z*8+x*4))+x*.13,z*scale+x*.11];
 });
}
export function crown(){
 return shape(new T.IcosahedronGeometry(1,0),(x,y,z)=>[
  x*(.92+.19*Math.sin(z*4+y*2)),y*.83+.12*Math.sin(x*4+z*3),z*(.92+.19*Math.sin(x*4-y*2))
 ]);
}
export function fern(){
 const vertices=[],colors=[];
 const tri=(a,b,c,k)=>{vertices.push(...a,...b,...c);colors.push(k,k,k,k,k,k,k,k,k);};
 for(let f=0;f<5;f++){
  const a=f*2.39996,h=.68+artNoise(f+812)*.48,r=.60+artNoise(f+244)*.40;
  const p=(t,w=0,lift=0)=>[Math.cos(a)*t*r-Math.sin(a)*w,Math.sin(t*1.83)*h+lift,Math.sin(a)*t*r+Math.cos(a)*w];
  for(let j=0;j<5;j++){
   const t=.18+j*.147,span=Math.sin(t*Math.PI)*.26;
   for(const s of [-1,1]){
    const a=p(t),b=p(t+.075,s*span*.50,.038),c=p(t+.17,s*span),d=p(t+.11);
    tri(a,c,b,s===1?.88:.66);tri(a,d,c,s===1?.70:.84);
   }
  }
  tri(p(.68,-.06),p(.73,.074),p(1.13),.80);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
}
