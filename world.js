(() => {
'use strict';
const R=Math.PI/180, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), sin=Math.sin,cos=Math.cos;
const vert=`
attribute vec3 pos;
attribute vec3 norm;
attribute vec3 rgb;
attribute float mat;
uniform vec3 origin,modelX,modelY,modelZ;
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
 vec3 vertex=pos;
 vec3 normalV=norm;
 if(mat>10.5){
 mat3 basis=mat3(modelX,modelY,modelZ);
 vertex=origin+basis*pos;
 normalV=basis*norm;
 }
 vec3 d=vertex-eye;d.y-=dot(d.xz,d.xz)/41804462.;
 float z=dot(d,forward);
 float x=dot(d,right);
 float y=dot(d,up);
 gl_Position=vec4(x*focal/aspect,y*focal,z*1.00002-4.0,z);
 vpos=vertex;vn=normalV;color=rgb;material=mat;depth=z;
 gl_PointSize=clamp(3200.0/max(z,50.0),4.2,18.0);
}`;
const frag=`
precision highp float;
varying vec3 vpos;
varying vec3 vn;
varying vec3 color;
varying float material;
varying float depth;
uniform vec3 sun;
uniform vec3 shadowPos;
uniform vec3 shadowAxis;
float shade(vec2 p){
 vec2 q=p-shadowPos.xy;
 float x=abs(dot(q,vec2(shadowAxis.y,-shadowAxis.x))),z=dot(q,shadowAxis.xy);
 float span=shadowAxis.z,len=shadowPos.z;
 if(len<.01)return 1.;
 float t=x/span;
 float sweep=span>len*1.16?.035:.29;
 float d=min(length(vec2(x/(len*.073),z/(len*.51))),max(t*2.,abs(z-len*.115+x*sweep)/(len*(.126-.14*min(t,.5)))));
 d=min(d,max(x/(span*.24),abs(z+len*.41)/(len*.05)));
 return 1.-.42*(1.-smoothstep(.82,1.14,d));
}
uniform vec3 fog;
uniform sampler2D panel;
uniform float ambient;
uniform float visibility;
uniform float night;
uniform float lightsOn;
uniform float sceneryFade;
uniform float corridor;
uniform vec3 eye;
uniform vec3 forward;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float stripe(float x,float width,float aa){
 return 1.-smoothstep(width-aa,width+aa,abs(x));
}
vec3 pavement(){
 float x=vn.x,z=vn.y,w=vn.z,len=color.x;
 float a=abs(x),d=min(z,len-z),con=color.y;
 float aa=clamp(depth*.00081,.012,2.);
 vec2 p=vec2(x,z);
 float closeUp=1.-smoothstep(45.,410.,depth);
 float chips=h(floor(p*8.73));
 float grit=n(p*2.45);
 float dust=n(p*.24);
 float patch=n(p*vec2(.073,.019));
 float aggregate=(chips-.5)*.135+(grit-.5)*.11;
 float seam=mod(x,20.)-10.;
 float joint=mod(z+12.5,25.)-12.5;
 float slab=h(vec2(floor((x+10.)/20.),floor(z/25.)));
 float variation=(patch-.5)*.10+(dust-.5)*.052+closeUp*aggregate;
 vec3 base=mix(vec3(.285,.294,.302),vec3(.49,.477,.449),con);
 base+=variation+(slab-.5)*.047*con;
 float joints=max(stripe(seam,.058,aa),con*stripe(joint,.071,aa));
 base*=1.-joints*.4*(1.-smoothstep(120.,620.,depth));
 float lines=n(vec2(x*.69,z*.006))-.5;
 base+=lines*.047;
 float grooving=sin(z*50.265)*.014*(1.-smoothstep(8.,32.,depth));
 base+=grooving;
 float crack=abs(seam+.63*(dust-.5)+.11*(grit-.5));
 base*=1.-.31*stripe(crack,.043,aa)*closeUp*smoothstep(.45,.74,patch);
 float aaZ=min(13.,aa*(1.+depth/max(5.,abs(eye.y-vpos.y))));
 float center=stripe(x,2.15,aa)*stripe(mod(z-410.,200.)-60.,60.,aaZ)*step(410.,d);
 float border=stripe(a-w+3.,2.15,aa);
 float spacing=w/(w>88.?8.5:w>60.?6.5:4.5);
 float keys=stripe(mod(a-spacing*.35,spacing)-spacing*.5,spacing*.27,aa)*step(spacing*.38,a)*step(a,w-spacing*.55)*stripe(d-130.,75.,aaZ);
 float bars=stripe(a-min(w*.61,49.),10.,aa)*stripe(d-1000.,75.,aaZ);
 float mark=floor(d/500.);
 float setCount=mark<2.?3.:mark<5.?2.:1.;
 float setX=a-min(w*.43,34.)+2.5;
 float zone=stripe(mod(setX,8.)-2.5,2.5,aa)*step(0.,setX)*step(setX,setCount*8.-1.)*stripe(mod(d,500.)-37.5,37.5,aaZ);
 zone*=step(1.,mark)*step(mark,6.)*step(.5,abs(mark-2.))*step(d,len*.5-370.);
 float paint=max(max(center,border),max(keys,max(bars,zone)));
 if(material< -1.5)paint=1.;
 float wear=clamp(.87+.23*(dust-.5)+.17*(patch-.5)+aggregate*closeUp-.52*step(.925,chips)*closeUp,0.,1.);
 base=mix(base,vec3(.93,.929,.871)+variation,paint*wear);
 float rubber=smoothstep(210.,890.,d)*(1.-smoothstep(1210.,3360.,d));
 float lanes=exp(-.011*(a-12.)*(a-12.))+.25*exp(-.03*x*x);
 float tire=n(vec2(x*2.1,z*.009))*.55+n(vec2(x*5.,z*.003))*.45;
 base*=1.-rubber*lanes*(.14+.65*smoothstep(.34,.83,tire+lines*.32));
 vec3 V=normalize(eye-vpos);
 float grazing=pow(1.-abs(V.y),6.);
 base=base*(ambient+.32*sun.y+.145)+vec3(.108,.136,.16)*grazing*(.73+.36*patch);
 float spec=pow(max(0.,dot(reflect(-V,vec3(0.,1.,0.)),sun)),18.);
 base+=vec3(.19,.16,.11)*spec*(1.-night);
 return base*(1.-.51*night);
}
void main(){
 if(corridor>.5&&length(vpos.xz-eye.xz)>10400.)discard;
 if(sceneryFade<1.&&h(floor(gl_FragCoord.xy))>=sceneryFade)discard;
 if(material<-.5){
 vec3 surface=pavement()*shade(vpos.xz);
 if(corridor>.5)surface=mix(surface,fog,smoothstep(6500.,10400.,length(vpos.xz-eye.xz)));
 if(night>.5&&lightsOn>.5){
 vec3 delta=vpos-eye;
 float beam=pow(max(0.,dot(normalize(delta),normalize(forward+vec3(0.,-.105,0.)))),27.)*exp(-length(delta)/920.);
 surface+=surface*vec3(2.4,2.18,1.73)*beam;
 }
 gl_FragColor=vec4(mix(surface,fog,1.-exp(-max(depth,0.)/visibility)),1.);
 return;
 }
 if(material>10.5){
 vec3 N=normalize(vn),V=normalize(eye-vpos);
 if(dot(N,V)<0.)N=-N;
 vec3 refl=reflect(-V,N);
 float view=clamp(dot(N,V),0.,1.);
 float rim=pow(1.-view,4.);
 float diffuse=clamp(dot(N,sun),0.,1.);
 float height=smoothstep(-.1,.25,refl.y);
 vec3 env=mix(vec3(.18,.22,.21),mix(vec3(.81,.875,.92),vec3(.19,.4,.68),clamp(refl.y,0.,1.)),height);
 vec3 skyLight=mix(vec3(.29,.34,.39),vec3(.69,.77,.88),.5+.5*N.y);
 float shine=clamp(dot(normalize(V+sun),N),0.,1.);
 vec3 c=color*(skyLight*.82+vec3(.61,.55,.47)*diffuse);
 float spec=.36*pow(shine,92.)+.061*pow(shine,9.);
 if(material>14.5)c=color*1.3;
 else{
 if(material>13.5){spec*=.045;c=color*(.5+diffuse*.49);}
 else if(material>12.5){c=mix(c,env,.58);spec=pow(shine,165.)*.92;}
 else if(material>11.5){c=mix(color,env,.21+rim*.73);c+=vec3(.09,.13,.15)*height;spec=pow(shine,220.);}
 else c=mix(c,env,.034+.33*rim);
 c*=mix(vec3(1.,.81,.68),vec3(1.),smoothstep(.1,.4,sun.y));c+=spec*vec3(1.,.94,.85);
 c*=mix(vec3(1.),vec3(.23,.31,.43),night);
 }
 gl_FragColor=vec4(mix(c,fog,1.-exp(-max(depth,0.)/visibility)),1.);
 return;
 }
 if(material>9.5){
 vec3 ray=normalize(eye-vpos);
 float ripples=n(vpos.xz*vec2(.08,.37));
 float reflectance=pow(1.-abs(ray.y),3.);
 vec3 water=mix(color,fog,.16+.63*reflectance)+vec3(.08,.12,.14)*(ripples-.5);
 gl_FragColor=vec4(water*(1.-night*.78),1.);return;
 }
 if(material>8.5){gl_FragColor=vec4(color,1.);return;}
 if(material>7.5){gl_FragColor=vec4(texture2D(panel,color.xy).rgb,1.);return;}
 if(material>5.5&&material<6.5){vec2 d=gl_PointCoord-0.5;float r=length(d)*2.0;if(r>1.0)discard;float a=(1.-corridor*smoothstep(6500.,10400.,length(vpos.xz-eye.xz)))*pow(1.-r,1.75)*(.95+.05*night)*exp(-depth/(9800.+night*10000.));gl_FragColor=vec4(mix(vec3(1.0,.015,.045),vec3(1.0,.37,.40),pow(1.0-r,6.0)),a);return;}
 vec3 c=color;
 float s=max(dot(normalize(vn),sun),0.0);
 if(material<.5){
  float broad=n(vpos.xz*.00037), grass=n(vpos.xz*.018), grain=n(vpos.xz*.27);
  vec2 field=vpos.xz/1400.0;float parcel=h(floor(field));float border=min(abs(fract(field.x)-.5),abs(fract(field.y)-.5));
  c*=.72+broad*.36+grass*.20+grain*.09;
  c=mix(c,c*vec3(1.00,.94,.73),parcel*.47);
  c*=mix(.77,1.05,smoothstep(0.,.012,border));
 }else if(material<1.5){vec2 p=vpos.xz;
  float fine=1.-smoothstep(40.,350.,depth);
  float rough=n(p*.32)*.19+n(p*.046)*.17+n(p*.006)*.23;
  c*=.80+rough+fine*(h(floor(p*9.))-.5)*.29;
  float glint=pow(1.-abs(normalize(eye-vpos).y),8.);
  c+=vec3(.055,.068,.08)*glint*(.5+rough);
 }else if(material>4.5&&material<5.5){
  c*=.63+.42*n(vpos.xz*.46)+.32*n(vpos.xz*.075);
  c+=vec3(.034,.04,.046);}
 else if(material>2.15&&material<2.35){
 vec2 roof=vpos.xz;
 float grain=n(roof*.71)-.5;
 float joint=min(abs(mod(roof.x,16.)-8.),abs(mod(roof.y,24.)-12.));
 float seam=1.-smoothstep(.035,.19,joint);
 c*=.96+.13*grain+.17*(n(roof*.06)-.5)-seam*.28;
 c+=vec3(.06,.065,.075);
 }
 else if(material>2.5&&material<3.5){
  vec2 uv=vec2(dot(vpos.xz,vec2(-vn.z,vn.x)),vpos.y);
  float small=step(.51,color.r);
 vec2 grid=uv/vec2(mix(6.5,10.8,small),mix(13.,10.5,small));
  vec2 local=fract(grid);
  float tint=h(floor(grid));
  float band=smoothstep(.16,.21,local.y)*(1.-smoothstep(.86,.94,local.y));
  float pane=band*smoothstep(.0,.045,local.x)*step(abs(vn.y),.6);
  pane*=mix(1.,smoothstep(.12,.18,local.x)*(1.-smoothstep(.68,.74,local.x)),small);
  vec3 ray=normalize(eye-vpos);
  float sheen=pow(1.-abs(dot(ray,normalize(vn))),3.);
  vec3 glass=mix(vec3(.075,.132,.176),vec3(.67,.76,.84),.12+sheen*.65+.23*tint+.15*local.y);
  glass*=.75+.25*smoothstep(.0,.05,local.x);
  c*=.88+.12*n(uv*.24);
  glass=mix(glass,vec3(1.,.78,.39),night*step(.63,tint));
  c=mix(c,glass,pane);
  c=mix(c,mix(color,vec3(.21,.33,.41),.62),smoothstep(850.,2600.,depth));
 }else if(material>3.5&&material<4.5){c*=.75+n(vpos.xz*.06)*.4;}
 float light=ambient+s*(1.0-ambient)*.96;
 if(material>1.5&&material<4.5){
 c*=mix(vec3(.86,.94,1.07),vec3(1.13,1.055,.93),s)*(1.-night*.12);
 if(material>2.5&&material<3.5)c*=.87+.13*smoothstep(0.,.12,fract(vpos.y/15.));
 if(material>2.15&&material<2.35)c*=1.14;
 }
 c*=light;
 if(material>6.5){
 vec3 N=normalize(vn),V=normalize(eye-vpos);
 if(dot(N,V)<0.)N=-N;
 float gloss=pow(max(0.,dot(N,normalize(sun+V))),36.);
 float edge=pow(1.-clamp(dot(N,V),0.,1.),3.);
 c=color*(.36+.56*max(dot(N,sun),0.)+.18*N.y)+vec3(.96,.86,.73)*gloss*.53+vec3(.21,.32,.45)*edge;
 c*=mix(1.,.34,night);
 }
 if(night>.5&&lightsOn>.5){vec3 d=vpos-eye;float beam=pow(max(0.,dot(normalize(d),normalize(forward+vec3(0.,-.14,0.)))),36.)*exp(-length(d)/1100.);c+=vec3(.52,.48,.37)*beam;}
 if(material>2.5&&material<3.5&&night>.5)c+=color*.06;
 if(material<2.5||abs(material-5.)<.1)c*=shade(vpos.xz);float f=1.0-exp(-max(depth,0.0)/visibility);
 if(corridor>.5)f=mix(f,1.,smoothstep(6500.,10400.,length(vpos.xz-eye.xz)));
 gl_FragColor=vec4(mix(c,fog,clamp(f,0.,1.)),1.0);
}`;
const cityVert=`
attribute vec3 pos,norm,rgb;
attribute float mat;
uniform vec3 eye,right,up,forward,sun;
uniform float aspect,focal,visibility,ambient,night;
varying vec3 base;
varying vec2 surface;
varying vec4 detail;
void main(){
 vec3 delta=pos-eye;
 float range=length(delta.xz);
 delta.y-=dot(delta.xz,delta.xz)/41804462.;
 float z=dot(delta,forward);
 gl_Position=vec4(dot(delta,right)*focal/aspect,dot(delta,up)*focal,z*1.00002-4.,z);
 float fade=1.-exp(-max(z,0.)/visibility);
 fade=mix(fade,1.,smoothstep(6500.,10400.,range));
 float light=max(0.,dot(norm,sun));
 float wall=float(mat>2.5&&mat<3.5&&abs(norm.y)<.6);
 float roof=float(mat>2.15&&mat<2.35);
 vec3 color=rgb+roof*vec3(.085,.09,.095);
 base=color*(ambient+(1.-ambient)*light)*mix(vec3(.91,.96,1.04),vec3(1.12,1.05,.94),light);
 float size=step(.51,rgb.r);
 surface=mix(pos.xz*.071,vec2(dot(pos.xz,vec2(-norm.z,norm.x)),pos.y)/mix(vec2(6.5,13.),vec2(10.8,10.5),size),wall);
 float spec=1.-abs(dot(normalize(delta),norm));
 detail=vec4(fade,wall*(1.-smoothstep(1150.,3500.,z)),spec*spec,size);
}`;
const cityFrag=`
precision highp float;
uniform vec3 fog;
uniform float night;
varying vec3 base;
varying vec2 surface;
varying vec4 detail;
void main(){
 vec2 local=fract(surface);
 float tint=fract(52.982*fract(dot(floor(surface),vec2(.06711056,.00583715))));
 vec2 aperture=abs(local-.5);
 float frame=smoothstep(.015,.055,min(.48-aperture.x-detail.w*.105,.395-aperture.y));
 vec3 glass=vec3(.12,.205,.27)+vec3(.42,.48,.50)*(.58*detail.z+.17*tint+.13*local.y);
 glass=mix(glass,vec3(.99,.77,.42),night*step(.67,tint));
 vec3 col=mix(base*(.95+.10*tint),glass,frame*detail.y);
 gl_FragColor=vec4(mix(col,fog,detail.x),1.);
}`;
const imageVert=`
attribute vec3 pos;
attribute vec2 uv;
uniform vec3 eye;
uniform vec3 right;
uniform vec3 up;
uniform vec3 forward;
uniform float aspect;
uniform float focal;
varying vec2 tex;
varying vec2 ground;
varying float depth;
uniform float seaClock;
uniform float marine;
void main(){vec3 d=pos-eye;
 if(marine>.5)d.y+=2.2*sin(dot(pos.xz,vec2(.002,.004))+seaClock*.85)+1.3*cos(dot(pos.xz,vec2(.006,-.003))-seaClock*1.1);
 d.y-=dot(d.xz,d.xz)/41804462.;float z=dot(d,forward);gl_Position=vec4(dot(d,right)*focal/aspect,dot(d,up)*focal,z*1.00002-4.0,z);ground=pos.xz;tex=uv;depth=z;}
`;
const imageFrag=`
precision highp float;
uniform sampler2D tile;
uniform sampler2D cityShade;
uniform sampler2D swell;
uniform vec3 shadeArea;
uniform vec3 trackAxis;
uniform vec3 sector;
uniform float seaClock;
uniform float marine;
uniform vec3 observer;
uniform float dusk;
uniform vec3 shadowPos;
uniform vec3 shadowAxis;
float shade(vec2 p){
 vec2 q=p-shadowPos.xy;
 float x=abs(dot(q,vec2(shadowAxis.y,-shadowAxis.x))),z=dot(q,shadowAxis.xy);
 float span=shadowAxis.z,len=shadowPos.z;
 if(len<.01)return 1.;
 float t=x/span;
 float sweep=span>len*1.16?.035:.29;
 float d=min(length(vec2(x/(len*.073),z/(len*.51))),max(t*2.,abs(z-len*.115+x*sweep)/(len*(.126-.14*min(t,.5)))));
 d=min(d,max(x/(span*.24),abs(z+len*.41)/(len*.05)));
 return 1.-.42*(1.-smoothstep(.82,1.14,d));
}
uniform vec3 fog;
uniform float visibility;
uniform float night;
uniform float storm;
varying vec2 tex;
varying vec2 ground;
varying float depth;

void main(){
 float distanceToEye=length(ground-observer.xz);
 float opacity=1.;
 if(sector.z>1.5){
 float station=dot(ground,trackAxis.xy)-trackAxis.z;
 float across=dot(ground,vec2(trackAxis.y,-trackAxis.x));
 float w=station-sector.y+84.*sin(across*.006)+30.*sin(across*.023);
 opacity=1.-smoothstep(-215.,215.,w);
 }
 if(marine>.5){
 vec2 uv=ground*.00135;
 vec2 wind=seaClock*vec2(.004,-.008);
 vec2 drift=vec2(uv.x*.35+uv.y*.21,uv.y*.72-uv.x*.22);
 float bank=texture2D(swell,drift*.18+wind*.17).r;
 vec2 warp=(vec2(bank,texture2D(swell,uv*.32).r)-.5)*.085;
 float a=texture2D(swell,drift+wind+warp).r;
 float b=texture2D(swell,uv*vec2(.82,3.18)-wind+warp).r;
 float c=texture2D(swell,vec2(uv.x*3.42-uv.y,uv.y*7.7+uv.x*1.48)+warp+wind*3.4).r-.5;
 vec3 N=normalize(vec3((a-.5)*.34+.29*c,1.,(b-.5)*.59+.42*c));
 vec3 V=normalize(observer-vec3(ground.x,0.,ground.y));
 float fresnel=pow(1.-clamp(dot(V,N),0.,1.),3.);
 float glint=pow(max(dot(reflect(-V,N),normalize(vec3(.74,.42,.525))),0.),88.);
 vec3 water=mix(vec3(.016,.145,.23),vec3(.036,.39,.47),.25*a+.26*b+.23*bank+.19*c);
 water=mix(water,fog,.08+.62*fresnel)+vec3(1.,.89,.64)*glint*.8;
 water*=1.-.68*night-.23*storm;
 gl_FragColor=vec4(mix(water,fog,smoothstep(1900.,sector.z>0.?9300.:52000.,distanceToEye)),opacity);return;
 }
  vec3 rgb=texture2D(tile,tex,-.74).rgb;
 if(distanceToEye>1650.){
 vec2 dx=vec2(.0039,0.),dy=dx.yx;
 vec3 blur=(texture2D(tile,tex+dx).rgb+texture2D(tile,tex-dx).rgb+texture2D(tile,tex+dy).rgb+texture2D(tile,tex-dy).rgb)*.25;
 rgb+=clamp((rgb-blur)*.49,-.055,.055);
 }
float lum=dot(rgb,vec3(.2126,.7152,.0722));rgb=mix(vec3(lum),rgb,1.15);
 rgb=clamp((rgb-.4)*1.07+.376,0.,1.);
 if(shadeArea.z>0.&&night<.5){
 vec2 p=(ground-shadeArea.xy)*shadeArea.z+.5;
 vec2 mask=texture2D(cityShade,clamp(p,.001,.999)).rg;
 float fade=1.-smoothstep(.43,.5,max(abs(p.x-.5),abs(p.y-.5)));
 rgb*=1.-mix(mask.r,mask.g,dusk)*fade*(1.-storm)*vec3(.38,.335,.26);
 }
 rgb*=mix(vec3(1.015,1.,.975),vec3(.13,.18,.28),night);rgb*=mix(vec3(1.),vec3(1.04,.74,.57),dusk);rgb*=(1.-storm*.23)*shade(ground);float fogAmount=1.-exp(-max(depth,0.)/(visibility*(1.18-.18*storm)));if(sector.z>0.)fogAmount=mix(fogAmount,1.,smoothstep(6500.,10400.,distanceToEye));gl_FragColor=vec4(mix(rgb,fog,fogAmount),opacity);}
`;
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
uniform sampler2D cloudField;
uniform float fastSky;
uniform float dusk;
float fb(vec2 p){return texture2D(cloudField,p*.035).r;}
void main(){
 vec3 d=normalize(forward+right*uv.x*aspect/focal+up*uv.y/focal);
 float altitude=max(d.y,0.);
 vec3 c=mix(horizon,zenith,pow(altitude,.48));
 float sd=max(dot(d,sun),0.);
 c+=vec3(1.,.83,.56)*pow(sd,45.)*.26*(1.-night)*(1.-storm);
 c+=vec3(1.,.91,.71)*smoothstep(.99935,.99974,sd)*(1.-night)*(1.-storm);
 if(d.y<0.)c=horizon;
 c+=vec3(1.,.39,.1)*dusk*(.38*pow(sd,6.)+.46*pow(sd,240.));
 if(abs(d.y)>.012&&night<.85){
 float a=(4900.-eye.y)/d.y,b=(8600.-eye.y)/d.y;
 if(fastSky>.5&&max(a,b)>0.){
 float dist=clamp((6700.-eye.y)/d.y,0.,105000.);
 vec2 uvw=(eye.xz+d.xz*dist)*.000113+vec2(time*.0017,-time*.0008);
 float body=.79*fb(uvw)+.21*fb(uvw*3.13);
 float light=clamp(.78+(body-fb(uvw+sun.xz*.2))*1.55,.28,1.);
 vec3 tint=mix(vec3(1.,.99,.97),vec3(1.,.57,.33),dusk);
 c=mix(c,tint*light*(1.-storm*.47),smoothstep(.51-cloud*.22,.76-cloud*.25,body)*smoothstep(.012,.11,abs(d.y)));
 }else if(max(a,b)>0.){
 float lo=max(0.,min(a,b)),hi=min(125000.,max(a,b));
 vec3 sum=vec3(0.);
 float transmit=1.;
 for(int i=0;i<6;i++){
 float t=(float(i)+.5)/6.;
 vec3 pos=eye+d*mix(lo,hi,t);
 vec2 wind=vec2(time*.0017,-time*.0008);
 vec2 q=pos.xz*.000113+wind+vec2(pos.y*.000036,0.);
 float layer=clamp((pos.y-4900.)/3700.,0.,1.);
 float body=fb(q)*.82+fb(q*3.13+vec2(layer*.3,layer*.59))*.18;
 float density=smoothstep(.53-cloud*.22,.77-cloud*.25,body-.45*pow(abs(layer-.42)*1.65,2.));
 float shadow=fb(q+sun.xz*.20);
 float light=clamp(.41+layer*.63+(body-shadow)*1.65-.26*density,.0,1.);
 vec3 base=mix(vec3(.39,.47,.58),vec3(.39,.26,.34),dusk);
 vec3 lit=mix(vec3(1.,.986,.96),vec3(1.,.55,.29),dusk);
 vec3 col=mix(base,lit,light)*(1.-storm*.51);
 col+=vec3(1.,.76,.48)*pow(sd,12.)*(1.-density)*.4;
 float opaque=density*.72;
 sum+=transmit*opaque*col;
 transmit*=1.-opaque;
 }
 c=mix(c,c*transmit+sum,smoothstep(.013,.11,abs(d.y)));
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
const fleet={
 trainer:[27.2,36.1,1.85,'trainer'],twin:[28.2,44.5,1.96,'twin'],jet:[103,91,5.5,'airliner'],
 b737:[129.5,117.5,6.18,'airliner'],b747:[231.8,211.4,10.65,'jumbo'],a320:[123.3,111.9,6.48,'airliner'],
 cj4:[53.3,50.8,2.85,'private'],g650:[99.8,99.6,4.3,'private'],f16:[49.3,32.8,2.74,'fighter'],f18:[56,40.4,3.12,'fighter'],c130:[97.8,132.6,6.5,'cargo']
}
const enamel=[.93,.955,.965],alloy=[.59,.65,.69],carbon=[.065,.078,.092],chrome=[.78,.82,.83],pane=[.044,.106,.15]
function planeGeometry(m,type,state={}){
 const [L,S,r,kind]=fleet[type],trainer=type==='trainer',twin=type==='twin',prop=trainer||twin,heavy=kind==='jumbo',mil=kind==='fighter',cargo=kind==='cargo',biz=kind==='private',hornet=type==='f18'
 const paint=mil?[.46,.52,.57]:cargo?[.36,.41,.4]:enamel
 const navy=mil||cargo?[.235,.275,.29]:type==='a320'?[.025,.235,.245]:biz?[.105,.12,.176]:[.025,.105,.22]
 const trim=mil||cargo?[.66,.7,.7]:trainer?[.88,.135,.064]:biz?[.84,.61,.32]:heavy?[.975,.47,.075]:type==='a320'?[.5,.84,.27]:[.04,.71,.79]
 const tau=Math.PI*2,rotors=[],unit=v=>{let l=Math.hypot(...v)||1;return v.map(x=>x/l)}
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 function strip(points,normals,shade,mat){
 for(let i=0;i<points.length-1;i++)for(let j=0;j<points[i].length-1;j++){
 const [col,k]=shade?shade(i,j):[paint,mat]
 for(const [a,b] of [[i,j],[i+1,j],[i+1,j+1],[i,j],[i+1,j+1],[i,j+1]])m.v.push(...points[a][b],...normals[a][b],...col,k)
 }
 }
 function loft(cx,cy,cz,rows,count,color,mat=11,shader=null){
 const points=[],normals=[]
 for(let i=0;i<rows.length;i++){
 const [z,w,h,y=0]=rows[i],back=rows[Math.max(i-1,0)],front=rows[Math.min(i+1,rows.length-1)]
 const p=[],n=[]
 for(let j=0;j<=count;j++){
 const a=tau*j/count,x=cos(a),v=sin(a)
 p.push([cx+w*x,cy+y+v*h,cz+z])
 const dx=(front[1]-back[1])*x,dy=(front[2]-back[2])*v+(front[3]||0)-(back[3]||0)
 n.push(unit(cross([-w*v,h*x,0],[dx,dy,front[0]-back[0]])))
 }
 points.push(p);normals.push(n)
 }
 strip(points,normals,shader||(()=>[color,mat]),mat)
 }
 function tube(a,b,width,col=alloy,mat=13,count=8,end=width){
 if(state.lite)count=Math.max(5,Math.ceil(count*.56))
 const axis=unit(b.map((v,j)=>v-a[j])),u=unit(cross(axis,Math.abs(axis[1])>.95?[1,0,0]:[0,1,0])),v=cross(axis,u)
 let p=[[],[]],n=[[],[]]
 for(let j=0;j<=count;j++){
 let d=u.map((t,k)=>t*cos(j*tau/count)+v[k]*sin(j*tau/count))
 for(let i=0;i<2;i++){p[i].push(d.map((t,k)=>(i?b:a)[k]+t*(i?end:width)));n[i].push(d)}
 }
 strip(p,n,()=>[col,mat])
 }
 const profile=prop?[
 [-.5,.06,.09,.17],[-.465,.19,.24,.19],[-.37,.29,.32,.19],[-.19,.55,.52,.14],[0,.82,.78,.12],[.095,.96,1.07,.14],[.18,1,1.16,.15],[.285,.98,1.13,.14],[.35,.93,.87,.02],[.385,.86,.68,-.08],[.445,.76,.59,-.09],[.47,.62,.5,-.09],[.477,.28,.26,-.1],[.479,.01,.01,-.1]
 ]:mil?[
 [-.49,.6,.57,0],[-.4,.88,.8,0],[-.22,1.03,.91,0],[.02,1.12,.93,0],[.2,.91,.82,0],[.31,.75,.72,-.03],[.39,.6,.54,-.06],[.46,.31,.28,-.1],[.5,.01,.01,-.12]
 ]:cargo?[
 [-.5,.07,.11,.69],[-.46,.27,.28,.59],[-.34,.79,.63,.31],[-.23,.98,.93,.06],[-.18,1,1,0],[.23,1,1,0],[.34,.96,.96,.03],[.405,.82,.85,.01],[.46,.61,.55,-.15],[.49,.34,.32,-.18],[.5,.02,.02,-.18]
 ]:[
 [-.5,.075,.078,.38],[-.485,.14,.166,.34],[-.45,.33,.36,.29],[-.4,.62,.641,.18],[-.355,.82,.82,.09],[-.305,.957,.95,.02],[-.255,1,1,0],[-.12,1,1,0],[0,1,1,0],[.115,1,1,0],[.22,1,1,0],[.315,1,1,0],[.35,.99,.99,0],[.38,.956,.957,.005],[.407,.895,.89,-.01],[.43,.815,.775,-.065],[.45,.716,.63,-.145],[.47,.567,.479,-.19],[.485,.409,.344,-.198],[.495,.249,.21,-.196],[.499,.13,.116,-.19],[.5,.012,.012,-.19]
 ]
 const rows=profile.map(([z,w,h,y])=>[L*z,r*w,r*h,r*y])
 const sides=state.lite?28:48
 loft(0,0,0,rows,sides,paint,11,(i,j)=>{
 const a=sin(tau*(j+.5)/sides),z=profile[i][0]
 return [mil&&z>=.31?[.32,.355,.38]:!mil&&!cargo&&a<-.45?navy:paint,11]
 })
 function section(z){
 const i=Math.max(1,profile.findIndex(v=>v[0]>=z)),a=profile[i-1],b=profile[i],f=clamp((z-a[0])/(b[0]-a[0]),0,1)
 return a.map((v,k)=>v+(b[k]-v)*f)
 }
 function skin(side,z,h,delta=.009){
 const [t,w,v,y]=section(z)
 return [side*r*(w*Math.sqrt(Math.max(.001,1-((h-y)/v)**2))+delta),h*r,z*L]
 }
 function band(side,start,end,base,height,col){
 const steps=state.lite?26:80
 for(let i=0;i<steps;i++){
 const a=start+(end-start)*i/steps,b=a+(end-start)/steps
 const at=(z,f)=>skin(side,z,base(z)+height*f)
 m.quad(at(a,0),at(b,0),at(b,1),at(a,1),col,11)
 }
 }
 function windowAt(side,z,y,w,h,frame=true){
 for(const rim of frame?[1,0]:[0]){
 let c=skin(side,z,y,rim?.013:.022)
 const f=rim?1.17:1
 const at=a=>skin(side,z+w*f*Math.sign(cos(a))*Math.abs(cos(a))**.61,y+h*f*Math.sign(sin(a))*Math.abs(sin(a))**.61,rim?.013:.022)
 for(let j=0;j<12;j++)m.tri(c,at(tau*j/12),at(tau*(j+1)/12),rim?alloy:pane,rim?13:12)
 }
 }
 if(heavy){
 const deck=[[.048,.06,.045,.95],[.085,.55,.22,.916],[.132,.75,.354,.881],[.174,.833,.422,.855],[.236,.85,.435,.85],[.345,.847,.43,.85],[.389,.785,.404,.83],[.416,.7,.36,.795],[.44,.55,.31,.67],[.459,.35,.235,.528],[.47,.015,.03,.36]]
 loft(0,0,0,deck.map(([z,w,h,y])=>[z*L,w*r,h*r,y*r]),40,paint)
 }
 if(mil){
 loft(0,r*.74,L*.204,[[-.144,.01,.01],[-.113,.45,.4],[-.06,.61,.72],[.016,.634,.81],[.072,.57,.715],[.112,.427,.52],[.146,.02,.02]].map(([z,w,h])=>[L*z,w*r,h*r]),32,[.15,.208,.22],12)
 }
 const wheels=prop?1.99:cargo?1.53:mil?2.01:biz?2.1:heavy?2.05:2.04
 function engine(x,y,z,radius,length,isProp){
 const t=radius
 const rows=[[-.52,.5],[-.42,.65],[-.26,.705],[-.24,.846],[-.08,.933],[.1,1],[.29,1.01],[.43,.99],[.483,.954],[.5,.897],[.49,.832],[.445,.81],[.27,.804]]
 loft(x,y,z,rows.map(([u,w])=>[length*u,t*w,t*w]),state.lite?20:32,paint,11,(i)=>[i<3?carbon:i>=8&&i<=10?chrome:i>10?[.155,.17,.185]:isProp||mil||cargo?paint:navy,i<3||i>=8?13:11])
 for(const dir of [-1,1]){
 let depth=z+(dir<0?-.521:.275)*length,rr=t*(dir<0?.5:.804)
 tube([x,y,depth],[x,y,depth-.008*dir*length],rr,carbon,14,26,.001)
 for(let j=0;j<22;j++){
 const at=(a,f)=>[x+rr*f*cos(a*tau),y+rr*f*sin(a*tau),depth+dir*.012*length]
 const a=j/22
 m.quad(at(a,.17),at(a+.028,.17),at(a+.10,.98),at(a+.071,.98),[.26,.295,.33],13)
 }
 tube([x,y,depth],[x,y,depth+dir*length*.15],rr*.32,dir>0?alloy:carbon,13,18,.006)
 }
 if(isProp)rotors.push([x,y,z+length*.54,cargo?6.65:3.08,cargo?4:3])
 }
 if(trainer){
 rotors.push([0,-.1*r,.5*L,3.1,2])
 loft(0,-.1*r,0,[[.468*L,.85,.85],[.484*L,.76,.76],[.498*L,.57,.57],[.52*L,.06,.06]],24,chrome,13)
 }
 for(let side of [-1,1]){
 if(!mil&&!cargo){
 const curve=z=>prop?-.24+.48*Math.max(0,-z-.025):-.38+.62*Math.max(0,-z-.13)
 band(side,prop?-.395:-.417,prop?.442:.435,curve,prop?.116:.043,trim)
 band(side,prop?-.42:-.404,prop?.426:.43,z=>curve(z)+(prop?.15:.067),prop?.047:.023,navy)
 }
 if(prop){
 function glazing(point){
 const steps=state.lite?5:10,inc=1/steps
 for(let i=0;i<steps;i++)for(let j=0;j<steps;j++){
 let u=i*inc,v=j*inc
 m.quad(point(u,v),point(u+inc,v),point(u+inc,v+inc),point(u,v+inc),pane,12)
 }
 }
 const window=(z1,z2,z3,z4)=>glazing((u,v)=>skin(side,(z1+(z2-z1)*u)*(1-v)+(z4+(z3-z4)*u)*v,.19+.78*v,.021))
 window(.046,.155,.156,.098);window(.168,.279,.276,.17)
 glazing((u,v)=>{
 const z=.293+u*(.088-.075*v),[t,w,h,y]=section(z),theta=.09+v*.72+u*(1.44-v*.72)
 return [side*r*(w+.024)*cos(theta),r*(y+(h+.024)*sin(theta)),L*z]
 })
 for(const z of [.162,.286])tube(skin(side,z,-.52,.025),skin(side,z,.9,.02),.022,alloy)
 }else if(!mil){
 if(!cargo){
 const count=heavy?63:biz?(type==='g650'?8:5):type==='a320'?37:33
 const doors=heavy?[-.319,-.157,.002,.17,.329]:biz?[.245]:[-.321,.035,.332]
 for(let j=0;j<count;j++){
 const z=biz?-.156+.353*j/(count-1):-.31+.635*j/(count-1)
 if(doors.some(d=>Math.abs(d-z)<(biz?.036:.014)))continue
 windowAt(side,z,.176,biz?.0135:.48/L,biz?.145:.697/r)
 }
 for(const z of doors){
 const edge=(a,b)=>skin(side,z+a*1.22/L,b,.023)
 for(let j=0;j<12;j++){
 const a=j/12-.39,b=(j+1)/12-.39
 for(let k of [-1,1])tube(edge(k,a),edge(k,b),r*.005,alloy)
 }
 for(let j of [-.39,.61])tube(edge(-1,j),edge(1,j),.034,alloy)
 windowAt(side,z,.24,.32/L,.064)
 }
 if(heavy)for(let j=0;j<21;j++)m.ellipsoid(side*r*.819,r*.96,L*(.186+j*.0084),.165,.66,.46,pane,12,8,5)
 }
 const A=heavy?[[.365,.962,.8],[.404,.94,.73],[.432,.864,.49],[.442,.833,.026]]:[[.359,.35,.929],[.397,.355,.842],[.428,.323,.68],[.45,.308,.02]]
 const B=heavy?[[.37,1.13,.667],[.403,1.116,.56],[.42,1.065,.39],[.43,1.044,.025]]:[[.363,.586,.818],[.387,.589,.742],[.405,.585,.58],[.422,.59,.02]]
 const P=([z,y,x])=>[side*x*r,y*r,L*z]
 for(let j=1;j<A.length;j++){
 m.quad(P(A[j-1]),P(A[j]),P(B[j]),P(B[j-1]),pane,12)
 tube(P(A[j]),P(B[j]),r*.015,paint)
 }
 }
 const high=trainer?.99:cargo?.76:twin?-.43:mil?.05:-.5
 const plan=trainer?[[0,.24,.018],[.62,.231,.023],[.953,.202,.056],[.995,.191,.087],[1,.168,.119]]:
 twin?[[0,.227,-.051],[.55,.164,-.039],[1,.092,.024]]:
 cargo?[[0,.158,-.044],[.34,.158,-.044],[1,.113,-.019]]:
 mil?[[0,.265,-.259],[.35,.113,-.243],[1,-.121,-.235]]:
 biz?[[0,.142,-.175],[.37,.025,-.203],[1,-.178,-.246]]:
 heavy?[[0,.169,-.152],[.31,.066,-.15],[.59,-.027,-.174],[1,-.187,-.24]]:
 type==='a320'?[[0,.153,-.153],[.38,.071,-.148],[1,-.075,-.14]]:
 [[0,.157,-.164],[.34,.077,-.15],[1,-.101,-.164]]
 const dihedral=(trainer?.023:cargo?.028:mil?-.023:.098)*S*.5
 function wingPos(u,v,t,planform=plan,tail=false){
 const e=planform.findIndex(row=>row[0]>=u),b=planform[Math.max(1,e)],a=planform[Math.max(1,e)-1],p=(u-a[0])/(b[0]-a[0])
 const lead=a[1]+(b[1]-a[1])*p,back=a[2]+(b[2]-a[2])*p,chord=(lead-back)*L
 const bend=tail?0:Math.max(0,u-.62)**2*S*(state.ground?.012:.063)
 const flex=tail?0:u>.15&&u<=.679&&!mil?(state.flaps||0)*.205:0
 const dy=chord*(.018*sin(v*Math.PI)+t*(.055*(1-u*.38))*Math.sqrt(Math.max(0,1-(2*v-1)**2))*(1.29-.75*v))
 const dz=Math.max(v-.714,0)*chord
 const y=tail?(biz?2.35:trainer?.28:cargo?.91:mil?.025:.31)*r+(mil?-.04:.033)*u*S:r*high+u*dihedral+bend
 return [side*u*S*(tail?(mil?.287:trainer?.159:.213):.5),y+dy-dz*sin(flex),lead*L-chord*v+dz*(1-cos(flex))]
 }
 for(const tail of [false,true]){
 const form=tail?mil?[[0,-.223,-.452],[1,-.351,-.484]]:trainer?[[0,-.321,-.49],[1,-.361,-.476]]:[[0,-.27,-.487],[1,-.421,-.483]]:plan
 const U=Array.from(new Set([...(state.lite?(tail?[0,1]:[0,.15,.151,.678,.68,.91,1]):[0,.15,.151,.29,.43,.55,.678,.68,.773,.776,.91,.97,1]),...form.map(v=>v[0])])).sort((a,b)=>a-b)
 const V=state.lite?[0,.038,.11,.26,.48,.71,.84,1]:[0,.025,.056,.115,.119,.223,.387,.55,.64,.71,.714,.821,.965,1]
 const pt=(u,v,t)=>wingPos(u,v,t,form,tail)
 for(let i=1;i<U.length;i++)for(let j=1;j<V.length;j++){
 const a=U[i-1],b=U[i],d=V[j-1],e=V[j]
 let seam=!state.lite&&j===4||j===10||(!tail&&j>=8&&(b-a<.004))
 for(let t of [-1,1]){
 let col=seam?[.22,.26,.3]:!tail&&a>=.91&&prop?(a>=.97?trim:navy):j<=2?alloy:mil||cargo?paint:prop||biz?(d>=.71?[.76,.80,.84]:enamel):t<0?[.58,.63,.68]:j>=8?[.77,.799,.818]:[.829,.847,.866]
 m.quad(pt(a,d,t),pt(b,d,t),pt(b,e,t),pt(a,e,t),col,j<=2?13:11)
 }
 if(b===1)m.quad(pt(1,d,1),pt(1,e,1),pt(1,e,-1),pt(1,d,-1),navy,11)
 }
 }
 if(trainer){
 tube([side*1.55,-1.31,L*.172],wingPos(.575,.24,0),.085,enamel,11)
 tube([side*1.68,-1.2,L*.164],wingPos(.575,.36,0),.035,chrome)
 }
 if(!prop&&!cargo&&!mil)for(const u of [.238,.415,.595,.73]){
 const p=wingPos(u,.805,-1)
 loft(p[0],p[1]-.057*r,p[2],[[-.057*L,.01,.01],[-.022*L,.068*r,.086*r],[.016*L,.082*r,.11*r],[.057*L,.004,.004]],12,alloy)
 }
 if(!prop&&!mil){
 const rise=state.spoiler?.91:.012
 for(const [a,b] of [[.255,.36],[.37,.465],[.475,.56],[.57,.65]]){
 const edge=(u,v)=>{
 const start=wingPos(u,.51,1),end=wingPos(u,.698,1)
 const chord=start[2]-end[2]
 return [start[0],start[1]+.018+(end[1]-start[1])*v+chord*sin(rise)*v,start[2]-chord*cos(rise)*v]
 }
 m.quad(edge(a,0),edge(b,0),edge(b,1),edge(a,1),state.spoiler?[.39,.43,.46]:[.71,.75,.78],11)
 if(state.spoiler){
 m.quad(edge(a,1),edge(b,1),edge(b,0),edge(a,0),[.29,.31,.33],11)
 const mid=(a+b)*.5
 tube(wingPos(mid,.68,1),edge(mid,.73),r*.014,chrome)
 }
 }
 }
 const tip=wingPos(1,.3,0)
 if(['b737','b747','a320','g650','cj4','twin'].includes(type)){
 const wingtip=(v,t)=>{let p=wingPos(1,v,0);return [p[0]+side*t*S*.014,p[1]+t*S*(heavy?.027:.06),p[2]-L*t*(.041-.032*v)]}
 for(let [a,b,col] of [[0,.62,navy],[.62,.73,trim],[.73,1,navy]])m.quad(wingtip(0,a),wingtip(1,a),wingtip(1,b),wingtip(0,b),col,11)
 }
 m.ellipsoid(...tip,r*.041,r*.044,r*.086,side<0?[1,.012,.01]:[.02,.96,.46],15,10,5)
 if(hornet||side>0){
 const finTop=trainer?2.97:cargo?3.58:mil?hornet?3.04:4.15:heavy?3.9:biz?2.49:3.76
 const fin=(u,v,s)=>{
 const tail=[-.267,-.42,-.498,-.489]
 const lead=tail[0]+(tail[1]-tail[0])*v,back=tail[2]+(tail[3]-tail[2])*v
 return [(hornet?side*r*(.85+.84*v):0)+s*r*(.123-.082*v)*(.06+sin(Math.PI*u)),r*(.21+(finTop-.21)*v),L*(lead+(back-lead)*u)]
 }
 const U=[0,.115,.25,.45,.666,.69,.88,1],V=[0,.18,.34,.45,.54,.63,.715,.8,.885,.94,1]
 for(let s of [-1,1])for(let i=1;i<U.length;i++)for(let j=1;j<V.length;j++){
 let a=U[i-1],b=U[i],c=V[j-1],d=V[j]
 const col=i===5?[.16,.23,.29]:mil||cargo?j===9?navy:paint:j===9?trim:navy
 m.quad(fin(a,c,s),fin(b,c,s),fin(b,d,s),fin(a,d,s),col,11)
 }
 for(let s of [-1,1]){
 const logo=(u,v)=>fin(u,v,s*1.21)
 m.tri(logo(.10,.49),logo(.859,.714),logo(.412,.51),enamel,11)
 m.tri(logo(.19,.41),logo(.819,.641),logo(.53,.39),trim,11)
 }
 }
 const mounts=trainer?[]:twin?[.145]:cargo?[.152,.322]:heavy?[.207,.353]:mil?hornet?[.058]:side===1?[0]:[]:biz?[.102]:[.197]
 for(const mount of mounts){
 const x=side*mount*S,wing=wingPos(mount*2,.12,-1)
 const t=mil?r*.72:twin?.987:cargo?2.27:heavy?4.45:biz?r*.61:r*(type==='a320'?.725:.634)
 const len=mil?L*.269:cargo?L*.214:twin?L*.315:heavy?L*.086:biz?L*.173:L*.159
 const y=mil?-.105*r:biz?.24*r:cargo||twin?wing[1]-t*.38:wing[1]-t*1.04
 const z=mil?-.339*L:biz?-.247*L:wing[2]+len*(cargo?.18:.085)
 if(!mil){
 const h=biz?[side*r*.5,0,-.227*L]:wing
 const root=[x,y,z]
 for(const d of [-1,1])m.quad([root[0]+t*.146*d,y,z+len*.21],[h[0]+t*.09*d,h[1],h[2]],[h[0]+t*.09*d,h[1],h[2]-len*.75],[root[0]+t*.146*d,y,z-len*.32],alloy,11)
 }
 engine(x,y,z,t,len,twin||cargo)
 }
 }
 if(mil){
 const a=hornet?[-1,1]:[0]
 for(let k of a){
 const x=k*r*1.11
 loft(x,-.58*r,.047*L,[[-.14*L,r*.5,r*.4],[.055*L,r*.79,r*.556],[.133*L,r*.72,r*.49],[.138*L,r*.01,r*.01]],26,paint,11,i=>i===2?[carbon,14]:[paint,11])
 }
 }
 const tire=trainer?.77:twin?.72:mil?1.1:biz?r*.322:heavy?2.06:r*.253
 if(state.gear||trainer)for(let side of [-1,0,1]){
 const x=side*S*(trainer?.101:heavy?.069:cargo?.049:.087),z=(side?trainer?.031:-.068:prop?.387:.346)*L
 const T=side?tire:tire*.779,y=-r*wheels+T
 tube([x*(prop?.31:.75),-r*.52,z],[x,y,z],T*.144,chrome)
 tube([x*(prop?.31:.75),-r*.52,z],[x*.89,y+T*.5,z+T*.62],T*.086,alloy)
 for(const k of side&&(heavy||cargo)?[-1.07,1.07]:[0])for(let d of prop?[0]:[-1,1]){
 const X=x+d*T*.351,Z=z+k*T
 for(const [a,b,r1,r2] of [[-.32,-.252,.81,1],[-.252,.252,1,1],[.252,.32,1,.81]])tube([X+a*T,y,Z],[X+b*T,y,Z],T*r1,carbon,14,20,T*r2)
 for(const j of [-1,1]){
 tube([X+j*T*.32,y,Z],[X+j*T*.328,y,Z],T*.824,carbon,14,20,.005)
 tube([X+j*T*.33,y,Z],[X+j*T*.36,y,Z],T*.544,chrome,13,20,.008)
 tube([X+j*T*.36,y,Z],[X+j*T*.41,y,Z],T*.243,alloy,13,14,.001)
 }
 }
 }
 return {len:L,body:r,span:S,rotors,offset:r*wheels-5+(state.ground?1.5:0)}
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
const photos=new Map()
const reserve=new Map()
let storedBytes=0,warming=null
function cachePhoto(url,blob){
 if(reserve.has(url)||!blob.size||blob.size>2500000||!blob.type.startsWith('image/'))return
 while(storedBytes+blob.size>56*1024*1024||reserve.size>=1450){
 const oldest=reserve.keys().next().value
 storedBytes-=reserve.get(oldest).size
 reserve.delete(oldest)
 }
 reserve.set(url,blob)
 storedBytes+=blob.size
}
function cancelPrefetch(){
 if(!warming)return
 warming.cancelled=true
 for(const request of warming.requests)request.abort()
 warming=null
}

let sheet=null,building=null,photoRoute=null,photoKey='',photoRetry=0,photoFailed=false
function locationAt(route,s){
 const geo=window.SkylineGeo,q=route.short,local=q?.stops?route.sceneryAt(route,s.x,s.z):null
 let stop=local?.current
 if(local&&!stop&&!local.ends.length)stop=q.stops.reduce((a,b)=>Math.abs(b.at-local.along)<Math.abs(a.at-local.along)?b:a)
 const arrival=local?local.arrival:!!q&&q.arrival(s.x,s.z)
 const pos=stop?[s.x-stop.dx,s.z-stop.dz]:arrival?q.toReal(s.x,s.z):[s.x,s.z]
 const [lat,lon]=geo.unproject(...pos,route.a)
 return {stop,arrival,lat,lon}
}
function satellite(z,x,y){
 return 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/'+z+'/'+y+'/'+x+'.jpg'
}
function blueMarble(z,x,y){
 const edge=20037508.342789244,step=2*edge/2**z
 const bounds=[x*step-edge,edge-(y+1)*step,(x+1)*step-edge,edge-y*step]
 return 'https://gibs.earthdata.nasa.gov/wms/epsg3857/best/wms.cgi?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=BlueMarble_NextGeneration&STYLES=&SRS=EPSG:3857&WIDTH=256&HEIGHT=256&FORMAT=image/jpeg&BBOX='+bounds.join(',')
}
function hasDetail(img){
 if(!img.naturalWidth)return true
 try{
 const size=24,sample=document.createElement('canvas')
 sample.width=sample.height=size
 const g=sample.getContext('2d',{willReadFrequently:true})
 g.drawImage(img,0,0,size,size)
 const data=g.getImageData(0,0,size,size).data,bins=new Map()
 let invalid=0
 for(let i=0;i<data.length;i+=4){
 const r=data[i],v=data[i+1],b=data[i+2],k=(r>>2)*4096+(v>>2)*64+(b>>2)
 if(data[i+3]<245||Math.min(r,v,b)>248||Math.max(r,v,b)<7)invalid++
 bins.set(k,1+(bins.get(k)||0))
 }
 return invalid<18&&Math.max(...bins.values())<230
 }catch{return false}
}
function usablePhoto(img){
 if(img.width<128||img.height<128)return false
 if(!img.naturalWidth)return true
 try{
 const sample=document.createElement('canvas')
 sample.width=sample.height=6
 const g=sample.getContext('2d',{willReadFrequently:true})
 g.drawImage(img,0,0,6,6)
 const pixels=g.getImageData(0,0,6,6).data
 let blank=0
 for(let i=0;i<pixels.length;i+=4){
 if(pixels[i+3]<220||Math.max(pixels[i],pixels[i+1],pixels[i+2])<3||Math.min(pixels[i],pixels[i+1],pixels[i+2])>250)blank++
 }
 return blank<34
 }catch{return false}
}
function fetchPhoto(url,done){
 let item=photos.get(url)
 if(item){
 if(item.image)done(item.image)
 else item.wait.push(done)
 return
 }
 const blob=reserve.get(url)
 const local=blob?URL.createObjectURL(blob):null
 item={wait:[done]}
 photos.set(url,item)
 const im=new Image()
 let timer,finished=false
 function finish(ok){
 if(finished)return
 finished=true
 if(timer)clearTimeout(timer)
 im.onload=im.onerror=null
 if(local){
 URL.revokeObjectURL(local)
 if(!ok&&reserve.get(url)===blob){
 reserve.delete(url);storedBytes-=blob.size
 photos.delete(url)
 for(const fn of item.wait.splice(0))fetchPhoto(url,fn)
 return
 }
 }
 if(ok)item.image=im
 else photos.delete(url)
 for(const callback of item.wait.splice(0))callback(ok?im:null)
 if(url.includes('/exportImage?'))photos.delete(url)
 if(photos.size>90)for(let [k,v] of photos)if(v.image&&photos.size>80)photos.delete(k)
 }
 im.crossOrigin='anonymous'
 im.onload=()=>finish(usablePhoto(im))
 im.onerror=()=>finish(false)
 if(typeof setTimeout==='function')timer=setTimeout(()=>finish(false),6500)
 im.src=local||url
}
function preparePhotos(route,s){
 const geo=window.SkylineGeo
 if(!geo||typeof Image==='undefined')return null
 if(photoRoute!==route){
 photoRoute=route;building=null;sheet=null;photoKey='';photoFailed=false;photoRetry=0
 }
 const {arrival,stop,lat,lon}=locationAt(route,s)
 const zoom=Math.abs(lat)>55?8:9
 const [tx,ty]=geo.mercator(lat,lon,zoom),rawX=Math.floor(tx)-1,y=Math.floor(ty)-1
 const key=[arrival,stop?.name,zoom,rawX,y].join(':')
 if(key===photoKey&&(!photoFailed||performance.now()<photoRetry))return sheet
 photoKey=key;photoFailed=false
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=768
 const ctx=canvas.getContext('2d')
 const next={canvas,rawX,y,arrival,stop,zoom,span:3,key,remaining:9,sources:new Set()}
 building=next
 function fill(i,j,attempt){
 if(next!==building)return
 const delta=attempt<2?0:attempt<4?2:3,scale=2**delta,z=zoom-delta,n=2**z
 const u=rawX+i,v=y+j,x=((Math.floor(u/scale)%n)+n)%n,row=Math.floor(v/scale)
 const loc=geo.tileGeo(x+.5,row+.5,z)
 const normal=geo.tileSource(loc[0],loc[1],z,x,row)
 const nasa=attempt===2||attempt===5,us=!nasa&&normal.id==='USGS'&&attempt%2===0
 const url=nasa?blueMarble(z,x,row):us?normal.url:satellite(z,x,row)
 fetchPhoto(url,img=>{
 if(next!==building)return
 if(!img){
 if(attempt<5){fill(i,j,attempt+(attempt===0&&normal.id!=='USGS'?2:1));return}
 building=null;photoFailed=true;photoRetry=performance.now()+3500;return
 }
 const w=img.width/scale,h=img.height/scale
 ctx.drawImage(img,((u%scale)+scale)%scale*w,((v%scale)+scale)%scale*h,w,h,i*256,j*256,256,256)
 next.sources.add(nasa?'NASA Blue Marble':us?'USGS':'Sentinel-2 / EOX')
 if(--next.remaining===0){sheet=next;building=null}
 })
 }
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)fill(i,j,0)
 return sheet
}
let structures=[],structureRevision=0,structureKey='',activeScene=null
function ground(route,x,z,zone=route.relief){
 const q=route.short,geo=window.SkylineGeo
 if(!q||!geo?.elevation)return q?.base||0
 const side=Math.abs((x-q.ox)*q.uz-(z-q.oz)*q.ux)
 if(side<180)return q.base
 if(!zone)return q.base
 const station=q.station(x,z),idx=q.region(station),bounds=q.limits(idx)
 const edge=clamp((Math.min(station-bounds[0],bounds[1]-station)-200)/580,0,1)
 if(!edge)return q.base
 const stop=q.stops?.[idx-1],arrival=idx===(q.stops?.length||0)+1
 const [u,v]=stop?[x-stop.dx,z-stop.dz]:arrival?q.toReal(x,z):[x,z]
 if(stop?.water)return q.base
 const elevation=geo.elevation(u,v,route.a)
 if(elevation==null)return q.base
 const ref=stop?geo.elevation(stop.x-stop.dx,stop.z-stop.dz,route.a):arrival?route.arrivalElevation:q.base
 const slope=clamp((side-180)/1900,0,1)
 return q.base+edge*edge*(3-2*edge)*slope*clamp(Math.max(0,elevation)-(ref??q.base),-q.base,Math.max(110,side*.28))
}
function buildings(route,s,features){
 const {arrival,stop}=locationAt(route,s)
 const key=[route.a[0],route.b[0],route.short?.length,stop?.name,arrival].join(':')
 const geo=window.SkylineGeo,near=[],seen=new Set()
 for(const feature of features){
 const data=feature.properties
 if(data.hide_3d===true||data.hide_3d==='true')continue
 const shape=feature.geometry
 if(!shape||!['Polygon','MultiPolygon'].includes(shape.type))continue
 const rings=shape.type==='Polygon'?[shape.coordinates]:shape.coordinates
 for(const ring of rings){
 if(!ring[0]||ring[0].length<4||ring[0].length>100)continue
 const project=([lon,lat])=>{
 let [x,z]=geo.project(lat,lon,route.a)
 if(stop)return [x+stop.dx,z+stop.dz]
 return arrival?route.short.toLocal(x,z):[x,z]
 }
 const [x,z]=project(ring[0][0]),range=Math.hypot(x-s.x,z-s.z)
 if(range>8200||route.runways?.some(runway=>geo.contains(runway,x,z,110)))continue
 const id=Math.round(x)+','+Math.round(z)
 if(seen.has(id))continue
 seen.add(id)
 const height=clamp((+data.render_height||+data.height||6)*3.28084,8,2200)
 const base=clamp((+data.render_min_height||0)*3.28084,0,height-1)
 near.push({x,z,height,base,range,pts:ring[0].map(project)})
 }
 }
 if(!near.length)return
 structures=near.sort((a,b)=>(a.range-4*a.height)-(b.range-4*b.height)).slice(0,1300)
 structureKey=key;activeScene=route;structureRevision++
}
function roof(m,pts,y,col){
 const points=pts.slice(0,-1)
 const area=points.reduce((sum,[x,z],i)=>{
 const q=points[(i+1)%points.length]
 return sum+x*q[1]-z*q[0]
 },0)
 const sign=Math.sign(area)
 const turn=(a,b,c)=>sign*((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))
 const v=p=>[p[0],y,p[1]]
 while(points.length>=3){
 let found=false
 for(let j=0;j<points.length;j++){
 const a=points[(j+points.length-1)%points.length],b=points[j],c=points[(j+1)%points.length]
 const t=turn(a,b,c)
 if(t<-.00001)continue
 if(t>.00001){
 if(points.some(p=>p!==a&&p!==b&&p!==c&&turn(a,b,p)>=0&&turn(b,c,p)>=0&&turn(c,a,p)>=0))continue
 m.tri(v(a),v(b),v(c),col,2.25,[0,1,0])
 }
 points.splice(j,1);found=true;break
 }
 if(!found)break
 }
}
function create(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,stencil:true,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
 if(!gl)return null;
 const touch=typeof window!=='undefined'&&(typeof navigator!=='undefined'&&navigator.maxTouchPoints>0||'ontouchstart' in window||window.matchMedia?.('(any-pointer: coarse)')?.matches)
 const debugGPU=gl.getExtension('WEBGL_debug_renderer_info')
 const slowGPU=!!(debugGPU&&/swiftshader|llvmpipe|software rasterizer|lavapipe|softpipe/i.test(gl.getParameter(debugGPU.UNMASKED_RENDERER_WEBGL)))
 const tablet=typeof window!=='undefined'&&window.devicePixelRatio>=1.5&&(touch||slowGPU&&window.innerWidth<=1440)
 const software=slowGPU||typeof canvas.after==="function"&&(typeof navigator==='undefined'||!navigator.maxTouchPoints||!navigator.deviceMemory||navigator.deviceMemory>=4)
 let surface,planeCache={}
 function addStrip(job,z,img,x,y,a,b,c,d,e){
 const {scale,origin}=job.chart
 const unit=Math.max(1,Math.ceil((job.route.short.length+12500)/(tablet?36000:48000)*2)/2)
 const start=Math.floor(Math.max(-2500,z.limits[0]-540)/unit)
 const end=Math.ceil(Math.min(job.route.short.length+10000,z.limits[1]+540)/unit)
 if(!z.strip){
 const map=document.createElement('canvas')
 map.width=1024;map.height=end-start
 z.strip={map,unit,start,end,pen:map.getContext('2d',{willReadFrequently:true})}
 }
 const {pen}=z.strip,k=scale/unit
 pen.setTransform((a-x)*k,(b-y)*k,(c-x)*k,(d-y)*k,512+(x-512)*k,end+(y-origin)*k)
 pen.globalCompositeOperation=e.zoom>=z.top?'source-over':'destination-over'
 pen.drawImage(img,-.00045,-.00045,1.0009,1.0009)
 }
 function blendColor(a,b,k){
 const r=0xff00ff,g=0xff00
 return 0xff000000|((((a&r)*(256-k)+(b&r)*k)>>>8)&r)|((((a&g)*(256-k)+(b&g)*k)>>>8)&g)
 }
 function bakeStrip(job,z){
 const {map,pen,unit,start,end}=z.strip
 const pixels=new Uint32Array(pen.getImageData(0,0,1024,map.height).data.buffer)
 if(!job.atlas){
 const top=Math.ceil((job.route.short.length+10000)/unit)
 job.atlas={top,unit,data:new Uint32Array(1024*(top-start))}
 }
 const {data,top}=job.atlas
 if(pixels.length>=3072){
 const channel=new Uint8Array(pixels.length)
 for(let i=0;i<pixels.length;i++){
 const p=pixels[i]
 channel[i]=((p&255)+2*((p>>8)&255)+((p>>16)&255))>>2
 }
 for(let i=1025;i<pixels.length-1025;i++){
 const p=pixels[i],l=channel[i]
 if(!p||l<30||l>220||(i&1023)<1||(i&1023)>1022)continue
 const detail=4*l-channel[i-1024]-channel[i+1024]-channel[i-1]-channel[i+1]
 const radius=z.top===14?Math.min(16,Math.ceil(31/unit)):3
 const wide=i>radius*1024&&i<pixels.length-radius*1024&&(i&1023)>radius&&(i&1023)<1023-radius
 const local=wide?4*l-channel[i-radius]-channel[i+radius]-channel[i-radius*1024]-channel[i+radius*1024]:0
 const adj=Math.min(18,Math.max(-18,detail*.18+local*.117))|0
 if(adj)pixels[i]=0xff000000|clamp((p&255)+adj,0,255)|(clamp(((p>>8)&255)+adj,0,255)<<8)|(clamp(((p>>16)&255)+adj,0,255)<<16)
 }
 }
 const offset=(top-end)*1024
 const overlap=Math.max(0,Math.ceil((z.limits[0]+540)/unit)-start)
 const n=(map.height-overlap)*1024
 const wave=new Float32Array(1024)
 for(let i=0;i<1024;i++)wave[i]=(84*sin(i*.018)+30*sin(i*.069))/unit
 data.set(pixels.subarray(0,n),offset)
 for(let j=n;j<pixels.length;j++){
 const k=j+offset
 if(!pixels[j])continue
 const progress=(map.height-(j>>10)-.5)/overlap
 const t=clamp(.5+2.36*(progress-.5+4*progress*(1-progress)*wave[j%1024]/overlap),0,1)
 data[k]=data[k]?blendColor(data[k],pixels[j],Math.round(t*t*(3-2*t)*256)):pixels[j]
 }
 map.width=1;z.strip=null
 }
 function samplePhoto(data,x,y){
 const u=x|0,v=y|0,i=u+v*1024
 const a=((x-u)*256)|0,b=((y-v)*256)|0
 const xy=(a*b+128)>>8,xx=a-xy,yy=b-xy,rest=256-a-b+xy
 const p=data[i],q=data[i+1],r=data[i+1024],s=data[i+1025]
 const rb=0xff00ff,g=0xff00
 const c=Math.imul(p&rb,rest)+Math.imul(q&rb,xx)+Math.imul(r&rb,yy)+Math.imul(s&rb,xy)
 const d=Math.imul(p&g,rest)+Math.imul(q&g,xx)+Math.imul(r&g,yy)+Math.imul(s&g,xy)
 return 0xff000000|((c>>>8)&rb)|((d>>>8)&g)
 }
 function rotorMesh(blades,rotors,s){
 for(const [x,y,z,r,n] of rotors){
 for(let j=0;j<n;j++){
 const angle=j*2*Math.PI/n+(s.engine?s.time*(39+s.throttle*90):.37)
 const p=(u,v)=>[x+r*(u*cos(angle)-v*sin(angle)),y+r*(u*sin(angle)+v*cos(angle)),z+.12*r*v]
 for(const [a,b,c,d,col] of [[.05,.33,.038,.092,carbon],[.33,.9,.092,.041,carbon],[.9,1,.041,.026,enamel]])blades.quad(p(a,c),p(a,-c),p(b,-d),p(b,d),col,11)
 }
 }
 }
 const stations=new Map()
 function runwayBands(length){
 let t=stations.get(length)
 if(t)return t
 const count=Math.ceil(length*4)+1,paint=new Uint8Array(count),wear=new Float32Array(count)
 for(let j=0;j<count;j++){
 const station=(j+.5)*.25,along=Math.min(station,length-station)
 let band=1
 if(along>410&&(station-410)%200<120)band|=2
 if(along>55&&along<205)band|=4
 else if(along>925&&along<1075)band|=8
 else if(along>500&&along<3500&&along<length*.5-370&&along%500<75){
 const set=along/500|0
 band|=set===1?16:set===2?0:set<5?32:64
 }
 paint[j]=band
 wear[j]=Math.max(0,Math.min(1,(along-230)/580,(3240-along)/1800))
 }
 t={paint,wear}
 if(stations.size>=32)stations.clear()
 stations.set(length,t)
 return t
 }
 const runwayCache=new Map()
 const grit=new Int8Array(256*256)
 let seed=135671
 for(let j=0;j<grit.length;j++){
 seed=Math.imul(seed,1664525)+1013904223|0
 grit[j]=(seed>>>28)-8
 }
 function paving(width){
 let t=runwayCache.get(width)
 if(t)return t
 const spacing=width/(width>88?8.5:width>60?6.5:4.5)
 const size=Math.ceil(width*8)+2,offset=size
 const flags=new Uint8Array(2*size),wear=new Uint8Array(2*size),slabs=new Int8Array(2*size)
 for(let j=0;j<2*size;j++){
 const side=Math.abs(j-size+.5)/8
 const track=side-Math.min(width*.43,34)+2.5
 const keys=side>spacing*.38&&side<width-spacing*.55&&(side-spacing*.35)%spacing<spacing*.54
 const bars=track>=0&&track<24&&track%8<5
 flags[j]=(Math.abs(side-width+3)<2.15?1:0)|(side<2.15?2:0)|(keys?4:0)|(Math.abs(side-Math.min(width*.61,49))<10?8:0)|(bars?(track<8?112:track<16?48:16):0)|(side%20<.125?128:0)
 wear[j]=Math.max(0,1-Math.abs(side-11)*.095)*(25+grit[(j>>1)&255]*1.7)
 slabs[j]=grit[(Math.floor(j/160)+12)&255]>>1
 }
 t={flags,wear,slabs,offset}
 if(runwayCache.size>=24)runwayCache.clear()
 runwayCache.set(width,t)
 return t
 }
 const trafficVertices=new Float32Array(30*4*48)
 const paintCars=[[.85,.83,.79],[.18,.21,.24],[.44,.48,.51],[.81,.76,.69],[.6,.07,.04],[.09,.17,.22],[.79,.81,.84]]
 function movingTraffic(streets,state,eye,forward){
 let k=0
 for(let j=0;j<streets.length&&k<trafficVertices.length;j++){
 const {x,z,y,dx,dz,length,id}=streets[j]
 const side=id%2?1:-1
 const travel=(state.time*(31+id%13)+id*197)%length
 const d=side>0?travel:length-travel
 const a=x+dx*d+dz*side*7,b=z+dz*d-dx*side*7
 const u=a-eye[0],v=b-eye[2],h=y-eye[1]
 if(u*u+v*v+h*h>2400*2400||u*forward[0]+v*forward[2]+h*forward[1]<1)continue
 const color=paintCars[id%paintCars.length]
 const push=(r,t,e,c)=>{
 const data=trafficVertices
 data[k++]=a+(dz*r+dx*t)*side;data[k++]=y+e;data[k++]=b+(-dx*r+dz*t)*side
 data[k++]=0;data[k++]=1;data[k++]=0
 data[k++]=c[0];data[k++]=c[1];data[k++]=c[2];data[k++]=2
 }
 const sheet=(r,t,e,c)=>{
 push(-r,-t,e,c);push(r,-t,e,c);push(r,t,e,c)
 push(-r,-t,e,c);push(r,t,e,c);push(-r,t,e,c)
 }
 sheet(3.2,7.4,3,color)
 sheet(2.8,4.2,4.8,pane)
 }
 return k
 }
 const flightBuffers={},mapBuffers={}
 function elevationGrid(job){
 const q=job.route.short,step=160,rows=Math.ceil((q.length+12000)/step)
 const field=new Float32Array(rows*81)
 let max=0
 for(let j=0;j<rows;j++){
 const d=j*step-2800,zone=job.zones[q.region(d)]
 if(!zone||zone.stop?.water)continue
 for(let i=0;i<=80;i++){
 const side=(i-40)*step
 const x=q.ox+q.ux*d+q.uz*side,z=q.oz+q.uz*d-q.ux*side
 const h=ground(job.route,x,z,zone)-q.base
 const value=h*clamp((6400-Math.abs(side))/1200,0,1)*clamp(Math.min(j,rows-j-1)/6,0,1)
 field[j*81+i]=value
 max=Math.max(max,Math.abs(value))
 }
 }
 if(max>10)job.relief={field,rows,step}
 }
 function fastView(s,route,type,cam,inset=null){
 const {eye,right,up,forward}=cam,q=route.short,atlas=pack.atlas
 if(!inset){
 if(!surface){
 surface=document.createElement('canvas')
 surface.id='perspective'
 surface.setAttribute('aria-hidden','true')
 surface.style.cssText='position:absolute;inset:0;z-index:0;pointer-events:none;width:100%;height:100%'
 canvas.after(surface)
 }
 if(surface.hidden||surface.style.display!=='block'){surface.hidden=false;surface.style.display='block'}
 }
 const target=inset||surface,w=inset?inset.width:canvas.width,h=inset?inset.height:canvas.height
 const g=target.getContext('2d',{alpha:false,willReadFrequently:true})
 const buffers=inset?mapBuffers:flightBuffers
 if(buffers.w!==w||buffers.h!==h){
 target.width=w;target.height=h
 Object.assign(buffers,{w,h,frameData:g.createImageData(w,h),depthBuffer:new Float32Array(w*h),shadeMask:new Uint8Array(w*h),underCity:new Uint32Array(w*h)})
 }
 const {frameData,depthBuffer,shadeMask,underCity}=buffers
 const out=new Uint32Array(frameData.data.buffer),Z=depthBuffer,f=h*cam.focal*.5,cx=w*.5,cy=h*.5
 Z.fill(0)
 const side=v=>v[0]*q.uz-v[2]*q.ux,along=v=>v[0]*q.ux+v[2]*q.uz
 const X=side([eye[0]-q.ox,0,eye[2]-q.oz]),Y=q.station(eye[0],eye[2]),H=Math.max(2,eye[1]-q.base)
 const rx=side(right),ry=along(right),ux=side(up),uy=along(up),fx=side(forward)*f,fy=along(forward)*f
 const chart=pack.chart,far=atlas.far,tex=atlas.data,unit=atlas.unit
 const nearTop=atlas.top,farTop=chart.origin,step=chart.scale,nearEnd=tex.length/1024-1,farEnd=far.length/1024-1
 const haze=0xffe9dcd0
 const agl=Math.max(0,s.alt-cam.ground)
 const shade=agl<140?Math.round(115*(1-agl/140)):0
 function skyLine(i,count,u,v,den){
 const air=blendColor(haze,0xffaf632e,clamp(-den*442/f,0,256)|0)
 if(den>-.035*f){for(let j=i;j<i+count;j++)if(!Z[j])out[j]=air;return}
 const scale=-89/den,x0=(eye[0]*.011+s.time*.22)+(forward[0]*f+up[0]*v+right[0]*u)*scale
 const y0=eye[2]*.011+(forward[2]*f+up[2]*v+right[2]*u)*scale
 if(tablet&&smoothed>25&&v>0&&i>=w&&((i/w)|0)%2===1&&count===w){
 for(let j=i;j<i+count;j++)if(!Z[j])out[j]=Z[j-w]?air:out[j-w]
 return
 }
 const gain=Math.min(1,(-den/f-.035)*5),stride=tablet&&smoothed>23?4:2
 for(let j=0;j<count;j+=stride){
 const x=x0+j*right[0]*scale,y=y0+j*right[2]*scale,a=Math.floor(x),b=Math.floor(y)
 const l=(b&511)*512,m=((b+1)&511)*512,r=a&511,t=(a+1)&511
 const d=x-a,e=y-b
 const noise=(pixels[l+r]*(1-d)+pixels[l+t]*d)*(1-e)+(pixels[m+r]*(1-d)+pixels[m+t]*d)*e
 const cloudColor=blendColor(air,0xfff6f3ef,Math.max(0,Math.min(201,(noise-123)*4))*gain|0)
 if(!Z[i+j])out[i+j]=cloudColor
 if(j+1<count&&!Z[i+j+1])out[i+j+1]=cloudColor
 if(stride===4){
 if(j+2<count&&!Z[i+j+2])out[i+j+2]=cloudColor
 if(j+3<count&&!Z[i+j+3])out[i+j+3]=cloudColor
 }
 }
 }
 const temp=new Float64Array(12)
 let citySurface=false,backdrop=false,fade=0,record=null
 let bands,tangentX,tangentZ,alongWall,acrossWall,wallU,wallV,glazed,reflection,concrete,pavement,half,runwayY,runwayX,uxR,uyR,rxR,ryR,fxR,fyR,lengthR
 function pavementSpan(y,l,r,z,delta){
 const first=y*w+l,end=y*w+r,u=l-cx,v=cy-y
 const x=fxR+rxR*u+uxR*v,d=fyR+ryR*u+uyR*v
 const flags=pavement.flags,wear=pavement.wear,slabs=pavement.slabs,paint=bands.paint,rubber=bands.wear
 const base=concrete?0xff747a7d:0xff514e4b
 const scale=1/(z*f),dx=rxR*scale*8,ds=ryR*scale*4
 let q0=(runwayX+x*scale)*8+pavement.offset,j0=(runwayY+d*scale)*4
 const flat=Math.abs(delta)*(r-l)<z*1e-6
 const offset=runwayX*8+pavement.offset
 const gain=Math.min(1,z*72),haze=Math.max(0,1-z*170)*15
 for(let i=first;i<end;i++,z+=delta,q0+=dx,j0+=ds){
 if(z<Z[i])continue
 Z[i]=z
 let q,j
 if(flat){q=q0|0;j=j0|0}
 else{
 const k=1/(z*f),n=i-first
 q=offset+(x+rxR*n)*k*8|0;j=(runwayY+(d+ryR*n)*k)*4|0
 }
 const flag=flags[q],seam=z>.0032&&((flag&128)||concrete&&j%88===0)
 const grain=grit[((q>>1)&255)+((j&255)<<8)]
 const tint=grain*gain+slabs[q]+haze-(seam?18:0)-wear[q]*rubber[j]
 out[i]=((flag&paint[j])?0xffdbe4e8:base)+65793*(tint|0)
 }
 }
 function triangle(ax,ay,az,bx,by,bz,cx,cy,cz,color,mat){
 if(by<ay){let x=ax,y=ay,z=az;ax=bx;ay=by;az=bz;bx=x;by=y;bz=z}
 if(cy<ay){let x=ax,y=ay,z=az;ax=cx;ay=cy;az=cz;cx=x;cy=y;cz=z}
 if(cy<by){let x=bx,y=by,z=bz;bx=cx;by=cy;bz=cz;cx=x;cy=y;cz=z}
 const bottom=Math.min(h,Math.ceil(cy)),y0=Math.max(0,Math.ceil(ay))
 if(bottom<=y0)return
 if(record){
 const a=record.data
 let i=record.n
 a[i++]=ax;a[i++]=ay;a[i++]=az;a[i++]=bx;a[i++]=by;a[i++]=bz
 a[i++]=cx;a[i++]=cy;a[i++]=cz;a[i++]=color;a[i++]=mat
 record.n=i
 }
 const slope=(cx-ax)/(cy-ay),grad=(cz-az)/(cy-ay)
 for(let y=y0;y<bottom;y++){
 const A=ax+slope*(y-ay),a=az+grad*(y-ay)
 const p=y<by?(y-ay)/(by-ay):(y-by)/(cy-by)
 const B=y<by?ax+p*(bx-ax):bx+p*(cx-bx),b=y<by?az+p*(bz-az):bz+p*(cz-bz)
 const l=Math.max(0,Math.ceil(Math.min(A,B))),r=Math.min(w,Math.ceil(Math.max(A,B)))
 if(l>=r)continue
 const delta=(b-a)/(B-A)
 let z=a+(l-A)*delta
 if(mat===-1){pavementSpan(y,l,r,z,delta);continue}
 for(let i=y*w+l,end=y*w+r;i<end;i++,z+=delta){
 if(z<Z[i])continue
 if(mat===-3){
 if(!shadeMask[i]){
 shadeMask[i]=1
 out[i]=blendColor(out[i],0xff21130c,shade)
 }
 continue
 }
 Z[i]=z
 if(!fade&&mat===3&&z>.00046){
 const x=i-y*w-w*.5,v=h*.5-y,k=1/(z*f)
 const row=(eye[1]+(up[1]*v+forward[1]*f+right[1]*x)*k)*(glazed?.076923:.09524)
 const bay=alongWall+(acrossWall+wallU*x+wallV*v)*k
 const floor=Math.floor(row),slot=Math.floor(bay)
 const u=bay-slot,t=row-floor
 const glass=t>.19&&t<.88&&u>(glazed?.065:.16)&&u<(glazed?.96:.74)
 if(glass){
 const shade=grit[(slot&255)+((floor&255)<<8)]
 const tint=reflection+shade*3+((t-.5)*22|0)
 out[i]=blendColor(color,0xff704d33+tint*65793,glazed?188:161)
 }else out[i]=t<.088?blendColor(color,0xff28221a,56):color
 }else if(!fade&&(mat===2.25||mat===4)&&z>.00048){
 const u=i-y*w-w*.5,v=h*.5-y,k=1/(z*f)
 const a=X+(fx+rx*u+ux*v)*k,b=Y+(fy+ry*u+uy*v)*k
 const n=grit[(Math.floor(a*.5)&255)+((Math.floor(b*.5)&255)<<8)]
 const seam=Math.abs(a%13)<.34||Math.abs(b%32)<.36
 out[i]=color+65793*((n>>1)-(seam?11:0))
 }else out[i]=fade?blendColor(color,underCity[i],fade):color
 }
 }
 }
 function mesh(data,first,last,plane){
 const T=temp
 for(let k=first;k<last;k+=30){
 let min=1e8,max=-1e8,top=1e8,bot=-1e8
 let n=0
 for(let j=k;j<k+30;j+=10){
 let x=data[j]-eye[0],y=data[j+1]-eye[1],z=data[j+2]-eye[2]
 if(plane){
 const a=data[j],b=data[j+1],c=data[j+2]
 x=s.x-eye[0]+a*px[0]+b*py[0]+c*pz[0]
 y=s.alt+planeCache.offset-eye[1]+a*px[1]+b*py[1]+c*pz[1]
 z=s.z-eye[2]+a*px[2]+b*py[2]+c*pz[2]
 if(plane===2){
 const dy=Math.max(0,y+eye[1]-cam.ground)
 x-=dy*.91;z-=dy*.57;y=cam.ground+1.62-eye[1]
 }
 }
 const d=x*forward[0]+y*forward[1]+z*forward[2]
 T[n++]=x*right[0]+y*right[1]+z*right[2]
 T[n++]=x*up[0]+y*up[1]+z*up[2]
 T[n++]=d
 }
 if(T[2]<1&&T[5]<1&&T[8]<1)continue
 if(!plane){
 const dx=cx/f,dy=cy/f
 if(T[0]>dx*T[2]&&T[3]>dx*T[5]&&T[6]>dx*T[8]||
 T[0]<-dx*T[2]&&T[3]<-dx*T[5]&&T[6]<-dx*T[8]||
 T[1]>dy*T[2]&&T[4]>dy*T[5]&&T[7]>dy*T[8]||
 T[1]<-dy*T[2]&&T[4]<-dy*T[5]&&T[7]<-dy*T[8])continue
 }
 fade=0
 if(citySurface){
 const dx=data[k]-eye[0],dz=data[k+2]-eye[2],square=dx*dx+dz*dz
 if(square>7300*7300)continue
 if(square>4650*4650){
 const t=(Math.sqrt(square)-4650)/2650
 fade=Math.round(256*t*t*(3-2*t))
 if(!backdrop){underCity.set(out);backdrop=true}
 }
 }
 const mat=plane===2?-3:data[k+9]
 if(mat===-1){
 const vx=data[k+10]-data[k],vz=data[k+12]-data[k+2]
 half=data[k+5];lengthR=data[k+6];concrete=data[k+7];pavement=paving(half);bands=runwayBands(lengthR)
 const second=data[k+13]>0
 const dx=second?(data[k+10]-data[k+20])/lengthR:vx/lengthR,dz=second?(data[k+12]-data[k+22])/lengthR:vz/lengthR
 const u=eye[0]-data[k],v=eye[2]-data[k+2]
 runwayX=u*dz-v*dx-half;runwayY=u*dx+v*dz
 uxR=up[0]*dz-up[2]*dx;uyR=up[0]*dx+up[2]*dz
 rxR=right[0]*dz-right[2]*dx;ryR=right[0]*dx+right[2]*dz
 fxR=(forward[0]*dz-forward[2]*dx)*f;fyR=(forward[0]*dx+forward[2]*dz)*f
 }
 if(mat===3){
 glazed=data[k+6]<.51
 const scale=glazed?1/6.5:1/10.8
 tangentX=-data[k+5]*scale;tangentZ=data[k+3]*scale
 alongWall=eye[0]*tangentX+eye[2]*tangentZ
 acrossWall=(forward[0]*tangentX+forward[2]*tangentZ)*f
 wallU=right[0]*tangentX+right[2]*tangentZ
 wallV=up[0]*tangentX+up[2]*tangentZ
 reflection=Math.round(39*(1-Math.abs(forward[0]*data[k+3]+forward[2]*data[k+5])))
 }
 const dist=mat===1?Math.min(T[2],T[5],T[8]):Math.max(T[2],T[5],T[8])
 let light=mat<0?1:.62+.41*Math.max(0,data[k+3]*.62+data[k+4]*.68-data[k+5]*.39)
 let color=mat===-1?0xff494642:mat===-2?0xffdededd:0xff000000|Math.min(255,data[k+6]*light*255)|(Math.min(255,data[k+7]*light*255)<<8)|(Math.min(255,data[k+8]*light*255)<<16)
 if(!plane&&mat>=0&&dist>900)color=blendColor(color,haze,Math.min(215,(dist-900)*.026)|0)
 if(T[2]<1||T[5]<1||T[8]<1){
 const P=[]
 for(let j=0;j<9;j+=3){
 const i=(j+6)%9
 if((T[j+2]<1)!==(T[i+2]<1)){
 const t=(1-T[i+2])/(T[j+2]-T[i+2])
 P.push([cx+f*(T[i]+t*(T[j]-T[i])),cy-f*(T[i+1]+t*(T[j+1]-T[i+1])),1])
 }
 if(T[j+2]>=1)P.push([cx+f*T[j]/T[j+2],cy-f*T[j+1]/T[j+2],1/T[j+2]])
 }
 for(let j=2;j<P.length;j++)triangle(...P[0],...P[j-1],...P[j],color,mat)
 continue
 }
 for(let j=0;j<9;j+=3){
 const z=1/T[j+2],x=cx+T[j]*f*z,y=cy-T[j+1]*f*z
 T[j]=x;T[j+1]=y;T[j+2]=z
 min=Math.min(min,x);max=Math.max(max,x);top=Math.min(top,y);bot=Math.max(bot,y)
 }
 if(max<0||min>=w||bot<0||top>=h||max-min<.35||bot-top<.35)continue
 triangle(T[0],T[1],T[2],T[3],T[4],T[5],T[6],T[7],T[8],color,mat)
 }
 }
 const a=s.hdg*R,b=s.pitch*R,c=s.roll*R
 const A=[cos(a),0,-sin(a)],B=[-sin(a)*sin(b),cos(b),-cos(a)*sin(b)]
 const px=A.map((v,i)=>v*cos(c)-B[i]*sin(c)),py=B.map((v,i)=>v*cos(c)+A[i]*sin(c)),pz=[sin(a)*cos(b),sin(b),cos(a)*cos(b)]
 function structuresFor(zone,key){
 const part=zone.mesh[key]
 if(!part?.cpu)return
 citySurface=key==='city'
 for(const batch of part.cpuBatches){
 const {center,radius}=batch.bounds
 if(Math.hypot(center[0]-eye[0],center[2]-eye[2]) >radius+(batch.fixture?Math.min(f*.81,450):citySurface?7300:5700)||!visibleTile(batch,cam,cam))continue
 mesh(part.cpu,batch.offset*10,(batch.offset+batch.count)*10,false)
 }
 citySurface=false
 }
 const relief=pack.relief&&H>130?pack.relief:null
 function ratio(x,y){
 const a=40+x/relief.step,b=(y+2800)/relief.step
 if(a<0||a>=80||b<0||b>=relief.rows-1)return 1
 const u=a|0,v=b|0,i=v*81+u,dx=a-u,dy=b-v,h=relief.field
 const land=(h[i]+dx*(h[i+1]-h[i]))*(1-dy)+(h[i+81]+dx*(h[i+82]-h[i+81]))*dy
 return 1-clamp(land*clamp((H-130)/210,0,1)/Math.max(300,H),-.3,.36)
 }
 const seas=pack.oceans.filter(v=>Y>=v[0]-25500&&Y<=v[1]+25500)
 const drift=s.time*6,shimmer=s.time*11
 function wave(x,y,fog){
 const u=(x*.42+y*.18+drift)|0,v=(y*1.49-x*.32-shimmer)|0
 const a=pixels[(u&511)+((v&511)<<9)]
 const b=pixels[((x*.067-drift)&511)+(((y*.13+drift)&511)<<9)]
 const c=pixels[((x*.73-y*.29+shimmer)&511)+(((y*3.15+x*.87-drift+a*.16)&511)<<9)]
 const tint=clamp(a*.55+b*.44+c*.56-94,0,255)|0
 const sea=blendColor(0xff391b06,0xff987721,tint)
 const light=clamp((c*2+a-484)*2,0,145)
 return blendColor(sea,haze,Math.min(256,15+fog+light))
 }
 for(const zone of neighborhood)structuresFor(zone,'airport')
 for(let row=0;row<h;row++){
 const v=cy-row,dx=fx+ux*v,dy=fy+uy*v,dz=-forward[1]*f-up[1]*v
 let i=row*w
 if(Math.abs(right[1])<1e-7&&dz<=H*f/25000){
 skyLine(i,w,-cx,v,dz)
 continue
 }
 const block=Math.abs(right[1])<1e-7?relief?(H<480?92:56):w:24
 for(let col=0;col<w;col+=block){
 const u=col-cx,N=Math.min(w-col,block),den=dz-u*right[1]
 if(den<=H*f/25000){
 skyLine(i,N,u,v,den);i+=N;continue
 }
 const r=H/den,t=H/Math.max(.01,den-N*right[1])
 let x=X+(dx+rx*u)*r,y=Y+(dy+ry*u)*r
 let x2=X+(dx+rx*(u+N))*t,y2=Y+(dy+ry*(u+N))*t
 if(relief){
 const k=ratio(x,y),l=ratio(x2,y2)
 x=X+(x-X)*k;y=Y+(y-Y)*k
 x2=X+(x2-X)*l;y2=Y+(y2-Y)*l
 }
 const sx=(x2-x)/N,sy=(y2-y)/N
 const distance=r*f
 const fog=clamp((distance-2450)*.0078+Math.max(0,distance-16200)*.006,0,256)|0
 if(fog===256){for(let j=i;j<i+N;j++)if(!Z[j])out[j]=haze;i+=N;continue}
 const end=i+N
 if(seas.length){
 const y1=y+sy*N
 let crossing
 for(let index=0;index<seas.length;index++){
 const range=seas[index]
 if(Math.max(y,y1)>range[0]-260&&Math.min(y,y1)<range[1]+260){crossing=range;break}
 }
 if(crossing){
 const lo=crossing[0],hi=crossing[1]
 for(let j=0;i<end;i++,j++){
 if(Z[i])continue
 const Xp=x+sx*j,Yp=y+sy*j
 const edge=Math.min(Yp-lo,hi-Yp)
 const water=wave(Xp,Yp,fog)
 if(edge>250){out[i]=water;continue}
 const U=512+Xp/unit,V=nearTop-Yp/unit,L=512+Xp/step,M=farTop-Yp/step
 const land=U>=0&&U<1023&&V>=0&&V<nearEnd?samplePhoto(tex,U,V):L>=0&&L<1023&&M>=0&&M<farEnd?samplePhoto(far,L,M):haze
 out[i]=blendColor(blendColor(land,haze,fog),water,clamp(128+edge*.51,0,256)|0)
 }
 continue
 }
 }
 const du=sx/unit,dv=-sy/unit
 let a=512+x/unit,b=nearTop-y/unit
 const a1=a+du*N,b1=b+dv*N
 if(a>=140&&a<883&&b>=40&&b<nearEnd-40&&a1>=140&&a1<883&&b1>=40&&b1<nearEnd-40){
 if(!fog){
 for(;i<end;i++,a+=du,b+=dv)if(!Z[i])out[i]=samplePhoto(tex,a,b)
 }else{
 for(;i<end;i++,a+=du,b+=dv)if(!Z[i])out[i]=blendColor(samplePhoto(tex,a,b),haze,fog)
 }
 continue
 }
 for(;i<end;i++,a+=du,b+=dv){
 if(Z[i])continue
 let color=0
 if(a>=0&&a<1023&&b>=0&&b<nearEnd)color=samplePhoto(tex,a,b)
 if(!color||a<140||a>883||b<40||b>nearEnd-40){
 const U=512+(a-512)*unit/step,V=farTop-(nearTop-b)*unit/step
 let other=U>=0&&U<1023&&V>=0&&V<farEnd?samplePhoto(far,U,V):0
 if(!other||U<54||U>969||V<42||V>farEnd-42){
 const m=512+(a-512)*unit/32,n=atlas.origin-(nearTop-b)*unit/32
 const horizon=m>=0&&m<1023&&n>=0&&n<atlas.origin+499?atlas.wide[(m|0)+1024*(n|0)]||haze:haze
 other=other?blendColor(horizon,other,clamp(Math.min(U,1023-U,V,farEnd-V)*4.8,0,256)|0):horizon
 }
 color=color?blendColor(other,color,clamp(Math.min(a,1023-a,b*4,(nearEnd-b)*4)*1.83,0,256)|0):other
 }
 out[i]=fog?blendColor(color,haze,fog):color
 }
 }
 }
 function forest(trees){
 for(let j=0;j<trees.length;j+=5){
 const x=trees[j]-eye[0],y=trees[j+1]-eye[1],z=trees[j+2]-eye[2]
 const d=x*forward[0]+y*forward[1]+z*forward[2]
 if(d<1||d>(smoothed>26?4800:6900))continue
 const px=cx+(x*right[0]+y*right[1]+z*right[2])*f/d,py=cy-(x*up[0]+y*up[1]+z*up[2])*f/d
 const r=trees[j+3]*f/d,R=r*1.18
 if(px+r<0||px-r>=w||py+R<0||py-R>=h)continue
 const light=blendColor(trees[j+4],haze,clamp((d-1400)*.019,0,135)|0)
 const dark=blendColor(light,0xff121b0c,82),bright=blendColor(light,0xff9ab593,49)
 for(let row=Math.max(0,Math.ceil(py-R));row<=Math.min(h-1,py+R);row++){
 const dy=(row-py)/R,half=r*Math.sqrt(1-dy*dy)
 const left=Math.max(0,Math.ceil(px-half)),end=Math.min(w,Math.ceil(px+half))
 const depth=1/Math.max(1,d-half*d/f)
 for(let col=left;col<end;col++){
 const i=row*w+col
 if(Z[i]>=depth)continue
 Z[i]=depth
 const v=(col-px)*.43/r+dy+grit[(col&255)+((row&255)<<8)]*.023
 out[i]=v<-.45?bright:v>.24?dark:light
 }
 }
 }
 }
 for(const zone of neighborhood){
 structuresFor(zone,'city')
 if(zone.crowns)forest(zone.crowns)
 if(!inset&&zone.streets?.length){
 const end=movingTraffic(zone.streets,s,eye,forward)
 if(end)mesh(trafficVertices,0,end,false)
 }
 const lights=zone.mesh.lights?.cpu
 if(lights)for(let j=0;j<lights.length;j+=10){
 const x=lights[j]-eye[0],y=lights[j+1]-eye[1],z=lights[j+2]-eye[2],d=x*forward[0]+y*forward[1]+z*forward[2]
 if(d<=1||d>10300)continue
 const u=Math.round(cx+(x*right[0]+y*right[1]+z*right[2])*f/d),v=Math.round(cy-(x*up[0]+y*up[1]+z*up[2])*f/d)
 if(u<1||v<1||u>=w-1||v>=h-1)continue
 const i=u+v*w
 if(1/d>=Z[i]){
 const glow=Math.min(184,38+72000/d)|0
 for(const offset of [-1,1,-w,w])out[i+offset]=blendColor(out[i+offset],0xff3834ff,glow)
 if(d<620&&u>2&&u<w-3&&v>2&&v<h-3){
 for(const offset of [-2,2,-2*w,2*w,w-1,w+1,-w-1,-w+1])out[i+offset]=blendColor(out[i+offset],0xff2020ff,65)
 }
 out[i]=0xff474aff
 }
 }
 }
 if(inset){g.putImageData(frameData,0,0);return}
 const key=[type,s.gear,s.flaps,s.spoiler,s.ground].join()
 if(key!==planeCache.key){
 const m=new Mesh()
 planeCache={key,...planeGeometry(m,type,{...s,lite:true}),data:new Float32Array(m.v)}
 }
 const pose=[w,h,s.hdg,s.pitch,s.roll,s.wing,s.wingTilt,s.wingYaw,s.orbit,s.tilt,s.chaseZoom,s.wide,s.scenic,shade?agl:0,!!shade].join('/')
 if(shade)shadeMask.fill(0)
 const cached=planeCache.projection
 if(cached&&cached.pose===pose){
 const data=cached.data
 fade=0
 for(let i=0;i<cached.n;i+=11)triangle(data[i],data[i+1],data[i+2],data[i+3],data[i+4],data[i+5],data[i+6],data[i+7],data[i+8],data[i+9],data[i+10])
 }else{
 if(planeCache.lastPose===pose){
 record=planeCache.projection??={data:new Float64Array(44*(planeCache.data.length/30))}
 record.pose=pose;record.n=0
 }
 planeCache.lastPose=pose
 if(shade)mesh(planeCache.data,0,planeCache.data.length,2)
 mesh(planeCache.data,0,planeCache.data.length,true)
 record=null
 }
 if(planeCache.rotors.length){
 const blades=new Mesh()
 rotorMesh(blades,planeCache.rotors,s)
 mesh(blades.v,0,blades.v.length,true)
 }
 g.putImageData(frameData,0,0)
 }
 const layerMask=!!gl.getContextAttributes?.()?.stencil
 const compile=(type,src)=>{let sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh};
 const program=(v,f)=>{let p=gl.createProgram();gl.attachShader(p,compile(gl.VERTEX_SHADER,v));gl.attachShader(p,compile(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p};
 const world=program(vert,frag),sky=program(skyvert,skyfrag),imagery=program(imageVert,imageFrag);
 const urban=program(cityVert,cityFrag)
 const cloudTexture=gl.createTexture()
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,cloudTexture)
 const pixels=new Uint8Array(512*512)
 const layer=new Float32Array(pixels.length)
 for(let octave=0;octave<5;octave++){
 const n=32<<octave,scale=n/512
 const table=Float32Array.from({length:n*n},(_,i)=>random(i,347+octave))
 for(let y=0;y<512;y++){
 const v=y*scale,b=Math.floor(v),fy=v-b,Y=fy*fy*(3-2*fy),r=b*n,t=(b+1)%n*n
 for(let x=0;x<512;x++){
 const u=x*scale,a=Math.floor(u),fx=u-a,X=fx*fx*(3-2*fx),k=(a+1)%n
 layer[y*512+x]+=((table[r+a]*(1-X)+table[r+k]*X)*(1-Y)+(table[t+a]*(1-X)+table[t+k]*X)*Y)*(.505/2**octave)
 }
 }
 }
 for(let i=0;i<pixels.length;i++)pixels[i]=Math.round(layer[i]*255)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,512,512,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,pixels)
 gl.generateMipmap(gl.TEXTURE_2D)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 gl.activeTexture(gl.TEXTURE0)
 const aniso=gl.getExtension('EXT_texture_filter_anisotropic')||gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic'),filterLevel=aniso?Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)):1;
 const buffers={stand:gl.createBuffer(),people:gl.createBuffer(),rotors:gl.createBuffer(),city:gl.createBuffer(),cars:gl.createBuffer(),levers:gl.createBuffer(),cabin:gl.createBuffer(),terrain:gl.createBuffer(),airport:gl.createBuffer(),lights:gl.createBuffer(),plane:gl.createBuffer(),sky:gl.createBuffer()};
 let counts={},terrainKey='',routeKey='',airplane={},airportCenter=null,tileCache=new Map(),tileQueue=[],activeLoads=0,tileGeneration=0,lastTileSet=[],lastImageryKey='',imageryStatus='',demVersion=0;
 gl.bindBuffer(gl.ARRAY_BUFFER,buffers.sky);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const uniforms={};function u(prog,name){let k=(prog===world?'w':prog===sky?'s':prog===urban?'c':'i')+name;return uniforms[k]??(uniforms[k]=gl.getUniformLocation(prog,name))}
 function vec(prog,n,v){gl.uniform3fv(u(prog,n),v)}function f(prog,n,v){gl.uniform1f(u(prog,n),v)}
 let view=null
 function partition(name,data){
 const stride=name==='lights'?10:30,cell=name==='city'?920:1500
 const groups=new Map()
 for(let j=0;j<data.length;j+=stride){
 const fixture=name==='airport'&&data[j+9]===2&&Math.abs(data[j+10]-data[j])<1.5&&Math.abs(data[j+12]-data[j+2])<1.5&&Math.abs(data[j+20]-data[j])<1.5&&Math.abs(data[j+22]-data[j+2])<1.5
 const step=fixture?240:cell
 const key=(fixture?'small':'')+Math.floor(data[j]/step)+','+Math.floor(data[j+2]/step)
 let bucket=groups.get(key)
 if(!bucket){bucket=[];groups.set(key,bucket)}
 bucket.push(j)
 }
 let p=0
 const batches=[],array=new Float32Array(data.length)
 for(const [key,indices] of groups){
 const offset=p/10
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,z0=Infinity,z1=-Infinity
 for(const j of indices)for(let k=j;k<j+stride;k+=10){
 const x=data[k],y=data[k+1],z=data[k+2]
 x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);z0=Math.min(z0,z);z1=Math.max(z1,z)
 for(let v=0;v<10;v++)array[p++]=data[k+v]
 }
 const bounds={center:[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],radius:Math.hypot(x1-x0,y1-y0,z1-z0)*.5}
 batches.push({bounds,offset,count:p/10-offset,fixture:key.startsWith("small")})
 }
 return {array,batches}
 }
 function upload(name,m){
 if(baking){
 const buffer=gl.createBuffer()
 const {array,batches}=partition(name,m.v)
 let low=null
 if(software&&name==='city'&&baking.leaves){
 const [start,end]=baking.leaves
 low=partition(name,m.v.slice(0,start).concat(m.v.slice(end)))
 }
 baking.mesh[name]={buffer,cpu:software?low?.array||array:null,cpuBatches:low?.batches||batches,count:m.v.length/10,batches}
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
 gl.bufferData(gl.ARRAY_BUFFER,array,gl.STATIC_DRAW)
 return
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,buffers[name]);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.v),gl.DYNAMIC_DRAW);counts[name]=m.v.length/10;}
 const layoutFor=prog=>[['pos',3,0],['norm',3,12],['rgb',3,24],['mat',1,36]].map(([n,size,off])=>[gl.getAttribLocation(prog,n),size,off])
 const attributes=layoutFor(world),urbanAttrs=layoutFor(urban)
 let cityPass=false
 function draw(name,mode=gl.TRIANGLES){
 const fixed=scene?.mesh[name]
 const count=fixed?.count??counts[name]??0
 if(!count)return
 gl.bindBuffer(gl.ARRAY_BUFFER,fixed?.buffer||buffers[name])
 for(const [loc,size,off] of (cityPass?urbanAttrs:attributes)){
 gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,40,off)
 }
 if(!fixed||!view){gl.drawArrays(mode,0,count);return}
 const [x,,z]=view.eye
 let start=0,n=0
 for(const b of fixed.batches){
 if(view&&b.fixture&&!cityPass&&Math.hypot(b.bounds.center[0]-view.eye[0],b.bounds.center[2]-view.eye[2])>b.bounds.radius+1500)continue
 const {center,radius}=b.bounds
 if(Math.hypot(center[0]-x,center[2]-z)>10400+radius||!visibleTile(b,view,view))continue
 if(n&&start+n!==b.offset){gl.drawArrays(mode,start,n);n=0}
 if(!n)start=b.offset
 n+=b.count
 }
 if(n)gl.drawArrays(mode,start,n)
 }
 function disposeTile(v){if(v.buffer)gl.deleteBuffer(v.buffer);if(v.texture)gl.deleteTexture(v.texture)}
 function imageryMesh(entry,route,terrain){let geo=window.SkylineGeo,out=[],n=entry.water?36:entry.packed?(entry.zoom===9?10:entry.zoom<15?16:entry.zoom===18?3:8):entry.span?58:entry.zoom<11?36:entry.zoom<14?26:12,lift=entry.span?-25:entry.packed&&entry.zoom===9?-95:entry.packed&&entry.zoom<15?-4:entry.zoom===18?.65+2:entry.zoom*.13;function point(u,v){
 if(entry.water){
 const q=route.short,[lo,hi]=pack.zones[entry.sectorId].limits
 const d=lo-620+(hi-lo+1240)*v,side=(u-.5)*32000
 return [q.ox+q.ux*d+q.uz*side,q.base-1,q.oz+q.uz*d-q.ux*side,u,v]
 }
 let [lat,lon]=geo.tileGeo(entry.rawX+u*(entry.span||1),entry.y+v*(entry.span||1),entry.zoom),p=geo.project(lat,lon,route.a);if(entry.stop)p=[p[0]+entry.stop.dx,p[1]+entry.stop.dz];else if(entry.arrival)p=route.short.toLocal(...p);return[p[0],(entry.packed&&entry.zoom===9?route.short.base:terrain(p[0],p[1]))+lift-2,p[1],u,v]}const grid=Array.from({length:n+1},(_,i)=>Array.from({length:n+1},(_,j)=>point(i/n,j/n)));const section=entry.packed?pack.zones[entry.sectorId]:null
 const along=p=>route.short.station(p[0],p[2])
 const fringe=[]
 function cut(poly,line,sign){
 const result=[]
 let a=poly.at(-1)
 for(const b of poly){
 const u=(along(a)-line)*sign,v=(along(b)-line)*sign
 if((u<0)!==(v<0)){
 const ratio=u/(u-v)
 result.push(a.map((k,i)=>k+(b[i]-k)*ratio))
 }
 if(v>=0)result.push(b)
 a=b
 }
 return result
 }
 function strip(points,left,right,buffer){
 const trimmed=cut(cut(points,left,1),right,-1)
 for(let k=2;k<trimmed.length;k++)buffer.push(...trimmed[0],...trimmed[k-1],...trimmed[k])
 }
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
 const a=grid[i][j],b=grid[i+1][j],c=grid[i+1][j+1],d=grid[i][j+1]
 if(section){
 const A=along(a),B=along(b),C=along(c),D=along(d)
 const lo=Math.min(A,B,C,D),hi=Math.max(A,B,C,D)
 const [start,end]=section.limits,left=start-540,right=end-518
 if(hi<left||lo>end+534)continue
 if(hi>end-534&&(entry.zoom===section.top||entry.zoom===18&&layerMask)){
 strip([a,c,b],end-534,end+534,fringe)
 strip([a,d,c],end-534,end+534,fringe)
 }
 if(lo>right)continue
 if(lo<left||hi>right){
 strip([a,c,b],left,right,out)
 strip([a,d,c],left,right,out)
 continue
 }
 }
 out.push(...a,...c,...b,...a,...d,...c)
 }
 entry.count=out.length/5
 entry.fringe=fringe.length/5
 if(fringe.length)out.push(...fringe)
 let center=grid[n>>1][n>>1],radius=0
 if(out.length){
 let x=Infinity,y=Infinity,z=Infinity,u=-Infinity,v=-Infinity,w=-Infinity
 for(let k=0;k<out.length;k+=5){
 x=Math.min(x,out[k]);y=Math.min(y,out[k+1]);z=Math.min(z,out[k+2])
 u=Math.max(u,out[k]);v=Math.max(v,out[k+1]);w=Math.max(w,out[k+2])
 }
 center=[(u+x)*.5,(v+y)*.5,(w+z)*.5]
 radius=Math.hypot(u-x,v-y,w-z)*.5
 }
 entry.bounds={center,radius}
 entry.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,entry.buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(out),gl.STATIC_DRAW)}
 function pumpTiles(){while(activeLoads<6&&tileQueue.length){let e=tileQueue.shift();if(e.generation!==tileGeneration||e.status!=='queued')continue;e.status='loading';activeLoads++;let im=new Image(),timer,finished=false
 function release(){
 if(finished)return false
 finished=true;activeLoads--
 if(timer)clearTimeout(timer)
 im.onload=im.onerror=null
 return true
 }
 im.crossOrigin='anonymous'
 im.onload=()=>{if(!release())return;if(e.generation===tileGeneration){try{if(!usablePhoto(im))throw Error('No imagery');e.texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,e.texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if((im.width&(im.width-1))===0&&(im.height&(im.height-1))===0){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,filterLevel)}e.status='ready'}catch(err){e.status='error';e.retryAt=performance.now()+12000}}pumpTiles()};im.onerror=()=>{if(!release())return;e.status='error';e.retryAt=performance.now()+12000;pumpTiles()}
 if(typeof setTimeout==='function')timer=setTimeout(im.onerror,9500)
 im.src=e.url}}
 let tileRoute=null,refreshAt=0
 function canadianArea(lat,lon){
 return lat>49&&lat<50&&lon> -124&&lon< -122||lat>43.3&&lat<44.5&&lon> -80.3&&lon< -78.9
 }
 function updateTiles(s,route,terrain){
 const geo=window.SkylineGeo
 if(!geo)return []
 if(tileRoute!==route){
 for(const v of tileCache.values())disposeTile(v)
 tileCache.clear();tileQueue=[];tileGeneration++;tileRoute=route;lastImageryKey=''
 }
 const here=locationAt(route,s),course=(Number.isFinite(s.track)&&s.gs>4?s.track:s.hdg)*R
 const speed=Math.max(0,s.gs||s.spd||0)*1.688*clamp(s.scale||1,1,4)
 const agl=Math.max(0,s.alt-terrain(s.x,s.z))
 function zone(p){return p.stop?.name??String(p.arrival)}
 function detail(p){
 const fr=p.lat>48&&p.lat<49.6&&p.lon>1&&p.lon<3.7
 const us=p.lat>=24&&p.lat<=50&&p.lon>=-125&&p.lon<=-66&&!canadianArea(p.lat,p.lon)
 return agl>16000?13:agl>6500?14:Math.min(agl>2500?15:17,fr?17:us?16:14)
 }
 const top=detail(here),[px,py]=geo.mercator(here.lat,here.lon,top)
 const now=performance.now()
 const key=[zone(here),top,Math.floor(px*2),Math.floor(py*2),Math.round(course*12),Math.round(speed/65),Math.floor(agl/1000)].join('|')
 if(key===lastImageryKey&&now<refreshAt)return lastTileSet
 lastImageryKey=key;refreshAt=now+1800
 const wanted=new Map(),visible=[]
 function add(p,z,x,y,priority){
 const n=2**z,rawX=x
 if(y<0||y>=n)return
 x=((x%n)+n)%n
 const k=zone(p)+':'+z+':'+rawX+':'+y
 if(wanted.has(k)){
 const e=wanted.get(k);e.priority=Math.min(e.priority,priority);return
 }
 let e=tileCache.get(k)
 if(!e){
 const [lat,lon]=geo.tileGeo(x+.5,y+.5,z)
 let src=canadianArea(lat,lon)?{id:'SENTINEL',url:satellite(z,x,y)}:geo.tileSource(lat,lon,z,x,y)
 if(lat>48&&lat<49.6&&lon>1&&lon<3.7&&z>=15)src={id:'IGN',url:'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM&TILEMATRIX='+z+'&TILEROW='+y+'&TILECOL='+x}
 if(src.id==='SENTINEL'&&z>14)return
 e={...src,arrival:p.arrival,stop:p.stop,key:k,zoom:z,rawX,y,status:'queued',generation:tileGeneration}
 tileCache.set(k,e)
 }else if(e.status==='error'&&now>=e.retryAt){
 e.status='queued'
 }
 e.priority=priority;e.used=now
 wanted.set(k,e)
 if(zone(p)===zone(here))visible.push(e)
 }
 function square(p,z,r,bias){
 const [u,v]=geo.mercator(p.lat,p.lon,z)
 for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
 const x=Math.floor(u)+i,y=Math.floor(v)+j
 add(p,z,x,y,bias+Math.hypot(x+.5-u,y+.5-v))
 }
 }
 const heading=course-(here.arrival?(route.short?.rotation||0)*R:0)
 const east=sin(heading),south=-cos(heading)
 const feet=131479714*cos(here.lat*R)/2**top
 const lead=clamp(Math.ceil(speed*16/feet),3,7)
 const base=top>14?13:top-2
 square(here,top,2,0)
 square(here,base,2,.28)
 square(here,base-3,1,.86)
 if(top-base>2)square(here,top-1,1,.35)
 for(let j=-lead-2;j<=lead+2;j++)for(let i=-lead-2;i<=lead+2;i++){
 const x=Math.floor(px)+i,y=Math.floor(py)+j,dx=x+.5-px,dy=y+.5-py
 const ahead=dx*east+dy*south,side=Math.abs(dx*south-dy*east)
 if(ahead<0||ahead>lead+1||side>1.95)continue
 add(here,top,x,y,.16+ahead*.38+side*.78)
 if(top-base>2)add(here,top-1,Math.floor(x/2),Math.floor(y/2),.48+ahead*.29+side*.57)
 }
 if(route.short&&speed>0){
 let next=''
 for(let sec=1;sec<=16;sec++){
 const d=speed*sec,p=locationAt(route,{x:s.x+sin(course)*d,z:s.z+cos(course)*d})
 if(zone(p)===zone(here))continue
 if(next&&zone(p)!==next)break
 if(!next){
 next=zone(p)
 const z=detail(p)
 square(p,z,1,.84+sec*.086)
 square(p,z>14?13:z-2,1,1.11+sec*.086)
 }
 if(sec%3===0)square(p,detail(p),1,1.4+sec*.083)
 }
 }
 for(const e of tileQueue)if(!wanted.has(e.key))tileCache.delete(e.key)
 tileQueue=Array.from(wanted.values()).filter(e=>e.status==='queued').sort((a,b)=>a.priority-b.priority)
 const old=Array.from(tileCache.values()).filter(e=>!wanted.has(e.key)&&e.status!=='loading').sort((a,b)=>a.used-b.used)
 while(tileCache.size>144&&old.length){const e=old.shift();disposeTile(e);tileCache.delete(e.key)}
 lastTileSet=visible
 pumpTiles()
 return visible
 }
 let underlay=null
 let pack=null,baking=null,scene=null,neighborhood=[]
 const zoneId=p=>p.stop?'stop'+p.stop.index:p.arrival?'in':'out'
 function prepChart(route){
 if(typeof document==='undefined')return null
 const q=route.short,scale=Math.max(5,(q.length+24000)/11200)
 const map=document.createElement('canvas')
 map.width=1024;map.height=Math.ceil((q.length+24000)/scale)
 const pen=map.getContext('2d')
 if(!pen?.setTransform||!pen.clip)return null
 const wide=document.createElement('canvas')
 wide.width=1024;wide.height=Math.ceil((q.length+42000)/32)
 return {map,pen,scale,origin:map.height-8000/scale,wide,outer:wide.getContext('2d',{willReadFrequently:true})}
 }
 function sharpenDistance(pixels){
 const row=new Uint8Array(3072)
 for(let y=0;y<pixels.length/1024;y++){
 const start=y*1024,k=(y%3)*1024
 for(let x=0;x<1024;x++){
 const p=pixels[start+x]
 row[k+x]=((p&255)+((p>>7)&510)+((p>>16)&255))>>2
 }
 if(y<2)continue
 const mid=(k+2048)%3072,prev=(k+1024)%3072
 for(let x=1;x<1023;x++){
 const i=start-1024+x,p=pixels[i],v=row[mid+x]
 if(!p||!pixels[i-1]||!pixels[i+1]||!pixels[i-1024]||!pixels[i+1024])continue
 const d=4*v-row[mid+x-1]-row[mid+x+1]-row[prev+x]-row[k+x]
 const gain=clamp(Math.round(d*.17),-14,14)
 if(gain)pixels[i]=0xff000000|clamp((p&255)+gain,0,255)|(clamp(((p>>8)&255)+gain,0,255)<<8)|(clamp(((p>>16)&255)+gain,0,255)<<16)
 }
 }
 }
 function chartTile(job,e,img){
 if(!job.chart)return
 const {map,pen,scale,origin}=job.chart,geo=window.SkylineGeo,route=job.route,q=route.short
 const z=job.zones[e.sectorId]
 const project=(a,b)=>{
 const [lat,lon]=geo.tileGeo(e.rawX+a,e.y+b,e.zoom)
 let [x,y]=geo.project(lat,lon,route.a)
 if(e.stop){x+=e.stop.dx;y+=e.stop.dz}
 else if(e.arrival)[x,y]=q.toLocal(x,y)
 return [512+((x-q.ox)*q.uz-(y-q.oz)*q.ux)/scale,origin-q.station(x,y)/scale]
 }
 const [x,y]=project(0,0),[a,b]=project(1,0),[c,d]=project(0,1)
 if(software&&e.zoom<=14){
 const {wide,outer}=job.chart,step=scale/32
 const center=wide.height-500
 const lo=Math.max(0,Math.floor(center-z.limits[1]/32)),hi=Math.min(wide.height,Math.ceil(center-z.limits[0]/32))
 outer.save()
 outer.beginPath();outer.rect(0,lo,1024,hi-lo);outer.clip()
 outer.setTransform((a-x)*step,(b-y)*step,(c-x)*step,(d-y)*step,512+(x-512)*step,center+(y-origin)*step)
 outer.globalCompositeOperation=e.zoom===14?'source-over':'destination-over'
 outer.drawImage(img,-.003,-.003,1.006,1.006)
 outer.restore()
 }
 if(e.zoom===9)return
 if(software&&!job.noAtlas)addStrip(job,z,img,x,y,a,b,c,d,e)
 if(e.zoom===18)return
 pen.save()
 const top=Math.max(0,Math.floor(origin-z.limits[1]/scale)),bottom=Math.min(map.height,Math.ceil(origin-z.limits[0]/scale))
 pen.beginPath();pen.rect(0,top,1024,bottom-top);pen.clip()
 pen.setTransform(a-x,b-y,c-x,d-y,x,y)
 pen.globalCompositeOperation=e.zoom>=z.top?'source-over':'destination-over'
 pen.drawImage(img,-.003,-.003,1.006,1.006)
 pen.restore()
 }
 function clearPack(){
 if(surface){surface.hidden=true;surface.style.display='none'}
 if(!pack)return
 pack.cancelled=true
 for(const z of pack.zones){
 for(const e of z.tiles){if(e.shared)e.texture=null;disposeTile(e)}
 if(z.shade)gl.deleteTexture(z.shade.texture)
 for(const b of Object.values(z.mesh))gl.deleteBuffer(b.buffer)
 }
 pack=null;scene=null;routeKey='';cityRoute=null;pausedFrame='';insetKey=''
 }
 function retryPack(){
 if(!pack||!['retry','partial'].includes(pack.status))return
 if(pack.atlas?.far)return planPack(pack.route)
 const keep=new Map()
 for(const z of pack.zones)for(const e of z.tiles)if(e.texture){
 keep.set([z.key,e.zoom,e.rawX,e.y].join('/'),{texture:e.texture,id:e.id,status:'ready'})
 e.texture=null
 }
 return planPack(pack.route,keep,pack.chart)
 }
 const regionalCities={Brussels:'BE',Antwerp:'BE',Toronto:'YYZ',Amsterdam:'AMS',Rotterdam:'AMS',Barcelona:'MAD',Tokyo:'HND',Osaka:'HND',Nagoya:'HND',Zurich:'ZRH',Amiens:'FR',Lille:'FR',Calais:'FR',Lyon:'FR',Strasbourg:'FR'}
 function airPhoto(code,x,y){
 if(code==='BE')return {id:'Digitaal Vlaanderen OFW 2026',url:'https://geo.api.vlaanderen.be/OFW/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ofw&STYLE=&FORMAT=image/png&TILEMATRIXSET=GoogleMapsVL&TILEMATRIX=16&TILEROW='+y+'&TILECOL='+x}
 if(code==='FR')return {id:'IGN',url:'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM&TILEMATRIX=16&TILEROW='+y+'&TILECOL='+x}
 if(code==='YYZ')return {id:'Ontario OIWMS',url:'https://ws.lioservices.lrc.gov.on.ca/arcgis2/rest/services/LIO_Imagery/Ontario_Imagery_Web_Map_Service/MapServer/tile/16/'+y+'/'+x}
 if(code==='ZRH')return {id:'© swisstopo',url:'https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/16/'+x+'/'+y+'.jpeg'}
 if(code==='HND')return {id:'GSI Japan',url:'https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/16/'+x+'/'+y+'.jpg'}
 if(code==='MAD')return {id:'PNOA © IGN',url:'https://www.ign.es/wmts/pnoa-ma?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=OI.OrthoimageCoverage&STYLE=default&FORMAT=image/jpeg&TILEMATRIXSET=GoogleMapsCompatible&TILEMATRIX=16&TILEROW='+y+'&TILECOL='+x}
 if(code==='AMS')return {id:'Beeldmateriaal CC BY',url:'https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0/Actueel_ortho25/EPSG:3857/16/'+x+'/'+y+'.jpeg'}
 }
 let nextRegional=0
 function planPack(route,keep=new Map(),chart=prepChart(route),preview=false){
 if(!preview){
 clearPack()
 if(underlay){disposeTile(underlay);underlay=null}
 for(const t of tileCache.values())disposeTile(t)
 tileCache.clear();tileQueue=[];tileGeneration++;tileRoute=null;lastTileSet=[]
 }
 const geo=window.SkylineGeo,q=route.short,stops=q.stops||[]
 const job={route,chart,zones:[],tasks:[],done:0,stage:'Loading scenery',status:'loading',miss:0,featureMiss:0,ready:0}
 if(!preview)pack=job
 const samples=[],byId=new Map()
 function addZone(stop,arrival){
 const z={stop,arrival,limits:q.limits(job.zones.length),mesh:{},tiles:[],points:[],key:zoneId({stop,arrival}),name:stop?.name||(arrival?route.b[0]:route.a[0])}
 job.zones.push(z);byId.set(z.key,z)
 }
 addZone(null,false)
 for(const stop of stops)addZone(stop,false)
 addZone(null,true)
 job.oceans=[]
 for(const zone of job.zones)if(zone.stop?.water){
 const prev=job.oceans.at(-1)
 if(prev&&prev[1]===zone.limits[0])prev[1]=zone.limits[1]
 else job.oceans.push(zone.limits.slice())
 }
 job.noAtlas=keep.size>0;job.byId=byId
 const count=Math.ceil(q.length/340)
 for(let i=-4;i<=count+Math.ceil(7000/(q.length/count));i++){
 const d=i*q.length/count,p=locationAt(route,{x:q.ox+d*q.ux,z:q.oz+d*q.uz})
 byId.get(zoneId(p)).points.push(p)
 }
 for(const z of job.zones){
 if(z.stop?.water){
 z.top=14
 z.tiles.push({water:true,zoom:14,id:'Ocean',sectorId:job.zones.indexOf(z),packed:true,texture:cloudTexture,shared:true,status:'ready'})
 continue
 }
 if(z.stop)z.points.push({lat:z.stop.lat,lon:z.stop.lon})
 if(!z.points.length)throw Error('Empty route segment')
 const seen=new Set()
 const airport=z.stop?z.stop.country==='FR'?'FR':z.stop.country==='JP'?'HND':z.stop.country==='ES'?'MAD':z.stop.country==='CH'?'ZRH':z.stop.country==='NL'?'AMS':regionalCities[z.stop.name]:(z.arrival?route.b:route.a)[0]
 const regional=!!airPhoto(airport,0,0)
 const canada=z.stop?.country==='CA'||airport==='YYZ'||airport==='YVR'||['Toronto','Vancouver'].includes(z.stop?.name)
 function tile(zoom,x,y){
 const id=[zoom,x,y].join('/'),n=2**zoom
 if(seen.has(id)||y<0||y>=n)return
 seen.add(id)
 if(z.stop&&zoom>=14){
 let lo=Infinity,hi=-Infinity
 for(const u of [x,x+1])for(const v of [y,y+1]){
 const [a,b]=geo.project(...geo.tileGeo(u,v,zoom),route.a)
 const station=q.station(a+z.stop.dx,b+z.stop.dz)
 lo=Math.min(lo,station);hi=Math.max(hi,station)
 }
 if(hi<z.limits[0]-560||lo>z.limits[1]+560)return
 }
 const col=((x%n)+n)%n,[lat,lon]=geo.tileGeo(col+.5,y+.5,zoom)
 let src=canada?{id:'SENTINEL'}:geo.tileSource(lat,lon,zoom,col,y)
 if(regional&&zoom===16)src={...airPhoto(airport,col,y),regional:true,optional:true}
 if(src.id==='SENTINEL')src.url=satellite(zoom,col,y)
 if(!regional&&lat>48&&lat<49.6&&lon>1&&lon<3.7&&zoom>=15)src={id:'IGN',url:'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM&TILEMATRIX='+zoom+'&TILEROW='+y+'&TILECOL='+col}
 if(zoom===18){
 const ct=lat>40.995&&lat<42.025&&lon>-73.57&&lon< -71.836
 const ma=lat>41.92&&lat<42.87&&lon> -73.42&&lon< -70
 if(!ct&&!ma||ma&&lat>42.29&&lat<42.385&&lon> -71.036&&lon< -70.9)return
 src={id:ct?'CT ECO':'MassGIS',optional:true,url:(ct?'https://cteco.uconn.edu/ctraster/rest/services/images/Ortho_2023_tiled/ImageServer':'https://tiles.arcgis.com/tiles/hGdibHYSPO59RG1h/arcgis/rest/services/orthos2023/MapServer')+'/tile/18/'+y+'/'+col}
 }
 const e={...src,sectorId:job.zones.indexOf(z),packed:true,zoom,rawX:x,y,stop:z.stop,arrival:z.arrival,col}
 const cached=keep.get(z.key+'/'+id)
 if(cached)Object.assign(e,cached)
 z.tiles.push(e)
 job.tasks.push(e)
 }
 for(const p of z.points){
 const {lat,lon}=p,us=lat>=24&&lat<=50&&lon>=-125&&lon<=-66,fr=lat>48&&lat<49.6&&lon>1&&lon<3.7
 const top=!canada&&!regional&&(us||fr)?16:14
 z.top=top
 if(regional){
 const [x,y]=geo.mercator(lat,lon,16)
 for(let j=Math.floor(y-.92);j<=Math.floor(y+.92);j++)for(let i=Math.floor(x-.92);i<=Math.floor(x+.92);i++)tile(16,i,j)
 }
 if(us&&lat>40.995&&lat<42.87&&lon> -73.57&&lon< -70&&typeof window.fetch==='function'&&z.tiles.length<115){
 const [a,b]=geo.mercator(lat,lon,18)
 const radius=z.stop?1.38:1.14
 for(let j=Math.floor(b-radius);j<=Math.floor(b+radius);j++)for(let i=Math.floor(a-radius);i<=Math.floor(a+radius);i++)tile(18,i,j)
 }
 for(const [level,radius] of [[9,.68],[top-2,1.24],[top,1.48]]){
 const [x,y]=geo.mercator(lat,lon,level)
 for(let j=Math.floor(y-radius);j<=Math.floor(y+radius);j++)
 for(let i=Math.floor(x-radius);i<=Math.floor(x+radius);i++)tile(level,i,j)
 }
 samples.push(p)
 }
 z.tiles.sort((a,b)=>a.zoom-b.zoom)
 }
 const focus=new Set()
 if(typeof window.fetch==='function'){
 for(const z of job.zones)for(const p of z.points){
 const [a,b]=geo.mercator(p.lat,p.lon,16)
 const margin=z.stop?.32:.26
 for(let j=Math.floor(b-margin);j<=Math.floor(b+margin);j++)for(let i=Math.floor(a-margin);i<=Math.floor(a+margin);i++)focus.add(i+'/'+j)
 }
 }
 const assets=new Map()
 for(const e of job.tasks){
 const item=assets.get(e.url)
 if(item){item.copies.push(e);e.shared=true}
 else assets.set(e.url,{e,copies:[]})
 }
 job.queue=Array.from(assets.values()).sort((a,b)=>a.e.zoom-b.e.zoom)
 job.parents=new Map()
 job.detailTiles=new Map()
 for(const {e} of job.queue)if(e.zoom===18){
 job.parents.set((e.rawX>>2)+'/'+(e.y>>2),null)
 job.detailTiles.set(e.rawX+'/'+e.y,e)
 }
 let upgrades=0
 for(const {e} of job.queue)if(e.id==='USGS'&&e.zoom===16&&focus.has(e.rawX+'/'+e.y)&&upgrades<110){
 const edge=20037508.342789244,span=edge*2/65536,x=e.col*span-edge,y=edge-e.y*span
 const box=[x,y-span,x+span,y].map(n=>n.toFixed(3)).join(',')
 const [lat,lon]=geo.tileGeo(e.col+.5,e.y+.5,16)
 const ny=lon> -74.1&&lon< -73.6&&lat>40.5&&lat<41
 const ri=lon> -71.84&&lon< -71.2&&lat>41.3&&lat<41.91
 
 const logan=lat>42.29&&lat<42.385&&lon> -71.036&&lon< -70.9
 if(!ny&&!ri&&!logan&&lat>41&&lat<42.87&&lon> -73.57&&lon< -70)continue
 e.detailSource=ny?'NYS ITS':ri?'RIGIS':'NAIP'
 const service=ny?'https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer/export':ri?'https://maps.edc.uri.edu/rigis/rest/services/IMG/RI_202108_RGB_3in_web/ImageServer/exportImage':'https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage'
 const params='?bbox='+encodeURIComponent(box)+'&bboxSR=3857&imageSR=3857&size=1024%2C1024&format=jpg&f=image'
 e.detailURL=service+params
 if(ri||ny)e.alternate='https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage'+params
 upgrades++
 }
 if(preview){job.samples=samples;return job}
 job.samples=samples
 job.stage='Checking satellite coverage'
 job.total=job.queue.length+job.zones.length*2+3
 loadPack(job).catch(e=>{if(!job.cancelled){console.warn(e);job.cancelled=true;job.status='retry'}})
 return job
 }
 function packedPhoto(url){
 return new Promise(resolve=>fetchPhoto(url,resolve))
 }
 let detailCanvas
 function balanceTile(source,reference){
 let n=0,r=0,g=0,b=0
 for(let i=0;i<source.length;i+=4){
 if(source[i+3]<245||reference[i+3]<245)continue
 const l=(source[i]+2*source[i+1]+source[i+2])*.25
 const m=(reference[i]+2*reference[i+1]+reference[i+2])*.25
 if(l<16||m<16||m>234||l>234||Math.abs(m-l)>108)continue
 r+=reference[i]-source[i];g+=reference[i+1]-source[i+1];b+=reference[i+2]-source[i+2];n++
 }
 if(n<12)return null
 const avg=(r+2*g+b)/(4*n)
 return [r,g,b].map(k=>clamp(avg*.52+k/n*.23,-33,45))
 }
 function prepareTone(job){
 let ctx
 for(const e of job.detailTiles.values()){
 if(!e.pendingImage?.naturalWidth)continue
 const parent=job.parents.get((e.rawX>>2)+'/'+(e.y>>2))
 if(!parent)continue
 if(!ctx){
 const sample=document.createElement('canvas')
 sample.width=sample.height=12
 ctx=sample.getContext('2d',{willReadFrequently:true})
 if(!ctx?.getImageData)return
 ctx.imageSmoothingQuality='high'
 }
 const size=parent.width/4
 ctx.drawImage(parent,(e.rawX&3)*size,(e.y&3)*size,size,size,0,0,12,12)
 const base=ctx.getImageData(0,0,12,12).data
 ctx.drawImage(e.pendingImage,0,0,12,12)
 e.tone=balanceTile(ctx.getImageData(0,0,12,12).data,base)
 }
 }
 function balanceCorners(e,tiles){
 const grid=[]
 for(let y=0;y<=1;y++)for(let x=0;x<=1;x++){
 let count=0
 const sum=[0,0,0]
 for(let u=-1;u<=0;u++)for(let v=-1;v<=0;v++){
 const neighbor=tiles.get((e.rawX+x+u)+'/'+(e.y+y+v))
 if(!neighbor?.tone||neighbor.id!==e.id)continue
 for(let i=0;i<3;i++)sum[i]+=neighbor.tone[i]
 count++
 }
 grid.push(sum.map(c=>c/Math.max(1,count)))
 }
 return grid
 }
 function enhance(img,corners){
 if(!img.naturalWidth||img.width!==256||img.height!==256)return img
 try{
 if(!detailCanvas){
 detailCanvas=document.createElement('canvas')
 detailCanvas.width=detailCanvas.height=256
 }
 const g=detailCanvas.getContext('2d',{willReadFrequently:true})
 g.drawImage(img,0,0)
 const frame=g.getImageData(0,0,256,256),a=frame.data
 const light=new Uint8Array(65536)
 for(let i=0,j=0;i<65536;i++,j+=4)light[i]=(a[j]*3+a[j+1]*6+a[j+2]+5)/10
 for(let y=1;y<255;y++)for(let i=y*256+1,end=i+254;i<end;i++){
 const l=light[i],v=light[i-1],w=light[i+1],u=light[i-256],t=light[i+256]
 const diff=(4*l-u-t-v-w)*.176
 const band=y>=3&&y<253&&(i&255)>=3&&(i&255)<253?(4*l-light[i-3]-light[i+3]-light[i-768]-light[i+768])*.088:0
 const gain=Math.max(-20,Math.min(20,diff+band))
 const j=i*4
 a[j]+=gain;a[j+1]+=gain;a[j+2]+=gain
 }
 if(corners){
 const [nw,ne,sw,se]=corners
 for(let y=0;y<256;y++){
 const v=(y+.5)/256
 let r=nw[0]+(sw[0]-nw[0])*v,g=nw[1]+(sw[1]-nw[1])*v,b=nw[2]+(sw[2]-nw[2])*v
 const dr=(ne[0]+(se[0]-ne[0])*v-r)/256,dg=(ne[1]+(se[1]-ne[1])*v-g)/256,db=(ne[2]+(se[2]-ne[2])*v-b)/256
 for(let j=y*1024,end=j+1024;j<end;j+=4,r+=dr,g+=dg,b+=db){
 const weight=Math.min(1,light[j>>2]*.023,(255-light[j>>2])*.019)
 a[j]+=r*weight;a[j+1]+=g*weight;a[j+2]+=b*weight
 }
 }
 }
 g.putImageData(frame,0,0)
 return detailCanvas
 }catch{return img}
 }
 function featherPhoto(job,e,img){
 const parent=job.parents.get((e.rawX>>2)+'/'+(e.y>>2))
 if(!parent||!img.naturalWidth)return img
 const w=img.width,h=img.height,D=job.detailTiles
 const surface=job.blendCanvas??=document.createElement('canvas')
 surface.width=w;surface.height=h
 const ctx=surface.getContext('2d',{willReadFrequently:true})
 if(!ctx?.createLinearGradient)return img
 const size=parent.width/4,sx=(e.rawX&3)*size,sy=(e.y&3)*size
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(enhance(img,balanceCorners(e,D)),0,0)
 ctx.globalCompositeOperation='destination-in'
 for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
 const neighbor=D.get((e.rawX+dx)+'/'+(e.y+dy))
 if(neighbor?.id===e.id&&neighbor.pendingImage)continue
 const x=dx>0?w:0,y=dy>0?h:0
 const fade=ctx.createLinearGradient(x,y,x-dx*w*.37,y-dy*h*.37)
 fade.addColorStop(0,'rgba(0,0,0,0)')
 fade.addColorStop(.5,'rgba(0,0,0,.5)')
 fade.addColorStop(1,'black')
 ctx.fillStyle=fade;ctx.fillRect(0,0,w,h)
 }
 ctx.globalCompositeOperation='destination-over'
 ctx.drawImage(parent,sx,sy,size,size,0,0,w,h)
 ctx.globalCompositeOperation='source-over'
 return surface
 }
 async function fillTile(job,e,copies){
 let img
 const failures=job.photoFailures??={}
 const service=e.detailSource||e.id
 if(e.optional&&failures[service]>=6)return
 if(e.regional){
 const now=performance.now(),at=Math.max(now,nextRegional)
 nextRegional=at+160
 if(at>now)await new Promise(r=>setTimeout(r,at-now))
 if(job.cancelled)return
 }
 if(e.detailURL&&!(failures[service]>=4)){
 img=await packedPhoto(e.detailURL)
 if(img?.width===1024&&img.height===1024&&hasDetail(img)){e.id=e.detailSource;failures[service]=0}
 else{img=null;failures[service]=(failures[service]||0)+1}
 }
 if(job.cancelled)return
 if(!img&&e.alternate&&!(failures.NAIP>=4)){
 const alternate=await packedPhoto(e.alternate)
 if(job.cancelled)return
 if(alternate?.width===1024&&alternate.height===1024&&hasDetail(alternate)){
 img=alternate;e.id='NAIP';e.detailSource='NAIP';failures.NAIP=0
 }else failures.NAIP=(failures.NAIP||0)+1
 }
 if(!img)img=await packedPhoto(e.url)
 if(!img&&!job.cancelled&&e.zoom===16&&!e.optional){
 const [lat,lon]=window.SkylineGeo.tileGeo(e.col+.5,e.y+.5,16)
 if(e.id==='USGS'&&lat>42.7&&lat<44&&lon> -79.5&&lon< -78.7){
 const ontario=airPhoto('YYZ',e.col,e.y)
 const photo=await packedPhoto(ontario.url)
 if(photo&&hasDetail(photo)){img=photo;e.id=ontario.id}
 }
 if(!img&&!job.cancelled){
 await new Promise(r=>setTimeout(r,350))
 if(job.cancelled)return
 img=await packedPhoto(e.url)
 }
 if(!img&&!job.cancelled&&(e.id==='IGN'||e.id==='USGS')&&!(failures[e.id+'Backup']>=4)){
 const step=40075016.68557849/65536
 const box=[e.col-32768,32767-e.y,e.col-32767,32768-e.y].map(v=>(v*step).toFixed(3)).join(',')
 const french=e.id==='IGN'
 const url=french?'https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&STYLES=&CRS=EPSG:3857&WIDTH=256&HEIGHT=256&FORMAT=image/jpeg&BBOX='+box:'https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage?bbox='+encodeURIComponent(box)+'&bboxSR=3857&imageSR=3857&size=256%2C256&format=jpg&f=image'
 const alt=await packedPhoto(url)
 if(alt?.width===256&&alt.height===256&&hasDetail(alt)){
 img=alt
 if(!french)e.id='NAIP'
 }else failures[e.id+'Backup']=(failures[e.id+'Backup']||0)+1
 }
 if(img)job.recoveries=(job.recoveries||0)+1
 }
 if(e.optional&&img&&!hasDetail(img))img=null
 if(e.optional&&!img){failures[service]=(failures[service]||0)+1;return}
 if(e.optional)failures[service]=0
 if(!img&&!job.cancelled){
 if(e.zoom<=9){
 if(e.id==='USGS'){
 img=await packedPhoto(satellite(e.zoom,e.col,e.y))
 if(img)e.id='SENTINEL'
 }
 if(!img&&!job.cancelled){
 img=await packedPhoto(blueMarble(e.zoom,e.col,e.y))
 if(img)e.id='NASA'
 }
 }else if(e.id!=='SENTINEL'&&e.zoom<=14){
 img=await packedPhoto(satellite(e.zoom,e.col,e.y))
 if(img)e.id='SENTINEL'
 }else if(e.zoom!==16)img=await packedPhoto(e.url)
 }
 if(job.cancelled)return
 if(!img&&e.zoom===16&&!e.optional){
 const parent=await packedPhoto(satellite(14,e.col>>2,e.y>>2))
 if(job.cancelled)return
 if(parent?.naturalWidth){
 const crop=document.createElement('canvas')
 crop.width=crop.height=256
 const g=crop.getContext('2d')
 g.drawImage(parent,(e.col&3)*64,(e.y&3)*64,64,64,0,0,256,256)
 img=crop;e.id='SENTINEL';job.substitutions=(job.substitutions||0)+1
 }
 }
 if(!img){job.miss++;return}
 if(e.zoom===16&&job.parents.has(e.rawX+'/'+e.y))job.parents.set(e.rawX+'/'+e.y,img)
 if(e.zoom===18){e.pendingImage=img;return}
 uploadPhoto(job,e,copies,img)
 }
 function uploadPhoto(job,e,copies,img){
 const tex=gl.createTexture()
 if(!tex)throw Error('Unable to allocate scenery texture')
 gl.bindTexture(gl.TEXTURE_2D,tex)
 const filtered=e.zoom===18?featherPhoto(job,e,img):e.zoom>=14?enhance(img):img
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_SHORT_5_6_5,filtered)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 if((img.width&(img.width-1))===0&&(img.height&(img.height-1))===0){
 gl.generateMipmap(gl.TEXTURE_2D)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 }else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 if(aniso&&e.zoom>=16)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,filterLevel)
 e.texture=tex;e.status='ready'
 if(job.chart&&e.zoom>=9){
 try{
 const picture=filtered
 chartTile(job,e,picture)
 for(const t of copies)chartTile(job,t,picture)
 }catch(error){console.warn('Aerial atlas unavailable',error);job.chart=null}
 }
 }
 async function loadPack(job){
 let head=0,index=0,blocked=false
 async function load(limit){
 while(!blocked&&!job.cancelled&&head<limit){
 const {e,copies}=job.queue[head++]
 if(!e.texture)await fillTile(job,e,copies)
 if(job.cancelled)return
 for(const t of copies){t.texture=e.texture;t.status=e.status;t.id=e.id}
 if(e.zoom===9&&!e.texture)blocked=true
 job.done++
 if(job.done%12===0)await new Promise(r=>setTimeout(r,0))
 }
 }
 const base=job.queue.findIndex(a=>a.e.zoom!==9)
 await Promise.all(Array.from({length:6},()=>load(base)))
 if(job.cancelled)return
 if(blocked){job.status='retry';return}
 const geo=window.SkylineGeo
 job.stage='Loading detailed imagery'
 job.dem=geo.warmElevation(job.samples)
 job.airports=[geo.airportFeatures(job.route.a),geo.airportFeatures(job.route.b)]
 job.samples=null
 async function cities(){
 while(!job.cancelled&&index<job.zones.length){
 const z=job.zones[index++]
 if(z.stop?.water){z.roads=z.buildings=0;job.done++;continue}
 const pos=z.stop?[z.stop.lat,z.stop.lon]:centers[z.name]
 if(blocks.has(z.name)&&!blocks.get(z.name).length&&!pendingBlocks.has(z.name))blocks.delete(z.name)
 footprints(z.name,pos[0],pos[1])
 await pendingBlocks.get(z.name)
 const items=blocks.get(z.name)||[]
 const lowDetail=z.top===14&&!z.tiles.some(e=>e.regional)
 if(geo.mappedFeatures&&(!z.stop||lowDetail)){
 const seen=new Set(),local=[],roads=[],wood=[]
 const interval=lowDetail?9:14
 const positions=z.points.filter((p,i)=>i%interval===0&&(!z.stop||i<z.points.length-1))
 const relocate=(x,y)=>z.stop?[x+z.stop.dx,y+z.stop.dz]:z.arrival?job.route.short.toLocal(x,y):[x,y]
 for(const p of positions){
 if(job.cancelled)return
 const surroundings=await geo.mappedFeatures(p.lat,p.lon,false,true).catch(()=>[])
 let used=0
 for(const item of surroundings){
 const linear=item.tags.highway||item.tags.wood
 if(!item.mid||item.geometry.length<2)continue
 if(!linear&&(!item.tags.height||item.geometry.length<4||item.geometry.length>60||item.size<65))continue
 const id=item.id+':'+item.mid.join(',')
 if(seen.has(id))continue
 seen.add(id)
 const [x,y]=relocate(...geo.project(...item.mid,job.route.a))
 const station=job.route.short.station(x,y)
 if(station<z.limits[0]+120||station>z.limits[1]-120||job.route.runways.some(r=>geo.contains(r,x,y,350)))continue
 if(Math.hypot(pos[0]-item.mid[0],pos[1]-item.mid[1])<.011&&!item.tags.wood)continue
 const pts=item.geometry.map(v=>{
 const p=geo.project(v.lat,v.lon,job.route.a)
 return relocate(...p)
 })
 if(item.tags.wood){wood.push(pts);continue}
 if(item.tags.highway){roads.push({pts,kind:item.tags.highway});continue}
 local.push({x,z:y,pts,height:clamp(item.tags.height*3.28,10,1250),base:(item.tags.base||0)*3.28})
 if(++used>=(z.stop?65:125))break
 }
 }
 z.suburbs=local;z.roadLines=roads;z.wood=wood
 }
 z.buildings=items.filter(f=>!f.tags.highway).length+(z.suburbs?.length||0)
 z.roads=items.filter(f=>f.tags.highway).length+(z.roadLines?.length||0)
 if(!items.length)job.featureMiss++
 job.done++
 }
 }
 async function photosByLevel(){
 const detail=job.queue.findIndex(t=>t.e.zoom>=16)
 if(detail>head)await Promise.all(Array.from({length:6},()=>load(detail)))
 if(!job.cancelled)await Promise.all(Array.from({length:6},()=>load(job.queue.length)))
 }
 await Promise.all([photosByLevel(),cities(),cities()])
 if(job.cancelled)return
 job.stage='Blending aerial imagery'
 try{prepareTone(job)}catch{for(const e of job.detailTiles.values())delete e.tone}
 let remaining=0
 for(const {e,copies} of job.queue)if(e.pendingImage){
 uploadPhoto(job,e,copies,e.pendingImage)
 for(const t of copies){t.texture=e.texture;t.status=e.status;t.id=e.id}
 if(++remaining%12===0)await new Promise(r=>setTimeout(r,0))
 if(job.cancelled)return
 }
 for(const e of job.detailTiles.values()){delete e.pendingImage;delete e.tone}
 job.parents.clear();job.detailTiles.clear();job.blendCanvas=null
 job.stage='Preparing terrain and airports'
 while(!job.cancelled&&[...job.dem,...job.airports].some(v=>v.status==='loading'||v.z&&!v.heights&&!v.error))await new Promise(r=>setTimeout(r,80))
 if(job.cancelled)return
 job.done+=3
 job.featureMiss+=job.airports.filter(a=>a.status!=='ready').length+job.dem.filter(e=>e.error).length
 const route=job.route
 for(const z of job.zones){
 if(job.cancelled)return
 job.stage='Building '+z.name
 if(software&&job.chart&&z.strip)bakeStrip(job,z)
 const relief={arrival:z.arrival,stop:z.stop}
 const floor=(x,y)=>{
 for(const r of route.runways)if(window.SkylineGeo.contains(r,x,y,160))return Math.max(0,r.elev)
 return ground(route,x,y,relief)
 }
 for(let i=0;i<z.tiles.length;i++){
 const e=z.tiles[i]
 if(e.texture)imageryMesh(e,route,floor)
 if(i%6===5)await new Promise(r=>setTimeout(r,0))
 if(job.cancelled)return
 }
 if(z.stop?.water){
 z.streets=[];z.landmarks=[]
 job.ready++;job.done++;continue
 }
 const ends=z.stop?[]:[Number(z.arrival)]
 baking=z
 try{
 route.relief=relief;route.reliefKey=z.key
 cityRoute=null;routeKey=''
 if(ends.length)buildAirports(route,floor,null,ends)
 cityBlocks(route,floor,ends,z.stop?[z.stop]:[])
 z.streets=streets;z.landmarks=route.landmarks
 }finally{baking=null}
 job.ready++;job.done++
 await new Promise(r=>setTimeout(r,0))
 }
 if(job.cancelled)return
 const missing=job.zones.some(z=>z.tiles.some(e=>e.zoom===9&&!e.texture)||!z.tiles.some(e=>e.zoom>=12&&e.texture))
 job.status=missing?'retry':job.miss||job.featureMiss?'partial':'ready'
 if(job.atlas&&job.chart){
 const {map,pen}=job.chart
 elevationGrid(job)
 job.atlas.far=new Uint32Array(pen.getImageData(0,0,1024,map.height).data.buffer)
 const {wide,outer}=job.chart
 job.atlas.wide=new Uint32Array(outer.getImageData(0,0,1024,wide.height).data.buffer)
 sharpenDistance(job.atlas.far)
 sharpenDistance(job.atlas.wide)
 job.atlas.origin=wide.height-500
 wide.width=map.width=1
 const {unit,top,data,far}=job.atlas,{scale,origin}=job.chart
 for(let j=0;j<data.length;j++)if(!data[j]){
 const x=512+((j&1023)-512)*unit/scale,y=origin-(top-(j>>10))*unit/scale
 data[j]=far[(y|0)*1024+(x|0)]||0xffe9dcd0
 }
 }
 job.stage='Route prepared';route.landmarks=[]
 }
 function prefetch(route,allowed,notify){
 cancelPrefetch()
 const plan=planPack(route,new Map(),null,true)
 const urls=[...new Set(plan.queue.map(({e})=>e.detailURL||e.url).filter(Boolean))]
 const job=warming={requests:new Set(),cancelled:false}
 let next=0,done=0,cached=0,regionalAt=0
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 async function worker(lane){
 while(!job.cancelled&&next<urls.length){
 if(!allowed()||lane>0&&smoothed>26&&canvas.clientWidth>0){await wait(400);continue}
 const url=urls[next++]
 if(!reserve.has(url)&&!photos.get(url)?.image){
 if(url.includes('vlaanderen.be')||url.includes('lioservices')){
 const now=performance.now(),at=Math.max(now,regionalAt)
 regionalAt=at+190
 if(at>now)await wait(at-now)
 if(job.cancelled)return
 }
 const signal=new AbortController()
 job.requests.add(signal)
 const timer=setTimeout(()=>signal.abort(),8500)
 try{
 const response=await fetch(url,{credentials:'omit',priority:'low',signal:signal.signal})
 if(response.ok&&!/no-store/i.test(response.headers.get('cache-control')||''))cachePhoto(url,await response.blob())
 }catch{}finally{clearTimeout(timer);job.requests.delete(signal)}
 }
 if(job.cancelled)return
 if(reserve.has(url)||photos.get(url)?.image)cached++
 done++
 if(done%8===0||done===urls.length)notify(done,urls.length,cached)
 if(done%4===0)await wait(15)
 }
 }
 async function features(){
 while(!job.cancelled&&!allowed())await wait(450)
 if(job.cancelled)return
 const geo=window.SkylineGeo
 if(!pack||pack.status!=='loading')geo.warmElevation(plan.samples,true)
 for(const airport of [route.a,route.b]){
 if(job.cancelled)return
 geo.airportFeatures(airport)
 await wait(300)
 }
 for(const z of plan.zones){
 if(z.stop?.water||blocks.get(z.name)?.length)continue
 while(!job.cancelled&&!allowed())await wait(450)
 if(job.cancelled)return
 const pos=z.stop?[z.stop.lat,z.stop.lon]:centers[z.name]
 if(!pos)continue
 footprints(z.name,pos[0],pos[1])
 await pendingBlocks.get(z.name)
 await wait(200)
 }
 }
 Promise.all([worker(0),worker(1),worker(2),features().catch(()=>{})]).finally(()=>{if(warming===job)warming=null})
 }
 function preflight(route){
 if(!route.short){clearPack();return null}
 if(pack?.route!==route)return planPack(route)
 return pack
 }
 function useZone(route,p,s){
 scene=pack.byId.get(zoneId(p))
 const d=route.short.station(s.x,s.z)
 const first=route.short.region(d-10500),last=route.short.region(d+10500)
 if(pack.first===first&&pack.last===last)return
 pack.first=first;pack.last=last
 neighborhood=pack.zones.slice(first,last+1)
 pack.resident=neighborhood.flatMap(z=>z.tiles.filter(e=>e.status==='ready'&&(e.count||e.fringe))).sort((a,b)=>a.zoom-b.zoom)
 route.landmarks=neighborhood.flatMap(z=>z.landmarks)
 streets=neighborhood.flatMap(z=>z.streets)
 }
 function drawNeighborhood(name,mode){
 const anchor=scene
 if(!anchor){draw(name,mode);return}
 if(!cityPass)f(world,'corridor',1)
 for(const z of neighborhood){
 if(!z.mesh[name]?.count)continue
 scene=z
 draw(name,mode)
 }
 scene=anchor
 if(!cityPass)f(world,'corridor',0)
 }
 function visibleTile(e,{eye,right,up,forward},{aspect,focal}){
 if(!e.bounds)return true
 const {center,radius}=e.bounds
 const x=center[0]-eye[0],z=center[2]-eye[2],y=center[1]-eye[1]-(x*x+z*z)/41804462
 const dot=v=>v[0]*x+v[1]*y+v[2]*z
 const depth=dot(forward),r=radius*(1+(2*Math.hypot(x,z)+radius)/41804462)+4
 if(depth+r<0)return false
 const w=aspect/focal,h=1/focal
 return Math.abs(dot(right))<=depth*w+r*Math.hypot(1,w)&&Math.abs(dot(up))<=depth*h+r*Math.hypot(1,h)
 }
 function drawImagery(s,route,terrain,uniform,scalar){
 view={...uniform,...scalar}
 let base=scene?null:preparePhotos(route,s)
 if(base&&(underlay?.base!==base||underlay.dem!==demVersion)){
 if(underlay)disposeTile(underlay)
 underlay={...base,base,dem:demVersion,texture:gl.createTexture()}
 gl.bindTexture(gl.TEXTURE_2D,underlay.texture)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,base.canvas)
 for(let k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR)
 for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
 imageryMesh(underlay,route,terrain)
 }
 let ready=scene?pack.resident.slice():updateTiles(s,route,terrain).filter(v=>v.status==='ready').sort((a,b)=>a.zoom-b.zoom)
 for(const e of ready)if(!e.buffer)imageryMesh(e,route,terrain)
 if(scene||layerMask)ready.reverse()
 if(base)layerMask?ready.push(underlay):ready.unshift(underlay)
 if(ready.length){gl.useProgram(imagery);for(let [n,v] of Object.entries(uniform))vec(imagery,n,v);for(let [n,v] of Object.entries(scalar))f(imagery,n,v);const q=route.short
 vec(imagery,'observer',uniform.eye)
 f(imagery,'seaClock',s.time)
 const openSea=!scene&&route.relief&&window.SkylineGeo.seaAt?.(route.relief.lat,route.relief.lon)&&!s.ground&&Math.min(Math.hypot(s.x,s.z),Math.hypot(s.x-route.x,s.z-route.z))>125000
 vec(imagery,'trackAxis',scene?[q.ux,q.uz,q.ox*q.ux+q.oz*q.uz]:[0,0,0])
 gl.uniform1i(u(imagery,'cityShade'),3)
 gl.uniform1i(u(imagery,'swell'),2)
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,cloudTexture)
 let bound=-2
 gl.uniform1i(u(imagery,'tile'),0);gl.activeTexture(gl.TEXTURE0);gl.enable(gl.POLYGON_OFFSET_FILL)
 if(layerMask){
 gl.enable(gl.STENCIL_TEST)
 gl.clearStencil(0)
 gl.clear(gl.STENCIL_BUFFER_BIT)
 gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE)
 }
 gl.polygonOffset(0,-1)
 let previous=-1
 const edges=[]
 const p=gl.getAttribLocation(imagery,'pos'),t=gl.getAttribLocation(imagery,'uv')
 gl.enableVertexAttribArray(p);gl.enableVertexAttribArray(t)
 function tilePass(e,offset,count){
 gl.bindTexture(gl.TEXTURE_2D,e.texture)
 gl.bindBuffer(gl.ARRAY_BUFFER,e.buffer)
 gl.vertexAttribPointer(p,3,gl.FLOAT,false,20,0)
 gl.vertexAttribPointer(t,2,gl.FLOAT,false,20,12)
 gl.drawArrays(gl.TRIANGLES,offset,count)
 }
 for(let e of ready){
 if(!visibleTile(e,uniform,scalar))continue
 if(scene&&e.zoom===18&&!s.sharp&&smoothed>75&&Math.hypot(e.bounds.center[0]-uniform.eye[0],e.bounds.center[2]-uniform.eye[2])>e.bounds.radius+4300)continue
 if(scene&&Math.hypot(e.bounds.center[0]-uniform.eye[0],e.bounds.center[2]-uniform.eye[2])>e.bounds.radius+10400)continue
 const id=scene?e.sectorId:-1
 if(bound!==id){
 const z=scene?pack.zones[id]:null,mask=z?.shade
 f(imagery,'marine',e.water||openSea?1:0)
 vec(imagery,'sector',z?[...z.limits,1]:[0,0,0])
 vec(imagery,'shadeArea',mask?.area||[0,0,0])
 gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,mask?.texture||cloudTexture)
 gl.activeTexture(gl.TEXTURE0);bound=id
 }
 if(scene&&aniso&&e.zoom>=16){
 const quality=s.sharp||smoothed<55?filterLevel:Math.min(4,filterLevel)
 if(e.filter!==quality){
 gl.bindTexture(gl.TEXTURE_2D,e.texture)
 gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,quality)
 e.filter=quality
 }
 }
 const level=e===underlay?1:e.zoom
 if(layerMask&&previous!==level){gl.stencilFunc(gl.GEQUAL,level,255);previous=level}
 if(e.count)tilePass(e,0,e.count)
 if(e.fringe)edges.push(e)
 }
 if(layerMask)gl.disable(gl.STENCIL_TEST)
 if(edges.length){
 gl.enable(gl.BLEND)
 gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
 gl.depthMask(false)
 gl.disable(gl.DEPTH_TEST)
 vec(imagery,'shadeArea',[0,0,0])
 if(layerMask){
 gl.enable(gl.STENCIL_TEST)
 gl.clear(gl.STENCIL_BUFFER_BIT)
 previous=-1
 }
 for(const e of edges){
 if(layerMask&&e.zoom!==previous){
 gl.stencilFunc(gl.GEQUAL,e.zoom,255)
 previous=e.zoom
 }
 f(imagery,'marine',e.water?1:0)
 vec(imagery,'sector',[...pack.zones[e.sectorId].limits,2])
 tilePass(e,e.count,e.fringe)
 }
 if(layerMask)gl.disable(gl.STENCIL_TEST)
 gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND)
 }
 gl.disableVertexAttribArray(p);gl.disableVertexAttribArray(t)
 gl.disable(gl.POLYGON_OFFSET_FILL)}
 let credits=new Set(base?.sources||[])
 for(let e of ready)if(e.id)credits.add(e.id==='NAIP'?'USGS NAIP':e.id==='NASA'?'NASA Blue Marble':e.id==='IGN'?'IGN Géoplateforme':e.id==='SENTINEL'?'Sentinel-2 / EOX':e.id)
 let source=Array.from(credits).join(' · ')||'Loading aerial imagery'
 if(source!==imageryStatus){imageryStatus=source;let el=document.getElementById('imageryCredit');if(el)el.textContent=source+' · OurAirports · Mapzen elevation'}
 }
 function osmAirport(m,route,airport,layout){let geo=window.SkylineGeo,state=baking?pack.airports[Number(baking.arrival)]:geo?.airportFeatures(airport);if(!state||state.status!=='ready')return;let elev=Math.max(0,layout?.selected?.elev||0);for(let e of state.features){let tag=e.tags||{},points=e.geometry.map(p=>{let t=geo.project(p.lat,p.lon,route.a);return route.short&&airport===route.b?route.short.toLocal(...t):t});if(tag.aeroway==='taxiway'){let width=Number.parseFloat(tag.width)*3.28084||55;for(let i=0;i<points.length-1;i++){let a=points[i],b=points[i+1],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<.1)continue;let wx=dz/len*width/2,wz=-dx/len*width/2;let p0=[a[0]+wx,elev+.45,a[1]+wz],p1=[b[0]+wx,elev+.45,b[1]+wz],p2=[b[0]-wx,elev+.45,b[1]-wz],p3=[a[0]-wx,elev+.45,a[1]-wz];m.quad(p0,p1,p2,p3,C.asphalt,1,[0,1,0]);let vx=wx/width*2,vz=wz/width*2;m.quad([a[0]+vx,elev+.68,a[1]+vz],[b[0]+vx,elev+.68,b[1]+vz],[b[0]-vx,elev+.68,b[1]-vz],[a[0]-vx,elev+.68,a[1]-vz],C.yellow,2,[0,1,0])}continue}if(tag.aeroway==='apron')continue;if(points.length<4)continue;if(Math.hypot(points[0][0]-points.at(-1)[0],points[0][1]-points.at(-1)[1])<1)points.pop();if(points.length<3)continue;let y=elev+Math.max(15,(Number.parseFloat(tag.height)||Number.parseFloat(tag['building:levels'])*3||9)*3.28084),col=tag.aeroway==='terminal'?[.56,.63,.69]:[.53,.56,.60];let area=points.reduce((sum,p,i)=>{let q=points[(i+1)%points.length];return sum+p[0]*q[1]-q[0]*p[1]},0),sign=Math.sign(area)||1,idx=points.map((_,i)=>i);let cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);for(let i=0;i<points.length;i++){let a=points[i],b=points[(i+1)%points.length];m.quad([a[0],elev,a[1]],[b[0],elev,b[1]],[b[0],y,b[1]],[a[0],y,a[1]],col,3)}let guard=0;while(idx.length>2&&guard++<points.length*points.length){let found=false;for(let j=0;j<idx.length;j++){let a=idx[(j+idx.length-1)%idx.length],b=idx[j],c=idx[(j+1)%idx.length],A=points[a],B=points[b],C1=points[c];if(cross(A,B,C1)*sign<=0)continue;let blocked=idx.some(k=>k!==a&&k!==b&&k!==c&&cross(A,B,points[k])*sign>=0&&cross(B,C1,points[k])*sign>=0&&cross(C1,A,points[k])*sign>=0);if(blocked)continue;m.tri([A[0],y,A[1]],[B[0],y,B[1]],[C1[0],y,C1[1]],C.roof,2,[0,1,0]);idx.splice(j,1);found=true;break}if(!found)break}}}
 function realAirports(m,l,route){
 const letters={
 0:'4,0 0,4 0,56 4,60 16,60 20,56 20,4 16,0 4,0',
 1:'3,50 10,60 10,0',2:'0,46 0,56 4,60 16,60 20,56 20,39 0,13 0,0 20,0',
 3:'0,60 16,60 20,56 20,35 15,30 20,25 20,4 16,0 0,0|7,30 15,30',
 4:'16,0 16,60 0,21 22,21',5:'20,60 0,60 0,32 16,32 20,28 20,4 16,0 0,0',
 6:'19,60 5,60 0,52 0,4 4,0 16,0 20,4 20,26 16,30 0,30',
 7:'0,60 20,60 6,0',8:'4,30 0,34 0,56 4,60 16,60 20,56 20,34 16,30 4,30 0,26 0,4 4,0 16,0 20,4 20,26 16,30',
 9:'0,0 14,0 20,8 20,56 16,60 4,60 0,56 0,34 4,30 20,30',
 L:'0,60 0,0 20,0',R:'0,0 0,60 16,60 20,56 20,34 16,30 0,30|8,30 21,0',C:'20,60 4,60 0,56 0,4 4,0 20,0'
 }
 for(const v of route.runways){
 const dx=v.x2-v.x1,dz=v.z2-v.z1,len=Math.hypot(dx,dz),sx=dx/len,sz=dz/len,w=v.width/2,y=Math.max(0,v.elev)+1.48
 const P=(z,x,h=0)=>[v.x1+sx*z+sz*x,y+h,v.z1+sz*z-sx*x]
 const surface=[len,Number(v.surface.includes('CON')),0]
 function patch(points,h,mat){
 for(const i of [0,1,2,0,2,3]){
 const [z,x]=points[i]
 m.v.push(...P(z,x,h),x,z,w,...surface,mat)
 }
 }
 patch([[0,-w],[len,-w],[len,w],[0,w]],0,-1)
 for(const dir of [-1,1]){
 const start=dir===1?0:len,tag=String(dir===1?v.a:v.b),scale=Math.min(1,w/36)
 const point=(x,z)=>[start+dir*z,x*dir]
 for(let i=0;i<tag.length;i++){
 for(const path of (letters[tag[i]]||'').split('|')){
 if(!path)continue
 const coords=path.split(' ').map(pair=>pair.split(',').map(Number))
 for(let j=1;j<coords.length;j++){
 const [a,b]=coords[j-1],[c,d]=coords[j],angle=Math.atan2(d-b,c-a),u=cos(angle),t=sin(angle)
 const edge=(x,z,k,q)=>point(((i===0?-27:i===1?7:-10)+x+k*u-q*t)*scale,(i===2?226:309)+(z+k*t+q*u)*scale)
 patch([edge(a,b,-2.6,-2.6),edge(a,b,-2.6,2.6),edge(c,d,2.6,2.6),edge(c,d,2.6,-2.6)],.033,-2)
 }
 }
 }
 const shoulder=dir*(w+10)
 m.quad(P(0,dir*w,-.03),P(len,dir*w,-.03),P(len,shoulder,-.03),P(0,shoulder,-.03),[.32,.31,.29],1,[0,1,0])
 for(let z=0;z<len;z+=155){
 const x=dir*(w+4)
 l.point(P(z,x,1.12),C.red)
 const [px,py,pz]=P(z,x,-.2)
 m.box(px-.23,py,pz-.23,.46,1,.46,[.78,.58,.14],2)
 m.ellipsoid(px,py+1.11,pz,.31,.31,.31,[.96,.048,.018],2,6,3)
 }
 for(let k=1;k*1000<len-450;k++){
 const z=start+dir*k*1000,x=dir*(w+62),[u,,v0]=P(z,x)
 if(route.runways.some(other=>other!==v&&window.SkylineGeo.contains(other,u,v0,60)))continue
 const sign=(dx,h,d=0)=>P(z+d*dir,x+dir*dx,h)
 m.quad(sign(-2.5,.1),sign(2.5,.1),sign(2.5,5.1),sign(-2.5,5.1),[.045,.05,.057],2)
 const label=String(k)
 for(let j=0;j<label.length;j++)for(let path of letters[label[j]].split('|')){
 const nodes=path.split(' ').map(pair=>pair.split(',').map(Number))
 for(let i=1;i<nodes.length;i++){
 const [a,b]=nodes[i-1],[c,d]=nodes[i],angle=Math.atan2(d-b,c-a)
 const stroke=(u,h,t)=>sign(((label.length-1)/2-j)*2.02-(u-10)*.066+t*sin(angle),.68+h*.064+t*cos(angle),.04)
 m.quad(stroke(a,b,-.17),stroke(a,b,.17),stroke(c,d,.17),stroke(c,d,-.17),C.white,2)
 }
 }
 }
 for(let x=-w;x<=w;x+=13)l.point(P(start,x,1.6),C.red)
 if(len>3500){
 for(let n=1;n<=10;n++){
 const approach=start-dir*n*105
 const span=n===5?46:10
 for(let x=-span;x<=span;x+=span===46?11.5:10)l.point(P(approach,x,1.5),C.red)
 }
 }
 }
 }
 }
