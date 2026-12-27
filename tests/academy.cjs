const fs=require('fs'),vm=require('vm'),assert=require('assert');const html=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8'), source=html.split('<script>')[1].split('</script>')[0];
const noop=()=>{};const g=new Proxy({canvas:null,createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)});
const els={};const el=id=>els[id]??=( {id,value:'',textContent:'',style:{},classList:{toggle:noop},dataset:{},append:noop,addEventListener:noop,querySelector:()=>({textContent:''}),getBoundingClientRect:()=>({width:900,height:500,left:0,top:0}),getContext:()=>new Proxy({...g,canvas:els[id]},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)})});
const sandbox={console,Math,performance:{now:()=>0},devicePixelRatio:1,document:{getElementById:el,createElement:()=>el('option'+Math.random()),querySelectorAll:()=>[],addEventListener:noop},window:{addEventListener:noop},requestAnimationFrame:noop};vm.createContext(sandbox);
vm.runInContext(source,sandbox);
let run=code=>vm.runInContext(code,sandbox);
for(let file of ['geo','runways'])vm.runInContext(fs.readFileSync(__dirname+'/../'+file+'.js','utf8'),sandbox)
sandbox.localStorage={setItem(k,v){this.saved=JSON.parse(v)}}
run("geo=window.SkylineGeo;webgl={rampReady:true};function go(i){enroll(i);$('reportGo').onclick();endRamp()}function tick(n){for(let j=0;j<n;j++)step(.04)}")
for(let i of run("syllabus")){
 run('go('+i+')')
 assert(run("attempt.phase==='fly'&&!s.paused"))
 if(i===9)run("toggle('engine');toggle('brake');keys.add('Digit0');while(s.spd<9&&s.time<12)step(.04);keys.clear();s.throttle=0;toggle('brake');tick(80)")
 else if(i===0)run("toggle('engine');toggle('brake');s.throttle=1;while(s.spd<58&&s.time<25)step(.04);keys.add('ArrowDown');tick(650);s.flaps=0;tick(1000)")
 else if(i===1||i===4)run("tick(1030);if(attempt.phase!=='fly')throw Error('idle');keys.add(s.alt<3000?'ArrowDown':'ArrowUp');tick(340);keys.clear();tick(1210)")
 else if(i===10)run("keys.add('ArrowRight');while(diff(attempt.goal,s.hdg)>3&&s.time<20)step(.04);keys.clear();tick(180)")
 else if(i===7)run("toggle('engine');toggle('brake');s.throttle=1;tick(180);toggle('brake');tick(120)")
 else {
 run("attempt.ils=14;let dummy"+i+"=0;{let rr=route.arrivalLayout.selected;s.x=rr.tx+Math.sin(rr.heading*rad)*500;s.z=rr.tz+Math.cos(rr.heading*rad)*500;s.alt=rr.elev+7;s.vs=-230;s.spd=model.rotate+8;s.pitch=-2;s.throttle=0;tick(38);s.brake=true;tick(350)}")
 assert(run('ramp?.out'));run("endRamp()")
 }
 console.log(i,run("[attempt.phase,s.alt,s.spd,lessonIndex,$('reportBody').textContent]"))
 assert(sandbox.localStorage.saved[i])
}
run("go(9);s.spd=23;step(.04)")
assert(run("attempt.phase==='done'&&$('reportTitle').textContent==='Try again'"))
console.log('passed all checkpoints, abort and retry')
run("go(11);function put(d,h){const v=route.arrivalLayout.selected;s.x=v.tx+Math.sin(v.heading*rad)*d;s.z=v.tz+Math.cos(v.heading*rad)*d;s.alt=v.elev+h;s.vs=-220;s.spd=70}put(70,95);coach()")
assert(run("!ils().active&&$('coachText').textContent.includes('Level wings')"))
run("put(route.arrivalLayout.selected.groundLength-35,5);landingContact();coach()")
assert(run("rolloutHint().includes('Brake now')&&rolloutHint().includes('ft left')"))
run("s.hdg+=7");assert(run("rolloutHint().includes('Q left')"));run("s.hdg-=14");assert(run("rolloutHint().includes('Z right')"));run("s.hdg+=7")
run("keys.add('Space');coach()")
assert(run("rolloutHint().includes('Braking')"))
run("keys.clear();tick(30)")
assert(run("s.crash&&!s.landed&&!attempt.passed&&!ramp&&s.contact.failure.includes('excursion')"))
run("go(8);put(500,5);landingContact();toggle('brake');tick(150);endRamp()")
assert(run("!attempt.passed&&$('reportBody').textContent.includes('Only 0.0 seconds')"))
run("go(12);put(500,5);s.vs=-800;landingContact();toggle('brake');tick(150);endRamp()")
assert(run("!attempt.passed&&$('reportBody').textContent.includes('Reduce vertical speed')"))
run("go(1);s.alt=3000;tick(100);s.alt=3300;tick(1);coach()")
assert(run("!stable&&attempt.best>3&&$('coachText').textContent.includes('Best')"))
console.log('Rollout, overrun, ILS, checkride limits and hold recovery passed')
