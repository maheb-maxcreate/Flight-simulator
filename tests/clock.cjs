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
const key=(code,down=true)=>handlers[down?'keydown':'keyup'].forEach(h=>h({code,target:{tagName:'BODY'},preventDefault:noop}))
function tap(code){key(code);key(code,false)}
function fly(n){
 for(let j=0;j<n;j++){
 ms+=25
 interval()
 if(ms%1500===0)run('frame(performance.now())')
 }
}
assert(run("s.quick && $('timeScale').disabled"))
tap('Equal')
assert.equal(run('s.scale'),1)
run('s.scale=60') // A stale speed selection cannot accelerate manual free flight.
tap('KeyE');tap('KeyB');tap('Home')
fly(320)
assert(Math.abs(run('s.time')-8)<.001)
key('ArrowDown');fly(280);key('ArrowDown',false)
assert(run('!s.ground&&!s.crash'))
run('s.throttle=.52')
tap('KeyP');fly(200);tap('KeyP')
assert(Math.abs(run('s.time')-15)<.001)
sandbox.document.hidden=true;events.visibilitychange();ms+=360000
sandbox.document.hidden=false;events.visibilitychange();interval()
assert(Math.abs(run('s.time')-15)<.001)
const beforeStall=run('s.time')
ms+=2300;interval()
assert(Math.abs(run('s.time')-beforeStall-.15)<.001)
fly(2794);tap('End');key('ArrowUp');fly(77);key('ArrowUp',false)
while(!run('s.touchdown||s.crash||s.time>128'))fly(1)
assert(run('s.touchdown&&!s.crash&&!s.ap&&!s.nav'))
tap('KeyB');fly(320)
assert(run('s.landed&&s.time>95&&s.time<130'))
console.log('Simulated 1.5s frames, 25ms controls, pause and six-minute hidden tab, landed at',run('s.time'))
const copy=fs.readFileSync(__dirname+'/../world.js','utf8').split(' function copyFrame(context){')[1].split('\n }\n return {')[0]+ '\n }'
const gl={isContextLost:()=>false,drawingBufferWidth:1,drawingBufferHeight:2,readPixels:(x,y,w,h,fmt,t,p)=>p.set([255,0,0,255,0,0,255,255])}
let out
const context={createImageData:()=>({data:new Uint8ClampedArray(8)}),putImageData:frame=>out=Array.from(frame.data)}
const capture=vm.runInNewContext('(function copyFrame(context){'+copy+')',{gl})
assert(capture(context))
assert.deepEqual(out,[0,0,255,255,255,0,0,255])
gl.readPixels=noop
assert.equal(capture(context),false)
console.log('Direct pixel capture orientation and blank frame rejection passed')
