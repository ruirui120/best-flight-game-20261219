import { clamp, mix, smooth, randomSource, rgb, tint, blend, cross, sub, unit, TAU } from './navigation.js';
import { Mesh } from './geometry.js';
import { buildAirfield, buildHarbour, buildStation, moorSailboat } from './settlements.js';

const cell = 12, span = 24;
const hash = (x,z,s) => {
  let v = Math.imul(x, 12582917) ^ Math.imul(z, 73937359) ^ s;
  v = Math.imul(v ^ (v >>> 16), 0x45d9f3b);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
};

function noise(x,z,s) {
  const i = Math.floor(x), j = Math.floor(z), u = smooth(x-i), v = smooth(z-j);
  return mix(mix(hash(i,j,s),hash(i+1,j,s),u),mix(hash(i,j+1,s),hash(i+1,j+1,s),u),v);
}

function coastlines(route,seed) {
  const rand = randomSource(seed+route.id*79);
  const isles = [];
  const canyon = route.id===1;
  const watercourse = [[0,route.start||0],...route.goals.map(g=>[g.x,g.z]),[0,route.strip+1700]];
  function channel(z){
    const i = Math.max(1,watercourse.findIndex(q=>q[1]>z));
    const [x0,z0] = watercourse[i-1], [x1,z1] = watercourse[i];
    return mix(x0,x1,smooth((z-z0)/(z1-z0)));
  }
  for(let side of [-1,1]){
    for(let z=-950; z<route.strip+1300; z+=canyon?180:225+rand()*220) {
      const r = 165+rand()*225;
      const off = canyon ? 195 : 200+rand()*330;
      const x = channel(z)+side*(r+off);
      const h = canyon ? 200+rand()*220 : 65+rand()**1.5*290;
      isles.push([x,z,r,r*(0.7+rand()),h]);
      if(!canyon && (z>720 || z<0))
        isles.push([channel(z)+side*(115+rand()*180),z+56,45+rand()*105,55+rand()*135,15+rand()*65]);
    }
    for(let z=-580; z<route.strip+1600;z+=330){
      isles.push([side*(980+rand()*410),z,312+rand()*364,320+rand()*419,260+rand()*580]);
    }
  }
  isles.push([-227,463,166,193,77],[-362,658,193,204,155],
    [247,510,149,180,49],[397,614,170,263,158],[243,308,69,53,21],
    [-76,766,107,113,47],[457,1180,190,249,148]);
  // Bucket islands so constructing a vertex touches only nearby formations.
  const slices = new Map();
  return (x,z) => {
    const row = Math.floor(z/220);
    if(!slices.has(row)) slices.set(row,isles.filter(a=>Math.abs(a[1]-row*220-110)<a[3]*1.3+135));
    const rough = noise(x/71,z/71,seed)-0.5;
    const rock = noise(x/21,z/21,seed)-0.5;
    const a = x + rough*39, b = z + 36*(noise(x/93,z/116,seed+3)-0.5);
    let y=-31;
    for(const [cx,cz,w,l,h] of slices.get(row)){
      const d = ((a-cx)/w)**2+((b-cz)/l)**2;
      if(d>1.65) continue;
      const k=1-Math.sqrt(d)+0.09*rough+0.05*rock;
      const slope = canyon ? smooth(k*4.1) * 0.74 + k*0.26 : smooth(k*5)*0.28 + k*0.72;
      const elev = k < 0 ? k * 115 : h*(slope+rock*0.07+rough*0.21);
      y=Math.max(y,elev);
    }
    if(canyon && y>40) y+=Math.sin(y*0.13)*4;
    if(!canyon) {
      const altitude=route.id===2 ? 0.34 : 0.47;
      y = y<58 ? y : 58+(y-58)*altitude;
      if(x>0 && z<1550) y *= 0.77;
    }
    if(y>210)y+=rough*20;
    const width = Math.abs(x-channel(z));
    const limit = canyon ? 68 : 78;
    y = mix(-26,y,smooth((width-limit)/(canyon?40:49)));
    const shelf = (d,flat,edge,height) => {
      const k = smooth((d-flat)/edge);
      if(k<1) y = mix(height,y,k);
    };
    if(route.id===0){
      shelf(Math.hypot(x+179,z-438),27,54,68);
      shelf(Math.hypot((x-183)*1.3,z-473),47,56,22);
    }
    for(const p of route.pads) shelf(Math.hypot(x-p.x,z-p.z),94,48,11);
    shelf(Math.hypot(Math.max(0,Math.abs(x)-113),Math.max(0,Math.abs(z-route.strip-167)-198)),26,60,8);
    return y;
  };
}

