import { TAU, DEG, angle, clamp, heading, point, add, scale } from './navigation.js';
import { KNOTS, STALL } from './flight.js';
import { predictRelease } from './dispatch.js';
import { instrumentPanel } from './instruments.js';
import { ctx, text, label, digits, box, line, poly, circle, arc, shadow, gradient, postmark,
  parcel, pilotSymbol, cardinal, clockTime, ink, cream, cyan, dim, yellow, warning, glass } from './graphics.js';

function dispatchCard(run) {
  const {route,gates,drops,index}=run;
  ctx.save();ctx.lineJoin='round';
  poly([[22,23],[304,23],[317,36],[317,98],[22,98]],glass,'#e3f8ea6e');
  postmark(65,47,0.86);
  label(route.name.toUpperCase(),108,47,19.5,cream,'left',0.9);
  line(35,66,302,66,'#b7d1cf44');
  circle(47,81,7,null,yellow,2.7);
  label('GATES',62,82,11.5,dim);
  digits(gates+'/'+route.gates,140,81,16,cream);
  parcel(195,81,15,cyan);
  label('MAIL',210,82,11.5,dim);
  digits(drops+'/'+route.parcels,279,81,16,cream);
  const w=295/route.goals.length;
  route.goals.forEach((target,i)=>{
    const color=i===index?yellow:i<index?run.outcomes[i]?cyan:warning:'#d2e3e166';
    box(22+i*w,101,w-2.2,4,1,color);
  });
  ctx.restore();
}
function clockAndScore(run) {
  ctx.save();ctx.lineJoin='round';
  poly([[1016,23],[1258,23],[1258,95],[1003,95],[1003,36]],glass,'#e3f8ea6e');
  label('SCORE',1022,42,12,yellow);
  digits(String(run.score).padStart(5,'0'),1020,69,27,cream,'left');
  line(1116,38,1116,80,'#90aaaa66');
  label('TIME',1130,42,12,cyan);
  digits(clockTime(run.time),1128,69,21,cream,'left');
  box(1207,34,40,50,7,'#4662718f','#bfcbb847');
  for(const x of [1219,1230]) box(x,50,5,18,1,cream);
  ctx.restore();
}
function compassRibbon(p,goal) {
  const degrees=p.yaw/DEG;
  const fade=gradient(436,0,844,0,'#071d2b00','#071d2b9e','#071d2baf','#071d2b9e','#071d2b00');
  box(435,18,410,52,6,fade);
  shadow();
  for(let i=Math.floor(degrees/5)-7;i<=Math.floor(degrees/5)+8;i++){
    const x=640+(i*5-degrees)*5.1;
    if(Math.abs(x-640)>191) continue;
    const major=i%3===0;
    ctx.globalAlpha=clamp((192-Math.abs(x-640))/34);
    line(x,58,x,major?47:52,cream,major?2:1);
    if(major && Math.abs(x-640)>62){
      const str=i%9===0?cardinal(i*5):heading(i*5*DEG);
      text(str,x,35,15,i%9===0?yellow:cream,'center');
    }
  }
  ctx.globalAlpha=1;
  shadow(false);
  poly([[597,15],[683,15],[683,56],[640,66],[597,56]],ink,'#f1d396',1.4);
  digits(heading(p.yaw)+'°',641,38,24,cream);
  const dx=angle(Math.atan2(goal.x-p.x,goal.z-p.z)-p.yaw);
  const marker=640+clamp(dx/DEG*5.1,-187,187);
  poly([[marker,62],[marker+6,70],[marker,78],[marker-6,70]],yellow,ink,1.2);
}

function flightTape(left,n) {
  const sign=left?1:-1, x=left?23:1257, y=350;
  const units=left?'KT':'M';
  const inked=gradient(0,y-123,0,y+123,'#101d2a00','#0a1e2e73','#0a1d2d73','#101d2a00');
  box(x-(left?23:35),y-119,58,238,2,inked);
  shadow();
  for(let i=Math.floor(n/5)-7;i<=Math.floor(n/5)+7;i++){
    const t=y+(n-i*5)*3.52;
    if(i<0||Math.abs(t-y)<36||Math.abs(t-y)>118)continue;
    ctx.globalAlpha=clamp((120-Math.abs(t-y))/35);
    line(x-12*sign,t,x+sign*(i%2?1:9),t,cream,1.6);
    if(i%2===0)text(i*5,x+sign*17,t,12,cream,left?'left':'right');
  }
  ctx.globalAlpha=1;
  shadow(false);
  ctx.save();ctx.translate(x,y);ctx.scale(sign,1);ctx.lineJoin='round';
  poly([[-9,-33],[89,-33],[89,-9],[99,0],[89,9],[89,33],[-9,33]],glass,'#e6f6dbbb',1.5);
  line(-8,-31,-8,31,left?cyan:yellow,4);
  ctx.restore();
  label(left?'SPEED':'ALT',x+sign*39,y-16,13,left?cyan:yellow,'center',2.1);
  digits(String(Math.max(0,Math.round(n))),x+sign*39-8,y+10,29,cream);
  text(units,x+sign*39+29,y+16,12,dim,'center');
}

