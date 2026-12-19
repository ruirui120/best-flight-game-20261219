import { angle, clamp, mix, point } from './navigation.js';
import { planeAtStart, integrateFlight, gradeTouchdown } from './flight.js';

export function startDispatch(route,terrain,seed) {
  return {
    route,terrain,seed,p:{...planeAtStart(),z:route.start||0},fuel:route.budget,time:0,score:0,index:0,
    gates:0,drops:0,streak:0,perfect:0,outcomes:[],events:[],parcels:[],
    status:'airborne',assist:false,usedAssist:false,landing:null,finish:null,
    get target(){return route.goals[this.index];},
  };
}

function event(run,key,label,delta=0,good=true){
  run.events.push({key,label,delta,good,time:run.time,origin:point(run.p)});
  run.score+=delta;
}
function advance(run,success){
  run.outcomes.push(success);
  run.index++;
  if(run.target.kind==='strip')event(run,'final','Runway 36  •  L for glide assist');
}

// The drop sight and the parcel use exactly the same ballistic solution.
export function predictRelease(p,pad) {
  const gravity=9.81;
  const fall=(p.climb+Math.sqrt(p.climb**2+2*gravity*Math.max(0,p.y-pad.y)))/gravity;
  const vx=p.velocity[0]*0.68+p.wind[0]*0.65, vz=p.velocity[2]*0.68;
  const x=p.x+vx*fall, z=p.z+vz*fall;
  const error=Math.hypot(x-pad.x,z-pad.z);
  return {x,z,fall,vx,vz,error};
}

export function releaseMail(run) {
  if(run.status!=='airborne')return;
  const pad=run.target,p=run.p;
  if(pad.kind!=='pad') {
    event(run,'warning','Follow the amber gate first',0,false); return;
  }
  const drop=predictRelease(p,pad);
  if(p.y>run.route.clearance){
    event(run,'warning','Descend below '+run.route.clearance+' m',0,false);return;
  }
  if(drop.error>pad.r*2.2){
    event(run,'warning','Wait for the drop signal',0,false);return;
  }
  run.parcels.push({...drop,launch:point(p),started:run.time,climb:p.climb});
  const hit=drop.error<=pad.r;
  if(hit) {
    run.drops++;
    event(run,'drop','Parcel on target',500+Math.round((1-drop.error/pad.r)*500));
  } else {
    run.streak=0;
    event(run,'miss','Parcel off target',0,false);
  }
  advance(run,hit);
}

export function toggleGlide(run) {
  if(run.target.kind!=='strip'||run.status!=='airborne')return;
  run.assist=!run.assist;
  if(run.assist)run.usedAssist=true;
  event(run,'glide',run.assist?'Glide assist engaged':'Manual approach');
}

function checkGate(run,last) {
  const g=run.target, {p}=run;
  const sn=Math.sin(g.yaw), cs=Math.cos(g.yaw);
  const before=(last[0]-g.x)*sn+(last[2]-g.z)*cs;
  const after=(p.x-g.x)*sn+(p.z-g.z)*cs;
  if(before<0 && after>=0){
    // Swept intersection preserves accuracy even at the fastest dive speed.
    const t=-before/(after-before);
    const dx=mix(last[0],p.x,t)-g.x, dy=mix(last[1],p.y,t)-g.y, dz=mix(last[2],p.z,t)-g.z;
    const error=Math.hypot(dx*cs-dz*sn,dy)/g.r;
    if(error<=1){
      const speed=clamp((p.speed-34)/36);
      const points=Math.round(110+240*(1-error)+90*speed+Math.min(5,run.streak)*32);
      run.gates++; run.streak++;
      if(error<0.25) {
        run.perfect++;
        run.fuel=Math.min(run.route.budget,run.fuel+2.5);
      }
      event(run,'gate',error<0.25?'Bullseye  •  +fuel':error<0.58?'Clean pass':'Gate clear',points);
      advance(run,true);
      return;
    }
  }
  if(p.z>g.z+g.r*0.63){
    run.streak=0;
    event(run,'miss','Gate missed',0,false);
    advance(run,false);
  }
}