function buildAirports(route,terrain,s,ends){let key=ends.join(',')+':'+route.a[0]+route.b[0]+(route.short?.length||0)+':'+(window.SkylineGeo?.featuresRevision()||0);if(key===routeKey)return;routeKey=key;let m=new Mesh(),l=new Mesh();if(route.runways?.length){for(let end of ends){
 const layout=end?route.arrivalLayout:route.departureLayout
 if(!layout?.all)continue
 realAirports(m,l,{runways:layout.all})

 osmAirport(m,route,end?route.b:route.a,layout)
 }
 upload('airport',m);upload('lights',l);return}airportMesh(m,l,0,0,route.bearing,7);airportMesh(m,l,route.x,route.z,route.bearing,19);
 for(let [ax,az,seed] of [[0,0,1],[route.x,route.z,2]]){
 for(let i=0;i<340;i++){let a=random(i,seed)*2*Math.PI,r=8400+random(i,seed+5)*25000,x=ax+sin(a)*r,z=az+cos(a)*r,b=terrain(x,z);let h=22+random(i,seed+8)**3*500,w=75+random(i,seed+9)*180,d=65+random(i,seed+10)*155;let c=[.36+random(i,7)*.20,.40+random(i,7)*.18,.43+random(i,7)*.17];m.box(x,b,z,w,h,d,c,3)}
 for(let i=0;i<600;i++){let a=random(i,seed+22)*2*Math.PI,r=7000+random(i,seed+50)*26000,x=ax+sin(a)*r,z=az+cos(a)*r,b=terrain(x,z);let h=24+random(i,seed+80)*36;let base=[.21,.31,.14];for(let k=0;k<5;k++){let ang=k*Math.PI*2/5,next=(k+1)*Math.PI*2/5;m.tri([x,b+h,z],[x+cos(ang)*h*.31,b+3,z+sin(ang)*h*.31],[x+cos(next)*h*.31,b+3,z+sin(next)*h*.31],base,4)}}
 }
 upload('airport',m);upload('lights',l)
 }
 function buildPlane(s,type){
 const lite=!s.sharp&&smoothed>(tablet?29:95)&&!s.ramp&&s.time>0
 const key=[type,s.gear,s.flaps,s.spoiler,s.ground,lite].join(':')
 if(key!==airplane.key){
 const m=new Mesh()
 airplane={key,...planeGeometry(m,type,{...s,lite})}
 upload('plane',m)
 }
 const a=s.hdg*R,b=s.pitch*R,c=s.roll*R
 const X=[cos(a),0,-sin(a)],Y=[-sin(a)*sin(b),cos(b),-cos(a)*sin(b)],Z=[sin(a)*cos(b),sin(b),cos(a)*cos(b)]
 vec(world,'modelX',X.map((v,j)=>v*cos(c)-Y[j]*sin(c)))
 vec(world,'modelY',Y.map((v,j)=>v*cos(c)+X[j]*sin(c)))
 vec(world,'modelZ',Z)
 vec(world,'origin',[s.x,s.alt+airplane.offset,s.z])
 draw('plane')
 if(airplane.rotors.length){
 const blades=new Mesh()
 rotorMesh(blades,airplane.rotors,s)
 upload('rotors',blades);draw('rotors')
 }
 }
 let fastScale=1,fastChange=0,fastSpare=0,fastOver=0,fastActive=false
 let resolution=1,lastDraw=0,smoothed=16,resizeAt=0,headroom=0;let cityRoute=null,streets=[],trafficFrame=-1