export function surveyIslands(route, seed) {
  const sample = coastlines(route,seed);
  const x0=-1440, z0=-864, nx=241, nz=1+span*Math.ceil((route.strip+2000)/(cell*span));
  const heights=new Float32Array(nx*nz);
  for(let j=0;j<nz;j++) for(let i=0;i<nx;i++) heights[i+j*nx]=sample(i*cell+x0,j*cell+z0);
  function ground(x,z) {
    const u=(x-x0)/cell, v=(z-z0)/cell;
    const i=Math.floor(u), j=Math.floor(v);
    if(i<0 || j<0 || i>=nx-1 || j>=nz-1) return -40;
    const k=i+j*nx, a=heights[k], b=heights[k+1], c=heights[k+nx], d=heights[k+nx+1];
    const s=u-i, t=v-j;
    return s+t<1 ? a+s*(b-a)+t*(c-a) : d+(1-s)*(c-d)+(1-t)*(b-d);
  }
  return {ground,heights,nx,nz,x0,z0,cell};
}

function fir(m,x,y,z,h,pigment,rand) {
  const w=h*(0.13+rand()*0.14); let a=rand()*TAU;
  for(let i=0;i<4;i++){
    const base=t=>[x+w*Math.cos(t),y,z+w*Math.sin(t)];
    const c=tint(pigment,0.82+0.35*Math.cos(a+0.7));
    m.tri(base(a),base(a+TAU/4),[x,y+h,z],c);
    a+=TAU/4;
  }
  if(h>11) {
    m.pole(x,y+h*0.29,z,h*0.83,w*0.78,0,tint(pigment,1.15),5);
  }
}

