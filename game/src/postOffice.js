import { ctx, postmark, label, text, digits, circle, arc, line, box, gradient, poly, pilotSymbol, shadow,
  cream, dim, glass, ink, cyan, yellow, warning, clockTime } from './graphics.js';
import { routes } from './routes.js';
import { sunskipSign } from './lettering.js';
import { contractText, readRecord } from './dispatch.js';
import { KNOTS } from './flight.js';
import { TAU } from './navigation.js';

const paper='#ffeeca';
export function controlAt(ui,x,y){
  return ui.controls.find(b=>x>=b.x&&y>=b.y&&x<=b.x+b.w&&y<=b.y+b.h)?.action;
}

function control(ui,action,x,y,w,h){
  ui.controls.push({action,x,y,w,h});
  const hover=ui.pointer;
  return hover && hover.x>=x && hover.x<=x+w && hover.y>=y && hover.y<=y+h;
}

function actionButton(ui,action,str,key,x,y,w,h,primary=false){
  const over=control(ui,action,x,y,w,h);
  const color=primary?ink:cream;
  box(x,y+4,w,h,9,primary?'#c97527':'#03121c');
  box(x,y,w,h,9,primary?over?'#ffed98':yellow:over?'#36546a':'#193545',primary?'#fff2a899':'#679599',1.3);
  if(action==='fly'||action==='continue'||action==='next'){
    ctx.save();ctx.translate(x+33,y+h/2);ctx.rotate(Math.PI/4);
    pilotSymbol(0,0,0.94,color);ctx.restore();
  }
  const offset=action==='fly'||action==='continue'||action==='next'?58:21;
  label(str,x+offset,y+h/2+1,h>54?21:15,color,'left',1.6);
  const keyWidth=key.length*8+17;
  box(x+w-keyWidth-18,y+(h-25)/2,keyWidth,25,5,primary?'#ffe799':'#0e2736',primary?'#cb861e':'#496872');
  label(key,x+w-keyWidth/2-18,y+h/2+1,12,color,'center',0.6);
}

function soundButton(ui){
  const over=control(ui,'sound',1135,26,119,38);
  box(1135,26,119,38,6,over?'#315b69':glass,'#fff6d998');
  const c=ui.mute?dim:cream;
  poly([[1150,42],[1155,42],[1161,36],[1161,54],[1155,48],[1150,48]],c);
  if(ui.mute){
    line(1165,41,1172,49,warning,2);line(1172,41,1165,49,warning,2);
  }else for(let i=0;i<2;i++)arc(1161,45,6+i*4,-1,1,cyan,1.7);
  label(ui.mute?'MUTED':'SOUND',1181,46,11.5,c,'left',1);
  label('M',1242,46,10,dim,'center',0);
}

function postageStamp(x,y,id){
  ctx.save();ctx.translate(x,y);ctx.scale(.99,.99);
  box(-31,-22,62,44,3,cream);
  box(-28,-19,56,38,2,gradient(0,-19,0,18,...[
    ['#4bafc6','#ffe798'],['#4a9dba','#f7cf97'],['#523974','#f68585']][id]));
  ctx.clip();
  circle(id===2?-11:10,-6,8,id===2?'#fff2c1':'#ffdc5c');
  poly([[-30,5],[-12,-8],[-5,0],[2,-5],[14,7],[32,0],[32,21],[-32,21]],['#588881','#c15e3b','#535281'][id]);
  for(let s of [-1,1]){
    poly([[s*34,-13],[s*22,-6],[s*19,1],[s*6,12],[s*3,19],[s*31,19]],['#23666b','#8c3e2a','#2b3254'][id]);
  }
  poly([[-20,22],[6,16],[-4,10],[0,7],[9,8],[1,11],[13,15],[6,22]],'#74d5d2');
  if(id===0){
    poly([[-18,9],[-16,-9],[-12,-9],[-10,9]],cream);
    poly([[-18,-9],[-14,-14],[-10,-9]],'#d43819');
    box(-17,-1,6,3,0,'#ef4524');
  }
  ctx.restore();
}

