(() => {
'use strict';
const R=Math.PI/180, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), sin=Math.sin,cos=Math.cos;
const vert=`
attribute vec3 pos;
attribute vec3 norm;
attribute vec3 rgb;
attribute float mat;
uniform vec3 eye;
uniform vec3 right;
uniform vec3 up;
uniform vec3 forward;
uniform float aspect;
uniform float focal;
varying vec3 vpos;
varying vec3 vn;
varying vec3 color;
varying float material;
varying float depth;
void main(){
 vec3 d=pos-eye;
 float z=dot(d,forward);
 float x=dot(d,right);
 float y=dot(d,up);
 gl_Position=vec4(x*focal/aspect,y*focal,z*1.00002-4.0,z);
 vpos=pos;vn=norm;color=rgb;material=mat;depth=z;
 gl_PointSize=clamp(3000.0/max(z,50.0),3.0,19.0);
}`;
const frag=`
precision highp float;
varying vec3 vpos;
varying vec3 vn;
varying vec3 color;
varying float material;
varying float depth;
uniform vec3 sun;
uniform vec3 fog;
uniform float ambient;
uniform float visibility;
uniform float night;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
 if(material>5.5){vec2 d=gl_PointCoord-0.5;float r=length(d)*2.0;if(r>1.0)discard;float a=(1.0-r)*(1.0-r);gl_FragColor=vec4(mix(vec3(1.0,.14,.12),vec3(1.0,.82,.65),pow(1.0-r,6.0)),a);return;}
 vec3 c=color;
 float s=max(dot(normalize(vn),sun),0.0);
 if(material<.5){
  float broad=n(vpos.xz*.00037), grass=n(vpos.xz*.018), grain=n(vpos.xz*.27);
  vec2 field=vpos.xz/1400.0;float parcel=h(floor(field));float border=min(abs(fract(field.x)-.5),abs(fract(field.y)-.5));
  c*=.72+broad*.36+grass*.20+grain*.09;
  c=mix(c,c*vec3(1.00,.94,.73),parcel*.47);
  c*=mix(.77,1.05,smoothstep(0.,.012,border));
 }else if(material<1.5){float asphalt=n(vpos.xz*.12)*.09+n(vpos.xz*.008)*.10;c*=.87+asphalt;}
 else if(material>2.5&&material<3.5){
  vec2 uv=abs(vn.z)>.5?vpos.xy:vpos.zy;
  vec2 win=fract(uv/vec2(18.,15.));
  float w=step(.20,win.x)*step(win.x,.77)*step(.24,win.y)*step(win.y,.72)*step(.5,abs(vn.z)+abs(vn.x));
  vec3 glass=mix(vec3(.09,.16,.22),vec3(.90,.66,.29),night*step(.58,h(floor(uv/vec2(18.,15.)))));
  c=mix(c,glass,w*.88);
 }else if(material>3.5&&material<4.5){c*=.75+n(vpos.xz*.06)*.4;}
 float light=ambient+s*(1.0-ambient)*.96;
 c*=light;
 if(material>2.5&&material<3.5&&night>.5)c+=color*.06;
 float f=1.0-exp(-max(depth,0.0)/visibility);
 gl_FragColor=vec4(mix(c,fog,clamp(f,0.,1.)),1.0);
}`;
const skyvert=`attribute vec2 p;varying vec2 uv;void main(){uv=p;gl_Position=vec4(p,0.99999,1.);}`;
const skyfrag=`
precision highp float;
varying vec2 uv;
uniform vec3 right;
uniform vec3 up;
uniform vec3 forward;
uniform vec3 sun;
uniform vec3 horizon;
uniform vec3 zenith;
uniform vec3 eye;
uniform float time;
uniform float aspect;
uniform float focal;
uniform float cloud;
uniform float night;
uniform float storm;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float r=0.,a=.53;for(int i=0;i<5;i++){r+=n(p)*a;p=mat2(1.67,1.17,-1.17,1.67)*p;a*=.49;}return r;}
void main(){
 vec3 d=normalize(forward+right*uv.x*aspect/focal+up*uv.y/focal);
 float altitude=max(d.y,0.);
 vec3 c=mix(horizon,zenith,pow(altitude,.48));
 float sd=max(dot(d,sun),0.);
 c+=vec3(1.,.83,.56)*pow(sd,45.)*.26*(1.-night)*(1.-storm);
 c+=vec3(1.,.91,.71)*smoothstep(.99935,.99974,sd)*(1.-night)*(1.-storm);
 if(d.y<0.)c=mix(horizon,vec3(.30,.38,.29),min(1.,-d.y*4.))* (1.-night*.85);
 if(d.y>.012&&night<.85){
  float dist=(6500.-eye.y)/max(d.y,.02);
  if(dist>0.){
   vec2 q=(eye.xz+d.xz*dist)*.00012+vec2(time*.0018,-time*.0007);
   float v=fb(q);float coverage=mix(.62,.30,cloud);float density=smoothstep(coverage,coverage+.18,v);float edge=fb(q+vec2(.26,.19));
   vec3 col=mix(vec3(.77,.84,.90),vec3(1.,.98,.94),smoothstep(.29,.72,edge));col=mix(col,vec3(.25,.31,.38),storm*.80);
   c=mix(c,col,density*smoothstep(.015,.12,d.y));
  }
 }
 if(night>.5&&d.y>.01){vec2 star=floor(d.xz/max(.07,d.y)*290.);float val=h(star);c+=vec3(.65,.73,.85)*step(.9988,val)*smoothstep(.01,.3,d.y);c+=vec3(.72,.76,.71)*smoothstep(.9998,.99996,sd);}
 gl_FragColor=vec4(c,1.);
}`;
function normal(a,b,c){const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;return n.map(x=>x/l)}
class Mesh{
 constructor(){this.v=[]}
 tri(a,b,c,col,m=0,n=null){n=n||normal(a,b,c);for(let p of [a,b,c])this.v.push(...p,...n,...col,m)}
 quad(a,b,c,d,col,m=0,n=null){this.tri(a,b,c,col,m,n);this.tri(a,c,d,col,m,n)}
 point(p,col,m=6){this.v.push(...p,0,1,0,...col,m)}
 box(x,y,z,w,h,d,col,m=3){let a=[x,y,z],b=[x+w,y,z],c=[x+w,y,z+d],e=[x,y,z+d],A=[x,y+h,z],B=[x+w,y+h,z],C=[x+w,y+h,z+d],E=[x,y+h,z+d];this.quad(a,e,c,b,col,m,[0,-1,0]);this.quad(A,B,C,E,col,m,[0,1,0]);this.quad(a,b,B,A,col,m,[0,0,-1]);this.quad(b,c,C,B,col,m,[1,0,0]);this.quad(c,e,E,C,col,m,[0,0,1]);this.quad(e,a,A,E,col,m,[-1,0,0])}
 ellipsoid(cx,cy,cz,rx,ry,rz,col,m=2,segments=14,rings=8){function p(a,b){return[cx+rx*cos(a)*cos(b),cy+ry*sin(b),cz+rz*sin(a)*cos(b)]}for(let i=0;i<segments;i++)for(let j=0;j<rings;j++){let a=i/segments*Math.PI*2,b=(i+1)/segments*Math.PI*2,u=(j/rings-.5)*Math.PI,v=((j+1)/rings-.5)*Math.PI;let P=p(a,u),Q=p(b,u),R=p(b,v),S=p(a,v);let n=normal(P,S,Q);this.quad(P,Q,R,S,col,m,n)}}
}
const random=(a,b)=>{let n=sin(a*12.9898+b*78.233)*43758.5453;return n-Math.floor(n)};
const C={grass:[.32,.40,.22],asphalt:[.21,.23,.24],concrete:[.52,.54,.53],white:[.88,.88,.82],yellow:[.96,.74,.20],red:[.95,.10,.07],terminal:[.58,.64,.67],roof:[.72,.76,.76],blue:[.15,.28,.43],black:[.09,.12,.15]};
function planeGeometry(mesh,type){
 let jet=type==='jet',tw=type==='twin',len=jet?103:tw?72:28,span=jet?91:tw?76:36,body=jet?6.0:tw?4:2.2,ht=body*1.04;
 mesh.ellipsoid(0,0,0,body,ht,len*.51,[.82,.86,.88],2,24,12);
 mesh.ellipsoid(0,ht*.75,len*.27,body*.84,ht*.38,len*.10,[.09,.18,.25],2,20,8);
 for(let side of [-1,1]){
 const root=[side*body,0,len*.13],tr=[side*span*.5,1.2,-len*.04],te=[side*span*.5,1.2,-len*.12],re=[side*body,0,-len*.18];
 mesh.quad(root,tr,te,re,[.67,.72,.75],2,[0,1,0]);mesh.quad([root[0],-.35,root[2]],[re[0],-.35,re[2]], [te[0],.85,te[2]],[tr[0],.85,tr[2]],[.42,.48,.50],2,[0,-1,0]);mesh.quad(root,re,[re[0],-.35,re[2]],[root[0],-.35,root[2]],[.55,.59,.61],2);
 mesh.quad([side*body,ht*.35,-len*.35],[side*span*.25,ht*.50,-len*.42],[side*span*.25,ht*.50,-len*.47],[side*body,ht*.35,-len*.48],[.70,.75,.78],2,[0,1,0]);
 if(jet||tw){mesh.ellipsoid(side*span*.24,-body*.60,len*.035,body*.56,body*.61,len*.105,[.75,.79,.81],2,20,8);mesh.ellipsoid(side*span*.24,-body*.6,len*.129,body*.46,body*.50,len*.012,[.055,.07,.085],2,20,8)}
 }
 mesh.quad([0,ht,-len*.23],[0,ht*2.6,-len*.40],[0,ht*2.6,-len*.47],[0,ht,-len*.49],[.15,.38,.57],2,[1,0,0]);
 if(!jet&&!tw){mesh.ellipsoid(0,0,len*.53,body*.7,body*.7,1.2,[.22,.27,.31],2);mesh.quad([-span*.13,0,len*.56],[span*.13,0,len*.56],[span*.13,.31,len*.56],[-span*.13,.31,len*.56],[.19,.21,.22],2,[0,0,1])}
 return {len,body,span};
}
function airportMesh(mesh,lights,ax,az,bearing,seed){
 const A=bearing*R,s=sin(A),c=cos(A),p=(a,b,y=1)=>[ax+a*s+b*c,y,az+a*c-b*s];
 const q=(a,b,e,f,y,col,m=1)=>mesh.quad(p(a,b,y),p(e,b,y),p(e,f,y),p(a,f,y),col,m,[0,1,0]);
 q(-6170,-460,6170,460,.1,[.40,.43,.32],0);q(-5580,-126,5580,126,.8,C.concrete,1);q(-5500,-94,5500,94,1.2,C.asphalt,1);
 for(let side of [-1,1])q(-5480,side*86,5480,side*82,1.8,C.white,2);
 for(let a=-5200;a<5300;a+=280)q(a,-2.2,a+110,2.2,1.9,C.white,2);
 for(let end of [-1,1]){
 for(let j=-5;j<=5;j++)if(j!==0)q(end*5200,j*14-4,end*4960,j*14+4,1.95,C.white,2);
 for(let d=1200;d<=2400;d+=600){for(let side of [-1,1])q(end*(5350-d),side*44,end*(5210-d),side*33,1.95,C.white,2)}
 for(let j=-4;j<=4;j++)lights.point(p(end*5500,j*23,4),C.red);
 }
 q(-5200,410,5200,510,.8,C.asphalt);q(-5400,420,-4300,510,1,C.asphalt);q(-4550,80,-4420,510,1.3,C.asphalt);q(4360,80,4490,510,1.3,C.asphalt);
 q(-4700,510,3600,1700,.9,C.concrete);q(-5200,456,5200,460,1.9,C.yellow,2);
 for(let a=-5000;a<5000;a+=100)q(a,448,a+30,452,1.9,[.90,.77,.28],2);
 for(let side of [-1,1])for(let a=-5500;a<=5500;a+=145){lights.point(p(a,side*100,3.5),C.red);q(a-3,side*100-3,a+3,side*100+3,2.2,[.18,.18,.19],2)}
 for(let i=0;i<11;i++){let a=-3200+i*530,b=1050+random(i,seed)*140;let pos=p(a,b,0),h=42+random(i,seed+4)*27;mesh.box(pos[0]-180,0,pos[2]-100,360,h,200,C.terminal,3);mesh.box(pos[0]-187,h,pos[2]-107,374,5,214,C.roof,2);let end=p(a,b-205,0);mesh.box(end[0]-7,9,end[2]-92,14,14,184,[.54,.61,.65],3);q(a-110,570,a+110,574,1.9,C.yellow,2);q(a-110,570,a-106,710,1.9,C.yellow,2);q(a+106,570,a+110,710,1.9,C.yellow,2)}
 let tower=p(-1800,1950,0);mesh.box(tower[0]-13,0,tower[2]-13,26,126,26,[.62,.66,.65],3);mesh.box(tower[0]-32,126,tower[2]-32,64,27,64,[.29,.42,.49],3);mesh.box(tower[0]-35,154,tower[2]-35,70,5,70,C.roof,2);
 for(let i=0;i<18;i++){let w=p(-4300+random(i,seed+88)*7000,1600+random(i,seed+9)*2200,0);mesh.box(w[0],0,w[2],100+random(i,3)*150,20+random(i,4)*36,100+random(i,7)*80,[.48,.52,.52],3)}
 for(let i=0;i<9;i++){let pos=p(-2600+i*575,700,0);mesh.box(pos[0],0,pos[2],22,8,10,[.92,.89,.80],2);mesh.box(pos[0]+25,0,pos[2]+15,15,6,9,[.80,.65,.15],2)}
}
function create(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false});
 if(!gl)return null;
 const compile=(type,src)=>{let sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh};
 const program=(v,f)=>{let p=gl.createProgram();gl.attachShader(p,compile(gl.VERTEX_SHADER,v));gl.attachShader(p,compile(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p};
 const world=program(vert,frag),sky=program(skyvert,skyfrag);
 const buffers={terrain:gl.createBuffer(),airport:gl.createBuffer(),lights:gl.createBuffer(),plane:gl.createBuffer(),sky:gl.createBuffer()};
 let counts={}, terrainKey='',routeKey='', airplane={}, airportCenter=null;
 gl.bindBuffer(gl.ARRAY_BUFFER,buffers.sky);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const uniforms={};function u(prog,name){let k=(prog===world?'w':'s')+name;return uniforms[k]??(uniforms[k]=gl.getUniformLocation(prog,name))}
 function vec(prog,n,v){gl.uniform3fv(u(prog,n),v)}function f(prog,n,v){gl.uniform1f(u(prog,n),v)}
 function upload(name,m){gl.bindBuffer(gl.ARRAY_BUFFER,buffers[name]);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.v),gl.DYNAMIC_DRAW);counts[name]=m.v.length/10;}
 function draw(name,mode=gl.TRIANGLES){gl.bindBuffer(gl.ARRAY_BUFFER,buffers[name]);for(let [n,size,off] of [['pos',3,0],['norm',3,12],['rgb',3,24],['mat',1,36]]){let loc=gl.getAttribLocation(world,n);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,40,off)}gl.drawArrays(mode,0,counts[name]||0)}
 function buildTerrain(s,route,terrain){
 let cell=s.alt>14000?3000:s.alt>5000?2200:1250,ix=Math.floor(s.x/cell),iz=Math.floor(s.z/cell),key=[cell,ix,iz,route.x,route.z].join(':');if(key===terrainKey)return;terrainKey=key;const mesh=new Mesh(),range=39;
 const point=(x,z)=>[x,terrain(x,z)-2,z];
 for(let i=-range;i<range;i++)for(let j=-range;j<range;j++){let x=(ix+i)*cell,z=(iz+j)*cell,a=point(x,z),b=point(x+cell,z),c=point(x+cell,z+cell),d=point(x,z+cell);let n=random(Math.floor(x/4000),Math.floor(z/3000)),alt=(a[1]+b[1]+c[1]+d[1])/4;let col=alt>1500?[.38+n*.08,.40+n*.07,.32+n*.06]:[.32+n*.10,.42+n*.09,.23+n*.09];mesh.tri(a,c,b,col,0);mesh.tri(a,d,c,col,0)}
 let far=240000,near=range*cell-3000;
 for(let [x,z,dx,dz] of [[s.x-far,s.z-far,far*2,far-near],[s.x-far,s.z+near,far*2,far-near],[s.x-far,s.z-near,far-near,near*2],[s.x+near,s.z-near,far-near,near*2]])mesh.quad([x,-20,z],[x+dx,-20,z],[x+dx,-20,z+dz],[x,-20,z+dz],[.32,.40,.28],0,[0,1,0]);
 upload('terrain',mesh)
 }
 function buildAirports(route,terrain,s){let key=route.a[0]+route.b[0];if(key===routeKey)return;routeKey=key;let m=new Mesh(),l=new Mesh();airportMesh(m,l,0,0,route.bearing,7);airportMesh(m,l,route.x,route.z,route.bearing,19);
 for(let [ax,az,seed] of [[0,0,1],[route.x,route.z,2]]){
 for(let i=0;i<340;i++){let a=random(i,seed)*2*Math.PI,r=8400+random(i,seed+5)*25000,x=ax+sin(a)*r,z=az+cos(a)*r,b=terrain(x,z);let h=22+random(i,seed+8)**3*500,w=75+random(i,seed+9)*180,d=65+random(i,seed+10)*155;let c=[.36+random(i,7)*.20,.40+random(i,7)*.18,.43+random(i,7)*.17];m.box(x,b,z,w,h,d,c,3)}
 for(let i=0;i<600;i++){let a=random(i,seed+22)*2*Math.PI,r=7000+random(i,seed+50)*26000,x=ax+sin(a)*r,z=az+cos(a)*r,b=terrain(x,z);let h=24+random(i,seed+80)*36;let base=[.21,.31,.14];for(let k=0;k<5;k++){let ang=k*Math.PI*2/5,next=(k+1)*Math.PI*2/5;m.tri([x,b+h,z],[x+cos(ang)*h*.31,b+3,z+sin(ang)*h*.31],[x+cos(next)*h*.31,b+3,z+sin(next)*h*.31],base,4)}}
 }
 upload('airport',m);upload('lights',l)
 }
 function buildPlane(s,type){if(airplane.type!==type){let m=new Mesh();airplane={type,mesh:m,...planeGeometry(m,type)}}let m=new Mesh(),a=s.hdg*R,b=s.pitch*R,c=s.roll*R;for(let i=0;i<airplane.mesh.v.length;i+=10){let [x,y,z,nx,ny,nz,rr,gg,bb,mat]=airplane.mesh.v.slice(i,i+10);function rot(x,y,z){let xx=x*cos(c)+y*sin(c),yy=-x*sin(c)+y*cos(c),zz=z;let y2=yy*cos(b)+zz*sin(b),z2=-yy*sin(b)+zz*cos(b);return[xx*cos(a)+z2*sin(a),y2,-xx*sin(a)+z2*cos(a)]}let p=rot(x,y,z),n=rot(nx,ny,nz);m.v.push(p[0]+s.x,p[1]+s.alt+5,p[2]+s.z,...n,rr,gg,bb,mat)}upload('plane',m)}
 function render(s,route,camera,type,terrain){
 const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(window.devicePixelRatio||1,1.5);if(w<3||h<3)return;if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}gl.viewport(0,0,canvas.width,canvas.height);
 let a=s.hdg*R,b=s.pitch*R,c=s.roll*R,external=camera===1,eye=[s.x,s.alt+5,s.z];
 if(external){let len=type==='jet'?103:type==='twin'?72:28,dist=len*2.8;eye=[s.x-sin(a)*dist,s.alt+len*.83,s.z-cos(a)*dist];b=-.19;c*=.35}
 let forward=[sin(a)*cos(b),sin(b),cos(a)*cos(b)],right0=[cos(a),0,-sin(a)],up0=[-sin(a)*sin(b),cos(b),-cos(a)*sin(b)];
 let right=right0.map((v,i)=>v*cos(c)-up0[i]*sin(c)),up=up0.map((v,i)=>v*cos(c)+right0[i]*sin(c));
 let night=s.weather==='night'?1:0,storm=s.weather==='rain'?1:s.weather==='fog'?.78:s.weather==='crosswind'?.20:0,visibility=s.weather==='fog'?6500:s.weather==='rain'?22000:night?42000:90000,cloud=s.weather==='rain'?.95:s.weather==='fog'?.94:s.weather==='crosswind'?.68:.43;
 let horizon=night?[.13,.17,.25]:storm>.6?[.55,.61,.65]:[.73,.82,.86],zenith=night?[.012,.024,.064]:storm>.6?[.26,.34,.43]:[.12,.36,.63],sun=night?[.20,.55,.81]:[.56,.71,.41],focal=1.54,aspect=canvas.width/canvas.height;
 gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.clearColor(...horizon,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.useProgram(sky);for(let [n,v] of Object.entries({right,up,forward,sun,horizon,zenith,eye}))vec(sky,n,v);for(let [n,v] of Object.entries({time:s.time,aspect,focal,cloud,night,storm}))f(sky,n,v);gl.bindBuffer(gl.ARRAY_BUFFER,buffers.sky);let loc=gl.getAttribLocation(sky,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,8,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disableVertexAttribArray(loc);
 gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.useProgram(world);for(let [n,v] of Object.entries({eye,right,up,forward,sun,fog:horizon}))vec(world,n,v);for(let [n,v] of Object.entries({aspect,focal,visibility,ambient:night?.23:storm>.5?.59:.65,night}))f(world,n,v);
 buildTerrain(s,route,terrain);buildAirports(route,terrain,s);draw('terrain');draw('airport');
 if(external){buildPlane(s,type);draw('plane')}
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);draw('lights',gl.POINTS);gl.depthMask(true);gl.disable(gl.BLEND);
 }
 return {render}
}
window.SkylineWorld={create};
})();