export function landscape(route, survey, seed, upload) {
  const {nx,nz,x0,z0,heights,ground} = survey;
  const [dark,light] = route.turf.map(rgb), [shadow,sunlit] = route.stone.map(rgb);
  const [pine,birch]=route.trees.map(rgb);
  const rand=randomSource(seed*43+327);
  const dusk=route.id===2, canyon=route.id===1;
  const distant=randomSource(seed*51);
  function face(m,a,b,c,coarse=false) {
    const variation=coarse?distant:rand;
    const h=(a[1]+b[1]+c[1])/3;
    if(h < -23) return;
    const n=unit(cross(sub(b,a),sub(c,a)));
    const slope=Math.abs(n[1]);
    const lightness=clamp(0.46+0.46*(n[0]*route.sun[0]*1.7+n[2]*0.5)+variation()*0.18);
    const mottled=noise(a[0]/105,a[2]/105,seed+2);
    let col;
    if(h<3.2) col=blend(rgb(0xc6a16d),rgb(0xffedb7),variation()*0.55+0.4);
    else if(h>215+variation()*48 && slope>0.54 && !canyon)
      col=blend(rgb(0x7f9fca),rgb(0xfff7e6),lightness);
    else if(slope<(canyon?0.78:0.71) || h>156+variation()*48){
      col=blend(shadow,sunlit,clamp(lightness*1.1-0.17+0.14*Math.cos(h*(canyon?0.24:0.11))));
    } else {
      const t=mottled*0.68+variation()*0.19+lightness*0.2;
      col=tint(blend(dark,light,t),0.53+0.63*lightness);
    }
    m.tri(a,b,c,dusk?blend(tint(col,0.79),[0.31,0.21,0.56],0.18):col);
    if(coarse || h<5 || h>260 || slope<0.68 || Math.abs(a[0])>830 || rand()>(canyon?0.04:0.35)*(1.2-mottled)) return;
    const x=a[0], z=a[2];
    if(Math.abs(x)<142 && z>route.strip-70 && z<route.strip+440) return;
    if(route.pads.some(p=>Math.hypot(p.x-x,p.z-z)<92)) return;
    if(route.id===0 && (Math.hypot(x+179,z-438)<29 || Math.hypot(x-183,z-473)<54)) return;
    const H=5+rand()**2*18;
    const y=a[1]-1.7;
    fir(m,x,y,z,H,blend(pine,birch,rand()**2),rand);
    if(slope>0.96){
      m.tri([x-3,y+2,z],[x+3,y+2,z],[x-0.4*H,y+2,z-H],tint(col,0.6));
    }
  }
  for(let J=0;J<nz-1;J+=span) for(let I=0;I<nx-1;I+=span) {
    const chunk=new Mesh();
    let maxH=0;
    const vert=(i,j)=>[x0+i*cell,heights[i+j*nx],z0+j*cell];
    for(let j=J;j<J+span;j++) for(let i=I;i<I+span;i++) {
      const a=vert(i,j), b=vert(i+1,j), c=vert(i,j+1), d=vert(i+1,j+1);
      maxH=Math.max(maxH,a[1],b[1],c[1],d[1]);
      face(chunk,a,c,b); face(chunk,b,c,d);
    }
    if(!chunk.vertices.length)continue;
    // A second relief for reflections and distant hills. Preserve every edge
    // sample so adjacent tiles always meet even at different detail levels.
    const relief=new Mesh(), step=4;
    for(let j=J;j<J+span;j+=step) for(let i=I;i<I+span;i+=step){
      const border=[];
      for(const [x,z,dx,dz] of [[i,j,0,1],[i,j+step,1,0],[i+step,j+step,0,-1],[i+step,j,-1,0]]){
        const edge=(!dx && (x===I || x===I+span)) || (!dz && (z===J || z===J+span));
        for(let k=0;k<step;k+=edge?1:step)border.push(vert(x+k*dx,z+k*dz));
      }
      if(border.length===4){
        face(relief,border[0],border[1],border[3],true);
        face(relief,border[3],border[1],border[2],true);
      }else{
        const center=vert(i+step/2,j+step/2);
        border.forEach((a,k)=>face(relief,center,a,border[(k+1)%border.length],true));
      }
    }
    upload(chunk,[x0+cell*(I+span/2),maxH/2,z0+cell*(J+span/2)],222+maxH*0.35,relief);
  }
  const points=[];
  const place=(builder,x,z,range=200)=>{
    const m=new Mesh();
    builder(m);
    upload(m,[x,36,z],range);
  };
  if(!route.id) place(m=>buildHarbour(m,points),0,445,470);
  for(const p of route.pads) place(m=>buildStation(m,p,points),p.x,p.z);
  place(m=>buildAirfield(m,route.strip,points,dusk),0,route.strip+180,490);
  for(const [x,z,s] of [[-64,345,0.93],[89,385,1.12],[66,411,0.57],[-58,605,0.62],[97,698,1.1],[-82,641,1.35]]) {
    if(ground(x,z)<-1) place(m=>moorSailboat(m,x,z,s),x,z,70);
  }
  for(let i=0;i<74;i++) {
    const z=700+rand()*(route.strip-620), x=(rand()-0.5)*770;
    if(ground(x,z)<-9 && Math.abs(x)>82) place(m=>moorSailboat(m,x,z,rand()+0.6),x,z,50);
  }
  return points;
}
