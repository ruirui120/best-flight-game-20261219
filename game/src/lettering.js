import { ctx, poly, gradient, label, postmark, ink, yellow, cream, line } from './graphics.js';

// Cut-letter sign on the fuselage of the post office fleet.
const letters=[
  [70,'M13 0H71L68 17H22V26H57L67 36V66L56 78H0L3 61H46V52H12L2 42V11Z'],
  [70,'M1 0H22V59H46V0H67V65L55 78H13L1 66Z'],
  [73,'M1 78V0H23L49 41V0H69V78H48L21 36V78Z'],
  [70,0],
  [72,'M1 0H22V30H27L46 0H71L45 37L70 78H44L27 47H22V78H1Z'],
  [26,'M2 0H23V78H2Z'],
  [71,'M1 0H59L70 12V42L58 54H23V78H1Z M23 17V37H48V17Z'],
];
const sign=new Path2D();
let width=0;
for(const [w,letter] of letters){
  sign.addPath(new Path2D(letter||letters[0][1]),new DOMMatrix().translate(width,0));
  width+=w+3;
}
export function sunskipSign(x,y,scale) {
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.transform(1,-.032,-.18,1,0,0);
  ctx.lineJoin='round';
  for(const [offset,color,weight] of [[9,'#031622',12],[5,'#ee5324',7],[0,'#062335',7]]) {
    ctx.save();ctx.translate(0,offset);
    ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.stroke(sign);ctx.restore();
  }
  ctx.fillStyle=gradient(0,-1,0,77,'#ffffed','#fff7d4','#ffda76');
  ctx.fill(sign,'evenodd');
  ctx.restore();
  const center=x+(width/2-9)*scale;
  ctx.save();ctx.translate(center,y+111*scale);ctx.scale(scale,scale);ctx.rotate(-.032);
  for(const s of [-1,1])for(let i=0;i<3;i++){
    const end=215-i*21;
    poly([[s*90,5*i-6],[s*end,5*i-6],[s*(end-12),5*i-3],[s*90,5*i-3]],yellow);
  }
  label('AIR POST',3,0,25,cream,'center',6.4);
  ctx.restore();
}