function crash(run,reason,tip){
  run.finish={reason,tip};
  run.status='crash';
  event(run,'crash',reason,0,false);
}

function touchdown(run) {
  const {p,route}=run;
  const result=gradeTouchdown(p);
  if(result.reason){crash(run,result.reason,result.tip);return;}
  if(p.z+p.speed**2/30>route.strip+340){
    crash(run,'Runway overrun','Touch down closer to the numbers to leave braking room.');
    return;
  }
  const landing=Math.round(result.quality*(run.usedAssist?850:1450));
  const timeBonus=Math.round(Math.max(0,route.par+15-run.time)*12);
  const reserve=Math.round(run.fuel*3);
  const contract=[
    run.drops===route.parcels,
    run.drops===route.parcels && run.time<=route.par,
    run.drops===route.parcels && run.perfect>=4,
  ][route.id] ? 750 : 0;
  const flight=run.score;
  run.score+=landing+timeBonus+reserve+contract;
  const value=run.gates/route.gates*0.39+run.drops/route.parcels*0.28+
    result.quality*0.2+Math.min(1,run.perfect/4)*0.07+(contract?0.06:0);
  const grade=value>=0.94 && !run.usedAssist?'S':value>=0.81?'A':value>=0.66?'B':value>=0.5?'C':'D';
  run.finish={grade,flight,landing,timeBonus,reserve,contract};
  run.landing=result;
  run.status='rollout';
  run.rollout=0;
  event(run,'wheels',result.rating,landing);
}

export function stepDispatch(run,stick,dt) {
  const {p,route,terrain}=run;
  if(run.status==='rollout'){
    run.rollout+=dt;
    p.throttle=0;
    p.speed=Math.max(0,p.speed-dt*15);
    p.z+=p.speed*dt;
    p.y=10.56;p.climb=0;
    p.pitch*=Math.exp(-dt*3);
    p.bank*=Math.exp(-dt*5); p.yaw*=Math.exp(-dt*3);
    if(run.rollout>2.7)run.status='results';
    return;
  }
  if(run.status!=='airborne')return;
  const last=point(p);
  run.time+=dt;
  integrateFlight(run,stick,dt);
  run.parcels=run.parcels.filter(box=>run.time-box.started<box.fall);
  const g=run.target;
  if(g.kind==='gate')checkGate(run,last);
  else if(g.kind==='pad' && p.z>g.z+15){
    run.streak=0;event(run,'miss','Delivery missed',0,false);advance(run,false);
  }
  const dist=p.z-route.strip;
  const tarmac=dist>=-7 && dist<323 && Math.abs(p.x)<39;
  const y=tarmac?8.55:Math.max(0,terrain.ground(p.x,p.z));
  if(p.y<=y+2.08) {
    if(tarmac && g.kind==='strip')touchdown(run);
    else if(y===0)crash(run,'Water impact','Raise the nose and add power to stay above the waves.');
    else if(dist>-65 && dist<410)crash(run,'Off the runway','Aim between the two rows of lamps. L engages glide assist.');
    else crash(run,'Terrain impact','Climb above the headlands or follow the channel.');
  } else if(dist>=323)crash(run,'Runway overrun','Descend sooner and brake on final. L engages glide assist.');
  else if(Math.abs(p.x)>1360||p.z< -770) crash(run,'Beyond radio range','Keep the gold marker in front of you on the compass.');
  else if(run.time>route.par+115)crash(run,'Service window closed','Keep the throttle above half and follow the route.');
}

export const contractText=[
  'Deliver both mailbags',
  'Deliver both within 1:48',
  'Deliver all three + 4 bullseyes',
];

export function readRecord(id) {
  try {
    const saved=JSON.parse(localStorage.getItem('sunskip.record.'+id));
    if(Number.isFinite(saved?.score))return saved;
  } catch {}
  return {score:0,grade:''};
}

export function saveRecord(run) {
  const id=run.route.id;
  if(run.status!=='results'||readRecord(id).score>=run.score)return false;
  try {
    localStorage.setItem('sunskip.record.'+id,JSON.stringify({score:run.score,grade:run.finish.grade}));
    return true;
  } catch {return false;}
}