function radar(run) {
  const {route,p,terrain,index}=run, radius=77, scale=0.119;
  ctx.save();ctx.translate(109,609);
  circle(0,0,radius+6,glass,'#d5e3ce96',1.5);
  circle(0,0,radius,'#0b3848','#47626d',1.6);
  ctx.save();ctx.clip();ctx.rotate(-p.yaw);
  // Cartography sampled from the actual collision mesh.
  const cache=terrain.map;
  if(cache){
    const {x0,z0,cell}=terrain;
    ctx.save();ctx.scale(1,-1);
    ctx.drawImage(cache,(x0-p.x)*scale,(z0-p.z)*scale,cache.width*cell*scale,cache.height*cell*scale);
    ctx.restore();
  }
  circle(0,0,43,null,'#b5e5df44');
  line(-80,0,80,0,'#8ee0c72f');line(0,-80,0,80,'#8ee0c72f');
  const pos=g=>[(g.x-p.x)*scale,(p.z-g.z)*scale];
  const next=route.goals.slice(index,index+5);
  ctx.setLineDash([4,4]);poly([[0,0],...next.map(pos)],null,cream,1.6,false);ctx.setLineDash([]);
  for(const [i,g] of next.entries()) {
    const [x,y]=pos(g), col=i?cyan:yellow;
    if(g.kind==='strip'){
      box(x-5,y-22,10,34,1,ink,cream,1.5);
      for(let n=-2;n<2;n++)line(x,y-4+7*n,x,y-1+7*n,cream);
    } else if(g.kind==='pad')parcel(x,y,13,col);
    else circle(x,y,5.5,ink,col,2.7);
  }
  ctx.restore();
  const a=angle(Math.atan2(run.target.x-p.x,run.target.z-p.z)-p.yaw);
  ctx.rotate(a);
  poly([[0,-76],[6,-65],[0,-67],[-6,-65]],yellow,ink,1);ctx.rotate(-a);
  for(let i=0;i<36;i++){
    ctx.rotate(TAU/36);
    line(0,-77,0,i%3?-74:-71,'#dce8d5a9',1);
  }
  shadow();pilotSymbol(0,0,0.84,cream);shadow(false);
  ctx.restore();
  const wind=Math.round(Math.hypot(p.wind[0],p.wind[2])*KNOTS);
  box(49,675,120,28,6,ink,'#aacabd88');
  ctx.save();ctx.translate(68,689);ctx.rotate(Math.atan2(p.wind[0],p.wind[2])-p.yaw);
  poly([[0,-9],[5,5],[0,3],[-5,5]],cyan);ctx.restore();
  label('WIND',82,690,10.5,dim);
  text(wind+' KT',156,690,13,cream,'right');
}

export function makeChart(terrain){
  const map=terrain.map=document.createElement('canvas');
  const {nx,nz,heights}=terrain;
  map.width=nx;map.height=nz;
  const brush=map.getContext('2d');
  const bitmap=brush.createImageData(nx,nz);
  for(let i=0;i<heights.length;i++){
    const h=heights[i];
    bitmap.data.set(h<0?[10,53,70,255]:h<7?[177,174,108,255]:h<64?[58,118,107,255]:[39,89,86,255],i*4);
  }
  brush.putImageData(bitmap,0,0);
}

function tag(x,y,str,accent=yellow) {
  const w=21+str.length*9;
  box(x-w/2,y-15,w,29,6,glass,accent,1.3);
  digits(str,x,y,15,accent);
  poly([[x-7,y+19],[x+7,y+19],[x,y+26]],accent,ink,0.7);
}

function navigationSight(run,cam) {
  const {p,target:g}=run;
  const d=Math.hypot(p.x-g.x,p.z-g.z,p.y-g.y);
  const [x,y,z]=cam.project(point(g));
  const dot=cam.project(add(point(p),scale(p.velocity,Math.max(0.6,Math.min(9,d/p.speed)))));
  const sightX=clamp(dot[0],104,1176),sightY=clamp(dot[1],102,550);
  if(z>0 && x>115 && x<1165 && y>70 && y<580) {
    if(g.kind==='gate'){
      const offset=cam.f*g.r/z;
      if(offset<265)tag(x,Math.max(98,y-offset*1.12-38),Math.round(d)+' M');
    }else if(g.kind==='pad'){
      const drop=predictRelease(p,g);
      const [u,v,w]=cam.project([drop.x,g.y,drop.z]);
      const ready=p.y<=run.route.clearance && drop.error<=g.r;
      if(w>0){
        circle(u,v,13,null,ready?cyan:cream,2.6);circle(u,v,3,cream);
        ctx.setLineDash([3,6]);line(u,v,x,y,'#ffefb9cc',2);ctx.setLineDash([]);
      }
      tag(x,y-65,ready?Math.round(drop.error)+' M OFFSET':'MAIL '+Math.round(d)+' M',ready?cyan:yellow);
      if(!ready)parcel(x,y-22,21,cyan);
    }
  } else if(d>48 && g.kind!=='strip'){
    const a=Math.atan2((x-640)*Math.sign(z),-(y-360)*Math.sign(z));
    const dx=Math.sin(a),dy=-Math.cos(a);
    const mx=640+dx*413,my=330+dy*197;
    ctx.save();ctx.translate(mx,my);ctx.rotate(a);
    poly([[0,-16],[-12,9],[0,4],[12,9]],yellow,ink,2);ctx.restore();
    shadow();digits(Math.round(d)+' M',mx,my+27,14,cream);shadow(false);
  }
  if(g.kind==='gate'){
    shadow();
    circle(sightX,sightY,5.8,null,cream,2);
    line(sightX,sightY-6,sightX,sightY-12,cream,2);
    for(let s of [-1,1])line(sightX+6*s,sightY,sightX+17*s,sightY,cream,2);
    shadow(false);
  }
}

