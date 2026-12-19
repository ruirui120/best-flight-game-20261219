import { clamp } from './navigation.js';
import { controlAt } from './postOffice.js';

export function flightControls(panel,ui,act,wake) {
  const held=new Set();
  let drag=null;
  const clear=()=>{held.clear();drag=null;};
  const vector=()=>{
    const pushed=(...codes)=>+codes.some(c=>held.has(c));
    const dx=drag?(drag.u-drag.x)/89:0,dy=drag?(drag.y-drag.v)/82:0;
    return {
      roll:clamp(dx+pushed('ArrowRight','KeyD')-pushed('ArrowLeft','KeyA'),-1,1),
      elevator:clamp(dy+pushed('ArrowUp','KeyW')-pushed('ArrowDown','KeyS'),-1,1),
      rudder:pushed('KeyE')-pushed('KeyQ'),
      power:pushed('ShiftLeft','ShiftRight','Equal')-pushed('ControlLeft','ControlRight','Minus'),
      brake:pushed('KeyB'),
    };
  };
  function command(code) {
    const screen=ui.screen;
    if(code==='KeyM')return 'sound';
    if(screen==='guide')return ['KeyH','Enter','Escape','KeyP'].includes(code)?'back':null;
    if(code==='KeyH')return 'help';
    if(screen==='menu') {
      if(code==='Enter'||code==='Space')return 'fly';
      if(/^Digit[1-3]$/.test(code))return 'route'+(Number(code.slice(-1))-1);
      if(['ArrowRight','ArrowDown','KeyS','KeyD'].includes(code))return 'route'+((ui.course+1)%3);
      if(['ArrowLeft','ArrowUp','KeyW','KeyA'].includes(code))return 'route'+((ui.course+2)%3);
      return null;
    }
    if(code==='KeyT')return 'menu';
    if(code==='KeyR')return 'fly';
    if(screen==='pause')return ['KeyP','Escape','Enter','Space'].includes(code)?'continue':null;
    if(screen==='results'||screen==='crash'){
      if(code==='Escape')return 'menu';
      if(code==='Enter'||code==='Space')return screen==='results'?'next':'fly';
      return null;
    }
    if(code==='Escape'||code==='KeyP')return 'pause';
    if(code==='Space')return 'drop';
    if(code==='KeyL')return 'glide';
    return null;
  }
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.code==='Tab'||e.code.startsWith('F'))return;
    const action=command(e.code);
    e.preventDefault();
    if(e.repeat)return;
    wake();
    if(action)act(action);
    else held.add(e.code);
  });
  window.addEventListener('keyup',e=>held.delete(e.code));
  const blur=()=>{
    clear();
    if(ui.screen==='flight')act('pause');
  };
  window.addEventListener('blur',blur);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)blur();});
  const locate=e=>{
    const b=panel.getBoundingClientRect();
    return {x:(e.clientX-b.left)*1280/b.width,y:(e.clientY-b.top)*720/b.height};
  };
  panel.addEventListener('contextmenu',e=>e.preventDefault());
  panel.addEventListener('pointerdown',e=>{
    const pos=locate(e);
    wake();
    if(e.button===2 && ui.screen==='flight'){act('drop');return;}
    if(e.button!==0)return;
    const action=controlAt(ui,pos.x,pos.y);
    if(action)act(action);
    else if(ui.screen==='flight'){
      panel.setPointerCapture(e.pointerId);
      drag={...pos,u:pos.x,v:pos.y,id:e.pointerId};
    }
  });
  panel.addEventListener('pointermove',e=>{
    const pos=ui.pointer=locate(e);
    ui.dirty=true;
    if(drag){
      drag.u=drag.x+clamp(pos.x-drag.x,-89,89);
      drag.v=drag.y+clamp(pos.y-drag.y,-82,82);
    }
    panel.style.cursor=controlAt(ui,pos.x,pos.y)?'pointer':ui.screen==='flight'?'crosshair':'default';
  });
  panel.addEventListener('lostpointercapture',()=>drag=null);
  panel.addEventListener('pointerup',e=>{if(e.pointerId===drag?.id)drag=null;});
  panel.addEventListener('wheel',e=>{
    e.preventDefault();
    if(ui.screen==='flight')act(e.deltaY<0?'faster':'slower');
  },{passive:false});
  return {vector,clear,get mouse(){return drag;}};
}
