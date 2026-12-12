export const INTRO=2.85;
const TAU=2*Math.PI;
export function clamp(x,a=0,b=1){return Math.min(b,Math.max(a,x));}
export function smooth(x){x=clamp(x);return x*x*(3-2*x);}
const mix=(a,b,t)=>a+(b-a)*t;

// Max offset is carried into gameplay, so the temple never jumps at the cut.
export function introDistance(t){
 t=clamp(t,0,INTRO);
 return 12*t+6.5*t*t;
}
export function chaseCamera(time,followZoom=6.4){
 const t=clamp(time,0,INTRO);
 const orbit=smooth((t-.34)/2.14), settle=smooth((t-1.88)/.97);
 const angle=mix(2.95,0,orbit), radius=mix(4.6,followZoom,smooth(t/2.6));
 const x=Math.sin(angle)*radius;
 const z=Math.cos(angle)*radius;
 return {
  x,y:mix(1.82,3.30,settle)+Math.sin(t*20)*.045*(1-settle),z,
  aimY:mix(1.38,1.33,settle),aimZ:mix(2.0,-15.0,settle),
  fov:mix(62,60,settle)
 };
}
// Planar two-bone IK with a knee that bends forward and a free ankle target.
export function solveLeg(forward,down,thigh=.423,shin=.449){
 const len=Math.hypot(forward,down);
 const reach=clamp(len,Math.abs(thigh-shin)+.001,thigh+shin-.001);
 const bend=Math.acos(clamp((thigh*thigh+reach*reach-shin*shin)/(2*thigh*reach),-1,1));
 const joint=Math.acos(clamp((thigh*thigh+shin*shin-reach*reach)/(2*thigh*shin),-1,1));
 return {hip:Math.atan2(forward,down)+bend,knee:joint-Math.PI};
}
export function gait(phase,side,pace){
 const p=((phase+(side===1?Math.PI:0))/TAU%1+1)%1, stance=p<.54;
 const u=stance?p/.54:(p-.54)/.46;
 const reach=mix(.29,.455,clamp(pace));
 const stride=stance?mix(reach,-reach,u):mix(-reach,reach,smooth(u));
 return {forward:stride,lift:stance?0:Math.pow(Math.sin(Math.PI*u),1.05)*mix(.25,.34,clamp(pace)),stance,p};
}
