import {INTRO,introDistance,smooth} from './chase.mjs';
export const WORLD=.39, BLOCK=13, START_OFFSET=introDistance(INTRO);
const legs=[];
function add(){
 const i=legs.length, prior=legs.at(-1);
 const start=prior?.end??0, angle=prior?prior.angle-prior.turn*Math.PI/2:0;
 const x=prior?.endX??0,z=prior?.endZ??0;
 const end=start+BLOCK*[7,6,8,6,8,7,7][i%7],turn=i%2?1:-1;
 const s=Math.round(Math.sin(angle)),c=Math.round(Math.cos(angle));
 legs.push({i,start,end,angle,turn,x,z,endX:x-(end-start)*s,endZ:z-(end-start)*c});
}
export function getCorner(i){
 while(i>=legs.length)add();
 return legs[i];
}
export const cornerMeters=i=>getCorner(i).end/WORLD-START_OFFSET;
function legAt(d){
 if(!legs.length)add();
 while(d>legs.at(-1).end)add();
 let lo=0,hi=legs.length-1;
 while(lo<hi){
  const m=(lo+hi)>>1;
  if(d<=legs[m].end)hi=m;else lo=m+1;
 }
 return legs[lo];
}
export function routePose(d,{rounded=true,stopAt=-1}={}){
 const leg=stopAt>=0&&d>=getCorner(stopAt).end?getCorner(stopAt):legAt(d);
 const raw={x:leg.x-(d-leg.start)*Math.sin(leg.angle),z:leg.z-(d-leg.start)*Math.cos(leg.angle),angle:leg.angle};
 if(!rounded)return raw;
 const radius=2.55;
 const corner=d>leg.end-radius?leg:leg.i>0&&d<leg.start+radius?getCorner(leg.i-1):null;
 if(!corner||corner.i===stopAt||Math.abs(d-corner.end)>radius)return raw;
 const t=(d-corner.end+radius)/(2*radius),u=1-t;
 const b=corner.angle,a=b-corner.turn*Math.PI/2;
 return {
  x:corner.endX+radius*(u*u*Math.sin(b)-t*t*Math.sin(a)),
  z:corner.endZ+radius*(u*u*Math.cos(b)-t*t*Math.cos(a)),
  angle:b+(a-b)*smooth(t)
 };
}
export function chunkPose(n){
 const distance=n*BLOCK,leg=legAt(distance);
 return {...routePose(distance,{rounded:false}),turn:distance===leg.end?leg.turn:0};
}
export function nearCorner(meters,before=40,after=38){
 const d=(meters+START_OFFSET)*WORLD,leg=legAt(d);
 return (leg.end-d)/WORLD<=before||leg.i>0&&(d-leg.start)/WORLD<after;
}
