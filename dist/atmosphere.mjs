const wrap=(x)=>((x%1)+1)%1;
// Steady water and torch effects. All values are bounded and do not drive gameplay.
export function waterRill(time,index){
 const fall=wrap(time*(.69+index%3*.12)+index*.381966);
 const fade=Math.min(1,fall*7,(1-fall)*6);
 return {fall,fade,width:.039+index%3*.018,length:.28+fade*(.36+index%4*.10)};
}
export function flameMotion(time,phase=0){
 const t=time*9.1+phase;
 const burn=.88+.12*Math.sin(t)+.071*Math.sin(t*1.91+.9);
 return {burn,lean:.17*Math.sin(t*.72)+.09*Math.cos(t*1.17)};
}
export function depthFog(depth,cave=false){
 const z=Math.max(0,depth-(cave?5:11));
 return Math.min(.94,1-Math.exp(-Math.pow(z*(cave?.038:.021),1.13)));
}
export function bankAngle(turn,distance,reduced=false){
 if(reduced||!turn||!Number.isFinite(distance))return 0;
 const x=Math.max(0,1-Math.abs(distance)/11);
 return turn*x*x*.046;
}