const centers={
 JFK:[40.7484,-73.9857,'Empire State Building','empire',1454],BOS:[42.3493,-71.075,'Hancock Tower','glass',790],
 ORD:[41.8789,-87.6359,'Willis Tower','willis',1451],DCA:[38.8895,-77.0353,'Washington Monument','obelisk',555],
 SEA:[47.6205,-122.3493,'Space Needle','needle',605],SFO:[37.8199,-122.4783,'Golden Gate Bridge','bridge',745],
 YYZ:[43.6426,-79.3871,'CN Tower','needle',1815],CDG:[48.8583,2.2945,'Eiffel Tower','iron',1083],
 LHR:[51.5045,-.0865,'The Shard','spire',1016],DXB:[25.1972,55.2744,'Burj Khalifa','burj',2717],
 HND:[35.6586,139.7454,'Tokyo Tower','iron',1092],SYD:[-33.8568,151.2153,'Sydney Opera House','sails',220],
 SIN:[1.2834,103.8607,'Marina Bay Sands','sands',656],ICN:[37.5125,127.1025,'Lotte World Tower','spire',1821],
 HKG:[22.285,114.159,'Two IFC','glass',1362],MIA:[25.765,-80.191,'Brickell','glass',720],
 LAX:[34.0501,-118.254,'US Bank Tower','round',1018],LAS:[36.1475,-115.1566,'Strat Tower','needle',1149],
 DEN:[39.7452,-104.9874,'Republic Plaza','glass',714],ATL:[33.7708,-84.386,'Bank of America Plaza','spire',1023],
 AMS:[52.373,4.893,'Royal Palace','palace',170],FCO:[41.8902,12.4922,'Colosseum','arena',157],
 BOM:[18.922,72.8347,'Gateway of India','gate',85],DEL:[28.6129,77.2295,'India Gate','gate',138],
 MUC:[48.174,11.553,'Olympic Tower','needle',955],MAD:[40.477,-3.688,'Cuatro Torres','glass',815],
 ZRH:[47.385,8.517,'Prime Tower','glass',413],YVR:[49.287,-123.113,'Canada Place','sails',170]
}
function monument(m,kind,x,y,z,h,code){
 const stone=[.77,.71,.59],silver=[.71,.76,.8],blue=[.27,.48,.62],rust=[.73,.19,.09],green=[.23,.62,.51],gold=[1,.71,.15],slate=[.21,.24,.27]
 const box=(u,b,v,w,t,d,col,mat=2)=>m.box(x+u-w/2,y+b,z+v-d/2,w,t,d,col,mat)
 const ball=(u,b,v,w,t,d,col,mat=2)=>m.ellipsoid(x+u,y+b,z+v,w,t,d,col,mat,16,9)
 function rod(A,B,r,q,col,n=10){
 let V=B.map((b,i)=>b-A[i]),len=Math.hypot(...V)||1
 V=V.map(k=>k/len)
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 let U=cross(V,Math.abs(V[2])<.92?[0,0,1]:[1,0,0]),l=Math.hypot(...U)||1;U=U.map(k=>k/l)
 let T=cross(V,U)
 const at=(p,R,i)=>p.map((k,j)=>[x,y,z][j]+k+R*(U[j]*cos(i*6.283185/n)+T[j]*sin(i*6.283185/n)))
 for(let i=0;i<n;i++)m.quad(at(A,r,i),at(A,r,i+1),at(B,q,i+1),at(B,q,i),col,2)
 }
 const pole=(lo,hi,r,q,col,n)=>rod([0,lo,0],[0,hi,0],r,q,col,n)
 if(kind==='liberty'){
 let k=h/305
 const limb=(a,b,r,q,c=green)=>rod(a.map(j=>j*k),b.map(j=>j*k),r*k,q*k,c)
 const orb=(a,b,c,r,t,d,col)=>ball(a*k,b*k,c*k,r*k,t*k,d*k,col)
 orb(0,0,0,190,11,146,[.24,.41,.2])
 for(let [b,w,t] of [[6,125,16],[22,86,19],[41,67,15],[56,54,71],[127,65,9],[136,51,15]])box(0,b*k,0,w*k,t*k,w*k,stone)
 limb([0,151,0],[0,223,0],26,14);limb([0,218,0],[0,243,0],15,21)
 for(let i=0;i<12;i++){let a=i*.524;limb([cos(a)*25,151,sin(a)*25],[cos(a)*14,224,sin(a)*14],3,1.7,[.19,.51,.43])}
 orb(0,254,0,11,15,11,green);orb(0,264,0,15,4,14,green)
 for(let i=-3;i<=3;i++)limb([0,262,0],[sin(i*.5)*27,265+cos(i*.5)*23,0],3,.12)
 limb([-16,238,0],[-27,263,0],9,6);limb([-27,263,0],[-31,286,0],6,4)
 limb([-31,280,0],[-31,295,0],3,8,stone);orb(-31,300,0,5,9,5,gold);limb([-31,304,0],[-27,315,0],4,.1,gold)
 limb([16,236,0],[27,216,0],9,6);box(22*k,215*k,-10*k,15*k,25*k,6*k,[.14,.41,.35])
 }else if(kind==='empire'){
 for(let [b,w,d,t] of [[0,405,202,166],[166,325,175,146],[312,238,158,143],[455,193,147,517],[972,170,133,105],[1077,133,112,87],[1164,94,90,62]]){
 box(0,b,0,w,t,d,stone,3)
 for(let side of [-1,1])for(let j=-2;j<=2;j++)box(w*j*.213,b,side*d*.5,7,t,7,stone)
 box(0,b+t-6,0,w+5,6,d+5,silver)
 }
 pole(1226,1260,48,27,stone);pole(1260,1330,25,15,silver);pole(1330,h,7,3,silver);ball(0,h,0,5,5,5,rust,9)
 }else if(kind==='bridge'){
 box(0,208,0,95,17,4300,rust)
 for(let side of [-1,1]){
 for(let d of [-1,1])box(side*60,0,d*1350,22,h,58,rust)
 for(let i=-14;i<14;i++){
 let p=j=>[side*60,272+450*(j/14)**2,j*96]
 rod(p(i),p(i+1),6,6,rust,5);rod([side*60,215,i*96],p(i),2,2,rust,4)
 }
 for(let j=0;j<4;j++)box(0,300+j*130,side*1350,130,20,30,rust)
 }
 }else if(kind==='iron'&&code==='CDG'){
 const bronze=[.31,.214,.166],lit=[.56,.399,.259],deep=[.17,.123,.107]
 const profile=[[0,176,27],[53,156,24],[115,133,22],[187,108,19],[238,91,16],[303,75,14],[377,63,11],[432,53,10],[493,44,9],[559,36,8],[636,29,7],[717,23,6],[810,19,5],[906,17,5]]
 const pt=(a,b,c)=>[a*.731-b*.682,c,a*.682+b*.731]
 function beam(A,B,r,col=bronze){rod(A,B,r,r,col,4)}
 function deck(y0,r,t,col){
 let corners=[[-1,-1],[1,-1],[1,1],[-1,1]]
 for(let i=0;i<4;i++){
 const [u,w]=corners[i],[p,q]=corners[(i+1)%4]
 let A=pt(u*r,w*r,y0),B=pt(p*r,q*r,y0),C=pt(p*r,q*r,y0+t),D=pt(u*r,w*r,y0+t)
 const add=v=>[v[0]+x,v[1]+y,v[2]+z]
 m.quad(add(A),add(B),add(C),add(D),col,2)
 m.tri(add(C),add(D),[x,y+y0+t,z],col,2,[0,1,0])
 beam(C,D,2.2,lit)
 for(let j=0;j<16;j++){
 let f=j/16,u=A[0]*(1-f)+B[0]*f,w=A[2]*(1-f)+B[2]*f
 m.box(x+u-1.4,y+y0+t*.62,z+w-1.4,2.8,2.8,2.8,[1,.74,.34],9)
 }
 }
 }
 for(let i of [-1,1])for(let j of [-1,1]){
 for(let n=1;n<profile.length;n++){
 let [a,r,w]=profile[n-1],[b,R,W]=profile[n]
 const p=(u,v)=>pt(i*r+w*u,j*r+w*v,a),q=(u,v)=>pt(i*R+W*u,j*R+W*v,b)
 for(let k of [-1,1]){
 beam(p(k,j),q(k,j),n<7?3.9:2.2,k===1?lit:bronze)
 beam(p(i,k),q(i,k),n<7?3.2:1.9,bronze)
 beam(p(k,j),q(-k,j),n<7?1.8:1.15,deep)
 beam(p(i,k),q(i,-k),n<7?1.8:1.15,bronze)
 }
 beam(p(-1,j),p(1,j),2.2);beam(p(i,-1),p(i,1),2.2)
 if(n>=7){
 beam(p(i,j),pt(-i*R,j*R,b),2.3)
 beam(p(i,j),pt(i*R,-j*R,b),2.3)
 beam(p(i,j),pt(-i*r,j*r,a),2.2)
 }
 }
 for(let axis of [0,1]){
 let prev
 for(let n=0;n<=16;n++){
 let a=n*Math.PI/32,off=i*125*cos(a),t=76+88*sin(a),P=axis?pt(j*(145-32*sin(a)),off,t):pt(off,j*(145-32*sin(a)),t)
 if(prev)beam(prev,P,4,lit)
 if(n%2===0)beam(P,axis?pt(j*108,off,187):pt(off,j*108,187),1.6)
 prev=P
 }
 }
 }
 deck(178,132,15,bronze);deck(195,121,5,deep);deck(372,80,13,bronze);deck(388,70,6,lit);deck(899,39,18,bronze);deck(921,32,12,deep)
 pole(933,974,21,13,bronze);pole(974,1034,8,4,silver);pole(1034,h,3,2,rust);ball(0,h,0,4,4,4,[1,.14,.045],9)
 }else if(kind==='louvre'){
 let V=[x,y+h,z]
 for(let a of [-1,1])for(let b of [-1,1]){
 let A=[x+a*81,y,z+b*81],B=[x+a*81,y,z-b*81]
 for(let k=0;k<2;k++){
 if(k){if(a===1)continue;B=[x+81,y,z+b*81]}
 else if(b===1)continue
 m.tri(A,B,V,[.38,.61,.69],2)
 for(let j=0;j<9;j++){
 let f=j/9
 rod(A.map((v,n)=>(v*(1-f)+B[n]*f)-[x,y,z][n]),[0,h,0],.55,.55,silver,4)
 }
 }
 }
 }else if(kind==='cathedral'){
 box(50,0,0,390,105,142,stone,3)
 for(let b of [-1,1]){
 box(-135,0,54*b,69,219,58,stone,3)
 box(-135,219,54*b,74,7,63,silver)
 for(let j=0;j<10;j++)box(-90+34*j,0,80*b,10,88,23,stone)
 }
 for(let j=0;j<8;j++)box(55,105+j*7,0,370,7,123-j*15,slate)
 pole(156,h,14,1,slate)
 }else if(kind==='iron'){
 let col=code==='HND'?rust:[.38,.28,.21]
 for(let i of [-1,1])for(let j of [-1,1]){
 let p=t=>[i*(20+178*(1-t)**3),t*h,j*(20+178*(1-t)**3)]
 for(let n=0;n<12;n++)rod(p(n/12),p((n+1)/12),23-n*1.6,22-n*1.6,col,5)
 }
 for(let t of [.18,.4,.87])box(0,t*h,0,65+360*(1-t)**3,20,65+360*(1-t)**3,col)
 pole(.88*h,h,16,2,silver)
 }else if(kind==='needle'){
 pole(0,h*.78,43,16,silver);ball(0,h*.74,0,91,32,91,blue);ball(0,h*.79,0,106,15,106,silver);pole(h*.79,h,14,2,silver)
 }else if(kind==='willis'||kind==='burj'){
 for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){let t=h*(1-.24*Math.abs(i)-.17*Math.abs(j));box(i*73,0,j*73,74,t,74,kind==='willis'?slate:blue,3)}
 pole(h,h*1.13,9,2,silver)
 }else if(kind==='sands'){
 for(let i of [-1,0,1])box(i*255,0,0,167,h,138,blue,3)
 ball(0,h,0,489,34,94,silver)
 }else if(kind==='sails'){
 for(let j=0;j<5;j++)rod([j*104-205,0,0],[j*104-265,h*(1-j*.09),34],99,3,[.96,.94,.86],14)
 }else if(kind==='arena'){
 for(let i=0;i<44;i++)box(275*cos(i/7),0,218*sin(i/7),48,h*(i<19?1:.63),46,stone,3)
 }else if(kind==='gate'){
 for(let i of [-1,1])box(i*37,0,0,34,h,45,stone)
 box(0,h*.7,0,113,h*.34,51,stone)
 }else if(kind==='obelisk'){pole(0,h*.91,38,24,stone,4);pole(h*.91,h,24,0,stone,4)}
 else if(kind==='spire'){pole(0,h,139,5,blue,5)}
 else if(kind==='round'){pole(0,h,99,78,silver,18);pole(h,h+60,60,40,blue)}
 else{box(0,0,0,210,h,130,kind==='palace'?stone:blue,3);box(0,h,0,191,13,116,silver)}
}
 const blocks=new Map(),pendingBlocks=new Map()
 let cityVersion=0,drawnVersion=-1
 function footprints(code,lat,lon){
 if(blocks.has(code))return blocks.get(code)
 blocks.set(code,[])
 if(typeof fetch==='undefined')return []
 const q='[out:json][timeout:15];(way["building"]["height"](around:950,'+lat+','+lon+');way["building"]["building:levels"](around:700,'+lat+','+lon+');way["highway"~"^(primary|secondary|tertiary)$"](around:1000,'+lat+','+lon+'););out geom 550;'
 pendingBlocks.set(code,Promise.resolve(window.SkylineGeo.mappedFeatures?.(lat,lon)).then(elements=>elements?.some(f=>f.tags.height)?{elements}:window.SkylineGeo.fetchFeatures(q,14000)).then(data=>{
 let result=(data?.elements||[]).filter(e=>e.geometry?.length>1&&e.geometry.length<110)
 if(result.length){blocks.set(code,result);cityVersion++}
 }).catch(()=>{}).finally(()=>pendingBlocks.delete(code)))
 return []
 }
 let shadowPaths=[]
 function streetShadows(route){
 const q=route.short,atlas=pack?.atlas
 if(!q||!atlas)return
 const {unit,top,data}=atlas
 const start=Math.max(0,Math.floor(top-(Math.min(baking.limits[1],q.length+3500)+50)/unit))
 const end=Math.min(data.length/1024,Math.ceil(top-(Math.max(-2000,baking.limits[0])-50)/unit))
 if(end<=start)return
 const mask=document.createElement('canvas')
 mask.width=1024;mask.height=end-start
 const ctx=mask.getContext('2d',{willReadFrequently:true})
 if(!ctx?.getImageData)return
 const project=(x,z)=>[512+((x-q.ox)*q.uz-(z-q.oz)*q.ux)/unit,top-q.station(x,z)/unit-start]
 ctx.fillStyle='black'
 for(const [pts,h] of shadowPaths){
 const dx=-h*.91,dz=-h*.57
 ctx.beginPath()
 for(let j=1;j<pts.length;j++){
 const [a,b]=pts[j-1],[c,d]=pts[j]
 if((c-a)*dz-(d-b)*dx>0){
 ctx.moveTo(...project(a,b));ctx.lineTo(...project(c,d));ctx.lineTo(...project(c+dx,d+dz));ctx.lineTo(...project(a+dx,b+dz))
 }else{
 ctx.moveTo(...project(a,b));ctx.lineTo(...project(a+dx,b+dz));ctx.lineTo(...project(c+dx,d+dz));ctx.lineTo(...project(c,d))
 }
 ctx.closePath()
 }
 ctx.fill()
 }
 const alpha=ctx.getImageData(0,0,1024,mask.height)?.data
 mask.width=1
 if(!alpha)return
 for(let i=3,j=start*1024;i<alpha.length&&j<end*1024;i+=4,j++){
 if(alpha[i]&&data[j])data[j]=blendColor(data[j],0xff302019,alpha[i]*.32|0)
 }
 }
 function bakeShade(route){
 if(!baking||!shadowPaths.length||typeof document==='undefined')return
 streetShadows(route)
 const board=document.createElement('canvas')
 board.width=board.height=512
 const g=board.getContext('2d')
 if(!g?.beginPath)return
 const point=baking.stop||route.landmarks[0]
 if(!point)return
 const x=point.x,z=point.z,span=9200,az=route.bearing*R+.21
 g.fillStyle='black';g.fillRect(0,0,512,512)
 g.globalCompositeOperation='lighten'
 for(const [dx,dz,color] of [[-1.76,-1.25,'#f00'],[-sin(az)*5,-cos(az)*5,'#0f0']]){
 g.fillStyle=color
 for(const [pts,height] of shadowPaths){
 const u=Math.min(height,720)*dx,v=Math.min(height,720)*dz
 g.beginPath()
 for(let i=1;i<pts.length;i++){
 const [a,b]=pts[i-1],[c,d]=pts[i]
 const line=(p,q)=>g.lineTo(256+(p-x)*512/span,256+(q-z)*512/span)
 g.moveTo(256+(a-x)*512/span,256+(b-z)*512/span)
 if((c-a)*v-(d-b)*u>0){line(c,d);line(c+u,d+v);line(a+u,b+v)}
 else{line(a+u,b+v);line(c+u,d+v);line(c,d)}
 g.closePath()
 }
 g.fill()
 }
 }
 const texture=gl.createTexture()
 if(!texture)return
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,board)
 gl.generateMipmap(gl.TEXTURE_2D)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 baking.shade={texture,area:[x,z,1/span]}
 }
 function downtown(m,route,terrain,end,v,code){
 const [lat,lon,name,kind,height]=centers[code],geo=window.SkylineGeo
 const point=(lat,lon)=>{
 const p=geo.project(lat,lon,route.a)
 return end&&route.short?route.short.toLocal(...p):p
 }
 const [rx,rz]=point(lat,lon),cx=rx,cz=rz
 const spots=[[cx,cz,name,kind,height]]
 if(code==='CDG'){
 for(let [lat,lon,title,type,t] of [[48.8738,2.295,'Arc de Triomphe','gate',164],[48.86061,2.33764,'Louvre Pyramid','louvre',71],[48.853,2.3499,'Notre-Dame de Paris','cathedral',315]]){
 spots.push([...point(lat,lon),title,type,t])
 }
 }
 if(code==='JFK'){
 spots.push([...point(40.6892,-74.0445),'Statue of Liberty','liberty',305])
 spots.push([...point(40.7127,-74.0134),'One World Trade Center','spire',1776])
 }
 if(code==='BOS')spots.push([...point(42.347,-71.083),'Prudential Tower','glass',750])
 for(let [x,z,label,k,h] of spots){
 let y=terrain(x,z)
 monument(m,k,x,y,z,h,code)
 route.landmarks.push({x,z,y:y+h,label,code})
 }
 const data=footprints(code,lat,lon),scale=1
 let total=0
 for(let obj of data){
 let pts=obj.geometry.map(p=>{let [x,z]=point(p.lat,p.lon);return [cx+(x-rx)*scale,cz+(z-rz)*scale]})
 let sx=pts.reduce((a,b)=>a+b[0],0)/pts.length,sz=pts.reduce((a,b)=>a+b[1],0)/pts.length

 if(route.runways.some(r=>geo.contains(r,sx,sz,300)))continue
 let floor=terrain(sx,sz),tag=obj.tags
 if(tag.highway){
 for(let j=1;j<pts.length;j++){
 let [x,z]=pts[j-1],[u,w]=pts[j],len=Math.hypot(x-u,z-w)
 if(!len||len>950)continue
 if(len>60)streets.push({x,z,y:floor+2.5,dx:(u-x)/len,dz:(w-z)/len,id:streets.length,length:len})
 let dx=(w-z)/len*18,dz=(x-u)/len*18,y=floor+2.4
 m.quad([x+dx,y,z+dz],[u+dx,y,w+dz],[u-dx,y,w-dz],[x-dx,y,z-dz],[.25,.26,.29],1,[0,1,0])
 }
 continue
 }
 if(pts.length<4||spots.some(([x,z])=>Math.hypot(sx-x,sz-z)<175))continue
 let metres=parseFloat(tag.height),h=clamp((metres?(String(tag.height).includes('ft')?metres:metres*3.28):parseFloat(tag['building:levels'])*11||42)*scale,12,1650)
 if(baking)shadowPaths.push([pts,h])
 let top=floor+h,c=[.42+random(obj.id,3)*.23,.49,.53]
 for(let j=1;j<pts.length;j++){
 let [x,z]=pts[j-1],[u,w]=pts[j]
 m.quad([x,floor-4,z],[u,floor-4,w],[u,top,w],[x,top,z],c,3)
 }
 const tone=.41+.37*random(obj.id,9)
 roof(m,pts,top,[tone,tone*.99,tone*.97])
 if(h>95&&pts.every(([a,b])=>Math.hypot(a-sx,b-sz)>26)){
 m.box(sx-10,top,sz-8,20,9,16,[.58,.57,.54],2)
 m.box(sx-7,top+9,sz-5,14,1,10,[.33,.36,.38],2)
 }
 total++
 }
 return {cx,cz,spots,total}
 }
 let drawnArea=''
 function approachScenery(m,route,terrain,zone){
 const q=route.short
 function safe(x,z){
 const d=q.station(x,z)
 return d>zone.limits[0]+40&&d<zone.limits[1]-40&&!route.runways.some(r=>window.SkylineGeo.contains(r,x,z,120))
 }
 let segments=0
 for(const {pts,kind} of zone.roadLines){
 const major=['motorway','trunk','primary'].includes(kind)
 const radius=major?19:kind==='minor'?8:12
 for(let j=1;j<pts.length&&segments<(zone.stop?280:650);j++){
 const [x,z]=pts[j-1],[u,v]=pts[j],len=Math.hypot(u-x,v-z)
 if(len<16||len>1450||!safe(x,z)||!safe(u,v)||!safe((x+u)/2,(z+v)/2))continue
 const dx=(u-x)/len,dz=(v-z)/len
 const y=terrain(x,z)+2.6,end=terrain(u,v)+2.6
 const strip=(width,offset,color)=>{
 const a=width*dz,b=width*dx
 m.quad([x+a,y+offset,z-b],[u+a,end+offset,v-b],[u-a,end+offset,v+b],[x-a,y+offset,z+b],color,1,[0,1,0])
 }
 strip(radius,0,major?[.221,.234,.26]:[.305,.31,.315])
 if(major)strip(.61,.22,[.77,.75,.68])
 if(len>75&&kind!=='minor')streets.push({x,z,y:y+.32,dx,dz,id:streets.length,length:len})
 segments++
 }
 }
 const start=m.v.length,trees=[]
 let count=0
 for(const pts of zone.wood){
 const xs=pts.map(v=>v[0]),zs=pts.map(v=>v[1])
 const x0=Math.min(...xs),z0=Math.min(...zs),w=Math.max(...xs)-x0,h=Math.max(...zs)-z0
 for(let i=0;i<Math.min(120,w*h/480)&&count<(zone.stop?110:320);i++){
 const x=x0+w*random(x0,i),z=z0+h*random(z0,i+12)
 if(!safe(x,z))continue
 let inside=false
 for(let a=0,b=pts.length-1;a<pts.length;b=a++){
 if((zs[a]>z)!==(zs[b]>z)&&x<xs[a]+(xs[b]-xs[a])*(z-zs[a])/(zs[b]-zs[a]))inside=!inside
 }
 if(!inside)continue
 const y=terrain(x,z),seed=random(x,z),r=10+seed*13
 const c=[.135+.104*seed,.226+.13*random(z,x),.098+.075*seed]
 trees.push(x,y+1.12*r,z,r,0xff000000|(255*c[0])|(255*c[1]<<8)|(255*c[2]<<16))
 m.ellipsoid(x,y+1.12*r,z,r,r*1.26,r*.94,c,2,5,3)
 count++
 }
 }
 if(count){zone.leaves=[start,m.v.length];zone.crowns=new Float64Array(trees)}
 zone.trees=count
 }
 function cityBlocks(route,terrain,ends,near=[]){
 const area=ends.join(',')+'|'+near.map(p=>p.index).join(',')+'|'+structureRevision+'|'+demVersion+'|'+route.reliefKey
 if((cityRoute===route&&drawnVersion===cityVersion&&drawnArea===area)||!window.SkylineGeo)return
 shadowPaths=[];drawnVersion=cityVersion;route.landmarks=[]
 cityRoute=route;drawnArea=area;streets=[];trafficFrame=-1
 const m=new Mesh()
 for(let end of ends){
 const layout=end?route.arrivalLayout:route.departureLayout
 if(layout?.selected)downtown(m,route,terrain,end,layout.selected,(end?route.b:route.a)[0])
 }
 const key=[route.a[0],route.b[0],route.short?.length,route.relief?.stop?.name,!!route.relief?.arrival].join(':')
 const real=baking?.suburbs||(!baking&&activeScene===route&&key===structureKey?structures:[])
 function extrude(pts,y,h,base=0){
 if(baking)shadowPaths.push([pts,h])
 const top=y+h,lo=y+base-(base?0:6)
 const seed=Math.abs(Math.floor(pts[0][0]*17+pts[0][1]*23))
 const face=h>175?[.41,.54,.62]:[[.63,.47,.39],[.76,.70,.59],[.42,.39,.37],[.64,.62,.58],[.69,.52,.41]][seed%5]
 for(let i=1;i<pts.length;i++){
 const [a,b]=pts[i-1],[c,d]=pts[i]
 if(a===c&&b===d)continue
 m.quad([a,lo,b],[c,lo,d],[c,top,d],[a,top,b],face,3)
 }
 if(h>37&&pts.length<30){
 for(let i=1;i<pts.length;i++){
 const [u,v]=pts[i-1],[a,b]=pts[i]
 m.quad([u,top-.6,v],[a,top-.6,b],[a,top+2.25,b],[u,top+2.25,v],[.81,.79,.72],2)
 }
 }
 const tone=.42+random(seed,4)*.46
 const shade=[tone*1.03,tone,tone*.96]
 if(h<36&&pts.length===5){
 const [a,b,c,d]=pts,mid=(p,q)=>[(p[0]+q[0])*.5,top+6,(p[1]+q[1])*.5]
 const side=Math.hypot(a[0]-b[0],a[1]-b[1])<Math.hypot(c[0]-b[0],c[1]-b[1])?0:1
 const q=[0,1,2,3].map(i=>pts[(i+side)%4])
 const [U,V,W,X]=q.map(([u,v])=>[u,top,v]),A=mid(q[0],q[1]),B=mid(q[2],q[3])
 m.tri(U,V,A,face,2);m.tri(W,X,B,face,2)
 m.quad(A,V,W,B,shade,4);m.quad(U,A,B,X,shade,4)
 }else{
 roof(m,pts,top,shade)
 if(h>55&&pts.length<15){
 const u=pts.slice(1).reduce((a,p)=>a+p[0],0)/(pts.length-1),v=pts.slice(1).reduce((a,p)=>a+p[1],0)/(pts.length-1)
 if(pts.every(p=>Math.hypot(p[0]-u,p[1]-v)>20))m.box(u-7,top,v-5,14,5,10,[.68,.7,.69],2)
 }
 }
 }
 if(baking?.roadLines)approachScenery(m,route,terrain,baking)
 for(const p of real){
 if(route.landmarks.some(l=>Math.hypot(l.x-p.x,l.z-p.z)<195))continue
 extrude(p.pts,terrain(p.x,p.z),p.height,p.base)
 }
 for(const stop of near){
 const {name,x,z,height,lat,lon}=stop
 const y=terrain(x,z)
 route.landmarks.push({x,z,y:y+height,label:name,code:'En route',stop})
 const data=footprints(name,lat,lon)
 if(!baking&&route.relief?.stop===stop&&real.length>25)continue
 let count=0
 for(const obj of data){
 if(count>=420)break
 const pts=obj.geometry.map(v=>{let [u,w]=window.SkylineGeo.project(v.lat,v.lon,route.a);return [u+stop.dx,w+stop.dz]})
 if(baking&&pts.some(([x,z])=>{const d=route.short.station(x,z);return d<baking.limits[0]+60||d>baking.limits[1]-60}))continue
 if(obj.tags.highway){
 for(let j=1;j<pts.length;j++){
 const [u,v]=pts[j-1],[a,b]=pts[j],length=Math.hypot(a-u,b-v)
 if(length<60||length>620)continue
 const y=terrain(u,v)+1.6,end=terrain(a,b)+1.6
 const width=['motorway','trunk','primary'].includes(obj.tags.highway)?17:9
 const wx=(b-v)*width/length,wz=(u-a)*width/length
 m.quad([u+wx,y,v+wz],[a+wx,end,b+wz],[a-wx,end,b-wz],[u-wx,y,v-wz],[.265,.265,.257],1,[0,1,0])
 streets.push({x:u,z:v,y:y+.6,dx:(a-u)/length,dz:(b-v)/length,id:streets.length,length})
 }
 continue
 }
 if(pts.length<4)continue
 const [u,v]=pts[0]
 if(Math.hypot(x-u,z-v)>3100||route.runways.some(r=>window.SkylineGeo.contains(r,u,v,115)))continue
 const h=parseFloat(obj.tags.height)*3.28||parseFloat(obj.tags['building:levels'])*11||24
 extrude(pts,terrain(u,v),Math.min(h,600),Math.min(h-1,(obj.tags.base||0)*3.28))
 count++
 }
 }
 bakeShade(route);shadowPaths=[]
 upload('city',m)
 }
 function drive(s){
 let tick=Math.floor(s.time*12)
 if(tick!==trafficFrame){
 trafficFrame=tick
 let cars=new Mesh(),colors=[[.78,.12,.08],[.9,.89,.84],[.11,.19,.28],[.82,.59,.17],[.36,.44,.49]]
 for(let {x,z,y,dx,dz,id,length=350} of streets){
 if(Math.hypot(x-s.x,z-s.z)>5000)continue
 if(view&&!visibleTile({bounds:{center:[x+dx*length*.5,y,z+dz*length*.5],radius:length*.5+22}},view,view))continue
 let sign=id%2?1:-1,dist=((tick/12*(31+id%13)+id*197)%length)
 if(sign<0)dist=length-dist
 let px=x+dx*dist+dz*sign*7,pz=z+dz*dist-dx*sign*7
 const point=(u,h,v)=>[px+sign*(u*dz+v*dx),y+h,pz+sign*(v*dz-u*dx)]
 if(!s.sharp&&Math.hypot(px-s.x,pz-s.z,s.alt-y)>1600){
 cars.quad(point(-3,4,7),point(3,4,7),point(3,4,-7),point(-3,4,-7),colors[id%5],2,[0,1,0])
 continue
 }
 function shell(half,front,back,bottom,top,col){
 const row=(w,h,a,b)=>[point(-w,h,a),point(w,h,a),point(w,h,b),point(-w,h,b)]
 const lower=row(half,bottom,front,back),upper=row(half*.91,top,front-1,back+1)
 for(let i=0;i<4;i++){const j=(i+1)%4;cars.quad(lower[i],lower[j],upper[j],upper[i],col,2)}
 cars.quad(...upper,col,2,[0,1,0])
 }
 shell(3.1,7.8,-7.8,.25,3.1,colors[id%5])
 shell(2.9,4.1,-5.6,3.1,5.1,[.12,.19,.22])
 for(const side of [-2,2])for(const end of [-1,1]){
 const z=end*7.6
 cars.quad(point(side-.62,1.4,z),point(side+.62,1.4,z),point(side+.62,2.25,z),point(side-.62,2.25,z),end>0?[1,.95,.8]:[.95,.08,.02],9)
 }
 }
 upload('cars',cars)
 }
 draw('cars')
 }
 const cabins={
 trainer:['SF-172',0,1,1,171,0,[.29,.29,.26]],
 twin:['SF-42',1,2,2,198,61,[.22,.27,.31]],
 jet:['SF-200',2,3,2,210,79,[.24,.29,.34]],
 b737:['737-800',3,4,2,222,84,[.28,.32,.37]],
 b747:['747-400',4,5,4,238,94,[.37,.29,.23]],
 a320:['A320',5,4,2,224,91,[.24,.34,.42]],
 cj4:['CJ4',6,3,2,187,50,[.26,.24,.21]],
 g650:['G650',7,4,2,212,72,[.14,.18,.21]],
 f16:['F-16',8,2,1,125,0,[.17,.21,.2]],
 f18:['F/A-18',9,3,2,142,0,[.19,.22,.26]],
 c130:['C-130',10,3,4,235,96,[.28,.31,.25]]
 }
 let cabinKey='',panelTime=-1,screen=null,atlas=null
 function controls(s,type){
 const [,id,count,eng,w]=cabins[type],fighter=id===8||id===9,offset=fighter?-82:Math.min(w-52,100)
 const list=[],span=Math.min(w-7,163),front=['battery','avionicsPower','fuelPump','engine','brake','gear','lights','ap','nav','spoiler']
 front.forEach((key,i)=>list.push([key,(i-4.5)*span/5,-57,191,span/5-1,14]))
 for(let side of [-1,1]){
 let keys=side===1?['more','less','extend','retract','up','down']:['pitot','antiIce','beacon','lights','higher','lower']
 keys.forEach((key,i)=>list.push([key,side*(w-21),-70,140-i*36,31,15]))
 }
 if(!fighter&&id!==0)['battery','avionicsPower','fuelPump','pitot','antiIce','beacon','lights','engine','ap','nav','gear','spoiler'].forEach((key,i)=>list.push([key,24+35*(i%3),99,150-37*Math.floor(i/3),32,16]))
 for(let i=0;i<eng;i++)list.push(['lever',offset-12+i*44/eng,-101,80+s.throttle*46,15,17])
 return list
 }
 function deck(type){
 const [name,id,count,eng,w,post,metal]=cabins[type],m=new Mesh(),dark=[.045,.057,.071],rim=[.12,.15,.18],light=[.57,.61,.63],fighter=id===8||id===9
 const box=(x,y,z,a,b,c,col=metal,mat=7)=>m.box(x,y,z,a,b,c,col,mat)
 const dot=(x,y,z,r,col,mat=7)=>m.ellipsoid(x,y,z,r,r,r*.7,col,mat,9,5)
 box(-w-80,-225,-157,w*2+160,8,430,dark)
 box(-w-36,-219,-150,2*w+72,349,9,rim)
 box(-w,-190,207,w*2,140,56)
 box(-w-4,-52,191,w*2+8,10,69,dark)
 box(-w,-64,198,w*2,11,13,rim)
 box(-w,-189,190,2*w,28,24,dark)
 let area=Math.min(w-12,181),base=id===0?-134:-area
 let span=id===0?268:2*area/count
 for(let i=0;i<count;i++){
 let x=base+i*span+3,width=span-6,top=-68,bottom=id===8?-138:-155
 box(x-2,bottom-3,198,width+4,top-bottom+6,10,dark)
 for(let side of [x+2,x+width-2])for(let y of [top-2,bottom+2])dot(side,y,197,1.15,light)
 let uv=(X,Y,u,v)=>[X,Y,197.5,0,0,-1,(i+u)/count,v,0,8]
 let A=uv(x,top,0,0),B=uv(x+width,top,1,0),C=uv(x+width,bottom,1,1),D=uv(x,bottom,0,1)
 m.v.push(...A,...B,...C,...A,...C,...D)
 
 }
 for(let side of [-1,1]){
 let X=side*w
 box(X-5,-221,-151,10,180,400)
 box(X-6,-48,-134,12,8,350,dark)
 box(X-6,-50,-74,12,181,12)
 box(X-5,-50,108,10,181,12)
 box(X-6,112,-150,12,14,390)
 let foot=side*(fighter?w*.81:w*.89),head=foot*.83
 m.quad([foot-6,-45,238],[foot+6,-45,238],[head+7,122,180],[head-7,122,180],metal,7,[0,0,-1])
 box(X-side*22-14,-211,-115,28,138,284,rim)
 
 }
 if(post)box(post-4,-46,226,8,175,12)
 if(id===10)box(-93,-46,225,8,175,12)
 box(-w-6,118,-152,w*2+12,16,400,rim)
 box(-w,104,189,2*w,14,57,metal)
 if(!fighter&&id!==0){
 box(4,101,3,110,16,178,dark)
 
 }
 if(fighter){
 for(let side of [-1,1])box(side*38-2,-48,173,4,81,6,rim)
 box(-40,31,173,80,3,5,rim)
 for(let i=-2;i<3;i++)box(-11,i*8,172,22,.42,1,[.35,1,.46],9)
 }
 for(let side of [-1,1]){
 box(side*w*.64-32,-173,-115,64,163,24,dark)
 box(side*w*.64-25,-13,-112,50,40,19,rim)
 box(side*w*.64-30,-173,-94,60,13,71,rim)
 }
 box(-48,-208,-140,96,272,5,dark)
 box(-46,-205,-134,92,266,4,metal)
 box(31,-64,-129,9,3,5,light)
 upload('cabin',m)
 }
 function movingControls(s,type){
 const [name,id,count,eng,w,post,metal]=cabins[type],fighter=id===8||id===9,m=new Mesh(),dark=[.045,.057,.071],rim=[.12,.15,.18],light=[.57,.61,.63]
 const box=(x,y,z,a,b,c,col=metal)=>m.box(x,y,z,a,b,c,col,7)
 const dot=(x,y,z,r,col)=>m.ellipsoid(x,y,z,r,r,r*.7,col,7,9,5)
 const stick=fighter||id===5
 if(stick){
 let x=id===5?-w+32:68
 box(x-5,-167,82,10,102,10,dark)
 dot(x,-65,87,9,rim);dot(x,-62,80,3,[.9,.13,.08])
 }else{
 box(-5,-174,82,10,103,12,rim);box(-30,-81,80,60,8,9,dark)
 for(let x of [-30,24])box(x,-80,79,7,25,10,dark)
 box(-11,-82,75,22,15,9,metal)
 }
 for(let i=0;i<m.v.length;i+=10){
 let x=m.v[i],y=m.v[i+1]+76,angle=-s.roll*.011
 if(stick)m.v[i]+=s.roll*.24
 else{m.v[i]=cos(angle)*x-sin(angle)*y;m.v[i+1]=sin(angle)*x+cos(angle)*y-76}
 m.v[i+2]-=s.pitch*.68
 }
 let offset=fighter?-82:Math.min(w-52,100)
 box(offset-23,-221,6,60,99,154,rim)
 for(let i=0;i<eng;i++){
 let x=offset-15+i*(44/eng)
 box(x,-122,70,6,1,64,dark)
 box(x,-122,78+s.throttle*46,4,21,5,light)
 box(x-2,-104,74+s.throttle*46,10,7,13,id===0?[.79,.12,.08]:dark)
 }
 for(let [key,x,y,z,w,h] of controls(s,type))if(key!=='lever')box(x-w*.5,y-h*.5,z,w,h,3,s[key]===true?[.14,.54,.38]:dark)
 upload('levers',m)
 }
 function displays(s,type,route){
 const [name,id,count,eng]=cabins[type]
 if(!screen){
 screen=document.createElement('canvas');screen.width=1536;screen.height=384
 atlas=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,atlas)
 for(let p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 }
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,atlas);gl.uniform1i(u(world,'panel'),1)
 let tick=[Math.floor(s.time*8),s.engine,s.battery,s.avionicsPower,s.gear,s.brake,s.flaps,s.throttle,s.ap,s.nav,s.spoiler].join(':')
 if(panelTime!==tick||cabinKey!==type){
 panelTime=tick
 let g=screen.getContext('2d'),W=1536/count,H=384,green=id===8||id===9?'#70ff94':id===4?'#ffbe77':'#7be9ff'
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const label=(t,x,y,size=23,c='#fff')=>{g.textAlign='center';g.fillStyle=c;g.font='bold '+size+'px monospace';g.fillText(t,x,y)}
 const round=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill()}
 function dial(x,y,r,n,value,ratio){
 round(x,y,r,'#71818b');round(x,y,r-4,'#080e16')
 g.save();g.translate(x,y)
 for(let k=0;k<36;k++){rect(-1.5,-r+8,3,k%3?6:13,'#d1d7d8');g.rotate(Math.PI/18)}
 g.rotate((ratio*1.6-.8)*Math.PI);rect(-2,-r+16,4,r-12,'#ffbe68');g.restore()
 label(n,x,y-r*.32,r*.22,green);label(value,x,y+r*.43,r*.26)
 }
 rect(0,0,1536,H,'#060d13')
 if(s.battery&&(id===0||s.avionicsPower))for(let k=0;k<count;k++){
 g.save();g.translate(k*W,0);g.beginPath();g.rect(0,0,W,H);g.clip()
 const x=W/2,spd=Math.round(s.spd),alt=Math.round(s.alt),hdg=String(Math.round(s.hdg)%360).padStart(3,'0')
 const role=['D','PN','PNE','PNES','PNESD','PENS','NPE','PNSE','PN','NPE','DPE'][id][k]
 if(role==='D'){
 const gauges=[['KTS',spd,spd/185],['ALT',alt,alt%1000/1000],['HDG',hdg,s.hdg/360],['V/S',Math.round(s.vs),.5+s.vs/4500],['RPM',s.engine?Math.round(650+s.throttle*2100):0,s.throttle],['FUEL',Math.round(s.fuel),s.fuel/100]]
 gauges.forEach(([n,v,r],i)=>dial(id===0?(i%3)*319+165:(i%3+.5)*W/3,112+175*Math.floor(i/3),Math.min(84,W/6-3),n,v,r))
 if(id===0){rect(990,26,514,336,'#232f38');label('COM  118.700',1240,110,49,'#ffaf56');label('NAV  '+route.b[0],1240,205,52,green);label(name,1240,302,45)}
 }else if(role==='P'){
 g.save();g.translate(x,191);g.rotate(-s.roll*R);g.translate(0,s.pitch*4);rect(-W,-500,2*W,500,'#296ba9');rect(-W,0,2*W,500,'#90603e')
 for(let j=-5;j<=5;j++)rect(j?-35:-W,j*32,j?70:2*W,3,'#efffff')
 g.restore();rect(x-53,191,106,5,'#ffe360')
 rect(0,0,W,43,'#081423');rect(0,325,W,59,'#081423')
 label(name+'   '+hdg+'°',x,30,25,green)
 rect(0,162,89,48,'#0b161f');rect(W-112,162,112,48,'#0b161f')
 label(spd,45,196,32);label(alt,W-56,196,29)
 const guide=route.guidance?.()
 if(guide?.active&&!s.ground&&Math.abs(guide.loc)<25){
 const span=Math.min(90,W*.255)
 for(let i=-2;i<=2;i++){
 round(x+i*span/2,295,3,'#fff')
 round(x+span+5,191+i*42,3,'#fff')
 }
 const diamond=(xx,yy)=>{
 g.save();g.translate(xx,yy);g.rotate(Math.PI/4);rect(-6,-6,12,12,'#ff8df1');g.restore()
 }
 diamond(x+clamp(guide.loc/2.5,-1,1)*span,295)
 diamond(x+span+5,191+84*clamp(guide.gs,-1,1))
 }
 label('V/S '+Math.round(s.vs)+'   '+(s.ap?'AP':'MAN'),x,364,25,'#83ffae')
 }else if(role==='N'){
 const threshold=route.arrivalLayout?.selected;let dx=(threshold?.tx??route.x)-s.x,dz=(threshold?.tz??route.z)-s.z,ang=Math.atan2(dx,dz)-s.hdg*R
 for(let r of [50,103,154]){g.strokeStyle='#547785';g.lineWidth=2;g.beginPath();g.arc(x,195,r,0,Math.PI*2);g.stroke()}
 g.save();g.translate(x,195);g.rotate(ang);rect(-2,-138,4,138,'#e677ef');round(0,-139,7,'#fff');g.restore()
 rect(x-19,194,38,4,'#fff');rect(x-2,176,4,38,'#fff')
 label(route.b[0]+'  '+(Math.hypot(dx,dz)/6076).toFixed(1)+' NM',x,31,26,green);label(hdg+'°  GPS',x,369,22)
 }else if(role==='E'){
 label(name+'   ENG',x,39,27,green)
 for(let n=0;n<eng;n++)dial(x+(eng===1?0:(n%2-.5)*Math.min(170,W*.48)),eng>2?126+141*Math.floor(n/2):185,Math.min(68,W*.22),'N1',s.engine?Math.round(18+82*s.throttle):0,s.engine?s.throttle:0)
 label('FUEL '+Math.round(s.fuel)+'%',x,364,25,green)
 }else{
 label('SYSTEMS',x,40,27,green)
 ;['BAT','PUMP','GEAR','LIGHTS','BRAKE'].forEach((n,i)=>label(n+'  '+([s.battery,s.fuelPump,s.gear,s.lights,s.brake][i]?'ON':'OFF'),x,104+i*53,25,'#88fca5'))
 }
 g.restore()
 }
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,screen)
 }
 gl.activeTexture(gl.TEXTURE0)
 }
 let pausedFrame='',pausedAt=-Infinity
 let standKey=''
 function stand(type){
 const [L,S,r,kind]=fleet[type],fighter=kind==='fighter',small=type==='trainer'||type==='twin',cargo=kind==='cargo',biz=kind==='private'
 const axis=r*(fighter?2.01:cargo?1.53:small?1.99:biz?2.1:type==='b747'?2.05:2.04)
 const z=L*(fighter?.264:small?.196:cargo?.305:biz?.245:.329)
 const door=fighter?axis+r*.69:Math.max(1,axis-r*(small?.56:biz?.74:.36))
 const x=-r*(fighter?.87:small?.97:cargo?.97:1.036),width=fighter?1.9:small?2.2:3.05
 const steps=Math.ceil(door/.62),run=steps*(fighter?.37:.86),landing=x-(small||fighter?.8:2.3)
 return {L,S,r,x,z,width,door,landing,run,steps,small,fighter,cargo}
 }
 function rampView(type,t,aspect){
 const {z,x,door,run,landing,small}=stand(type)
 const center=[landing-run*.57-2,door*.52+2.65,z]
 const d=Math.max(16,door*1.58+10,(run+18)*.93/Math.min(1,aspect))
 const a=.65+.14*Math.sin(.19*t),b=small?.12:.18
 const forward=[sin(a)*cos(b),-sin(b),-cos(a)*cos(b)]
 return {forward,right:[-cos(a),0,-sin(a)],up:[sin(a)*sin(b),cos(b),-cos(a)*sin(b)],eye:center.map((n,i)=>n-forward[i]*d)}
 }
 function drawRamp(type,q){
 const {r,x,z,width,door,steps,landing,run,small,fighter,cargo}=stand(type)
 const foot=landing-run,rise=door/steps,tread=run/steps
 const coal=[.055,.075,.099],gold=[.96,.68,.13],steel=[.49,.55,.6],white=[.94,.94,.9],olive=[.235,.29,.19]
 let mesh=new Mesh()
 function rod(a,b,r,col){
 const n=Math.max(.001,Math.hypot(...b.map((v,i)=>v-a[i]))),axis=b.map((v,i)=>(v-a[i])/n)
 const ref=Math.abs(axis[1])>.94?[1,0,0]:[0,1,0]
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const u=cross(axis,ref),v=cross(axis,u),k=r/Math.hypot(...u)
 const at=(p,t)=>p.map((h,i)=>h+k*(u[i]*cos(t)+v[i]*sin(t)))
 for(let j=0;j<7;j++){let a0=j*2*Math.PI/7,a1=(j+1)*2*Math.PI/7;mesh.quad(at(a,a0),at(a,a1),at(b,a1),at(b,a0),col,11)}
 }
 const oval=(a,b,c,w,h,d,col)=>mesh.ellipsoid(a,b,c,w,h,d,col,11,9,6)
 if(standKey!==type){
 standKey=type
 mesh.quad([-650,0,-650],[-650,0,650],[650,0,650],[650,0,-650],[.5,.51,.51],1,[0,1,0])
 for(let i=-12;i<=12;i++){
 mesh.box(i*22,0,-290,.06,.013,580,[.23,.24,.25],2)
 mesh.box(-290,0,i*22,580,.014,.06,[.23,.24,.25],2)
 }
 for(let k of [-1,1])mesh.box(-100,0,z+k*4,100,.024,.28,gold,2)
 mesh.box(158,0,-270,45,41,530,[.5,.61,.68],3)
 mesh.box(156,41,-270,48,2,530,white,2)
 for(let i=-250;i<260;i+=36)mesh.box(155,0,i,3,41,2,steel,2)
 if(!fighter){
 const h=small?3.5:Math.min(6.5,r*1.49)
 mesh.box(x-.1,door,z-width/2,.15,h,width,coal,11)
 mesh.box(x-.15,door,z-width/2-.08,.12,h,.11,white,11)
 mesh.box(x-.15,door,z+width/2,.12,h,.11,white,11)
 mesh.box(x-.16,door+h,z-width/2,.16,.12,width,white,11)
 }
 mesh.box(landing,door-.17,z-width/2,x-landing+.6,.17,width,steel,11)
 for(let j=0;j<steps;j++){
 const a=foot+tread*j,y=rise*(j+1)
 mesh.box(a,y-.15,z-width/2,tread,.15,width,steel,11)
 mesh.box(a-.01,y-.14,z-width/2,.065,.14,width,gold,11)
 }
 for(const side of [-1,1]){
 const p=z+side*width*.5
 rod([foot,0,p],[landing,door,p],.097,steel)
 if(!small&&!fighter){
 rod([foot,rise+3,p],[landing,door+3,p],.064,white)
 rod([landing,door+3,p],[x,door+3,p],.064,white)
 for(let i=0;i<=steps;i+=3)rod([foot+tread*i,rise*i,p],[foot+tread*i,rise*i+3.53,p],.055,steel)
 rod([landing,0,p],[landing,door+3,p],.086,steel)
 rod([landing,1,p],[foot+1,1,p],.11,steel)
 for(let a of [landing,foot+1])oval(a,.43,p,.43,.43,.22,coal)
 }else if(fighter)rod([foot,.9,p],[landing,door+1.2,p],.045,gold)
 }
 upload('stand',mesh)
 }
 vec(world,'origin',[0,0,0]);vec(world,'modelX',[1,0,0]);vec(world,'modelY',[0,1,0]);vec(world,'modelZ',[0,0,1])
 draw('stand')
 mesh=new Mesh()
 const skins=[[.79,.54,.37],[.45,.26,.18],[.89,.68,.52],[.66,.4,.26]]
 const jackets=[[.19,.45,.56],[.82,.37,.19],[.24,.33,.5],[.68,.6,.42],[.45,.21,.29],[.14,.41,.32]]
 const path=13+run+x-landing+1.5
 for(let i=0;i<q.count;i++){
 const time=q.t-i*q.gap
 if(time<0||time>q.walk)continue
 const pilot=q.out?i===q.count-1:i===0,id=pilot?0:i+Number(q.out)
 const dir=q.out?-1:1,dist=(q.out?1-time/q.walk:time/q.walk)*path
 const px=foot-13+dist,py=clamp((px-foot)/run,0,1)*door,pz=z
 const climb=px>foot&&px<landing,phase=dist*(climb?Math.PI/tread:1.3)
 const size=pilot?1.01:.91+.03*(id%5),swing=sin(phase),bob=.053*Math.cos(phase*2)
 const uniform=fighter||cargo
 const shirt=pilot?(uniform?olive:white):jackets[id%6],pants=pilot?(uniform?olive:coal):[.11,.15+.038*(id%3),.23],skin=skins[id%4]
 const fold=type==='trainer'?clamp((px-foot+3.5)/3.2,0,1):fighter?clamp((px-landing+.2)/1.6,0,1):0
 const p=(a,b,c)=>{
 const bend=fold*Math.max(0,b-2.9)
 return [px+dir*a*size+bend*.46,py+(b-fold*Math.min(b/3,1)*.82-bend*.48)*size,pz+c*size]
 }
 const ball=(a,b,c,w,h,d,col)=>oval(...p(a,b+bob,c),w*size,h*size,d*size,col)
 if(py<.08){
 mesh.ellipsoid(px,.039,pz,.81,.012,.51,[.22,.23,.24],2,10,3)
 mesh.quad([px-.24,.045,pz-.38],[px+3.71,.045,pz-2.93],[px+4.2,.045,pz-2.16],[px+.24,.045,pz+.38],[.29,.29,.3],2,[0,1,0])
 }
 ball(0,3.75,0,.49,.97,.72,shirt)
 ball(0,3,0,.45,.39,.59,pants)
 ball(.035,4.97,0,.415,.535,.382,skin)
 ball(.405,4.93,0,.09,.105,.09,skin)
 ball(-.065,5.22,0,.43,.32,.42,pilot?(uniform?olive:coal):[.14+.07*(id%4),.09,.063])
 if(pilot){
 ball(.25,5.22,0,.48,.065,.442,coal)
 if(uniform)ball(.29,5.08,0,.21,.23,.42,pane)
 else rod(p(.465,4.39+bob,0),p(.51,3.5+bob,0),.062,coal)
 }
 for(let side of [-1,1]){
 const swingX=swing*side,leg=climb?.33:.92,raise=Math.max(0,side*cos(phase)*dir)*(climb?.54:.34)
 const ankle=p(leg*swingX,.22+raise+(climb?leg*swingX*dir*rise/tread:0),side*.305)
 const knee=p(.49*leg*swingX+.14+raise*.76+dir*fold*.58,1.57+raise*.51,side*.31)
 rod(p(0,3.04+bob,side*.295),knee,.276,pants);rod(knee,ankle,.21,pants)
 oval(...knee,.234,.245,.239,pants)
 oval(ankle[0]+dir*.14,ankle[1],ankle[2],.422,.189,.215,coal)
 const elbow=p(-.3*swingX-.09,3.49+bob,side*.765),hand=p(-.57*swingX+.18,2.81+bob,side*.774)
 rod(p(0,4.27+bob,side*.565),elbow,.219,shirt)
 rod(elbow,hand,.156,uniform?shirt:skin);oval(...hand,.156,.209,.154,skin)
 if(pilot&&!uniform)ball(0,4.412,side*.51,.205,.057,.204,coal)
 if(!pilot&&side===1&&id%2)mesh.box(hand[0]-.52,hand[1]-1.03,hand[2]-.19,1.04,.89,.38,coal,11)
 }
 }
 upload('people',mesh);draw('people')
 buildPlane({hdg:0,pitch:0,roll:0,gear:true,flaps:0,ground:true,alt:3.5,x:0,z:0,engine:false},type)
 }
 let lastInset=-Infinity,insetKey=''
 function drawInset(s,route,terrain,stamp){
 const map=typeof document==='undefined'?null:document.getElementById('routeBackup')
 if(!map||map.hidden||!map.clientWidth||!map.clientHeight)return
 const cpu=scene&&pack.atlas?.far&&fastActive
 const large=map.clientWidth>480,scale=large?Math.min(1.4,1200/map.clientWidth):1.15
 const factor=cpu?scale:Math.min(scale,canvas.width/map.clientWidth,canvas.height/map.clientHeight)
 const w=Math.round(map.clientWidth*factor),h=Math.round(map.clientHeight*factor)
 const key=[scene?'chart':route.a[0]+route.b[0],w,h].join(':')
 if(key===insetKey&&stamp-lastInset<(large?155:smoothed>28?550:285))return
 insetKey=key;lastInset=stamp
 if(map.width!==w)map.width=w
 if(map.height!==h)map.height=h

 const a=route.bearing*R,k=large?.65:.52,t=Math.sqrt(1-k*k)
 const height=clamp(1950+Math.max(0,s.alt-(route.short?.base||0))*.52,1950,4200)
 const forward=[sin(a)*k,-t,cos(a)*k],up=[sin(a)*t,k,cos(a)*t],right=[cos(a),0,-sin(a)]
 const eye=[s.x-height*forward[0]/t,(route.short?.base??terrain(s.x,s.z))+height,s.z-height*forward[2]/t]
 const uniforms={forward,right,up,eye,fog:[.69,.8,.89],shadowPos:[0,0,.001],shadowAxis:[0,1,.001]}
 const scalars={aspect:w/h,focal:1.66,visibility:94000,night:0,storm:0,dusk:0}
 const g=map.getContext('2d')
 if(cpu){
 fastView(s,route,null,{...uniforms,...scalars,ground:route.short.base},map)
 }else{
 gl.viewport(0,0,w,h);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
 gl.clearColor(.18,.28,.37,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 drawImagery(s,route,terrain,uniforms,scalars)
 gl.useProgram(world)
 for(const [name,v] of Object.entries({...uniforms,sun:[.7,.58,.41]}))vec(world,name,v)
 for(const [name,v] of Object.entries({...scalars,sceneryFade:1,ambient:.62,lightsOn:0}))f(world,name,v)
 drawNeighborhood('airport')
 drawNeighborhood('city')
 g.drawImage(canvas,0,canvas.height-h,w,h,0,0,w,h)
 gl.viewport(0,0,canvas.width,canvas.height)
 }
 const q=route.short,side=q?(s.x-q.ox)*q.uz-(s.z-q.oz)*q.ux:s.x*cos(a)-s.z*sin(a)
 g.save();g.strokeStyle='#64fcfa';g.lineWidth=2
 g.beginPath()
 for(const y of [0,h]){
 const distance=height/t/(1-(1-2*y/h)*k/(t*scalars.focal))
 g.lineTo(w*.5-side*h*scalars.focal/(2*distance),y)
 }
 g.stroke()
 g.translate(w/2,h/2);g.rotate(s.hdg*R-a)
 g.fillStyle='#fff';g.strokeStyle='#102537';g.lineWidth=2
 g.beginPath();g.moveTo(0,-14);g.lineTo(9,10);g.lineTo(0,6);g.lineTo(-9,10);g.closePath();g.fill();g.stroke();g.restore()
 g.font='bold 15px system-ui';g.fillStyle='#061523dc'
 const text=(scene?.name||route.a[0]+' → '+route.b[0])+'   ·   '+Math.round(s.hdg)+'°'
 g.fillRect(5,h-51,g.measureText(text).width+14,23)
 g.fillStyle='#fff';g.fillText(text,12,h-34)
 }
 function render(s,route,camera,type,terrain){
 const stamp=performance.now()
 view=null;scene=null
 const local=locationAt(route,s)
 const zone=[local.stop?.name,local.arrival].join(':')
 const geo=window.SkylineGeo
 const changed=route.reliefKey!==zone
 route.reliefKey=zone;route.relief=local
 if(pack?.route===route){
 if(pack.status==='ready'&&!s.ramp)useZone(route,local,s)
 else if(!s.ramp)return
 }else{
 geo.updateElevation(local.lat,local.lon)
 let ver=geo.elevationRevision()
 if(changed||(ver!==null&&ver!==demVersion)){
 if(ver!==null)demVersion=ver
 for(let e of tileCache.values()){
 if(e.stop?.name!==local.stop?.name||e.arrival!==local.arrival)continue
 if(e.buffer){gl.deleteBuffer(e.buffer);e.buffer=null}
 }
 }
 preparePhotos(route,s)
 }
 if(s.paused){
 let key=[typeof document==='undefined'?0:document.getElementById('routeBackup')?.clientWidth,sheet?.key,JSON.stringify(s),camera,type,canvas.clientWidth,canvas.clientHeight,cityVersion,structureRevision,activeLoads,tileQueue.length,demVersion,...Array.from(tileCache.values(),e=>e.status)].join('|')
 if(key===pausedFrame&&(scene||route===cityRoute))return
 if(route===cityRoute&&stamp-pausedAt<180)return
 pausedFrame=key;pausedAt=stamp;lastDraw=0
 }else{pausedFrame='';pausedAt=-Infinity}
 const blockedFrame=lastDraw&&stamp-lastDraw>240&&smoothed>35
 if(!s.paused&&lastDraw&&stamp>lastDraw){smoothed=.85*smoothed+.15*Math.min(250,stamp-lastDraw)
 if(tablet){
 headroom=smoothed<20?headroom+1:0
 if(stamp>=resizeAt&&(smoothed>24.5||headroom>90)){
 const cap=Math.min(1.6,Math.max(1,1700/canvas.clientWidth))
 resolution=clamp(resolution+(smoothed>24.5?-.125:.0625),1/cap,1)
 resizeAt=stamp+950;headroom=0
 }
 }else{
 // Resizing reallocates the drawing buffer; don't let a slow frame cause a resize storm.
 headroom=smoothed<21?headroom+1:0
 if(!s.sharp&&stamp>=resizeAt){
 const cap=Math.min(window.devicePixelRatio||1,1.6,Math.max(1,1700/canvas.clientWidth))
 const next=smoothed>29?Math.max(1/cap,resolution-.125):headroom>=90?Math.min(1,resolution+.0625):resolution
 if(next!==resolution){resolution=next;resizeAt=stamp+650;headroom=0}
 }
 }}
 lastDraw=s.paused?0:stamp
 if(scene&&pack.atlas?.far&&!s.sharp&&!s.paused&&camera===1){
 pack.lag=smoothed>(tablet?27:38)?(pack.lag||0)+1:0
 const warmup=pack.warmFrames>0&&pack.warmFrames<=12&&!pack.warmed
 if(warmup&&pack.warmFrames===12)pack.warmed=true
 if(pack.lag>=(tablet?5:3)||blockedFrame||warmup&&pack.lag>=3&&smoothed>62)pack.cpu=true
 }
 const fast=scene&&(slowGPU||pack.cpu)&&pack.atlas?.far&&!s.sharp&&camera===1&&['clear','crosswind'].includes(s.weather)
 if(fast&&!fastActive){fastScale=tablet&&smoothed>28?.8:1;fastChange=stamp+(tablet?120:330);fastSpare=fastOver=0}
 if(scene&&tablet&&s.ground&&s.time===0&&pack.warmFrames<=5&&(fast||smoothed>22))pack.calibrate=true
 fastActive=!!fast
 if(fast&&!s.paused){
 fastOver=smoothed>(tablet?24.5:26.5)?fastOver+1:0
 fastSpare=smoothed<20?fastSpare+1:0
 const floor=tablet&&smoothed>28?.68:.8
 if(stamp>=fastChange&&fastOver>=(tablet?3:4)&&fastScale>floor){
 fastScale=Math.max(floor,fastScale-(tablet&&smoothed>34?.16:.1))
 fastChange=stamp+(tablet?250:650);fastOver=0
 }else if(stamp>=fastChange&&fastSpare>(fastScale<.8?24:85)&&fastScale<1){
 fastScale=Math.min(1,fastScale+.1)
 fastChange=stamp+(tablet?950:2000);fastSpare=0
 }
 }
 const w=canvas.clientWidth,h=canvas.clientHeight,d=fast?fastScale:s.sharp?Math.min(Math.max(window.devicePixelRatio||1,1.2),2,Math.max(1,2560/w)):Math.min(window.devicePixelRatio||1,1.6,Math.max(1,1700/w))*resolution;if(w<3||h<3)return;if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}gl.viewport(0,0,canvas.width,canvas.height);

 if(surface&&!fast){surface.hidden=true;surface.style.display='none'}
 if(fast){
 if(!pack.credit){
 pack.credit=[...new Set(pack.queue.filter(t=>t.e.texture).map(t=>t.e.id))].join(' · ')
 const el=document.getElementById('imageryCredit')
 if(el)el.textContent=pack.credit+' · OurAirports · Mapzen elevation'
 }

 }
 if(scene||!s.ramp&&!route.short&&geo)drawInset(s,route,terrain,stamp)
 let a=s.hdg*R,b=s.pitch*R,c=s.roll*R,external=camera===1,eye=[s.x,s.alt+5,s.z];
 if(external&&!s.wing){let len=fleet[type]?.[0]||(type==='jet'?103:type==='twin'?72:28),dist=s.wide?Math.max(1450,len*8):Math.max(len,fleet[type][1])*(s.scenic?2.65:(s.chaseZoom||1.47));a+=s.orbit||0;b=-(s.tilt||.24);eye=[s.x-sin(a)*dist*cos(b),s.alt+fleet[type][2]*2.15-5-dist*sin(b),s.z-cos(a)*dist*cos(b)];c*=.16}
 let forward=[sin(a)*cos(b),sin(b),cos(a)*cos(b)],right0=[cos(a),0,-sin(a)],up0=[-sin(a)*sin(b),cos(b),-cos(a)*sin(b)];
 let right=right0.map((v,i)=>v*cos(c)-up0[i]*sin(c)),up=up0.map((v,i)=>v*cos(c)+right0[i]*sin(c));
 let yaw=s.lookX||0,pitch=s.lookY??-.16,headF=[sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)],headR=[cos(yaw),0,-sin(yaw)],headU=[-sin(yaw)*sin(pitch),cos(pitch),-cos(yaw)*sin(pitch)]
 if(external&&s.wing){
 const [length,span,r,kind]=fleet[type]
 const high=type==='trainer'?.99:type==='c130'?.76:type==='twin'?-.43:kind==='fighter'?.05:-.5
 const gearHeight=(type==='trainer'||type==='twin'?1.99:type==='c130'?1.53:kind==='fighter'?2.01:kind==='private'?2.1:type==='b747'?2.05:2.04)*r
 const root=type==='trainer'?.115:type==='twin'?.1:kind==='fighter'?0:-.075
 const back=type==='trainer'||type==='c130'||kind==='fighter'
 const lateral=s.wing*1.12*r,height=gearHeight-5+(s.ground?1.5:0)+(high+1.04)*r
 const seat=(root+(back?-.265:.24))*length
 eye=eye.map((_,i)=>[s.x,s.alt,s.z][i]+right[i]*lateral+up[i]*height+forward[i]*seat)
 const aim=s.wing*(Math.PI/2+(back?-.37:.43))+(s.wingYaw||0)
 const tilt=clamp(-.24-(s.wingTilt||0),-1.1,.58)
 const front=forward,side=right,vertical=up
 const axis=front.map((v,i)=>v*cos(aim)+side[i]*sin(aim))
 right=side.map((v,i)=>v*cos(aim)-front[i]*sin(aim))
 forward=axis.map((v,i)=>v*cos(tilt)+vertical[i]*sin(tilt))
 up=vertical.map((v,i)=>v*cos(tilt)-axis[i]*sin(tilt))
 }
 if(camera===0){
 const basis=[right,up,forward],rotate=v=>v.map((_,i)=>v[0]*basis[0][i]+v[1]*basis[1][i]+v[2]*basis[2][i])
 forward=rotate(headF);right=rotate(headR);up=rotate(headU)
 }
 let night=s.weather==='night'?1:0,storm=s.weather==='rain'?1:s.weather==='fog'?.78:s.weather==='crosswind'?.20:0,visibility=s.weather==='fog'?6500:s.weather==='rain'?22000:night?36000:23000+45000*clamp((s.alt-terrain(s.x,s.z))/3200,0,1),cloud=s.weather==='rain'?.95:s.weather==='fog'?.94:s.weather==='crosswind'?.68:.43;
 let horizon=night?[.13,.17,.25]:storm>.6?[.55,.61,.65]:[.846,.873,.89],zenith=night?[.012,.024,.064]:storm>.6?[.26,.34,.43]:[.055,.26,.52],sun=night?[.20,.55,.81]:[.74,.42,.525],focal=1.54,aspect=canvas.width/canvas.height;
 if(fast){
 fastView(s,route,type,{eye,right,up,forward,aspect,focal,ground:terrain(s.x,s.z)})
 return
 }
 const dusk=s.weather==='sunset'?1:0
 if(dusk){
 const az=route.bearing*R+.21
 sun=[sin(az)*.995,.10,cos(az)*.995]
 horizon=[1,.644,.388];zenith=[.097,.154,.32];cloud=.52
 }
 if(s.ramp){
 const view=rampView(type,s.ramp.t,aspect)
 eye=view.eye;forward=view.forward;right=view.right;up=view.up
 sun=[-.57,.73,.38];focal=1.77
 }
 gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.clearColor(...horizon,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const clipSky=eye[1]<4800&&!dusk&&up[1]>.1&&typeof gl.scissor==='function'
 if(clipSky){
 const horizonY=(-forward[1]*focal-Math.abs(right[1])*aspect)/up[1]
 const floor=clamp(Math.floor((horizonY+1)*canvas.height*.5)-2,0,canvas.height)
 gl.enable(gl.SCISSOR_TEST);gl.scissor(0,floor,canvas.width,canvas.height-floor)
 }
 gl.useProgram(sky);f(sky,"fastSky",tablet&&!s.sharp||smoothed>60?1:0);gl.uniform1i(u(sky,"cloudField"),2);for(let [n,v] of Object.entries({right,up,forward,sun,horizon,zenith,eye}))vec(sky,n,v);for(let [n,v] of Object.entries({time:s.time,aspect,focal,cloud,night,storm,dusk}))f(sky,n,v);gl.bindBuffer(gl.ARRAY_BUFFER,buffers.sky);let loc=gl.getAttribLocation(sky,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,8,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disableVertexAttribArray(loc);
 if(clipSky)gl.disable(gl.SCISSOR_TEST)
 let size=fleet[type]||({jet:[103,91],twin:[72,76],trainer:[28,36]})[type],height=s.alt-terrain(s.x,s.z),shadowPos=[s.x-height*sun[0]/Math.max(.24,sun[1]),s.z-height*sun[2]/Math.max(.24,sun[1]),external&&height<260?size[0]:.001],shadowAxis=[sin(s.hdg*R),cos(s.hdg*R),external&&height<260?size[1]:.001]
 gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.useProgram(world);for(let [n,v] of Object.entries({eye,right,up,forward,sun,shadowPos,shadowAxis,fog:horizon}))vec(world,n,v);for(let [n,v] of Object.entries({aspect,focal,visibility,ambient:night?.23:dusk?.41:storm>.5?.59:.54,night}))f(world,n,v);
 if(s.ramp){
 f(world,'sceneryFade',1);f(world,'lightsOn',0)
 vec(world,'shadowPos',[0,0,size[0]]);vec(world,'shadowAxis',[0,1,size[1]])
 if(pack?.route!==route)updateTiles(s,route,terrain)
 drawRamp(type,s.ramp)
 return
 }
 const {ends,fade,near}=route.sceneryAt?.(route,s.x,s.z)??{ends:route.short?[Number(route.short.arrival(s.x,s.z))]:[0,1],fade:1}
 f(world,'sceneryFade',1)
 if(!scene)buildAirports(route,terrain,s,ends);if(window.SkylineGeo){drawImagery(s,route,terrain,{eye,right,up,forward,shadowPos,shadowAxis,fog:horizon},{aspect,focal,visibility,night,storm,dusk});gl.useProgram(world);for(let [n,v] of Object.entries({eye,right,up,forward,sun,shadowPos,shadowAxis,fog:horizon}))vec(world,n,v);for(let [n,v] of Object.entries({aspect,focal,visibility,ambient:night?.23:dusk?.41:storm>.5?.59:.54,night,lightsOn:s.lights?1:0}))f(world,n,v)}f(world,'sceneryFade',scene?1:fade);if(scene||fade>0)drawNeighborhood('airport');
 if(route.runways?.length){
 if(!scene)cityBlocks(route,terrain,ends,near)
 if(near?.length&&!ends.length)f(world,'sceneryFade',1)
 cityPass=!!scene&&!s.sharp&&(tablet||smoothed>40)
 if(cityPass){
 gl.useProgram(urban)
 for(const [n,v] of Object.entries({eye,right,up,forward,sun,fog:horizon}))vec(urban,n,v)
 for(const [n,v] of Object.entries({aspect,focal,visibility,ambient:night?.23:dusk?.41:storm>.5?.59:.54,night}))f(urban,n,v)
 }
 drawNeighborhood('city')
 if(cityPass){gl.useProgram(world);cityPass=false}
 drive(s)
 }
 f(world,'sceneryFade',1)
 if(external)buildPlane(s,type)
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);f(world,'sceneryFade',scene?1:fade);if(scene||fade>0)drawNeighborhood('lights',gl.POINTS);f(world,'sceneryFade',1);gl.depthMask(true);gl.disable(gl.BLEND);
 if(camera===0){
 gl.clear(gl.DEPTH_BUFFER_BIT)
 if(cabinKey!==type)deck(type)
 displays(s,type,route)
 cabinKey=type
 for(let [n,v] of Object.entries({eye:[0,0,0],forward:headF,right:headR,up:headU,sun:[-.36,.81,-.45]}))vec(world,n,v)
 f(world,'lightsOn',0);f(world,'visibility',100000)
 draw('cabin');movingControls(s,type);draw('levers')
 }
 }
 function copyFrame(context){
 if(!gl.readPixels||!context.createImageData||gl.isContextLost?.())return false
 const width=gl.drawingBufferWidth,height=gl.drawingBufferHeight
 if(!width||!height)return false
 const pixels=new Uint8Array(width*height*4)
 gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
 const frame=context.createImageData(width,height),stride=width*4
 for(let y=0;y<height;y++)frame.data.set(pixels.subarray(y*stride,(y+1)*stride),(height-y-1)*stride)
 if(!pixels.some((v,i)=>i%4!==3&&v>8))return false
 context.putImageData(frame,0,0)
 return true
 }
 return {frameSource:()=>surface&&!surface.hidden?surface:canvas,render,copyFrame,controls,rampReady:true,prefetch,cancelPrefetch,preflight,clearPack,retryPack}
}
window.SkylineWorld={create,locationAt,ground,buildings,coverage(route,s){
 if(preparePhotos(route,s))return 'ready'
 return photoFailed?'retry':'loading'
}};
})();
