import { ctx, circle, arc, line, gradient, text, digits, label, box, poly, pilotSymbol,
  cream, ink, yellow, cyan, dim, warning, cardinal } from './graphics.js';
import { DEG, TAU, clamp, heading } from './navigation.js';
import { KNOTS } from './flight.js';

function screw(x,y){
  circle(x,y,4.2,'#071625','#586c70',0.9);
  circle(x-0.5,y-0.5,2.85,gradient(x,y-4,x,y+3,'#99a5a0','#3d545d'));
  line(x-1.7,y+0.8,x+1.5,y-1.2,'#0a1c28',1.3);
}
function bezel(x,y,r,face){
  ctx.save();ctx.translate(x,y);
  circle(0,2,r+5,'#020f19','#49616b',1);
  circle(0,-1,r+4,gradient(0,-r,0,r,'#e0b87b','#53656a','#102534','#415968','#8a9da0'));
  circle(0,0,r+1,'#030e16','#0d2836',2.7);
  circle(0,0,r-2,gradient(0,-r,0,r,'#0b2b37','#081823','#0e2d37'),'#304c54',1);
  ctx.save();
  circle(0,0,r-2);ctx.clip();
  face(r-3);
  const glint=gradient(-r,-r,r*0.14,r*0.43,'#cfffff36','#adfbff0e','#bdf7ff00');
  circle(-r*0.37,-r*0.88,r*1.1,glint);
  ctx.restore();ctx.restore();
}
function needle(angle,length,color){
  ctx.save();ctx.rotate(angle);
  poly([[-1.3,-4],[-3.3,11],[3.3,11],[1.3,-4]],'#75989f');
  poly([[-2.6,1],[-0.9,-length],[0.9,-length],[2.6,1]],color,'#0d222b',0.6);
  circle(0,0,5,ink,'#bfd2c9',1.4);circle(0,0,2.3,color);
  ctx.restore();
}

function dial(r,value,altitude=false){
  const scale=altitude?500:180, steps=altitude?10:9;
  const start=-136*DEG, range=272*DEG;
  const pos=k=>start+k*range;
  for(const [a,b,col] of (altitude ?
    [[0,.056,warning],[.06,.62,cyan],[.63,1,'#3e555c']]:
    [[0,.28,warning],[.29,.72,cyan],[.73,.91,yellow],[.92,1,warning]])){
    arc(0,0,r-1,pos(a)-Math.PI/2,pos(b)-Math.PI/2,col,2.4);
  }
  for(let i=0;i<=steps*5;i++){
    const a=pos(i/(steps*5));
    const at=t=>[Math.sin(a)*t,-Math.cos(a)*t];
    const main=i%5===0;
    line(...at(r-4),...at(r-(main?10:6.8)),main?cream:dim,main?1.6:1);
    if(main && (i%10===0 || !altitude))text(Math.round(i*scale/(steps*5)),...at(r-17),8.5,cream,'center');
  }
  label(altitude?'ALT':'KTS',0,-12,8,cyan,'center',0.7);
  needle(pos(clamp(value/scale)),r-5,'#ff9444');
  box(-17,16,34,16,3,'#01121c','#355561');
  digits(String(Math.round(value)).padStart(3,'0'),0,24,13.5,cyan);
}

function attitude(r,p){
  ctx.save();ctx.rotate(-p.bank);
  ctx.translate(0,p.pitch*93);
  ctx.fillStyle=gradient(0,-75,0,0,'#0b5380','#45cbdc');
  ctx.fillRect(-90,-140,180,140);
  ctx.fillStyle=gradient(0,0,0,64,'#da8238','#6f3b28');ctx.fillRect(-90,0,180,140);
  for(let i=-5;i<=5;i++){
    const w=i===0?95:i%2?9:17;
    line(-w,i*8.2,w,i*8.2,'#fff7d8',i===0?2.6:1.2);
  }
  ctx.restore();
  for(let i=-6;i<=6;i++){
    ctx.save();ctx.rotate(i*10*DEG);
    line(0,-r+1,0,-r+(i%3===0?8:5),cream,1.6);
    ctx.restore();
  }
  ctx.save();ctx.rotate(-p.bank);
  poly([[0,8-r],[-4,15-r],[4,15-r]],yellow,ink);
  ctx.restore();
  for(let s of [-1,1]){
    const pts=[[s*36,0],[s*12,0],[s*7,6]];
    poly(pts,null,ink,6,false);poly(pts,null,yellow,3,false);
  }
  circle(0,0,3.8,yellow,ink,1.5);
  box(-19,27,38,6,3,'#1b2029','#a29983',1);
  circle(-p.slip*14,30,2.8,cream);
}

function compass(r,p){
  ctx.save();
  ctx.rotate(-p.yaw);
  for(let i=0;i<36;i++){
    const a=i*10*DEG,s=Math.sin(a),c=-Math.cos(a);
    line(s*(r-1),c*(r-1),s*(r-(i%3?5:9)),c*(r-(i%3?5:9)),i===0?warning:cream,i%3?1:2);
  }
  for(let i=0;i<8;i++){
    const a=i*45*DEG,d=r-15;
    text(cardinal(i*45),Math.sin(a)*d,-Math.cos(a)*d,i%2?8:12,i===0?yellow:cream,'center',800);
  }
  ctx.restore();
  poly([[0,-r+9],[-4,-r],[4,-r]],yellow);
  pilotSymbol(0,-3,0.97,cyan);
  box(-16,13,32,14,2,ink);
  digits(heading(p.yaw),0,20,12,cream);
}

function column(x,title,value,color){
  box(x-28,623,56,81,7,'#031420','#405359',1.5);
  label(title,x,638,10,dim,'center',0.84);
  for(let i=0;i<8;i++)box(x-17,674-i*4,34,2.8,0.6,i<Math.ceil(8*value)?color:'#20404e');
  digits(Math.round(value*100)+'%',x,690,13,color);
}

export function instrumentPanel(run){
  const {p,fuel,route}=run;
  ctx.save();ctx.lineJoin='round';
  const rim=[[222,730],[272,656],[293,638],[329,625],[371,622],[414,607],[541,601],
    [574,592],[705,592],[738,601],[868,607],[909,622],[951,625],[987,638],[1008,656],[1058,730]];
  const hood=gradient(0,591,0,720,'#5e6b67','#263f49','#102532','#091824');
  poly(rim,hood,'#152837',8);
  poly(rim,null,'#d2aa70',2);
  poly(rim.map(([x,y])=>[640+(x-640)*0.97,y+8]),gradient(0,604,0,720,'#28434a','#132735','#091926'),'#031927',2);
  for(const x of [307,973]) {
    screw(x,660);screw(x,703);
    for(let j=0;j<4;j++){
      const far=640+(x-640)*(1.034+j*0.008);
      line(far-12,680+j*5,far+4,680+j*5,'#061622',2);
    }
  }
  column(364,'THR',p.throttle,yellow);
  column(916,'FUEL',fuel/route.budget,fuel<route.budget*.2?warning:cyan);
  bezel(461,664,50,r=>dial(r,p.speed*KNOTS));
  bezel(578,658,55,r=>attitude(r,p));
  bezel(702,658,55,r=>compass(r,p));
  bezel(819,664,50,r=>dial(r,p.y,true));
  screw(640,614);screw(640,702);
  screw(517,619);screw(763,619);
  ctx.restore();
}
