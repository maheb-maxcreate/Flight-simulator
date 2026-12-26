const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const src=fs.readFileSync(__dirname+'/../index.html','utf8')
const code=src.slice(src.indexOf('function makeFlightAudio'),src.indexOf('function audio()'))
const levels=[],tones=[]
const param=()=>({value:0,setTargetAtTime(v,t,k){assert.ok(Number.isFinite(v)&&k>0&&t>=0);this.value=v}})
const node=()=>({connect(other){return other},start(){}})
const ctx={
 currentTime:0,sampleRate:44100,
 createGain(){const gain=param();levels.push(gain);return {...node(),gain}},
 createBiquadFilter(){return {...node(),frequency:param(),Q:param()}},
 createBufferSource:node,
 createBuffer(a,n){return {getChannelData:()=>new Float32Array(n)}},
 createOscillator(){const frequency=param();tones.push(frequency);return {...node(),frequency}}
}
const s={spd:0,ground:true,flaps:0,roll:0,engine:false,fuelPump:true,fuel:100,throttle:0,gear:true,alt:500}
const env={s,ctx,config:{aircraft:'trainer'},model:{cruise:120,stall:48},rad:Math.PI/180,document:{hidden:false},mapExpanded:false,camera:1,soundOn:true,page:'flight',down:()=>false,terrain:()=>0,clamp:(x,a,b)=>Math.max(a,Math.min(x,b))}
const audio=vm.runInNewContext(code+';makeFlightAudio(ctx)',env)
function set(change){Object.assign(s,change);ctx.currentTime+=.1;audio.update()}
set({})
assert(levels.slice(1).every(v=>!v.value))
set({engine:true})
const idle=tones[0].value
set({spd:80,throttle:1})
assert(tones[0].value>idle&&levels[5].value>0)
set({ground:false})
assert(levels[4].value>0&&!levels[5].value)
const outside=levels[1].value
env.camera=0
set({})
assert(levels[1].value<outside)
env.config.aircraft='b747'
set({})
assert(tones[1].value>800)
set({engine:false,spd:32})
assert(!levels[1].value&&!levels[2].value&&!levels[3].value&&levels[6].value)
set({ground:true,touchdown:true,spd:56})
assert(levels[5].value>.25&&!levels[6].value)
set({paused:true})
assert(!levels[0].value)
set({paused:false})
env.document.hidden=true
set({})
assert(!levels[0].value)
console.log('Engine, turbine, cockpit attenuation, wind, stall, touchdown and background mute passed')
