// Both the ocean and the sky reconstruct view rays from the same camera
// used for the solid meshes and the navigation display.
const preamble=`#version 300 es
precision highp float;
uniform mat3 view;
uniform vec3 eye, sun, haze, fog, sky, zenith;
uniform float f, time, flip;
`;

export const quadVertex=preamble+`
out vec3 ray;
out vec2 screen;
void main(){
  vec2 v=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  gl_Position=vec4(v*2.-1.,0.,1.);
  screen=v;
  ray=view*vec3((v-.5)*vec2(1280,720),f);
  ray.y*=flip;
}`;

export const skyFragment=preamble+`
in vec3 ray;
uniform sampler2D dome;
out vec4 pixel;
void main(){
  vec3 d=normalize(ray);
  if(d.y<-.001) discard;
  float h=max(0.,d.y);
  vec3 col=mix(haze,sky,smoothstep(-.025,.285,h));
  col=mix(col,zenith,smoothstep(.22,.73,h));
  float t=length(d-sun);
  col=mix(col,vec3(1.,.718,.412),.56*exp(-t*4.));
  vec2 uv=vec2(0.5+atan(d.x,d.z)/6.2831853,.918-asin(clamp(d.y,-1.,1.))*.95493);
  vec4 clouds=texture(dome,uv);
  col=mix(col,clouds.rgb,clouds.a);
  col=mix(col,mix(haze,fog,.37),1.-smoothstep(0.,.065,h));
  col+=vec3(1.,.61,.23)*(.53*exp(-t*6.)+.68*exp(-t*21.));
  col=mix(col,vec3(1.,1.,.85),1.-smoothstep(.036,.038,t));
  pixel=vec4(col,1.);
}`;

export const seaFragment=preamble+`
in vec3 ray;
in vec2 screen;
uniform vec3 shallow, middle, deep;
uniform sampler2D ripples, relief, mirror;
uniform vec4 grid;
uniform float economy;
out vec4 pixel;
float wave(vec2 p){return texture(ripples,p/256.).r;}
void main(){
  vec3 d=normalize(ray);
  if(d.y>-.001) discard;
  float dist=eye.y/(-d.y);
  vec2 p=eye.xz+d.xz*dist;
  vec2 uv=(p-grid.xy+6.)/grid.zw;
  float depth=40.-texture(relief,uv).r*80.;
  if(any(lessThan(uv,vec2(0)))||any(greaterThan(uv,vec2(1))))depth=45.;
  vec2 q=vec2(dot(p,view[0].xz),dot(p,view[2].xz));
  float t=time*.6;
  float u=wave(q*vec2(.14,1.1)+t);
  float v=wave(q*vec2(.027,.29)-t*.63);
  float a=wave(p*.014);
  float b=wave(p*.003);
  float amp=1.-smoothstep(630.,1900.,dist);
  float w=(u*.65+v*.35)-.5;
  vec2 distortion=vec2((v-.5)*.009,w*.072)*amp;
  vec3 reflectColor=economy>.5?mix(fog,haze,w+.26):texture(mirror,clamp(screen+distortion,0.,1.)).rgb;
  vec3 sea=mix(deep,middle,smoothstep(.17,.83,b+.28*(a-.5)));
  sea=mix(shallow,sea,smoothstep(1.,25.,depth+6.*(a-.5)));
  sea*=.92+.14*a+amp*.22*w;
  float fresnel=pow(1.+d.y,3.3);
  sea=mix(sea,reflectColor,.13+fresnel*.7);
  float edges=depth+1.6*sin(a*21.+time)+w*2.;
  float surf=1.-smoothstep(.75,1.8,abs(edges-1.45));
  surf+=.49*(1.-smoothstep(.15,.7,abs(edges-5.5)))*smoothstep(.27,.62,v);
  sea=mix(sea,vec3(.91,1.,.92),surf*.83);
  sea+=amp*vec3(.56,.78,.81)*smoothstep(.316,.455,w)*.62;
  float flash=length(normalize(d.xz)-normalize(sun.xz));
  float streak=(.38+.45*fresnel)*exp(-flash*8.)*amp;
  sea+=vec3(1.,.49,.123)*streak*(.4+v);
  sea+=vec3(1.,.857,.46)*smoothstep(.77,.94,w+streak*1.06)*1.27;
  sea=mix(sea,mix(haze,fog,.37),smoothstep(1600.,4200.,dist));
  pixel=vec4(sea,1.);
}`;

