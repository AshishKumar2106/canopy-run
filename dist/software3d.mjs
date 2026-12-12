import {depthFog} from './atmosphere.mjs';
import * as T from './vendor/three.module.js';

// CPU projection of the same 3D meshes when WebGL is unavailable. The normal
// path uses WebGL; this renderer deliberately skips textures and shadows.
export function software3d(canvas){
 const ctx=canvas.getContext('2d',{alpha:false});
 if(!ctx)throw Error('Canvas is unavailable');
 const basis=new T.Matrix4(), inst=new T.Matrix4(), world=new T.Matrix4(), clip=new T.Matrix4();
 const geometryCache=new WeakMap(), white=new T.Color(0xffffff), tint=new T.Color(), color=new T.Color();
 const coarseSphere=new T.IcosahedronGeometry(1,1), planes=[];
 let width=1,height=1,scale=1,last=0,cave=false,gorge=false,fr=112,fg=132,fb=100;
 let pixelRatio=1;
 const lum=(i)=>Math.max(0,Math.min(255,i|0));
 function data(geo){
  if(geo.type==='SphereGeometry')geo=coarseSphere;
  let existing=geometryCache.get(geo);if(existing)return existing;
  const p=geo.getAttribute('position').array,index=geo.index?.array;
  const l=index?.length??p.length/3, slopes=[];
  for(let q=0;q<l;q+=3)slopes.push([3*(index?.[q]??q),3*(index?.[q+1]??q+1),3*(index?.[q+2]??q+2)]);
  existing={p,slopes,colors:geo.getAttribute('color')?.array};geometryCache.set(geo,existing);return existing;
 }
 function pieces(o,m,v){
  clip.multiplyMatrices(basis,m);
  const e=clip.elements, wm=m.elements, z=e[15];
  if(z<-2||z>71)return;
  const pad=5*Math.max(Math.hypot(wm[0],wm[1],wm[2]),Math.hypot(wm[4],wm[5],wm[6]),Math.hypot(wm[8],wm[9],wm[10]));
  if(Math.abs(e[12])>z+pad || Math.abs(e[13])>z+pad)return;
  const {p,slopes,colors}=data(o.geometry),points=[];
  for(let i=0;i<p.length;i+=3){
   const x=p[i],y=p[i+1],zz=p[i+2],w=e[3]*x+e[7]*y+e[11]*zz+e[15];
   const nx=e[0]*x+e[4]*y+e[8]*zz+e[12],ny=e[1]*x+e[5]*y+e[9]*zz+e[13];
   points.push([width*(.5+.5*nx/w),height*(.5-.5*ny/w),w]);
  }
  const fog=depthFog(z,cave);
  const base=v.getHex(T.SRGBColorSpace), rr=base>>16, gg=(base>>8)&255, bb=base&255;
  for(let i=0;i<slopes.length;i++){
   const a=slopes[i],u=points[a[0]/3],v=points[a[1]/3],q=points[a[2]/3];
   if(u[2]<.32||v[2]<.32||q[2]<.32)continue;
   const ux=v[0]-u[0],uy=v[1]-u[1],vx=q[0]-u[0],vy=q[1]-u[1];
   const area=ux*vy-uy*vx,twoSided=o.material.side===T.DoubleSide;
   if(twoSided?Math.abs(area)<.13:area>=-.13)continue;
   if(Math.min(u[0],v[0],q[0])>width||Math.max(u[0],v[0],q[0])<0||Math.min(u[1],v[1],q[1])>height||Math.max(u[1],v[1],q[1])<0)continue;
   const [j,k,l]=a;const ax=p[k]-p[j],ay=p[k+1]-p[j+1],az=p[k+2]-p[j+2],bx=p[l]-p[j],by=p[l+1]-p[j+1],bz=p[l+2]-p[j+2];
   const w0=wm[0]*ax+wm[4]*ay+wm[8]*az,w1=wm[1]*ax+wm[5]*ay+wm[9]*az,w2=wm[2]*ax+wm[6]*ay+wm[10]*az;
   const v0=wm[0]*bx+wm[4]*by+wm[8]*bz,v1=wm[1]*bx+wm[5]*by+wm[9]*bz,v2=wm[2]*bx+wm[6]*by+wm[10]*bz;
   const x=w1*v2-w2*v1,y=w2*v0-w0*v2,w=w0*v1-w1*v0;
   const light=(-.45*x+.78*y+.42*w)/(Math.hypot(x,y,w)||1);
   const shade=o.material.vertexColors&&colors?Math.sqrt(colors[j]):1;
   const intensity=(.63+.40*Math.max(0,twoSided?Math.abs(light):light))*shade;
   const fill='rgb('+lum(rr*intensity*(1-fog)+fr*fog)+','+lum(gg*intensity*(1-fog)+fg*fog)+','+lum(bb*intensity*(1-fog)+fb*fog)+')';
   planes.push({a:u,b:v,c:q,z:(u[2]+v[2]+q[2])/3,alpha:o.material.opacity??1,fill});
  }
 }
 function paint(scene,camera){
  const now=performance.now();if(now-last<29)return;last=now;
  cave=Boolean(scene.userData.cave);gorge=Boolean(scene.userData.gorge);
  [fr,fg,fb]=cave?[63,61,53]:gorge?[127,148,137]:[111,127,105];
  scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  basis.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  ctx.setTransform(scale,0,0,scale,0,0);
  const bg=ctx.createLinearGradient(0,0,0,height);bg.addColorStop(0,'#b9baa0');bg.addColorStop(.40,'#9da987');bg.addColorStop(.61,gorge?'#a6bba0':'#789579');bg.addColorStop(1,'#2c463d');
  ctx.fillStyle=scene.userData.cave?'#252b2d':bg;ctx.fillRect(0,0,width,height);planes.length=0;
  scene.traverseVisible(o=>{
   if(!o.isMesh||o.geometry.type==='PlaneGeometry')return;
   const m=o.material.color??white;
   if(o.isInstancedMesh){
    const oz=o.matrixWorld.elements;
    const be=basis.elements;
    const depth=be[3]*oz[12]+be[7]*oz[13]+be[11]*oz[14]+be[15];
    if(depth<-18||depth>97)return;
    for(let i=0;i<o.count;i++){
     o.getMatrixAt(i,inst);world.multiplyMatrices(o.matrixWorld,inst);
     if(o.instanceColor){o.getColorAt(i,tint);color.copy(tint).multiply(m);}else color.copy(m);
     pieces(o,world,color);
    }
   }else pieces(o,o.matrixWorld,m);
  });
  planes.sort((a,b)=>b.z-a.z);
  for(const o of planes){
   ctx.beginPath();ctx.moveTo(...o.a.slice(0,2));ctx.lineTo(...o.b.slice(0,2));ctx.lineTo(...o.c.slice(0,2));ctx.closePath();
   ctx.globalAlpha=o.alpha;ctx.fillStyle=o.fill;ctx.strokeStyle=o.fill;ctx.lineWidth=.52;if(o.alpha===1)ctx.stroke();ctx.fill();
  }
  ctx.globalAlpha=1;
 }
 return {
  getPixelRatio:()=>pixelRatio,setPixelRatio:(v)=>{pixelRatio=v;},setSize:(w,h)=>{width=w;height=h;scale=pixelRatio;canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);},
  render:paint
 };
}