function prompts(run) {
  const {p,target:g,route}=run;
  const approach=g.kind==='strip';
  let hint,accent=cream;
  if(approach){
    const remaining=route.strip-p.z;
    const cross=p.x>4?'LEFT':p.x< -4?'RIGHT':'CENTER';
    const glide=10.4+Math.max(0,(remaining+58)*0.094);
    const guide=p.speed>47?'BRAKE':p.speed<28?'POWER':p.y>glide+5?'DESCEND':p.y<glide-6?'CLIMB':remaining<50?'FLARE':'ON PATH';
    box(478,95,324,63,10,glass,'#ffcf6699',1.5);
    label('RUNWAY 36',495,114,14,yellow);
    digits(Math.max(0,Math.round(remaining))+' M',783,114,15,cream,'right');
    label(cross,495,140,12.5,cyan);
    label(guide,638,140,13.5,guide==='ON PATH'?cyan:yellow,'center');
    digits(p.climb.toFixed(1)+' m/s',784,140,13,cream,'right');
    hint=run.assist?'L    ASSIST ON':'L    GLIDE ASSIST';
    accent=run.assist?cyan:yellow;
  }else if(g.kind==='pad'){
    const {error}=predictRelease(p,g);
    const ready=error<=g.r && p.y<=route.clearance;
    const task=p.y>route.clearance?'DESCEND BELOW '+route.clearance+' M':ready?'SPACE   DROP NOW':'LINE UP THE DROP';
    box(507,96,266,42,7,ready?cyan:glass,ready?cream:yellow,1.6);
    label(task,640,118,16,ready?ink:cream,'center');
    hint='SPACE    RELEASE';
    accent=cyan;
  }else hint='H    PILOT GUIDE';
  box(1070,639,188,58,9,glass,'#d2f5e65c');
  if(approach) label('65–80 KT   /   B  BRAKE',1164,656,11,cream,'center',0.6);
  else {
    for(let j=0;j<5;j++){
      const x=1094+j*15;
      poly([[x-3,649],[x+5,649],[x+2,661],[x-6,661]],j<run.streak?yellow:'#3c5760');
    }
    label('STREAK',1179,656,11,dim);
  }
  label(hint,1164,680,13,accent,'center',1.3);
  const latest=run.events.at(-1);
  const danger=p.stall>0.07?'STALL  •  ADD POWER':!run.fuel?'NO FUEL  •  GLIDE':
    p.y<run.terrain.ground(p.x,p.z)+18&&!approach?'TERRAIN  •  PULL UP':
    p.speed<STALL+2.5?'LOW SPEED':run.time>route.par+95?'SERVICE ENDS IN '+Math.ceil(route.par+115-run.time)+' S':
    run.fuel<route.budget*0.15&&!approach?'LOW FUEL':null;
  if(danger || latest && run.time-latest.time<1.95) {
    const msg=danger||latest.label+(latest.delta?'   +'+latest.delta:'');
    const col=danger||!latest?.good?warning:cyan;
    const width=msg.length*9.3+38;
    const top=g.kind==='gate'?98:170;
    box(640-width/2,top,width,37,6,glass,col,1.2);
    text(msg,640,top+19,17,col,'center',800);
  }else if(run.time<2.9) {
    box(413,547,454,34,6,glass);
    label('WASD / DRAG TO STEER     •     SHIFT / CTRL POWER',640,564,12,cream,'center',0.95);
  }
}

export function drawFlightHUD(run,cam,mouse) {
  ctx.save();
  navigationSight(run,cam);
  dispatchCard(run);
  clockAndScore(run);
  compassRibbon(run.p,run.target);
  flightTape(true,run.p.speed*KNOTS);
  flightTape(false,run.p.y);
  instrumentPanel(run);
  radar(run);
  prompts(run);
  if(mouse) {
    circle(mouse.x,mouse.y,55,'#071c2d35','#fff8dd94',1.5);
    line(mouse.x,mouse.y,mouse.u,mouse.v,cream,2);
    circle(mouse.u,mouse.v,7,yellow,ink,1.5);
  }
  ctx.restore();
}
