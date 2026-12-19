import { Mesh } from './geometry.js';
import { TAU, rgb, blend, unit, mix, tint } from './navigation.js';

const red=0xf13b18, flame=0xff5b1e, bone=0xfff3ca, black=0x142434, rim=0x3e4e52;
const brass=0xffbb34, wine=0xad2017;

// Cross sections along the centreline, each [station, beam, height, centre].
function skin(m,stations,finish,steps=32) {
  const point=([z,w,h,y],t)=>[Math.sin(t)*w,y+Math.cos(t)*h,z];
  for(let i=1;i<stations.length;i++) {
    const a=stations[i-1],b=stations[i];
    for(let j=0;j<steps;j++) {
      const u=j*TAU/steps, v=(j+1)*TAU/steps;
      const h=Math.cos((u+v)/2);
      const c=finish(i,j,h);
      if(c==null) continue;
      const slope=(a[1]-b[1])/(b[0]-a[0]);
      const normal=unit([Math.sin((u+v)/2),h,slope]);
      m.quad(point(a,u),point(a,v),point(b,v),point(b,u),c,normal);
    }
  }
}

function airframe(m){
  skin(m,[[-5.7,0.05,0.1,0.25],[-5.35,0.19,0.31,0.25],[-4.75,0.27,0.39,0.24],
    [-4.46,0.31,0.42,0.23],[-4.36,0.33,0.44,0.225],[-3.96,0.39,0.48,0.21],
    [-2.65,0.63,0.67,0.13],[-1.65,0.82,0.83,0.06],[-0.6,0.97,0.94,0.05],
    [1.1,1,1,0],[2.46,0.97,0.97,0],[2.53,0.95,0.96,0]],
    (i,j,h)=>i===3||i===5 ? bone : h < -0.5 ? black : h<0.04 ? bone : h<0.26 ? wine : flame);
  skin(m,[[2.45,0.96,0.96,0],[2.57,1.01,1.01,0],[2.67,1.02,1.02,0],
    [3.48,1.02,1.02,0],[3.66,0.95,0.95,0],[3.74,0.83,0.83,0],[3.76,0,0,0]],
    i=>[0,black,bone,red,flame,brass,black][i]);
  for(let j=0;j<9;j++){
    const u=j*TAU/9;
    m.tube([0,0,3.8],[0.73*Math.cos(u),0.73*Math.sin(u),3.8],0.095,0.14,rim,7);
  }
  m.tube([0,0,3.77],[0,0,4.19],0.35,0.3,black);
  m.tube([0,0,4.18],[0,0,4.58],0.34,0.1,brass,20);

  // Curved rear quarter lights, windscreen and narrow cream canopy hoops.
  const cabin=[[-2.62,0.33,0.23,0.65],[-2.15,0.52,0.66,0.65],[-2.03,0.54,0.75,0.65],
    [-1.13,0.75,1.03,0.65],[-1.04,0.76,1.05,0.65],[-0.23,0.8,1.08,0.65],
    [-0.16,0.8,1.08,0.65],[0.86,0.79,1.04,0.65],[0.98,0.78,1.01,0.65],
    [1.72,0.69,0.54,0.65],[1.8,0.66,0.45,0.65],[2.13,0.49,0.28,0.65]];
  skin(m,cabin,(i,j,h)=>{
    if(h<0) return null;
    if(i===1||i===11) return red;
    if(!(i%2) || j===0 || j===23 || h<0.16) return i===6?black:bone;
    return blend(rgb(0x072233),rgb(i===9?0x99ebed:0x3fa4bf),h**3);
  },24);
  for(const s of [-1,1]) {
    for(let i=0;i<4;i++){
      m.box(0.97*s,0.085,1.55+i*0.21,0.075,0.36,0.085,black);
    }
    m.tube([0.75*s,-0.39,1.96],[0.9*s,-0.68,1.29],0.13,0.12,black,9);
    m.tube([0.48*s,0.85,-1.67],[0.76*s,0.83,-0.64],0.04,0.04,brass);
  }
  m.tube([0,0.56,-3.15],[0,1.34,-3.31],0.039,0.017,black,8);
  m.pole(0,1.32,-3.31,0.07,0.04,0.03,bone);
}

