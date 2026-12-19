import { TAU, rgb, tint } from './navigation.js';

function cottage(m,x,y,z,w,h,d,angle,roof,wall=0xffedc3,glass=0x395267) {
  const e=w/2+0.6, l=d/2+0.7;
  m.place(x,y,z,angle).box(0,h/2,0,w,h,d,wall);
  const peak=h+w*0.31;
  for(const s of [-1,1]){
    m.tri([-e,h,d*s/2],[e,h,d*s/2],[0,peak,d*s/2],wall);
    m.quad([0,peak,-l],[0,peak,l],[s*e,h,l],[s*e,h,-l],tint(rgb(roof),s>0?1.13:0.79));
    for(let i=-1;i<=1;i+=2) m.box(i*w*0.26,h*0.58,s*d*0.5,1.5,2,0.19,glass);
    for(let i=-1;i<=1;i++) m.box(s*w/2,h*0.57,i*d*0.31,0.18,2,1.7,glass);
  }
  m.box(w*0.26,h+1,-d*0.2,1.4,4.3,1.2,0x9d6746);
  m.place();
}

function lighthouse(m,x,y,z,s,points){
  m.place(x,y,z);
  const tower=(a,h,r,R,c)=>m.pole(0,a*s,0,h*s,r*s,R*s,c,16);
  tower(-1,3,11,10,0x625856);
  tower(2,12,8,7,0xfff7df);
  tower(14,9,7,6.2,0xe24427);
  tower(23,9,6.2,5.5,0xfff9dc);
  tower(32,7,5.5,5,0xf44826);
  tower(39,1.5,7.2,7.2,0x263445);
  tower(40.5,7,4.7,4.7,0xffec97);
  tower(47.5,1.2,5.7,5.7,0x313846);
  tower(48.7,5,5.9,0.3,0xf64a25);
  tower(53.7,3,0.26,0.16,0x323849);
  for(let i=0;i<12;i++){
    const u=Math.cos(i*TAU/12)*s,v=Math.sin(i*TAU/12)*s;
    m.pole(4.7*u,40*s,4.7*v,8*s,0.18,0.18,0x413735,5);
    m.pole(6.8*u,40*s,6.8*v,2*s,0.12,0.12,0x333a4d,4);
  }
  for(let a=8;a<36;a+=9) m.box(0,a*s,(a*0.085-8.35)*s,1.5*s,2.7*s,0.65*s,0x233648);
  m.place();
  points.push({p:[x,y+44*s,z],size:12*s,light:'beacon'});
}

export function buildHarbour(m,points){
  lighthouse(m,-179,68,438,1.18,points);
  cottage(m,-158,67,434,12,8,14,0.16,0xe64624);
  cottage(m,-176,67,418,9,5,16,1.57,0xf0602a);
  for(let i=0;i<9;i++){
    const x=160+(i%3)*21, z=450+Math.floor(i/3)*24;
    cottage(m,x,21,z,10+i%4,6+i%3,13,0.35+i%2, [0xde482c,0x2b6080,0xf1783c,0xae3727][i%4]);
  }
  m.pole(186,21,513,21,4.7,4.2,0xffeccc,6);
  m.pole(186,42,513,15,5.3,0,0xb52c20,6);
  m.box(105,2,464,68,2,7,0x814635);
  m.box(78,2,464,8,2,50,0xa76645);
  for(let j=0;j<7;j++) m.pole(75,-2,440+j*8,7,0.65,0.7,0x474250,6);
}

export function buildStation(m,p,points) {
  const {x,y,z}=p;
  for(let i=0;i<4;i++) {
    const a=i*TAU/4;
    cottage(m,x+72*Math.sin(a),10.4,z+72*Math.cos(a),12,7,17,a,0xec5424);
  }
  m.pole(x,11,z,0.3,p.r+3,p.r+3,0x35495b,64);
  for(const [r,col,dy] of [[1,0x42efd2,0],[0.93,0x20465a,0.05],[0.63,0xfce5a5,0.1],[0.55,0xe2532d,0.15],[0.3,0xffdf74,0.2]]){
    m.pole(x,11.4+dy,z,0.11,p.r*r,p.r*r,col,64);
  }
  for(let i=0;i<8;i++){
    const a=i*TAU/8;
    points.push({p:[x+Math.sin(a)*p.r,y+0.2,z+Math.cos(a)*p.r],size:3,light:'teal'});
  }
}