function titleScreen(ui){
  const wash=gradient(0,0,850,0,'#061d2ef8','#072435de','#0a20326c','#10203300');
  ctx.fillStyle=wash;ctx.fillRect(0,0,1280,720);
  ctx.fillStyle=gradient(0,520,0,720,'#0d273200','#031a309e');ctx.fillRect(0,520,1280,200);
  ctx.save();ctx.translate(304,50);ctx.rotate(-0.032);
  postmark(0,0,1.03);ctx.restore();
  sunskipSign(67,86,1.065);
  label('SELECT ROUTE',57,269,13,cyan,'left',2.4);
  line(206,269,397,269,'#b0d6cd71');
  label('1   /   2   /   3',518,269,12,dim,'right',1.4);
  routes.forEach((route,i)=>{
    const y=291+i*78;
    const selected=i===ui.course;
    const over=control(ui,'route'+i,54,y,472,68);
    const chosen=selected?paper:over?'#274657':'#092331ec';
    const color=selected?ink:cream;
    box(54,y,472,68,8,chosen,selected?yellow:'#a6c7c566',selected?2:1);
    if(selected)box(54,y+6,5,56,3,'#f07427');
    postageStamp(105,y+34,i);
    text(route.name,156,y+23,22,color,'left',800);
    label(route.light.toUpperCase()+'   /   '+route.job.toUpperCase(),156,y+47,11,selected?'#435661':dim,'left',0.96);
    label(route.difficulty.toUpperCase(),502,y+45,11,selected?'#80501c':yellow,'right',1.4);
    for(let j=0;j<3;j++){
      const x=453+j*18;
      poly([[x,y+26],[x+5,y+15],[x+16,y+15],[x+11,y+26]],j>i?'#63838c50':selected?'#db592a':yellow);
    }
  });
  const {score,grade}=ui.records[ui.course];
  label('BONUS',56,545,11,yellow);
  text(contractText[ui.course],117,545,14,cream);
  label(score?'BEST '+grade+'  '+score:'BEST   – – –',521,545,12,cyan,'right',0.78);
  actionButton(ui,'fly','FLY ROUTE','ENTER',54,572,472,62,true);
  const over=control(ui,'help',54,653,203,42);
  box(55,661,26,25,5,over?yellow:'#13364d','#9ab5ba');
  text('H',68,674,14,over?ink:cream,'center');
  label('PILOT GUIDE',94,675,13,over?yellow:cream);
  label('↑ ↓    CHANGE ROUTE',525,675,11,dim,'right');
  soundButton(ui);
}

function modal(ui,x,y,w,h,title,subtitle,tone=yellow) {
  ctx.fillStyle='#01152296';ctx.fillRect(0,0,1280,720);
  ctx.save();ctx.shadowColor='#071423a8';ctx.shadowBlur=44;ctx.shadowOffsetY=12;
  box(x,y,w,h,16,gradient(x,y,x,y+h,'#153849','#081e2b'));
  ctx.restore();
  box(x,y,w,h,16,null,'#9ecacb9a',1.4);
  line(x+28,y+8,x+w-28,y+8,tone,2);
  postmark(x+58,y+43,.73,tone);
  label(subtitle,x+105,y+44,13,tone,'left',2.3);
  text(title,x+35,y+93,40,cream,'left',900);
}

function guide(ui) {
  modal(ui,193,45,894,630,'Pilot guide','SUNSKIP    /    FLIGHT SCHOOL');
  const x=230;
  const bindings=[
    ['W S    /    ↑ ↓','Climb • descend'],['A D    /    ← →','Bank and turn'],
    ['Q  /  E','Trim left • right'],['LEFT DRAG','Steer from the grab point'],
    ['SHIFT  /  CTRL','Add • cut power'],['WHEEL','Adjust throttle'],['B','Airbrake'],
    ['SPACE  /  RMB','Release parcel'],['L','Toggle glide assist on final'],['P   ESC   /   M','Pause • sound'],
  ];
  line(631,184,631,539,'#67818b');
  for(let i=0;i<bindings.length;i++){
    const [key,action]=bindings[i],y=200+i*35;
    box(x,y-13,141,26,4,'#071b26','#51747c');
    label(key,x+71,y,12,cyan,'center',0.67);
    text(action,x+158,y+1,15,cream,'left',500);
  }
  const tips=[
    ['01    THREAD THE GATES','Follow the gold marker. Aim the white sight','through the hoop. A bullseye restores fuel.'],
    ['02    DELIVER THE MAIL','Fly below the posted limit. Drop when the','impact sight turns green over the pad.'],
    ['03    WATCH YOUR POWER','Full throttle burns fuel fast. Ease out of','turns and stay above 55 kt to avoid stalls.'],
    ['04    LAND ON RUNWAY 36','Fly north at 65–80 kt. Level the wings and','flare gently. Manual landings earn more.'],
  ];
  tips.forEach(([topic,a,b],i)=>{
    const y=196+90*i;
    label(topic,664,y,14,yellow);
    text(a,664,y+26,16,cream,'left',500);
    text(b,664,y+47,16,cream,'left',500);
  });
  line(230,558,1050,558,'#406675');
  label('RELEASE THE STICK TO LEVEL OUT',230,609,12,dim);
  actionButton(ui,'back','BACK','H',829,584,222,49,true);
}

