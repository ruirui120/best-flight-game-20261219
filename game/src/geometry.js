import { add, sub, scale, unit, cross, tint, rgb, TAU, transform, axes } from './navigation.js';

// Packed triangles. Scenery has baked colours. The aeroplane also carries
// surface normals, so its light and reflections move as the pilot banks.
export class Mesh {
  constructor(lit = false) {
    this.vertices = [];
    this.lit = lit;
    this.offset = [0,0,0];
    this.frame = null;
  }
  place(x=0,y=0,z=0,turn=0) {
    this.offset = [x,y,z];
    this.frame = turn ? axes(turn) : null;
    return this;
  }
  local(p) {
    return add(this.offset, this.frame ? transform(this.frame,p) : p);
  }
  vertex(p, color, n) {
    const q=this.frame?transform(this.frame,p):p, b=this.offset;
    this.vertices.push(q[0]+b[0],q[1]+b[1],q[2]+b[2],color[0],color[1],color[2]);
    if (this.lit) this.vertices.push(n[0],n[1],n[2]);
  }
  tri(a,b,c,paint,n) {
    const col = typeof paint === 'number' ? rgb(paint) : paint;
    if (this.lit && !n) n = unit(cross(sub(b,a),sub(c,a)));
    this.vertex(a,col,n);
    this.vertex(b,col,n);
    this.vertex(c,col,n);
  }
  quad(a,b,c,d,paint,n) {
    this.tri(a,b,c,paint,n);
    this.tri(c,d,a,paint,n);
  }
  box(x,y,z,w,h,d,paint) {
    const col = typeof paint === 'number' ? rgb(paint) : paint;
    const [a,b,c,f,g,k,l,m] = [-1,1].flatMap(j =>
      [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,s]) => [x+w*i/2,y+j*h/2,z+d*s/2]));
    this.quad(g,k,l,m,col,[0,1,0]);
    this.quad(a,b,k,g,tint(col,0.77),[0,0,-1]);
    this.quad(c,f,m,l,tint(col,0.92),[0,0,1]);
    this.quad(b,c,l,k,tint(col,0.88),[1,0,0]);
    this.quad(f,a,g,m,tint(col,0.62),[-1,0,0]);
    this.quad(a,b,c,f,tint(col,0.55),[0,-1,0]);
  }
  tube(a,b,r1,r2,paint,sides=10,caps=true) {
    const dir = unit(sub(b,a)), col = typeof paint === 'number' ? rgb(paint) : paint;
    const u = unit(cross(dir, Math.abs(dir[1]) < 0.9 ? [0,1,0] : [0,0,1]));
    const v = cross(dir,u);
    const rim = i => add(scale(u,Math.cos(i*TAU/sides)),scale(v,Math.sin(i*TAU/sides)));
    let p = add(a,scale(u,r1)), q = add(b,scale(u,r2));
    for(let i=1;i<=sides;i++){
      const n = rim(i), t = add(a,scale(n,r1)), s = add(b,scale(n,r2));
      const norm = rim(i-0.5);
      const shade = this.lit ? col : tint(col,0.82 + norm[0]*0.23 + norm[1]*0.16);
      if(r2) this.tri(p,q,s,shade,norm);
      this.tri(p,s,t,shade,norm);
      if(caps && r2) this.tri(q,s,b,col,dir);
      if(caps && r1 && this.lit) this.tri(t,p,a,col,scale(dir,-1));
      p=t; q=s;
    }
  }
  pole(x,y,z,h,r,R,c,n=10) {
    this.tube([x,y,z],[x,y+h,z],r,R,c,n);
  }
  data() { return new Float32Array(this.vertices); }
}