// A dashed centreline, threshold piano keys, runway 36 numerals and approach strobes.
export function buildAirfield(m,z,points,dusk) {
  const white=0xfff6d4;
  // Breakwater beneath the approach lights, with a cap and timber fenders.
  m.box(0,3.4,z-67,261,8.8,24,0x65595e);
  m.box(0,7.8,z-78,263,1.1,4,0xb19a81);
  m.box(0,0.65,z-79,261,1.6,1.6,0x343945);
  for(let j=-12;j<=12;j++){
    m.box(j*10,3.6,z-80,1.1,9.2,1.6,0x343444);
    m.box(j*10,7.3,z-80.3,1.4,1.1,1.8,0xd08843);
    if(j%2===0)m.box(j*10,5.7,z-80.3,1.4,1.1,1.8,0xeee2b8);
  }
  m.box(-73,8.03,z+157,58,.2,250,0x4e555e);
  m.box(78,8.03,z+211,31,.2,195,0x4e555e);
  m.box(0,8.13,z+166,88,0.42,350,0x192c40);
  m.box(0,8.39,z+166,78,0.2,350,0x384253);
  const paint=(x,d,w,h,color=white)=>m.box(x,8.53,z+d,w,0.05,h,color);
  for(let s of [-1,1]){
    paint(s*38,166,1.2,348);
    for(let k=0;k<6;k++) {
      paint(s*(5+k*5),8,3.1,18);
      paint(s*(5+k*5),326,3.1,15);
    }
    for(let k=0;k<2;k++)paint(s*22,72+k*191,6.2,22);
    for(let i=0;i<=22;i++){
      const d=i*15;
      m.pole(s*41,8,z+d,1.1,0.32,0.27,0xffb236,6);
      points.push({p:[s*41,9.4,z+d],size:2.3,light:i<2?'teal':i>19?'red':'gold'});
    }
    for(let j=1;j<=9;j++){
      const d=-j*16;
      m.pole(28*s,-1,z+d,9.6,0.36,0.36,0x8c433a,5);
      points.push({p:[28*s,9,z+d],size:1.44,light:'teal'});
    }
  }
  for(let i=0;i<12;i++)paint(0,58+22*i,1.4,11);
  for(const x of [-8,8]){
    for(const d of [24,34,44]) paint(x,d,10,2.5);
    paint(x+4,29,2.35,11);
    paint(x+(x<0?4:-4),39,2.35,11);
    if(x>0) paint(x-4,29,2.35,11);
  }
  for(let i=0;i<3;i++){
    const d=z+72+i*72;
    cottage(m,-93,7.8,d,38,17,51,1.57,0x31718b,0xe9954d,dusk?0xffcf58:0x234557);
    m.box(-67,15,d,1.2,14,31,0x223547);
    m.box(-93,14,d-19.4,48,11.9,1.6,0x954931);
    for(let j=-4;j<=4;j++){
      m.box(-93+j*5.4,15.7,d-20.3,5.3,15.5,0.6,0x425366);
      m.box(-93+j*5.4,20.5,d-20.7,4.5,2.7,0.5,dusk?0xffc063:0x90d5db);
      m.box(-93+j*5.4,13,d-20.69,4.8,8.7,0.5,0x23364e);
    }
    m.box(-93,23.9,d-20.7,53,1.3,3,white);
    m.box(-93,9.2,d-20.6,53,1.3,1,0xfb8528);
    for(const k of [-1,1]){
      m.box(-93+k*25.5,16.2,d-20.48,2.3,16.6,2.1,0xee6c33);
      m.box(-93+k*25.5,23.4,d-21,2,1.3,2,0xffbf62);
      points.push({p:[-93+k*25.5,23.4,d-22.1],size:2.5,light:'gold'});
    }
  }
  m.box(83,14.4,z+98,33,13,29,0xca7549);
  m.box(83,21.3,z+98,35,1.8,31,0x3d576b);
  for(let j=0;j<6;j++)m.box(71+j*4.5,16,z+83,3.2,4,1,dusk?0xffdd89:0x27495a);
  m.pole(80,8,z+95,26,6,5.5,0xffeedb,8);
  m.pole(80,34,z+95,4,6,12,0xf05437,8);
  m.pole(80,38,z+95,7,12,13,0x16354a,8);
  m.pole(80,45,z+95,2,14,14,0xffede5,8);
  m.pole(80,47,z+95,9,0.45,0.27,0xff6f41,7);
  points.push({p:[80,56,z+95],size:4,light:'red'});
  for(let i=0;i<8;i++){
    const a=(i+0.5)*TAU/8;
    const k=Math.sin(a)*11.75, b=Math.cos(a)*11.75;
    m.place(80+k,41,z+95+b,a).box(0,0,0,8,3.4,0.45,0xffd272);
    m.place();
    points.push({p:[80+1.1*k,41,z+95+1.1*b],size:3,light:'gold'});
  }
  for(let i=0;i<4;i++) cottage(m,101,8,z+172+37*i,17,9,27,0,0xcf5335,0xffdda1,0xffe066);
  m.pole(-54,8,z+5,16,0.22,0.18,0xe7e3cc,6);
  for(let i=0;i<5;i++) m.tube([-54-i*1.6,24-i*0.3,z+5],[-55.6-i*1.6,23.7-i*0.3,z+5],1.4-i*0.15,1.25-i*0.15,i%2?white:0xfa4315,8);
}

export function moorSailboat(m,x,z,s) {
  m.place(x,0,z,x*0.7);
  m.box(0,s,0,3.6*s,1.9*s,12*s,0xfdf1c2);
  m.box(0,1.74*s,0,3.7*s,0.7*s,12.1*s,0x943627);
  m.pole(0,0,0,19*s,0.16,0.1,0x573433,5);
  m.tri([0,3*s,0],[0,19*s,0],[4*s,3*s,7*s],0xfff5cb);
  m.tri([0,3*s,-7*s],[0,4*s,-s],[0,15.5*s,-s],0xf27241);
  m.place();
}