function pauseScreen(ui){
  modal(ui,391,117,498,486,'Flight paused',routes[ui.course].name.toUpperCase());
  const actions=[['continue','RESUME','ESC'],['help','PILOT GUIDE','H'],['fly','RESTART ROUTE','R'],['menu','ROUTE SELECT','T']];
  actions.forEach(([id,name,key],i)=>actionButton(ui,id,name,key,427,261+i*75,426,54,i===0));
  soundButton(ui);
}

function crashReport(ui,run) {
  const {p,finish,route}=run;
  modal(ui,338,140,604,440,finish.reason,'FLIGHT ENDED    /    '+route.name.toUpperCase(),warning);
  text(finish.tip,375,280,16,cream,'left',500);
  const cells=[['SPEED',Math.round(p.speed*KNOTS)+' kt'],['VERTICAL',p.climb.toFixed(1)+' m/s'],['BANK',Math.round(p.bank*360/TAU)+'°'],['SCORE',run.score]];
  for(let i=0;i<cells.length;i++){
    const x=376+i*137;
    box(x,321,122,76,8,'#071a27','#547076');
    label(cells[i][0],x+61,343,11,dim,'center');
    digits(cells[i][1],x+61,373,19,cream);
  }
  actionButton(ui,'fly','RETRY ROUTE','R',375,439,266,54,true);
  actionButton(ui,'menu','ROUTES','T',661,439,244,54);
  label('H    OPEN PILOT GUIDE',640,535,12,dim,'center');
}

function receipt(ui,run){
  const {finish,landing,route}=run;
  modal(ui,300,60,680,600,landing.rating,route.name.toUpperCase()+'    /    ARRIVED');
  circle(887,142,51,'#102733',yellow,3);circle(887,142,45,null,yellow);
  text(finish.grade,887,145,61,yellow,'center',900);
  const lines=[
    ['Gates '+run.gates+'/'+route.gates+'     •     Mail '+run.drops+'/'+route.parcels+'     •     '+run.perfect+' bullseyes',finish.flight],
    [(run.usedAssist?'Assisted':'Manual')+' landing     •     '+landing.sink.toFixed(1)+' m/s     •     '+landing.offset.toFixed(1)+' m off center',finish.landing],
    [clockTime(run.time)+' flight time     •     '+Math.round(run.fuel/route.budget*100)+'% fuel left',finish.timeBonus+finish.reserve],
    ['Bonus     •     '+contractText[route.id],finish.contract],
  ];
  lines.forEach(([what,score],i)=>{
    const y=227+i*49;
    line(338,y-24,942,y-24,'#3a5960');
    text(what,339,y,17,cream,'left',500);
    digits('+'+score,941,y,17,cyan,'right');
  });
  box(337,415,606,76,9,'#061b27');
  label('SCORE',355,440,13,yellow);digits(run.score,355,468,24,cream,'left');
  const record=readRecord(route.id);
  label(ui.record?'NEW PERSONAL BEST':'BEST  '+(record.score||'—'),922,455,15,cyan,'right');
  actionButton(ui,'next','NEXT ROUTE','ENTER',337,518,334,56,true);
  actionButton(ui,'fly','RETRY','R',688,518,255,56);
  if(control(ui,'menu',519,592,242,50))box(519,592,242,50,6,'#3a6373');
  label('T    ROUTE SELECT',640,617,13,cream,'center');
}

export function drawMenus(ui,run){
  ui.controls.length=0;
  switch(ui.screen){
    case 'menu':titleScreen(ui);break;
    case 'pause':pauseScreen(ui);break;
    case 'guide':guide(ui);break;
    case 'crash':crashReport(ui,run);break;
    case 'results':receipt(ui,run);break;
    case 'flight':
      control(ui,'pause',1202,27,55,62);
      control(ui,run.target.kind==='strip'?'glide':run.target.kind==='pad'?'drop':'help',1070,639,188,58);
      break;
  }
}
