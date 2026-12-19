import { clamp, mix, angle, smooth, DEG, axes, scale, add } from './navigation.js';

export const KNOTS=1.94384, STALL=26;
export const planeAtStart=()=>({
  x:0,y:116,z:0,yaw:0,bank:0,pitch:0,slip:0,throttle:0.68,
  speed:53,climb:0,wind:[0,0,0],velocity:[0,0,53],stall:0,rollRate:0,
  cameraLag:0,lookDown:0,
});

function gusts(p,route,time,seed) {
  const gust=route.wind*(0.64+0.36*Math.cos(p.z*0.018+time));
  const s=seed*0.013, calm=mix(0.17,1,smooth((p.y-13)/46));
  const drift=0.71*Math.sin(time*0.39+s)+0.52*Math.cos(p.z*0.01+s);
  return [drift*gust*calm, Math.sin(time*1.5+2*s)*gust*0.19*calm, 0.54*gust*Math.sin(time*0.53)];
}

// Glide assist captures a 6 degree path and flares just over the numbers.
// A pilot can disconnect it at any time to make a manual touchdown.
function approachControls(p,distance,dt) {
  const aim=Math.max(25,distance*0.42);
  const track=clamp(Math.atan2(-p.x,aim),-0.61,0.61);
  const steer=angle(track-p.yaw)-p.bank*0.24;
  const line=Math.max(10.2,10.4+(distance+58)*0.094);
  const descent=distance<34 ? -0.046 : -0.094;
  const flare=clamp(descent+(line-p.y)*0.011,-0.27,0.16);
  p.throttle=mix(p.throttle,clamp(0.30+(35-p.speed)*0.029,0.18,0.69),1-Math.exp(-dt*2));
  return {roll:clamp(steer*2.34,-0.78,0.78),elevator:flare/0.38,rudder:0,
    brake:p.speed>44 && distance<420,power:0};
}

export function integrateFlight(run,stick,dt) {
  const {p,route,time}=run;
  const final=run.target.kind==='strip';
  const command=final && run.assist ? approachControls(p,route.strip-p.z,dt) : stick;
  p.throttle=clamp(p.throttle+command.power*dt*0.44);
  const burn=0.31+0.85*p.throttle**2+0.66*p.throttle**6+0.29*p.bank**2;
  run.fuel=Math.max(0,run.fuel-dt*burn);
  if(!run.fuel)p.throttle=0;
  const response=clamp(p.speed/42,0.36,1.25);
  const rollLimit=final ? 0.84 : 1.07;
  const targetRoll=command.roll*rollLimit;
  const rollError=targetRoll-p.bank;
  p.rollRate+=(rollError*25*response-8*p.rollRate)*dt;
  p.bank=clamp(p.bank+p.rollRate*dt,-1.2,1.2);
  p.slip=mix(p.slip,command.rudder,1-Math.exp(-dt*5));
  const turn=Math.sin(p.bank)*0.74*clamp(50/p.speed,0.72,1.34);
  const yawStep=(turn+0.27*p.slip)*response*dt;
  p.yaw=angle(p.yaw+yawStep);
  // Lag the hull's actual turn, not the stick input. That keeps a new
  // target in view while the wing is still rolling into the turn.
  p.cameraLag=clamp((p.cameraLag+yawStep)*Math.exp(-dt*2.15),-0.32,0.32);
  const pad=run.target.kind==='pad';
  const down=pad?clamp(Math.atan2(p.y-4,Math.max(107,run.target.z-p.z))-.13,0,.55):0;
  p.lookDown=mix(p.lookDown,down,1-Math.exp(-dt*3.6));

  p.stall=clamp((STALL+5*Math.abs(p.bank)-p.speed)/7.3);
  const targetPitch=command.elevator*0.38-0.21*p.stall;
  p.pitch=mix(p.pitch,targetPitch,1-Math.exp(-dt*response*3.6));
  const equilibrium=run.fuel ? 17+54*p.throttle : 10;
  const drag=1.85*p.bank**2 + 0.8*p.slip**2;
  const force=(equilibrium-p.speed)*0.48 - drag - 10*Math.sin(p.pitch) - (command.brake?9:0);
  p.speed=clamp(p.speed+force*dt,14,81);
  p.wind=gusts(p,route,time,run.seed);
  p.velocity=add(scale(axes(p.yaw,p.pitch)[2],p.speed),p.wind);
  p.velocity[1]-=p.stall*11+0.8*p.bank**2;
  p.climb=p.velocity[1];
  p.x+=p.velocity[0]*dt; p.y+=p.climb*dt; p.z+=p.velocity[2]*dt;
  if(p.y>=620){p.y=620; p.pitch=Math.min(p.pitch,0);}
}

export function gradeTouchdown(p) {
  const bank=Math.abs(p.bank/DEG), heading=Math.abs(angle(p.yaw)/DEG);
  const sink=Math.abs(p.climb);
  const faults=[
    [sink>6.6,'Hard impact','Flare just above the tarmac. Sink below 6 m/s.'],
    [p.speed>48,'Overspeed','Brake before the threshold. Aim for 65–80 kt.'],
    [p.speed<25,'Stalled on final','Keep at least 50 kt until the wheels touch.'],
    [bank>17,'Wing strike','Level the wings before the wheels touch.'],
    [heading>21,'Side load','Align the compass with 000° on final.'],
  ];
  const fault=faults.find(f=>f[0]);
  if(fault)return {reason:fault[1],tip:fault[2]};
  const loss=0.32*sink/6.6+0.23*Math.abs(p.x)/39+0.18*bank/17+0.14*heading/21+0.13*Math.abs(p.speed-35)/13;
  const quality=clamp(1-loss);
  return {quality, rating:quality>.86?'Butter smooth':quality>.65?'Clean landing':'Firm landing',
    sink,offset:Math.abs(p.x),bank,heading};
}
