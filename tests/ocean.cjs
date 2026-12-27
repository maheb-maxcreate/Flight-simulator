const fs=require('fs'),vm=require('vm'),assert=require('assert');const html=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8'), source=html.split('<script>')[1].split('</script>')[0];
const noop=()=>{};const g=new Proxy({canvas:null,measureText:t=>({width:t.length*8}),createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)});
const els={};const el=id=>els[id]??=( {id,value:'',textContent:'',style:{},classList:{toggle:noop},dataset:{},append:noop,addEventListener:noop,querySelector:()=>({textContent:''}),getBoundingClientRect:()=>({width:900,height:500,left:0,top:0}),getContext:()=>new Proxy({...g,canvas:els[id]},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)})});
const sandbox={console,Math,performance:{now:()=>0},devicePixelRatio:1,document:{getElementById:el,createElement:()=>el('option'+Math.random()),querySelectorAll:()=>[],addEventListener:noop},window:{addEventListener:noop},requestAnimationFrame:noop};vm.createContext(sandbox);
vm.runInContext(source,sandbox);
let run=code=>vm.runInContext(code,sandbox);
let requests=0
sandbox.setTimeout=(f,n)=>n>3000?0:setImmediate(f)
sandbox.clearTimeout=clearImmediate
sandbox.window.fetch=noop
sandbox.Image=class{set src(url){this.width=this.height=url.includes('bbox=')?1024:256;requests++;this.onload()}}
sandbox.fetch=async()=>{requests++;return {ok:true,json:async()=>({elements:[{geometry:[{lat:0,lon:0},{lat:0,lon:0}],tags:{highway:'primary'}}]})}}
const sectors=new Set()
let total=0,calls=0,frameStats=[]
sandbox.document.createElement=()=>({style:{},setAttribute:noop,getContext:()=>g})
g.getImageData=(x,y,w,h)=>({data:new Uint8Array(w*h*4).fill(120)});g.createImageData=(w,h)=>({data:new Uint8Array(w*h*4)})

let active=false,batches=0,prev
sandbox.gl=new Proxy({
 drawArrays(mode,start,count){total+=count;calls++},getUniformLocation:(program,name)=>name,
 uniform3fv(name,value){if(name==='sector'&&value[2])sectors.add(value[0])},
 STENCIL_TEST:856,GEQUAL:818,
 enable(id){if(id===856){assert(!active);active=true;prev=99}},
 disable(id){if(id===856){assert(active);active=false;batches++}},
 stencilFunc(op,zoom){assert(active&&op===818&&zoom<prev);prev=zoom},
 getContextAttributes:()=>({stencil:true}),getExtension:()=>({}),getParameter:()=> 'SwiftShader',bufferData:(t,data)=>assert(data.every(Number.isFinite))},{get:(o,k)=>o[k]||(()=>true)})
for(let f of ['geo','world','runways'])new Function(...Object.keys(sandbox),fs.readFileSync(__dirname+'/../'+f+'.js','utf8'))(...Object.values(sandbox))
run("geo=window.SkylineGeo;webgl=window.SkylineWorld.create({after:()=>{},getContext:()=>gl,clientWidth:900,clientHeight:500});function select(dep,arr,aircraft){setup({dep,arr,aircraft,start:'ground',weather:'clear',quick:true});endRamp();return webgl.preflight(route)}")
sandbox.window.SkylineGeo.mappedFeatures=async(lat,lon)=>Array.from({length:380},(_,id)=>{
 const x=lon+(id%20-10)*.00085,y=lat+((id/20|0)-10)*.00059
 return {id,tags:{height:10+id%22},geometry:[[0,0],[1,0],[1,1],[0,1],[0,0]].map(([u,v])=>({lat:y+u*.00034,lon:x+v*.00048}))}
})
async function test(){
const airports=run('airports')
let cases=0,wet=0
for(const a of airports)for(const b of airports)if(a!==b){
 const spans=sandbox.window.SkylineGeo.oceanStops(a,b)
 const reverse=sandbox.window.SkylineGeo.oceanStops(b,a)
 assert.deepEqual(spans.map(x=>x[0]),reverse.map(x=>x[0]).reverse())
 for(const [name,lat,lon] of spans)assert.equal(sandbox.window.SkylineGeo.seaAt(lat,lon),name)
 cases++
 if(spans.length)wet++
}
console.log(cases,'directions',wet,'with water')
const spans=(a,b)=>sandbox.window.SkylineGeo.oceanStops(...[a,b].map(code=>airports.find(x=>x[0]===code))).map(x=>x[0])
for(const [a,b,name] of [['JFK','LHR','North Atlantic Ocean'],['SFO','HND','North Pacific Ocean'],['SYD','LAX','South Pacific Ocean'],['CDG','LHR','English Channel'],['DXB','BOM','Arabian Sea']])assert(spans(a,b).includes(name),a+b)
for(const [a,b] of [['JFK','BOS'],['ORD','DEN'],['BOM','DEL'],['MUC','ZRH']])assert.equal(spans(a,b).length,0,a+b)
const p=run("select('SFO','HND','trainer')")
while(p.status==='loading')await new Promise(r=>setTimeout(r,20))
assert.equal(p.status,'ready')
const ocean=p.zones.find(z=>z.stop?.water)
assert(ocean.tiles.length===1&&ocean.tiles[0].count>0)
const before=requests
let pixels
g.putImageData=frame=>pixels=Buffer.from(frame.data)
run("routeStatus();const q=route.short,d=q.stops.find(z=>z.water).at*q.length;Object.assign(s,{x:q.ox+q.ux*d,z:q.oz+q.uz*d,alt:q.base+700,hdg:route.bearing,ground:false,orbit:0,tilt:.5});camera=1;render();dashboard()")
assert(!run("$('placeTag').hidden"))
assert.match(run("$('placeTag').textContent"),/North Pacific Ocean/)
const first=pixels
run("s.time+=2;render()")
assert(!pixels.equals(first))
assert.equal(before,requests)
run("s.sharp=true;render()")
assert.equal(before,requests)
console.log('Ocean geometry, animation, label and both render paths passed')
}
test().catch(e=>{console.error(e);process.exitCode=1})