// Taper and dihedral are applied to the flaps, inspection panels and livery
// in the same coordinates as the cambered wing skin.
function wing(m,s,tail) {
  const span=tail?2.76:7.42;
  const form=(r,v,e=0,under=false)=>{
    const x=s*r*span, tip=Math.max(0,(r-0.935)/0.065)**2;
    const chord=tail?1.88-0.74*r-0.49*tip:3.22-1.38*r-0.86*tip;
    const z=(tail?-4.4-r*0.54:0.64-0.47*r)+(v-0.5)*chord;
    const width=(1-r*0.51)*(tail?0.19:0.43);
    const y=(tail?0.25+0.13*r:-0.29+0.72*r)+(under?-0.36:0.74)*Math.sin(v*Math.PI)*width;
    return [x,y+e,z];
  };
  const marks=tail?[0,0.54,0.64,0.75,0.935,0.97,1]:[0.06,0.16,0.32,0.55,0.665,0.707,0.744,0.882,0.935,0.964,0.99,1];
  const ribs=[0,0.18,0.21,0.45,0.72,0.91,1];
  for(let i=1;i<marks.length;i++){
    const low=marks[i-1],high=marks[i];
    const stripe=tail? i===3 : i===5 || i===7 || i===8;
    for(let j=1;j<ribs.length;j++) {
      const a=ribs[j-1],b=ribs[j];
      for(const lower of [true,false]) {
        const pt=(r,v)=>form(r,v,0,lower);
        const c=j===2&&i<marks.length-2?wine : stripe?bone : j===6?flame : red;
        const n=unit([-s*0.09,lower?-1:1,(a+b-1)*0.59]);
        m.quad(pt(low,a),pt(high,a),pt(high,b),pt(low,b),lower?tint(rgb(c),0.74):c,n);
      }
    }
    if(i>=marks.length-3) continue;
    for(const v of [0.202,0.88]) {
      m.quad(form(low,v,0.014),form(high,v,0.014),form(high,v+0.009,0.014),form(low,v+0.009,0.014),0x882625,[0,1,0]);
    }
    if(!tail) for(const r of [low+0.012, high-0.012]) {
      for(const v of [0.16,0.225,0.86]) {
        const [x,y,z]=form(r,v,0.018);
        m.pole(x,y,z,0.008,0.014,0.014,bone,5);
      }
    }
  }
  if(tail) return;
  m.tube(form(0.996,0.3),form(0.996,0.74),0.078,0.095,s<0?0xff2200:0x1effb2,10);
  // Golden postmark on a midnight roundel.
  const [x,y,z]=form(0.467,0.55,0.044);
  for(const [r,c,h] of [[0.73,bone,0],[0.63,black,0.018],[0.385,brass,0.04]]){
    m.pole(x,y+h,z,0.01,r,r,c,36);
  }
  for(const side of [-1,1]) for(let j=0;j<3;j++) {
    const z0=z+0.174-j*0.15;
    m.quad([x+side*0.22,y+0.061,z0],[x+side*(1.13-j*0.17),y+0.061,z0+0.13],
       [x+side*(1.25-j*0.17),y+0.061,z0+0.245],[x+side*0.22,y+0.061,z0+0.11],bone,[0,1,0]);
  }
}

function rudder(m) {
  const rows=[[0.42,-5.57,-2.62],[1.05,-5.62,-3.53],[1.19,-5.63,-3.78],
    [1.55,-5.65,-4.03],[1.72,-5.66,-4.12],[2.09,-5.68,-4.36],
    [2.42,-5.58,-4.59],[2.53,-5.38,-4.83]];
  for(let i=1;i<rows.length;i++){
    const [a,u,v]=rows[i-1],[b,w,t]=rows[i];
    for(const s of [-1,1]) {
      const x=s*0.083;
      m.quad([x,a,u],[x,b,w],[x,b,t],[x,a,v],i===3||i===5?bone:red,[s,0,0]);
      m.quad([x*1.04,a,u+0.21],[x*1.04,b,w+0.21],[x*1.04,b,w+0.24],[x*1.04,a,u+0.24],wine,[s,0,0]);
    }
    m.quad([-0.083,a,u],[0.083,a,u],[0.083,b,w],[-0.083,b,w],i===3||i===5?bone:red,[0,0,-1]);
    m.quad([-0.083,a,v],[0.083,a,v],[0.083,b,t],[-0.083,b,t],flame,[0,0,1]);
  }
  m.tube([0,2.49,-5.42],[0,2.5,-4.82],0.073,0.072,bone,8);
}

export function buildSunskip() {
  const m=new Mesh(true);
  airframe(m);
  rudder(m);
  for(const s of [-1,1]){
    wing(m,s,false);
    wing(m,s,true);
    const axle=[s*1.38,-1.62,1.1];
    m.tube([s*0.4,-0.3,0.42],axle,0.11,0.08,rim);
    m.tube([s*0.88,-0.2,1.63],axle,0.09,0.068,bone);
    m.tube([s*1.22,-1.62,1.1],[s*1.54,-1.62,1.1],0.46,0.46,black,20);
    m.tube([s*1.2,-1.62,1.1],[s*1.56,-1.62,1.1],0.245,0.245,brass,14);
  }
  m.tube([0,-0.09,-4.7],[0,-0.59,-5],0.077,0.055,rim);
  m.tube([-0.115,-0.66,-5],[0.115,-0.66,-5],0.19,0.19,black,16);
  return m;
}

export function spinningPropeller() {
  const m=new Mesh(true);
  for(let i=0;i<3;i++) {
    const a=i*TAU/3;
    const p=(r,w)=>[Math.cos(a)*r+Math.sin(a)*w, Math.sin(a)*r-Math.cos(a)*w,4.07];
    for(const [r,t,w,c] of [[0.2,1.68,0.128,black],[1.68,1.87,0.11,brass],[1.87,1.94,0.08,bone]]) {
      m.quad(p(r,-w),p(t,-w),p(t,w),p(r,w),c,[0,0,1]);
    }
  }
  return m;
}
