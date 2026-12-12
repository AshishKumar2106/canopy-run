export const QUALITY_KEY='canopyrun-graphics';
export const QUALITY_VALUES=['auto','smooth','hd'];
export function normalizeQuality(mode){return QUALITY_VALUES.includes(mode)?mode:'auto';}
export function renderRatio(w,h,{mode='auto',device=1,compact=false,software=false,lowered=false}={}){
 if(!Number.isFinite(w)||!Number.isFinite(h)||w<1||h<1)return 1;
 mode=normalizeQuality(mode);
 const short=Math.min(w,h),long=Math.max(w,h);
 const target=(s,l)=>Math.min(s/short,l/long);
 if(mode==='hd')return target(1080,1920);
 if(mode==='smooth')return Math.min(target(720,1280),compact?.74:.90);
 const native=Math.max(.45,Number.isFinite(device)?device:1);
 return Math.min(target(1080,1920),native,lowered?(compact?.69:.92):compact?(software?.84:1):(software?1:1.35));
}
export function bindQuality(onChange){
 const select=document.getElementById('quality-select');
 let mode='auto';
 try{mode=normalizeQuality(localStorage.getItem(QUALITY_KEY));}catch{}
 select.value=mode;
 select.addEventListener('change',()=>{
  mode=normalizeQuality(select.value);
  try{localStorage.setItem(QUALITY_KEY,mode);}catch{}
  onChange(mode);
 });
 onChange(mode);
 return ()=>mode;
}
export function showRenderSize(canvas,mode){
 const info=document.getElementById('quality-size'),label=canvas.dataset.renderer;
 const size=canvas.width+' × '+canvas.height;
 info.textContent=mode==='hd'&&label!=='webgl'?size+' · May run slower':size;
 canvas.dataset.quality=mode;
}
