import { TAU, clamp, add, scale, point, randomSource } from './navigation.js';
import { aircraftPoint } from './renderer.js';
import { ctx, circle, aura, line, poly, arc, vignette, parcel, cream, yellow } from './graphics.js';

function lamp(x,y,r,col) {
  if(x< -35||y< -35||x>1315||y>755)return;
  aura(x,y,r*3.4,col+'a6');
  aura(x,y,r*1.6,col+'dd');
  circle(x,y,r*.42,'#ffffe3');
}

function lights(points,cam,t){
  for(const {p,light,size} of points) {
    const [x,y,d]=cam.project(p);
    if(d<6||d>1000) continue;
    const r=clamp(cam.f*size/d,1.8,34);
    if(light==='beacon'){
      const flash=0.65+Math.cos(t*0.97)**16*0.66;
      lamp(x,y,r*0.6*flash,'#ff9c1a');
      const grad=ctx.createLinearGradient(x-2*r,y,x+r*2,y);
      grad.addColorStop(0,'#ffd77800');grad.addColorStop(.5,'#ffef98bb');grad.addColorStop(1,'#ffb73500');
      line(x-r*2,y,x+r*2,y,grad,2);
    }
  }
}

function slipstream(run,cam,t){
  const p=run.p;
  const airspeed=clamp((p.speed-36)/30);
  for(const side of [-1,1]){
    const [x,y]=cam.project(aircraftPoint(p,[side*7.39,.43,.15]));
    const trail=[];
    for(let i=0;i<13;i++) {
      const k=i/12;
      const [u,v]=cam.project(aircraftPoint(p,[side*(7.39+0.28*k),.44+.11*Math.sin(k*5+t*8),-9*k]));
      trail.push([u,v]);
    }
    const [u,v]=trail.at(-1);
    const ink=ctx.createLinearGradient(x,y,u,v);
    ink.addColorStop(0,'#fffee8c0');ink.addColorStop(1,'#fffffb00');
    ctx.globalAlpha=airspeed*0.68;
    poly(trail,null,ink,2.4,false);
    ctx.globalAlpha=1;
    lamp(x,y,6.6,side===-1?'#ff2700':'#19ffd6');
  }
  const rnd=randomSource(148);
  ctx.globalAlpha=airspeed*.49;
  for(let i=0;i<47;i++){
    const a=rnd()*TAU, k=(rnd()+t*0.63)%1;
    const u=Math.cos(a),v=Math.sin(a);
    const r=(0.43+k*0.73);
    line(640+720*r*u,304+427*r*v,640+720*(r+.008+k*.03)*u,304+427*(r+.008+k*.03)*v,'#ffffe8ae',1.35);
  }
  ctx.globalAlpha=1;
}

function sparks(run,cam,t){
  const g=run.target;
  if(g.kind==='gate'){
    const [x,y,d]=cam.project(point(g));
    const R=g.r*cam.f/d;
    if(R>48 && R<870) {
      const rand=randomSource(347);
      for(let i=0;i<45;i++) {
        const a=rand()*TAU+t*0.23, b=(rand()+t*0.38)%1;
        const r=R*(1.06+0.42*b);
        const u=x+r*Math.cos(a),v=y+r*Math.sin(a);
        const k=rand()**2*4+0.6;
        ctx.globalAlpha=Math.sin(b*Math.PI);
        line(u-k,v,u+k,v,yellow,1.5);line(u,v-k,u,v+k,cream,1.7);
      }
      ctx.globalAlpha=1;
    }
  }
  const latest=run.events.at(-1);
  if(!latest || !latest.delta)return;
  const age=run.time-latest.time;
  if(age>1.3)return;
  const random=randomSource(run.index*189);
  ctx.globalAlpha=1-age/1.3;
  for(let i=0;i<65;i++){
    const a=random()*TAU,r=(1+age*2)*(random()+0.3);
    const u=640+Math.cos(a)*r*370,v=330+Math.sin(a)*r*245;
    line(u,v,u+Math.cos(a)*17,v+Math.sin(a)*17,i%2?yellow:cream,2+random()*3);
  }
  ctx.globalAlpha=1;
}
export function drawAtmosphere(cam,points,p,time,run) {
  ctx.save();ctx.globalCompositeOperation='lighter';
  lights(points,cam,time);
  if(run)slipstream(run,cam,time);
  else{
    const [x,y,d]=cam.project(aircraftPoint(p,[0,0,4.09]));
    const r=cam.f*1.95/d;
    ctx.save();ctx.translate(x,y);ctx.rotate(-0.18);ctx.scale(.74,1);
    circle(0,0,r,'#ffe4af0c','#ffffec52',1.6);
    for(let i=0;i<3;i++){
      const a=i*TAU/3+time*18;
      arc(0,0,r*.91,a,a+1.16,'#ffe1985a',5.5);
      arc(0,0,r*.99,a-.61,a+.1,'#ffd48072',2);
    }
    ctx.restore();
  }
  ctx.globalCompositeOperation='source-over';
  if(run){
    sparks(run,cam,time);
    for(const b of run.parcels){
      const u=run.time-b.started;
      const [x,y,d]=cam.project(add(b.launch,[u*b.vx,u*b.climb-4.905*u*u,u*b.vz]));
      if(d>0)parcel(x,y,clamp(1500/d,7,25),yellow);
    }
  }
  vignette();
  ctx.restore();
}
