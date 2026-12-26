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
sandbox.document.createElement=()=>({getContext:()=>g})
g.getImageData=()=>({data:new Uint8Array(256*256*4).fill(120)})

let active=false,batches=0,prev
sandbox.gl=new Proxy({
 drawArrays(mode,start,count){total+=count;calls++},getUniformLocation:(program,name)=>name,
 uniform3fv(name,value){if(name==='sector'&&value[2])sectors.add(value[0])},
 STENCIL_TEST:856,GEQUAL:818,
 enable(id){if(id===856){assert(!active);active=true;prev=99}},
 disable(id){if(id===856){assert(active);active=false;batches++}},
 stencilFunc(op,zoom){assert(active&&op===818&&zoom<prev);prev=zoom},
 getContextAttributes:()=>({stencil:true}),getExtension:()=>null,bufferData:(t,data)=>assert(data.every(Number.isFinite))},{get:(o,k)=>o[k]||(()=>true)})
for(let f of ['geo','world','runways'])vm.runInContext(fs.readFileSync(__dirname+'/../'+f+'.js','utf8'),sandbox)
run("geo=window.SkylineGeo;webgl=window.SkylineWorld.create({getContext:()=>gl,clientWidth:900,clientHeight:500});function select(dep,arr,aircraft){setup({dep,arr,aircraft,start:'ground',weather:'clear',quick:true});endRamp();return webgl.preflight(route)}")
sandbox.window.SkylineGeo.mappedFeatures=async(lat,lon)=>Array.from({length:380},(_,id)=>{
 const x=lon+(id%20-10)*.00085,y=lat+((id/20|0)-10)*.00059
 return {id,tags:{height:10+id%22},geometry:[[0,0],[1,0],[1,1],[0,1],[0,0]].map(([u,v])=>({lat:y+u*.00034,lon:x+v*.00048}))}
})
async function test(){
const p=run("select('JFK','BOS','trainer')")
console.log('tasks',p.total,p.zones.length)
while(p.status==='loading')await new Promise(r=>setTimeout(r,20))
console.log('ready',p.status,p.done,p.total,requests,p.zones.map(v=>[v.key,v.tiles.length]))
assert.equal(p.status,'ready')
assert.equal(p.done,p.total)
const before=requests
sandbox.performance.getEntriesByType=()=>[]
sandbox.document.createElement=()=>el('new'+Math.random())
run("function cross(d,orbit){s.orbit=orbit;const q=route.short;s.x=q.ox+q.ux*d;s.z=q.oz+q.uz*d;s.alt=q.base+500;s.hdg=route.bearing;camera=1;render();return globePoint()}")
run("Object.assign($('routeBackup'),{clientWidth:230,clientHeight:145,hidden:false});routeStatus()")
for(let j=1;j<p.zones.length;j++){
 const d=p.zones[j].limits[0],locations=[]
 for(let orbit of [0,Math.PI])for(let step of [-2,2]){
 sectors.clear()
 locations.push(run('cross('+(d+step)+','+orbit+')'))
 assert(sectors.has(p.zones[j-1].limits[0])&&sectors.has(d),'Missing overlap at '+p.zones[j].name)
 }
 assert(Math.hypot(locations[0].lat-locations[1].lat,locations[0].lon-locations[1].lon)<.003)
}
console.log('All 14 joins draw both sectors with continuous map positions')
run("const track=route.short;s.x=track.ox;s.z=track.oz;s.alt=track.base+5;s.hdg=route.bearing;s.orbit=0;camera=1")
run('audit={tick:0,frames:0,gaps:0,seen:new Set()}')
for(let i=0;i<160&&!run('audit.finished');i++){total=calls=0;sandbox.performance.now=()=>i*1000;run('frame(performance.now())');frameStats.push([total,calls])}
assert(frameStats.reduce((sum,item)=>sum+item[0],0)/frameStats.length<140000)
console.log('PER FRAME',frameStats.reduce(([a,b],[x,y])=>[a+x,b+y],[0,0]).map(i=>Math.round(i/frameStats.length)),'SAMPLE',frameStats[55])
console.log(run("[$('checkStats').textContent,...audit.seen]"))
assert(run('s.landed&&!audit.gaps&&audit.seen.size===16'))
assert.equal(requests,before);assert(!active&&batches>100);console.log('Ordered terrain passes',batches)
run("$('sharpBtn').onclick()")
assert(run("s.sharp"))
run("setup({dep:'JFK',arr:'BOS',aircraft:'trainer',weather:'clear',start:'air',quick:false});step(.04)")
assert(run("!route.short&&s.travelFactor===1&&$('timeScale').disabled&&s.sharp"))
console.log('Real distance and high detail verified')
}
test().catch(e=>{console.error(e);process.exitCode=1})
