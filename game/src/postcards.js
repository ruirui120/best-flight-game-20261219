import { axes, scale } from './navigation.js';

// Fixed camera poses on the same dispatch board used by live play.
export function titleFlight(p,t) {
  Object.assign(p,{x:12,z:125+66*Math.sin(t*0.093),y:177+2*Math.sin(t*0.29),
    yaw:-2.395,bank:-0.22+Math.sin(t*0.73)*0.047,pitch:0.09});
}

export function frameDispatch(run,name) {
  const {p,route}=run;
  if(name==='title')titleFlight(p,2.8);
  if(name==='cover'){
    run.time=9.21;run.index=1;run.score=389;run.gates=1;run.perfect=1;run.streak=1;
    Object.assign(p,{x:-17,y:139,z:159,pitch:-0.015,bank:0.332,yaw:.108,speed:60.8,throttle:.823});
  }
  if(name==='ring'){
    run.time=43.61;run.index=6;run.score=3245;run.gates=5;run.streak=5;run.drops=1;
    const g=run.target;
    Object.assign(p,{x:g.x-20,y:g.y+5,z:g.z-64,bank:-.46,pitch:-.068,yaw:0.038,speed:64,throttle:.92});
  }
  if(name==='landing'){
    run.time=114.36;run.index=route.goals.length-1;run.score=7930;run.gates=route.gates;
    run.drops=route.parcels;run.streak=route.gates;
    Object.assign(p,{x:-3,y:30,z:route.strip-132,bank:0.04,pitch:-.102,yaw:0.022,speed:36,throttle:.31});
  }
  run.fuel-=run.time*0.89;
  run.outcomes=Array(run.index).fill(true);
  p.cameraLag=p.bank*.63;
  p.velocity=scale(axes(p.yaw,p.pitch)[2],p.speed);
  p.wind=[1.4,-.14,0.28];
  p.climb=p.velocity[1];
}
