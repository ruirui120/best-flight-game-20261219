import { randomSource, mix, TAU } from './navigation.js';

// Paint a seamless skydome. The cloud banks are assembled at load from
// clusters of scalloped, rim-lit lobes. Longitude is one complete turn.
export function paintSkyDome(route,seed) {
  const sky=document.createElement('canvas');
  const W=sky.width=6144,H=sky.height=1024, ctx=sky.getContext('2d');
  const rand=randomSource(seed*831+42), night=route.id===2;
  const sun=Math.atan(route.sun[0])*W/TAU;
  const horizon=931;
  if(night) {
    for(let i=0;i<2900;i++){
      ctx.fillStyle='rgba(255,254,219,'+rand()*0.8+')';
      ctx.beginPath(); ctx.arc(rand()*W,rand()*800,rand()**3*1.5,0,TAU); ctx.fill();
    }
  }
  function lobe(x,y,r,k) {
    const grd=ctx.createLinearGradient(x,y-r,x,y+r*0.54);
    grd.addColorStop(0,night?'#ffbb82':'#fff5d2');
    grd.addColorStop(0.21,night?'#f88783':'#ffe0ae');
    grd.addColorStop(0.51,night?'#c46089':'#ffc198');
    grd.addColorStop(1,night?'#684483':'#bb95a0');
    ctx.fillStyle=grd;
    ctx.beginPath();
    ctx.ellipse(x,y,r*k,r,0,Math.PI,TAU);
    ctx.quadraticCurveTo(x,y+0.52*r,x-r*k,y);
    ctx.fill();
  }
  function cloud(x,y,w,h,alpha) {
    ctx.save();
    ctx.globalAlpha=alpha;
    ctx.translate(x,y);
    ctx.scale(w/225,h/70);
    for(let j=0;j<7;j++) {
      const a=rand()*220-110, k=1-Math.abs(a)*0.0062;
      lobe(a,4-14*rand(),k*(27+rand()*44),1.72);
    }
    for(let j=0;j<28;j++){
      const a=rand()*264-132;
      lobe(a,5+rand()*5,(1-Math.abs(a)*0.0049)*(8+rand()*27),1.48+rand()*0.7);
    }
    for(let j=0;j<14;j++){
      const a=rand()*300-150;
      ctx.fillStyle=j%3===0?(night?'#ff9988':'#ffdeab'):(night?'#8b517c':'#f5afa0');
      ctx.beginPath();ctx.ellipse(a,rand()*19+5,15+rand()*51,rand()*3+0.6,-0.02,0,TAU);ctx.fill();
    }
    ctx.restore();
  }
  for(let i=0;i<100;i++){
    const x=rand()*W, y=horizon-80-rand()**2*540;
    ctx.fillStyle=night?'#ffa68338':'#fffce34a';
    ctx.beginPath();ctx.ellipse(x,y,28+rand()*133,rand()*4+0.4,-0.04,0,TAU);ctx.fill();
  }
  for(let i=0;i<59;i++){
    const x=(i+rand())*W/59;
    cloud(x,horizon-25-rand()*55,110+rand()*197,16+rand()*58,0.77);
  }
  for(let i=0;i<29;i++){
    const x=(i+rand())*W/29;
    if(Math.abs(x-sun-W/2)<190 || Math.abs(x-W/2)<680) continue;
    cloud(x,horizon-130-rand()*270,122+rand()*265,16+rand()**2*95,0.81);
  }
  cloud(W/2-582,horizon-157,361,95,0.95);
  cloud(W/2-248,horizon-112,215,46,0.94);
  cloud(W/2+91,horizon-184,224,34,0.81);
  cloud(W/2+627,horizon-143,230,85,0.94);
  // Jagged distant ridges with separate, angular snowfields.
  for(let j=0;j<3;j++) {
    const col=night?['#bc7994','#875b8e','#534c83']:['#c7bac2','#9dabc1','#729ab2'];
    let x=-50;
    while(x<W+90){
      const w=rand()*145+51, h=(42+rand()**2*128)*(1-0.24*j);
      const ridge=[];
      for(let k=0;k<17;k++){
        const t=k/8-1;
        ridge.push([x+w*t,horizon-h*(1-Math.abs(t))+rand()*22+7]);
      }
      const poly=(c,pts)=>{
        ctx.fillStyle=c;ctx.beginPath();
        pts.forEach(([u,v])=>ctx.lineTo(u,v));ctx.fill();
      };
      poly(col[j],[...ridge,[x+w,H],[x-w,H]]);
      if(j!==2) {
        poly(night?'#ffd0ae77':'#ffe4cb9c',[ridge[8],...ridge.slice(9,13),[x+w*0.38,horizon-h*0.27],[x+w*0.16,horizon-h*0.59],[x+w*0.12,horizon-h*0.48]]);
        if(h>105 && route.id!==1)
          poly(night?'#ffc9b5':'#fff1e5',[...ridge.slice(6,11),[x+13,horizon-0.69*h],[x+5,horizon-0.76*h],[x-10,horizon-0.67*h]]);
      }
      x+=w*0.53;
    }
  }
  return sky;
}

export function waveTexture(seed) {
  const texels=new Uint8Array(256*256);
  const rand=randomSource(seed);
  for(let i=0;i<texels.length;i++) texels[i]=Math.floor(rand()*256);
  return texels;
}
