const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const source=fs.readFileSync(__dirname+'/../index.html','utf8').split('<script>')[1].split('</script>')[0]
const noop=()=>{}
const g=new Proxy({createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop})
const els={},el=id=>els[id]??={id,value:'',style:{},classList:{toggle:noop},dataset:{},append:noop,addEventListener:noop,querySelector:()=>({textContent:''}),getBoundingClientRect:()=>({width:900,height:500,left:0,top:0}),getContext:()=>g}
const handlers={},events={}
let interval,ms=0
const sandbox={console,Math,performance:{now:()=>ms},devicePixelRatio:1,document:{getElementById:el,createElement:()=>el('option'+Math.random()),querySelectorAll:()=>[],addEventListener:(k,h)=>events[k]=h},window:{setInterval:f=>interval=f,addEventListener:(k,h)=>{(handlers[k]??=[]).push(h)}},requestAnimationFrame:noop}
vm.createContext(sandbox)
const run=code=>vm.runInContext(code,sandbox)
for(const name of ['geo','runways'])run(fs.readFileSync(__dirname+'/../'+name+'.js','utf8'))
sandbox.window.SkylineWorld={create:()=>null,ground:r=>r.short.base,coverage:()=> 'ready'}
run(source)
run("webgl={render(){}};endRamp();frame(0)")
const rows=run('airports')
let total=0,crossings=0,places=0
for(const a of rows)for(const b of rows)if(a!==b){
 const flight=run("previewPlan({dep:'"+a[0]+"',arr:'"+b[0]+"',aircraft:'trainer'})")
 const scenes=flight.short.stops
 assert(scenes?.length)
 sandbox.dep=a;sandbox.arr=b;const ids=run('routePlaces(dep,arr)')
 const reversed=run("routePlaces(arr,dep)")
 assert.deepEqual(ids,reversed.slice().reverse())
 const cities=scenes.filter(s=>!s.water)
 if(ids.length)assert(cities.length)
 else {assert(scenes.every(s=>s.water));crossings++}
 for(const p of scenes)assert(Number.isFinite(p.x)&&Number.isFinite(p.z))
 places+=ids.length
 total++
}
assert.equal(total,756)
assert.equal(crossings,8)
console.log({total,crossings,places})
function sample(rate,fraction,quick=true){
 run("setup({dep:'JFK',arr:'BOS',aircraft:'trainer',weather:'clear',quick:"+quick+",start:'ground'});endRamp();setCruise("+rate+")")
 return run("(()=>{const q=route.short;Object.assign(s,{engine:true,brake:false,ground:false,spd:115,alt:2600,hdg:route.bearing,throttle:.7});if(q){s.x=q.ox+q.ux*q.length*"+fraction+";s.z=q.oz+q.uz*q.length*"+fraction+"}step(.02);return [s.travelFactor,s.spd,s.time,s.ap]})()")
}
for(const f of [.01,.5,.99]){
 const baseline=sample(1,f)
 for(const rate of [.5,1,2,3.25,4]){
 const [factor,speed,time,ap]=sample(rate,f)
 assert(Math.abs(factor/baseline[0]-(f===.5?rate:1))<1e-5)
 assert.equal(speed,baseline[1])
 assert.equal(time,.02)
 assert.equal(ap,false)
 }
}
assert.equal(sample(4,.5,false)[0],1)
console.log('Manual cruise scaling and unmodified departure, landing, clock and real mode passed')
