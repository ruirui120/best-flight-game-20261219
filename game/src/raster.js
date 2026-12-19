// A small depth-buffered 3D renderer for Chrome configurations without WebGL.
// It consumes the very same triangles and cockpit camera as the GPU path.
import { axes, dot, sub, add, unit, transform, clamp, TAU, rgb, point } from './navigation.js';
import { buildSunskip, spinningPropeller } from './courier.js';
import { landscape } from './islands.js';
import { paintSkyDome, waveTexture } from './sky.js';

const pack=(r,g,b)=>0xff000000|(Math.min(255,b)<<16)|(Math.min(255,g)<<8)|Math.min(255,r);
const css=h=>'#'+h.toString(16).padStart(6,'0');
const bytes=c=>[c>>16,c>>8&255,c&255];
const near=.29;

function panorama(route,seed) {
  const dome=paintSkyDome(route,seed);
  const ctx=dome.getContext('2d',{willReadFrequently:true});
  const {width:w,height:h}=dome;
  ctx.globalCompositeOperation='destination-over';
  const x=w*(.5+Math.atan(route.sun[0])/TAU),y=940-Math.asin(unit(route.sun)[1])*w/TAU;
  const sun=ctx.createRadialGradient(x,y,0,x,y,328);
  for(const [p,c] of [[0,'#fffff1'],[.112,'#ffffc6'],[.115,'#fff38f'],[.27,'#ffdf76bb'],[1,'#ffb66500']])
    sun.addColorStop(p,c);
  ctx.fillStyle=sun;ctx.fillRect(0,0,w,h);
  const sky=ctx.createLinearGradient(0,223,0,940);
  sky.addColorStop(0,css(route.zenith));sky.addColorStop(.65,css(route.sky));
  sky.addColorStop(1,css(route.haze));
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
  ctx.globalCompositeOperation='source-over';
  const mist=ctx.createLinearGradient(0,857,0,937);
  mist.addColorStop(0,css(route.haze)+'00');mist.addColorStop(1,css(route.haze));
  ctx.fillStyle=mist;ctx.fillRect(0,857,w,h-857);
  return new Uint32Array(ctx.getImageData(0,0,w,h).data.buffer);
}

