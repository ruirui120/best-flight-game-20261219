import { axes, add, scale, sub, dot, unit, rgb, point, transform, clamp } from './navigation.js';
import { buildSunskip, spinningPropeller } from './courier.js';
import { landscape } from './islands.js';
import { paintSkyDome, waveTexture } from './sky.js';
import { meshVertex, meshFragment, quadVertex, seaFragment, skyFragment, gateFragment, gateVertex,
  lightsVertex, lightsFragment } from './shaders.js';
import { Mesh } from './geometry.js';
import { createRasterizer } from './raster.js';

function program(gl,vertex,fragment) {
  const link=gl.createProgram();
  for(const [kind,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader=gl.createShader(kind);
    gl.shaderSource(shader,src);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(link,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(link);
  if(!gl.getProgramParameter(link,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(link));
  const locations={};
  for(let i=0;i<gl.getProgramParameter(link,gl.ACTIVE_UNIFORMS);i++){
    const key=gl.getActiveUniform(link,i).name;
    locations[key]=gl.getUniformLocation(link,key);
  }
  return (values,integer={})=>{
    gl.useProgram(link);
    for(const [key,loc] of Object.entries(locations)){
      if(key in integer) {gl.uniform1i(loc,integer[key]);continue;}
      const v=values[key];
      if(v==null)continue;
      if(typeof v==='number')gl.uniform1f(loc,v);
      else if(v.length===9)gl.uniformMatrix3fv(loc,false,v);
      else if(v.length===4)gl.uniform4fv(loc,v);
      else gl.uniform3fv(loc,v);
    }
  };
}

const identity=axes().flat();
export function aircraftPoint(p,q){
  return add(point(p),transform(axes(p.yaw,p.pitch,p.bank),q));
}

export function createRenderer(canvas) {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true});
  if(!gl) return createRasterizer(canvas);
  const meshProgram=program(gl,meshVertex,meshFragment);
  const gateProgram=program(gl,gateVertex,gateFragment);
  const lightsProgram=program(gl,lightsVertex,lightsFragment);
  const lamps=gl.createVertexArray(), bulbs=gl.createBuffer();
  let lampCount=0;
  const skyProgram=program(gl,quadVertex,skyFragment), oceanProgram=program(gl,quadVertex,seaFragment);
  const T=gl.TEXTURE_2D, FB=gl.FRAMEBUFFER, RB=gl.RENDERBUFFER;
  const scene=[],textures=[];
  let palette,points,ground;
  function upload(mesh,center,radius,distant) {
    const vao=gl.createVertexArray(), buf=gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    const data=mesh.data(), stride=mesh.lit?9:6;
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    for(let i=0;i<stride/3;i++){
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,3,gl.FLOAT,false,stride*4,i*12);
    }
    gl.bindVertexArray(null);
    const item={center,radius,vao,buf,count:data.length/stride};
    if(distant)item.far=upload(distant);
    if(center)scene.push(item);
    return item;
  }
  function draw(item){
    gl.bindVertexArray(item.vao);
    gl.drawArrays(gl.TRIANGLES,0,item.count);
  }
  const plane=upload(buildSunskip()), prop=upload(spinningPropeller());
  const silhouette=new Mesh(true);
  silhouette.box(0,0,0,14.6,0.08,2.4,0x031521);
  silhouette.box(0,0,-0.7,1.7,0.1,9.5,0x031521);
  silhouette.box(0,0,-4.7,5.3,0.08,1.16,0x031521);
  const shade=upload(silhouette);
  function texture(slot,repeat=false) {
    const tex=gl.createTexture();
    textures[slot]=tex;
    gl.activeTexture(gl.TEXTURE0+slot);
    gl.bindTexture(T,tex);
    gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(T,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(T,gl.TEXTURE_WRAP_S,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
    gl.texParameteri(T,gl.TEXTURE_WRAP_T,repeat&&slot===1?gl.REPEAT:gl.CLAMP_TO_EDGE);
    return tex;
  }
  const buffer=gl.createFramebuffer(), depth=gl.createRenderbuffer();
  const mirror=texture(3);
  gl.texImage2D(T,0,gl.RGBA,512,288,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.bindFramebuffer(FB,buffer);
  gl.framebufferTexture2D(FB,gl.COLOR_ATTACHMENT0,T,mirror,0);
  gl.bindRenderbuffer(RB,depth);
  gl.renderbufferStorage(RB,gl.DEPTH_COMPONENT16,512,288);
  gl.framebufferRenderbuffer(FB,gl.DEPTH_ATTACHMENT,RB,depth);
  gl.bindFramebuffer(FB,null);

  function survey(route,terrain,seed){
    for(const item of scene){
      gl.deleteBuffer(item.buf);
      gl.deleteVertexArray(item.vao);
      if(item.far){
        gl.deleteBuffer(item.far.buf);
        gl.deleteVertexArray(item.far.vao);
      }
    }
    scene.length=0;
    for(const tex of textures.slice(0,3)) if(tex)gl.deleteTexture(tex);
    texture(0,true);
    gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,paintSkyDome(route,seed));
    texture(1,true);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    gl.texImage2D(T,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,waveTexture(seed));
    texture(2);
    const {nx,nz,x0,z0,cell,heights}=terrain;
    const elevation=Uint8Array.from(heights,h=>Math.round(clamp((h+40)/80)*255));
    gl.texImage2D(T,0,gl.R8,nx,nz,0,gl.RED,gl.UNSIGNED_BYTE,elevation);
    ground=terrain.ground;
    const [deep,middle,shallow]=route.sea.map(rgb);
    palette={deep,middle,shallow,grid:[x0,z0,nx*cell,nz*cell],sun:unit(route.sun),sky:rgb(route.sky),canyon:+(route.id===1),
      zenith:rgb(route.zenith),fog:rgb(route.fog),haze:rgb(route.haze),twilight:+(route.id===2)};
    const beacons=landscape(route,terrain,seed,upload);
    points=beacons.filter(b=>b.light==='beacon');
    const colors={gold:0xff9926,red:0xff4319,teal:0x32ffd6};
    const lights=beacons.filter(b=>b.light!=='beacon').flatMap(b=>[...b.p,...rgb(colors[b.light]),b.size]);
    lampCount=lights.length/7;
    gl.bindVertexArray(lamps);
    gl.bindBuffer(gl.ARRAY_BUFFER,bulbs);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(lights),gl.STATIC_DRAW);
    for(let i=0;i<3;i++){
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,i===2?1:3,gl.FLOAT,false,28,i*12);
    }
    gl.bindVertexArray(null);
  }
  function render(cam,p,t,run){
    const {eye,basis,f}=cam;
    const low=canvas.width<1000;
    const globals={...palette,eye,f,time:t,view:basis.flat(),flip:1,center:[0,0,0],model:identity,opacity:1};
    const visible=scene.filter(chunk=>{
      const delta=sub(chunk.center,eye), z=dot(delta,basis[2]), r=chunk.radius;
      chunk.distance=Math.hypot(delta[0],delta[2]);
      return z+r>0 && z-r<(low?2100:3250) && Math.abs(dot(delta,basis[0]))<z*640/f+r*1.32;
    });
    function pass(flip) {
      globals.flip=flip;
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      gl.bindVertexArray(null);
      skyProgram(globals,{dome:0});
      gl.drawArrays(gl.TRIANGLES,0,3);
      if(flip>0){
        oceanProgram(globals,{ripples:1,relief:2,mirror:3});
        gl.drawArrays(gl.TRIANGLES,0,3);
      }
      gl.enable(gl.DEPTH_TEST);
      meshProgram(globals,{enamel:0});
      const range=flip===-1?420:low?556:1410;
      for(const item of visible){
        if(item.distance>range && !item.far && item.distance>1250)continue;
        if(flip===-1 && item.distance>1500)continue;
        draw(item.far && item.distance>range?item.far:item);
      }
    }
    gl.bindFramebuffer(FB,buffer);
    gl.viewport(0,0,512,288);
    if(!low)pass(-1);
    gl.bindFramebuffer(FB,null);
    gl.viewport(0,0,canvas.width,canvas.height);
    globals.economy=low?1:0;
    pass(1);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE);
    gl.depthMask(false);
    lightsProgram({...globals,resolution:canvas.width/1280});
    gl.bindVertexArray(lamps);
    gl.drawArrays(gl.POINTS,0,lampCount);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    if(run) {
      gl.bindVertexArray(null);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      for(let i=run.index+3;i>=run.index;i--){
        const g=run.route.goals[i];
        if(g?.kind!=='gate' || g.z-p.z>1120)continue;
        gateProgram({...globals,focus:+(i===run.index),center:point(g),radius:g.r,
          right:[Math.cos(g.yaw),0,-Math.sin(g.yaw)]});
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    const floor=Math.max(0,ground(p.x,p.z));
    if(p.y<floor+53) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      meshProgram({model:axes(p.yaw).flat(),center:[p.x,floor+0.66,p.z],opacity:0.34*(1-(p.y-floor)/55)},{enamel:0});
      draw(shade);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    const basisPlane=axes(p.yaw,p.pitch,p.bank);
    const model=basisPlane.flat();
    meshProgram({model,center:point(p),opacity:1},{enamel:1});
    draw(plane);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    const spins=p.throttle>0?6:2;
    for(let j=0;j<spins;j++){
      meshProgram({model:axes(p.yaw,p.pitch,p.bank+t*(19+p.throttle*50)+j*0.318).flat(),opacity:j?0.11:0.49});
      draw(prop);
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    return points;
  }
  return {survey,render};
}