export const meshVertex=preamble+`
layout(location=0) in vec3 xyz;
layout(location=1) in vec3 paint;
layout(location=2) in vec3 normal;
uniform vec3 center;
uniform mat3 model;
uniform bool enamel;
uniform float twilight;
out vec3 color;
out float height;
void main(){
  vec3 world=model*xyz+center;
  height=world.y;
  world.y*=flip;
  vec3 v=world-eye;
  vec3 p=v*view;
  gl_Position=vec4(p.x*f/640.,p.y*f/360.,p.z*1.00008-.56,p.z);
  vec3 col=paint;
  float dist=length(v);
  vec3 dir=normalize(v);
  float glare=pow(max(dot(dir,sun),0.),9.);
  if(enamel){
    vec3 n=normalize(model*normal);
    vec3 key=normalize(sun+vec3(.27,.87,-.27));
    vec3 refl=reflect(dir,n);
    float lit=clamp(.39*dot(n,key)+.26*n.y+.73,.46,1.15);
    col*=vec3(1.,.97,.96)*lit;
    col+=vec3(.019,.04,.078)*(.97-lit);
    float edge=pow(1.-min(1.,abs(dot(dir,n))),4.);
    col+=edge*vec3(.22,.133,.062);
    float shine=pow(max(0.,dot(key,refl)),22.);
    col+=vec3(1.,.9,.72)*shine*.55;
    col=mix(col,col*vec3(.82,.74,.95)+vec3(.07,.026,.04),twilight);
  }else{
    float amount=1.-exp(-max(0.,dist-95.)*.00093);
    vec3 air=mix(fog,haze,(.21+.66*glare)*smoothstep(390.,1950.,dist));
    col=mix(col,air,amount*.94);
    col+=vec3(1.,.57,.24)*glare*glare*.27*amount;
  }
  color=col;
}`;

export const meshFragment=preamble+`
in vec3 color;
in float height;
uniform float opacity;
uniform float canyon;
uniform bool enamel;
out vec4 pixel;
void main(){
  if(height<0.) discard;
  vec3 shaded=color;
  if(canyon>.5 && !enamel && height>21.){
    float stratum=fract(height*.043);
    float seam=step(.92,stratum)+.5*step(.57,stratum);
    shaded*=1.+(.074*seam-.032)*smoothstep(21.,49.,height);
  }
  pixel=vec4(shaded,opacity);
}`;

export const gateVertex=preamble+`
uniform vec3 center, right;
uniform float radius;
out vec2 local;
void main(){
  vec2 corner=vec2(float(gl_VertexID&1),float((gl_VertexID>>1)&1));
  local=(corner*2.-1.)*1.46;
  vec3 p=(center+radius*(right*local.x+vec3(0.,local.y,0.))-eye)*view;
  gl_Position=vec4(p.x*f/640.,p.y*f/360.,p.z*1.00008-.56,p.z);
}`;

export const gateFragment=preamble+`
in vec2 local;
uniform float focus;
out vec4 pixel;
float band(float d,float w){
  float zz=max(fwidth(d),.001);
  return 1.-smoothstep(w-zz,w+zz,abs(d));
}
void main(){
  float r=length(local);
  float t=atan(local.y,local.x)/6.2831853;
  float core=abs(r-1.);
  if(focus<.5){
    float thin=band(core,.035);
    pixel=vec4(mix(vec3(.1,1.,.92),vec3(.93,1.,.97),thin),.34*exp(-core*10.)+.58*thin);
    return;
  }
  float motion=t-time*.027;
  float seam=abs(fract(motion*12.)-.5);
  float brace=smoothstep(.42,.45,seam);
  float gold=band(core,.055);
  float rail=band(core,.033);
  float stripe=band(core,.014);
  vec3 hot=vec3(1.,.83,.12);
  vec3 col=mix(vec3(1.,.54,.018),vec3(.98,.32,.015),gold);
  col=mix(col,hot,rail);
  col=mix(col,vec3(1.,1.,.75),stripe);
  col=mix(col,vec3(1.,.97,.48),gold*brace);
  float alpha=max(gold,.68*exp(-core*9.));
  float edge=band(r-1.113,.008)*smoothstep(.055,.09,seam);
  float bolt=band(core-.046,.014)*brace;
  float dots=band(r-.904,.01)*step(.73,fract(t*64.+time*.56));
  col=mix(col,vec3(1.,.97,.61),max(bolt,edge));
  alpha=max(alpha,max(dots*.75,edge*.94));
  float a=abs(fract(t*4.+.5)-.5);
  float arrow=band(r-.786-a*1.16+.026*sin(time*5.),.029)*(1.-smoothstep(.066,.072,a));
  col=mix(col,vec3(1.,.98,.68),arrow);
  alpha=max(alpha,arrow);
  float star=pow(max(0.,cos((motion-.033)*37.699)),160.)*exp(-core*13.);
  col+=vec3(.29,.55,.59)*star;
  pixel=vec4(col,max(star,alpha));
}`;

// Billboards use the terrain depth buffer. The airframe is drawn afterwards
// so approach lights can pass underneath the wings without bleeding through.
export const lightsVertex=preamble+`
layout(location=0) in vec3 xyz;
layout(location=1) in vec3 lamp;
layout(location=2) in float diameter;
uniform float resolution;
out vec3 tint;
void main(){
  vec3 p=(xyz-eye)*view;
  gl_Position=vec4(p.x*f/640.,p.y*f/360.,p.z*1.00008-.56,p.z);
  float r=clamp(f*diameter/p.z*.48,1.2,6.);
  gl_PointSize=resolution*6.8*r;
  tint=lamp*(1.-smoothstep(580.,950.,p.z));
}`;

export const lightsFragment=preamble+`
in vec3 tint;
out vec4 pixel;
void main(){
  float d=length(gl_PointCoord-.5)*2.;
  float glow=pow(max(0.,1.-d),2.)+max(0.,1.-d*2.12)*.68;
  pixel=vec4(tint*glow+1.-smoothstep(.09,.14,d),1.);
}`;
