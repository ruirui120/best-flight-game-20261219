import { startDispatch, stepDispatch, readRecord, saveRecord, releaseMail, toggleGlide } from './dispatch.js';
import { flightControls } from './controls.js';
import { cockpitAudio } from './audio.js';
import { createRenderer } from './renderer.js';
import { surveyIslands } from './islands.js';
import { makeRoute } from './routes.js';
import { chaseCamera, clamp } from './navigation.js';
import { frameDispatch, titleFlight } from './postcards.js';
import { makeChart, drawFlightHUD } from './hud.js';
import { drawAtmosphere } from './effects.js';
import { drawMenus } from './postOffice.js';
import { ctx } from './graphics.js';

const params=new URLSearchParams(location.search);
const requestedSeed=Number(params.get('seed')??7);
const seed=Number.isFinite(requestedSeed)?requestedSeed|0:7;
const photo=params.get('shot');
const still=['cover','title','ring','landing'].includes(photo);
const world=document.querySelector('#world');
const renderer=createRenderer(world);
const audio=cockpitAudio();
const ui={
  screen:'menu',course:0,mute:false,dirty:true,pointer:null,controls:[],
  records:[0,1,2].map(i=>still?{score:0}:readRecord(i)),
};
let route,terrain,run,returnTo='menu',elapsed=0,bankedTime=0,lastFrame=0;
let lastCue=0,lastAlarm=-1,slowFrames=0;
const dt=1/120;

function reset(course){
  if(course!==route?.id){
    ui.course=course;
    route=makeRoute(course);
    terrain=surveyIslands(route,seed);
    makeChart(terrain);
    renderer.survey(route,terrain,seed);
  }
  run=startDispatch(route,terrain,seed);
  lastCue=0;lastAlarm=-1;bankedTime=0;
  ui.record=false;
  lastFrame=0;
}

function show(screen){
  ui.screen=screen;
  ui.dirty=true;
  ui.controls.length=0;
  input.clear();
  lastFrame=0;
}

function act(action){
  if(still)return;
  if(action==='sound')ui.mute=!ui.mute;
  else if(action.startsWith('route')){
    reset(Number(action.at(-1)));
    audio.cue('route');
  }else if(action==='menu'){reset(ui.course); show('menu');}
  else if(action==='help'){returnTo=ui.screen;show('guide');}
  else if(action==='back')show(returnTo);
  else if(action==='pause')show('pause');
  else if(action==='continue')show('flight');
  else if(action==='fly'||action==='next'){
    reset(action==='next'?(ui.course+1)%3:ui.course);
    show('flight');audio.cue('fly');
  }else if(action==='glide')toggleGlide(run);
  else if(action==='drop')releaseMail(run);
  else if(!run.assist && (action==='faster'||action==='slower')){
    run.p.throttle=clamp(run.p.throttle+(action==='faster'?0.055:-0.055));
  }
  ui.dirty=true;
  audio.update(run.p,ui.screen==='flight',ui.mute);
}
const input=flightControls(ctx.canvas,ui,act,()=>{if(!still)audio.wake();});

function fly(seconds){
  bankedTime+=seconds;
  const stick=input.vector();
  while(bankedTime>=dt){
    stepDispatch(run,stick,dt);
    bankedTime-=dt;
  }
  while(lastCue<run.events.length)audio.cue(run.events[lastCue++].key);
  if(run.p.stall>0 && run.time-lastAlarm>0.82){
    audio.cue('stall');
    lastAlarm=run.time;
  }
  if(run.status==='crash')show('crash');
  else if(run.status==='results'){
    ui.record=saveRecord(run);
    ui.records[ui.course]=readRecord(ui.course);
    show('results');
  }
}

function draw(){
  const preview=ui.screen==='menu'||(ui.screen==='guide'&&returnTo==='menu');
  const t=preview?elapsed:run.time+(run.rollout||0);
  if(preview)titleFlight(run.p,t);
  const cam=chaseCamera(run.p,preview?'menu':'flight',t);
  const playing=preview?null:run;
  const lights=renderer.render(cam,run.p,t,playing);
  ctx.clearRect(0,0,1280,720);
  drawAtmosphere(cam,lights,run.p,t,playing);
  if(ui.screen==='flight')drawFlightHUD(run,cam,input.mouse);
  drawMenus(ui,run);
  ui.dirty=false;
}

// Frame-independent control response. Slow machines can reduce 3D resolution
// without softening the vector gauges, menus, or collision mesh.
function animate(now) {
  const delta=lastFrame?Math.min(.18,(now-lastFrame)/1000):0;
  lastFrame=now;
  const active=ui.screen==='flight'||ui.screen==='menu';
  if(active && delta>0){
    // Two consecutive periods of very slow rendering are needed for the
    // smaller buffer, so an isolated stall during a route change is harmless.
    const threshold=world.width===1280?.058:.115;
    slowFrames=Math.max(0,slowFrames+(delta>threshold?1:-1));
    if(slowFrames>=6 && world.width>640){
      world.width=world.width===1280?896:640;
      world.height=world.width*9/16;
      slowFrames=0;
    }
  }
  if(ui.screen==='menu')elapsed+=delta;
  if(ui.screen==='flight')fly(delta);
  if(active||ui.dirty){
    draw();
    audio.update(run.p,ui.screen==='flight',ui.mute);
  }
  requestAnimationFrame(animate);
}

reset(photo==='ring'?1:photo==='landing'?2:0);
if(still){
  elapsed=2.8;
  ui.screen=photo==='title'?'menu':'flight';
  frameDispatch(run,photo);
}else requestAnimationFrame(animate);
draw();
document.body.dataset.ready='yes';