export function createRasterizer(canvas) {
  const ctx=canvas.getContext('2d',{alpha:false});
  const airframe=buildSunskip().data(),prop=spinningPropeller().data();
  let scene,lights,sky,waves,config,terrain,keyLight,sunDir,fog,haze,sea;
  let image,color,depth,width,height,f,cam,low;

  function survey(route,surveyed,seed) {
    config=route;terrain=surveyed;
    keyLight=unit(add(unit(route.sun),[.27,.87,-.27]));
    sunDir=unit(route.sun);
    fog=bytes(route.fog);haze=bytes(route.haze);sea=route.sea.map(bytes);
    sky=panorama(route,seed);
    waves=waveTexture(seed);
    scene=[];
    lights=landscape(route,terrain,seed,(mesh,center,radius,coarse)=>{
      scene.push({data:mesh.data(),center,radius,far:coarse?.data()});
    });
  }

  // Sort in screen y. Inverse depth is affine across the two spans of each
  // projected triangle, including steep cliffs that cross the camera plane.
  function triangle(ax,ay,az,bx,by,bz,cx,cy,cz,c,blend=1) {
    az=1/az; bz=1/bz; cz=1/cz;
    ax=ax*az*f+width*.5; bx=bx*bz*f+width*.5; cx=cx*cz*f+width*.5;
    ay=height*.5-ay*az*f; by=height*.5-by*bz*f; cy=height*.5-cy*cz*f;
    if((ax<0&&bx<0&&cx<0)||(ax>=width&&bx>=width&&cx>=width))return;
    let t;
    if(ay>by){t=ax;ax=bx;bx=t;t=ay;ay=by;by=t;t=az;az=bz;bz=t;}
    if(by>cy){t=bx;bx=cx;cx=t;t=by;by=cy;cy=t;t=bz;bz=cz;cz=t;}
    if(ay>by){t=ax;ax=bx;bx=t;t=ay;ay=by;by=t;t=az;az=bz;bz=t;}
    if(cy<=0 || ay>=height || cy===ay)return;
    const long=(cx-ax)/(cy-ay),dz=(cz-az)/(cy-ay);
    const base=bx-ax-long*(by-ay);
    if(Math.abs(base)<.001)return;
    const delta=(bz-az-dz*(by-ay))/base;
    for(let half=0;half<2;half++){
      const x0=half?bx:ax,y0=half?by:ay,y1=half?cy:by;
      const end=Math.min(Math.ceil(y1),height);
      if(y1===y0)continue;
      const slope=((half?cx:bx)-x0)/(y1-y0);
      for(let y=Math.max(0,Math.ceil(y0));y<end;y++){
        const edge=ax+long*(y-ay),other=x0+slope*(y-y0);
        const left=Math.max(0,Math.ceil(Math.min(edge,other)));
        const right=Math.min(width,Math.ceil(Math.max(edge,other)));
        let z=az+dz*(y-ay)+delta*(left-edge);
        for(let x=left,i=y*width+left;x<right;x++,i++,z+=delta){
          if(z<=depth[i])continue;
          if(blend===1) {
            depth[i]=z;color[i]=c;
          } else {
            const under=color[i],u=1-blend;
            color[i]=pack((c&255)*blend+(under&255)*u,((c>>8)&255)*blend+((under>>8)&255)*u,
              ((c>>16)&255)*blend+((under>>16)&255)*u);
          }
        }
      }
    }
  }
  function clipped(a,b,c,paint) {
    const coords=[];
    for(const [p,q] of [[a,b],[b,c],[c,a]]){
      if(p[2]>=near)coords.push(p);
      if((p[2]>=near)!==(q[2]>=near)){
        const k=(near-p[2])/(q[2]-p[2]);
        coords.push([p[0]+k*(q[0]-p[0]),p[1]+k*(q[1]-p[1]),near]);
      }
    }
    for(let i=2;i<coords.length;i++)triangle(...coords[0],...coords[i-1],...coords[i],paint);
  }

  function drawMesh(data,origin,frame,alpha=1) {
    const lit=!!frame, stride=lit?9:6;
    const offset=origin?sub(origin,cam.eye):cam.eye.map(x=>-x);
    const tx=dot(cam.basis[0],offset),ty=dot(cam.basis[1],offset),tz=dot(cam.basis[2],offset);
    const [u,v,w]=lit?cam.basis.map(b=>frame.map(a=>dot(a,b))):cam.basis;
    const glare=clamp(dot(cam.basis[2],sunDir))**8;
    const skyTint=fog.map((c,i)=>c+glare*(haze[i]-c)*.75);
    for(let i=0;i<data.length;i+=stride*3){
      const j=i+stride,k=j+stride;
      const ax=data[i],ay=data[i+1],az=data[i+2];
      const bx=data[j],by=data[j+1],bz=data[j+2];
      const cx=data[k],cy=data[k+1],cz=data[k+2];
      const z0=w[0]*ax+w[1]*ay+w[2]*az+tz,z1=w[0]*bx+w[1]*by+w[2]*bz+tz,z2=w[0]*cx+w[1]*cy+w[2]*cz+tz;
      if(z0<near&&z1<near&&z2<near)continue;
      const y0=v[0]*ax+v[1]*ay+v[2]*az+ty,y1=v[0]*bx+v[1]*by+v[2]*bz+ty,y2=v[0]*cx+v[1]*cy+v[2]*cz+ty;
      if(y0<-.51*z0&&y1<-.51*z1&&y2<-.51*z2)continue;
      const x0=u[0]*ax+u[1]*ay+u[2]*az+tx,x1=u[0]*bx+u[1]*by+u[2]*bz+tx,x2=u[0]*cx+u[1]*cy+u[2]*cz+tx;
      if((x0>.86*z0 && x1>.86*z1 && x2>.86*z2)||(x0<-.86*z0 && x1<-.86*z1 && x2<-.86*z2))continue;
      let paint;
      if(lit) {
        const n=transform(frame,[data[i+6],data[i+7],data[i+8]]);
        const l=clamp(.39*dot(n,keyLight)+.26*n[1]+.73,.46,1.15)*255;
        const rim=(1-Math.abs(dot(n,cam.basis[2])))**5*40;
        paint=pack(data[i+3]*l+rim,data[i+4]*l+rim*.65,data[i+5]*l+rim*.45);
      }else{
        const distance=Math.max(0,(z0+z1+z2)/3-55);
        const fogFactor=(1-Math.exp(-distance*.00097))*.94,base=255*(1-fogFactor);
        paint=pack(data[i+3]*base+skyTint[0]*fogFactor,data[i+4]*base+skyTint[1]*fogFactor,data[i+5]*base+skyTint[2]*fogFactor);
      }
      if(z0<near||z1<near||z2<near)clipped([x0,y0,z0],[x1,y1,z1],[x2,y2,z2],paint);
      else triangle(x0,y0,z0,x1,y1,z1,x2,y2,z2,paint,alpha);
    }
  }

  function skyAndSea(time) {
    const [u,v,w]=cam.basis,eye=cam.eye;
    const [deep,mid,pale]=sea;
    const {x0,z0,cell,nx,nz,heights}=terrain;
    const dx=u[0]/f,dy=u[1]/f,dz=u[2]/f;
    const normal=width/(2*f);
    for(let row=0;row<height;row++){
      const s=(height/2-row)/f;
      let x=w[0]+s*v[0]-normal*u[0],y=w[1]+s*v[1]-normal*u[1],z=w[2]+s*v[2]-normal*u[2];
      for(let i=row*width,end=i+width;i<end;i++,x+=dx,y+=dy,z+=dz) {
        if(y>=-.001){
          if(depth[i])continue;
          const latitude=Math.asin(clamp(y/Math.sqrt(x*x+y*y+z*z),-1,1));
          const px=(3072+Math.atan2(x,z)*977.84)|0,py=Math.max(0,(940-latitude*977.84)|0);
          color[i]=sky[px+py*6144];
          continue;
        }
        const inv=-y/eye[1];
        if(depth[i]>=inv)continue;
        depth[i]=inv;
        const d=1/inv,wx=eye[0]+x*d,wz=eye[2]+z*d;
        const a=(wx-x0)/cell,b=(wz-z0)/cell;
        let h=-40;
        if(a>=0&&a<nx-1&&b>=0&&b<nz-1) {
          const k=(a|0)+(b|0)*nx,fx=a-(a|0),fy=b-(b|0);
          h=(1-fy)*(heights[k]*(1-fx)+heights[k+1]*fx)+fy*(heights[k+nx]*(1-fx)+heights[k+nx+1]*fx);
        }
        const wave=waves[((wx*.14+time)&255)+(((wz*1.13+time)&255)<<8)]/255;
        const blue=.5+.33*Math.cos(wx*.012+wz*.004)+.12*Math.sin(wx*.035-wz*.013);
        const mist=clamp(d/2200), shoal=clamp(1+h/27);
        const bright=(1-mist)*(1-shoal)*(.84+.19*wave);
        const sun=clamp(1-4.8*Math.abs(x*sunDir[2]-z*sunDir[0]));
        const shimmer=(.09+wave*.17+Math.max(0,wave-.72)*2.5)*sun;
        const glitter=(shimmer+clamp(1.7-Math.abs(h+1.3+wave*1.6))*.8)*255*(1-mist);
        const a1=bright*blue,a2=bright*(1-blue),a3=shoal*(1-mist);
        color[i]=pack(mid[0]*a1+deep[0]*a2+pale[0]*a3+haze[0]*mist+glitter,
          mid[1]*a1+deep[1]*a2+pale[1]*a3+haze[1]*mist+glitter*.82,
          mid[2]*a1+deep[2]*a2+pale[2]*a3+haze[2]*mist+glitter*.48);
      }
    }
  }

  function gate(g,active,time) {
    const [px,py,z]=cam.project(point(g));
    if(z< -g.r)return;
    const [right,up,front]=cam.basis, [x,y,d]=sub(point(g),cam.eye);
    const sn=Math.sin(g.yaw),cs=Math.cos(g.yaw),distance=x*sn+d*cs;
    if(Math.abs(distance)<.01)return;
    const r=z>g.r*1.5?cam.f*g.r/z*1.73:3600;
    const a=Math.max(0,Math.floor((px-r)*width/1280)),b=Math.min(width,Math.ceil((px+r)*width/1280));
    const top=Math.max(0,Math.floor((py-r)*height/720)),bottom=Math.min(height,Math.ceil((py+r)*height/720));
    for(let v=top;v<bottom;v++){
      const h=(height/2-v)/f;
      for(let u=a;u<b;u++){
        const q=(u-width/2)/f,i=v*width+u;
        const vx=front[0]+q*right[0]+h*up[0],vz=front[2]+q*right[2]+h*up[2];
        const inv=(sn*vx+cs*vz)/distance;
        if(inv<=depth[i])continue;
        const X=((vx/inv-x)*cs-(vz/inv-d)*sn)/g.r;
        const Y=((front[1]+q*right[1]+h*up[1])/inv-y)/g.r;
        const len=X*X+Y*Y;
        if(len<.55||len>1.85)continue;
        const radius=Math.sqrt(len),edge=Math.abs(radius-1);
        let alpha,red,green,blue;
        if(active){
          const theta=Math.atan2(Y,X)/TAU;
          const cut=Math.abs((theta-time*.027+16)*12%1-.5);
          const arrow=Math.abs((theta*4+8.5)%1-.5);
          const lit=(edge<.055 && (cut>.435 || edge<.017)) || (Math.abs(radius-1.11)<.008 && cut>.08)
            || (arrow<.068 && Math.abs(radius-.786-arrow*1.16+.026*Math.sin(time*5))<.03);
          alpha=lit||edge<.055?1:.65*Math.exp(-edge*9);
          red=255;green=lit?255:edge<.035?213:130;blue=lit?165:12;
        }else{
          alpha=edge<.044?.94:.27*Math.exp(-edge*13);
          red=edge<.021?223:66;green=255;blue=228;
        }
        const bg=color[i],k=1-alpha;
        color[i]=pack(red*alpha+(bg&255)*k,green*alpha+((bg>>8)&255)*k,blue*alpha+((bg>>16)&255)*k);
      }
    }
  }

  function lightField(){
    ctx.globalCompositeOperation='lighter';
    const colors={teal:'#27ffd2',red:'#ff3909',gold:'#ffad37'};
    for(const {p,light,size} of lights){
      if(light==='beacon')continue;
      const [u,v,d]=cam.project(p),x=u*width/1280,y=v*height/720;
      if(d<3 || d>940 || x<0 || x>=width || y<0 || y>=height || depth[(y|0)*width+(x|0)]>1/(d-1))continue;
      const r=clamp(f*size*.5/d,1,6);
      const gradient=ctx.createRadialGradient(x,y,0,x,y,3*r);
      gradient.addColorStop(0,'#ffffff');gradient.addColorStop(.24,colors[light]);gradient.addColorStop(1,colors[light]+'00');
      ctx.fillStyle=gradient;ctx.fillRect(x-3*r,y-3*r,r*6,r*6);
    }
    ctx.globalCompositeOperation='source-over';
  }

  function render(camera,p,time,run){
    if(width!==canvas.width){
      width=canvas.width;height=canvas.height;
      low=width<1000;
      image=ctx.createImageData(width,height);
      color=new Uint32Array(image.data.buffer);
      depth=new Float32Array(width*height);
    }
    cam=camera;f=cam.f*width/1280;
    depth.fill(0);
    for(const tile of scene){
      const delta=sub(tile.center,cam.eye),z=dot(delta,cam.basis[2]);
      if(z+tile.radius<0 || z>3100 || Math.abs(dot(delta,cam.basis[0]))>z*.84+tile.radius*1.35)continue;
      const distance=Math.hypot(delta[0],delta[2]);
      if(!tile.far && distance>1300)continue;
      drawMesh(tile.far && distance>(low?640:1410)?tile.far:tile.data);
    }
    skyAndSea(time);
    drawMesh(airframe,point(p),axes(p.yaw,p.pitch,p.bank));
    for(let j=0;j<5;j++){
      const spin=p.bank+time*(19+p.throttle*50)+j*.318;
      drawMesh(prop,point(p),axes(p.yaw,p.pitch,spin),j?.11:.49);
    }
    if(run)for(let i=run.index+3;i>=run.index;i--){
      const g=run.route.goals[i];
      if(g?.kind==='gate'&&g.z-p.z<1120)gate(g,i===run.index,time);
    }
    ctx.putImageData(image,0,0);
    lightField();
    return lights;
  }
  return {survey,render};
}
