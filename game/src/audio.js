import { randomSource } from './navigation.js';

// A three-voice motor with a slow beat between the blade and crank tones.
// Air noise is generated once, then filtered according to indicated speed.
export function cockpitAudio() {
  let ac,master,engine,air,filter,noise;
  const motor=[];
  function wake(){
    if(ac){if(ac.state==='suspended')ac.resume();return;}
    ac=new AudioContext();
    const gain=(destination,amount)=>{
      const node=ac.createGain();
      node.gain.value=amount;
      node.connect(destination);
      return node;
    };
    master=gain(ac.destination,0.38);
    engine=gain(master,0);
    for(const [ratio,type,level] of [[1,'sine',0.58],[2.021,'triangle',0.17],[3,'sine',0.15]]) {
      const o=ac.createOscillator();
      o.type=type;
      o.frequency.value=52*ratio;
      o.connect(gain(engine,level));
      o.start();
      motor.push({ratio,o});
    }
    air=gain(master,0);
    filter=ac.createBiquadFilter();
    filter.type='bandpass';filter.frequency.value=440;
    filter.Q.value=0.54;filter.connect(air);
    noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);
    const samples=noise.getChannelData(0),rand=randomSource(875);
    for(let i=0;i<samples.length;i++)samples[i]=rand()*2-1;
    const flow=ac.createBufferSource();
    flow.buffer=noise;flow.loop=true;flow.connect(filter);flow.start();
  }
  function update(p,on,mute){
    if(!ac)return;
    const t=ac.currentTime;
    const ease=(param,target)=>param.setTargetAtTime(target,t,0.086);
    const rpm=29+p.throttle*30+p.speed*0.2;
    for(const {ratio,o} of motor)ease(o.frequency,rpm*ratio);
    ease(master.gain,mute?0:0.38);
    ease(engine.gain,on?0.26+0.36*p.throttle:0);
    ease(air.gain,on?0.06+0.35*(p.speed/80)**2:0);
    ease(filter.frequency,220+9*p.speed);
  }
  function note(freq,at,length,type='sine',gain=0.28) {
    const env=ac.createGain(),o=ac.createOscillator();
    o.type=type;o.frequency.value=freq;
    o.connect(env);env.connect(master);
    env.gain.setValueAtTime(0,at);
    env.gain.linearRampToValueAtTime(gain,at+0.012);
    env.gain.exponentialRampToValueAtTime(0.0001,at+length);
    o.start(at);o.stop(at+length);
  }
  const tunes={fly:[330,494,659],route:[590],wheels:[392,523,659,784,1046],crash:[146,93,55],
    gate:[740,1109],drop:[587,740,880,1175],warning:[185],miss:[185,147],glide:[440,659],final:[494,587,784],
    stall:[261,261],release:[349,262]};
  function cue(key) {
    if(!ac || !tunes[key])return;
    const t=ac.currentTime;
    if(key==='crash'){
      const src=ac.createBufferSource(),env=ac.createGain();
      src.buffer=noise;src.playbackRate.value=0.27;
      src.connect(env);env.connect(master);
      env.gain.setValueAtTime(.74,t);
      env.gain.exponentialRampToValueAtTime(.001,t+1.5);
      src.start(t);src.stop(t+1.55);
    }
    tunes[key].forEach((hz,i)=>{
      const at=t+i*(key==='stall'?0.18:0.094);
      note(hz,at,key==='route'?0.12:0.41,key==='stall'?'triangle':'sine');
      if(hz>320)note(hz*2.002,at,0.27,'sine',0.075);
    });
  }
  return {wake,cue,update};
}
