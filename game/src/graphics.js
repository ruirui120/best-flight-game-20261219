// Canvas drawing vocabulary shared by the flight instruments and the post office.
export const ctx=document.querySelector('#panel').getContext('2d');
export const cream='#fff6dc', yellow='#ffce47', cyan='#65fbe2', ink='#0a2130',
  dim='#a4c4cb', warning='#ff7754', glass='rgba(6,27,41,.87)';
export const mono='"DejaVu Sans Mono",Consolas,monospace';
export function text(str,x,y,size,color=cream,align='left',weight=700,font='Arial, sans-serif',spacing=0) {
  ctx.fillStyle=color;
  ctx.font=weight+' '+size+'px '+font;
  ctx.textAlign=align;
  ctx.textBaseline='middle';
  ctx.letterSpacing=spacing+'px';
  ctx.fillText(str,x,y);
}
export function label(str,x,y,size=12,color=dim,align='left',spacing=1.4) {
  text(str,x,y,size,color,align,800,'Arial, sans-serif',spacing);
}
export function digits(str,x,y,size=18,color=cream,align='center') {
  text(str,x,y,size,color,align,700,mono);
}
function paint(fill,stroke,width) {
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke();}
}
export function box(x,y,w,h,r,fill,stroke,width=1) {
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);paint(fill,stroke,width);
}
export function circle(x,y,r,fill,stroke,width=1) {
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);paint(fill,stroke,width);
}
export function arc(x,y,r,a,b,color,width=1) {
  ctx.beginPath();ctx.arc(x,y,r,a,b);paint(null,color,width);
}
export function poly(pts,fill,stroke,width=1,closed=true) {
  ctx.beginPath();
  for(const [x,y] of pts)ctx.lineTo(x,y);
  if(closed)ctx.closePath();
  paint(fill,stroke,width);
}
export function line(x,y,a,b,color,width=1) {
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);paint(null,color,width);
}
export function gradient(x,y,u,v,...colors) {
  const g=ctx.createLinearGradient(x,y,u,v);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
}
export function aura(x,y,r,tint) {
  const light=ctx.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,tint);light.addColorStop(1,tint.slice(0,7)+'00');
  ctx.fillStyle=light;ctx.fillRect(x-r,y-r,r*2,r*2);
}
export function vignette() {
  const vign=ctx.createRadialGradient(640,327,245,640,327,770);
  vign.addColorStop(0,'#0c1c3000');vign.addColorStop(0.74,'#11243a12');vign.addColorStop(1,'#07102181');
  ctx.fillStyle=vign;ctx.fillRect(0,0,1280,720);
}
export function shadow(active=true) {
  ctx.shadowColor=active?'#001523b5':'transparent';
  ctx.shadowBlur=active?5:0;
  ctx.shadowOffsetY=active?1.5:0;
}
export function parcel(x,y,s,color) {
  ctx.save();ctx.translate(x,y);ctx.scale(s/20,s/20);
  poly([[0,-10],[10,-5],[10,6],[0,11],[-10,6],[-10,-5]],color);
  poly([[-10,-5],[0,0],[10,-5]],null,ink,1.6,false);
  line(0,0,0,11,ink,1.6);line(-5,-7,5,-2,ink,1.6);
  ctx.restore();
}
export function postmark(x,y,k,col=yellow) {
  ctx.save();ctx.translate(x,y);ctx.scale(k,k);
  for(const s of [-1,1])for(let i=0;i<3;i++){
    const w=39-i*6;
    poly([[12*s,-8+i*6],[w*s,-8+i*6],[(w-5)*s,-4+i*6],[12*s,-4+i*6]],col);
  }
  circle(0,0,16,col);
  box(-10,-6,20,13,2,ink);
  poly([[-10,-6],[0,1],[10,-6]],null,col,1.6,false);
  ctx.restore();
}
export function clockTime(seconds){
  const two=n=>String(Math.floor(n)).padStart(2,'0');
  return two(seconds/60)+':'+two(seconds%60);
}
export function cardinal(value) {
  return ['N','NE','E','SE','S','SW','W','NW'][(Math.round(value/45)%8+8)%8];
}
export function pilotSymbol(x,y,s,c) {
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  poly([[0,-13],[2,-9],[2,-3],[12,2],[12,5],[2,3],[1.7,9],[5,11],[5,12],[-5,12],[-5,11],
    [-1.7,9],[-2,3],[-12,5],[-12,2],[-2,-3],[-2,-9]],c);
  ctx.restore();
}
