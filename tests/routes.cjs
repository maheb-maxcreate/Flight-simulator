const fs=require('fs'),vm=require('vm'),assert=require('assert');const html=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8'), source=html.split('<script>')[1].split('</script>')[0];
const noop=()=>{};const g=new Proxy({canvas:null,measureText:t=>({width:t.length*8}),createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)});
const els={};const el=id=>els[id]??=( {id,value:'',textContent:'',style:{},classList:{toggle:noop},dataset:{},append:noop,addEventListener:noop,querySelector:()=>({textContent:''}),getBoundingClientRect:()=>({width:900,height:500,left:0,top:0}),getContext:()=>new Proxy({...g,canvas:els[id]},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)})});
const sandbox={console,Math,performance:{now:()=>0},devicePixelRatio:1,document:{getElementById:el,createElement:()=>el('option'+Math.random()),querySelectorAll:()=>[],addEventListener:noop},window:{addEventListener:noop},requestAnimationFrame:noop};vm.createContext(sandbox);
const code=['geo','runways'].map(f=>fs.readFileSync(__dirname+'/../'+f+'.js','utf8')).join(';\n')
function test(browser=false){
 const results=[]
 const env=browser?{SCHOOL:true}:process.env
 const verify=(ok,why)=>{if(!ok)throw Error(why)}
 if(env.UI){
 const ids=Array.from(html.matchAll(/\bid="([^"]+)"/g),m=>m[1])
 assert.equal(ids.length,new Set(ids).size)
 for(const [,id] of source.matchAll(/\$\('([^']+)'\)/g))assert(ids.includes(id),id)
 assert.equal(timeFmt(59.9),'1h 0m')
 for(const id of ['flight','planner','keys','training']){
 if(id==='planner')for(const [name,value] of Object.entries({aircraft:'b747',condition:'clear',startType:'approach',pace:'quick'}))$(name).value=value
 show(id);assert.equal(page,id)
 }
 assert.equal($('planDistance').textContent,'3 NM')
 $('arrival').value='JFK';updatePlan();assert($('launch').disabled)
 $('arrival').value='BOS';updatePlan();$('launch').onclick()
 assert(!s.quick&&s.gear&&!s.ground)
 assert.equal(heading(target().h),$('planBearing').textContent)
 dashboard();assert.equal($('distance').textContent,'3.0 NM')
 $('battery').onclick();$('avionicsPower').onclick();assert(!s.avionicsPower)
 $('battery').onclick();$('avionicsPower').onclick();toggle('nav');assert(s.ap&&s.nav)
 $('battery').onclick();assert(!s.ap&&!s.nav)
 $('startType').value='ground';$('launch').onclick()
 toggle('nav');toggle('gear');assert(!s.nav&&s.gear)
 const press=(code,ctrlKey=false)=>{inputKey({code,target:{tagName:'BODY'},ctrlKey,preventDefault:noop});keys.clear()}
 press('KeyE');press('KeyB');press('Home');step(.04);assert(s.spd>0)
 press('KeyC',true);assert.equal(camera,1)
 press('KeyC');assert.equal(camera,0);press('KeyC');assert.equal(camera,2);press('KeyC');assert.equal(camera,1)
 press('KeyP');const before=s.time;step(.04);assert.equal(s.time,before);press('KeyP')
 s.fuel=.000001;step(.04);press('KeyE');assert(!s.engine)
 console.log('Website controls passed')
 return
 }
 if(env.STARTS){
 let errors={},n=0,tot=0
 function fail(k){errors[k]=(errors[k]||0)+1}
 for(const a of airports)for(const b of airports)if(a!==b)for(const type of Object.keys(aircrafts)){
 for(const weather of Object.keys(weathers))for(const start of ['ground','air','approach','shortAir','shortGround']){
 setup({dep:a[0],arr:b[0],aircraft:type,weather,start:start==='shortAir'?'air':start==='shortGround'?'ground':start,quick:start.startsWith('short')})
 if(![s.x,s.z,s.alt,s.hdg,s.spd,target().d,target().h].every(Number.isFinite))fail('invalid')
 if(start==='approach'){
 if(Math.abs(target().d-3)>.01)fail('incorrect approach distance')
 if(Math.abs(diff(target().h,s.hdg))>.5)fail('wrong guidance')
 if(!ils().active||Math.abs(ils().loc)+Math.abs(ils().gs)>.01)fail('ils')
 }
 if(s.ground&&!runwayAt(s.x,s.z))fail('start outside runway')
 if(!s.ground&&s.alt<terrain(s.x,s.z)+5)fail('underground '+start+' '+b[0])
 step(.04)
 if(s.crash)fail('crash')
 n++
 }
 tot++
 }
 console.log('Starts',n,tot,errors)
 assert.deepStrictEqual(errors,{})
 return
 }
 const stepSize=.04
 function pilot(){
 const v=route.arrivalLayout.selected,angle=v.heading*rad
 const dist=(v.tx-s.x)*Math.sin(angle)+(v.tz-s.z)*Math.cos(angle)
 const offset=(v.tx-s.x)*Math.cos(angle)-(v.tz-s.z)*Math.sin(angle)
 if(s.ground){
 if(s.touchdown){
 if(!s.brake)toggle('brake')
 keys.clear()
 mouseX=mouseY=0
 const steer=diff(v.heading,s.hdg)+clamp(offset*.12,-6,6)
 if(Math.abs(steer)>.45)keys.add(steer>0?'KeyZ':'KeyQ')
 return
 }
 if(s.spd>=model.rotate)keys.add('ArrowDown')
 return
 }
 keys.clear()
 mouseOn=true
 const final=route.short&&dist<3.4*nm&&model.rotate>95
 if(final)s.flaps=s.spd<model.rotate*1.45?2:1
 const goal=model.rotate*(route.short&&!final?1.84:1.16)
 const altitude=s.alt-v.elev-5
 const desired=Math.max(-8,Math.min(8,offset*.1))
 const wind=weathers[s.weather]
 const windSide=wind.speed*Math.sin(wind.dir*rad-angle)
 const heading=v.heading+Math.asin(clamp((desired-windSide)/Math.max(1,s.tas),-.8,.8))/rad
 const turn=diff(heading,s.hdg)
 mouseX=clamp((turn*.95-s.roll*.08)/model.bank,-1,1)
 if(Math.abs(turn)>.25)keys.add(turn>0?'KeyZ':'KeyQ')
 const top=route.short?Math.min(route.short.length*.018,1200):3000
 const path=Math.min(top,Math.max(0,dist*.052+39))
 const climb=path===top?0:-Math.max(s.gs,goal)*5.25
 const vs=altitude<32&&dist<500?-230:clamp((path-altitude)*5+climb,-1800,model.climb*.8)
 const drag=.0003*s.spd*s.spd/(model.max/164)+.47*s.flaps+(model.gearFixed?0:.8)
 s.throttle=s.failed||dist<200?0:clamp((drag+(goal-s.spd)*.5+14*s.vs/(101.27*s.spd))/model.accel,0,1)
 if(s.failed){mouseY=clamp((s.spd-65)*.025,-.3,.3);return}
 const bias=(s.throttle-.47)*model.climb*.55+s.flaps*25-(s.failed?340:0)
 mouseY=clamp((vs-bias+(vs-s.vs)*.34+Math.abs(s.roll)*4)/(Math.max(40,s.tas)*101.27*.61*rad*13),-1,1)
 }
 function fly(){
 let off=false
 if(s.ground){startEngine();toggle('brake');s.throttle=1}
 for(let j=0;j<6500&&!s.crash&&!s.landed;j++){
 if(attempt&&attempt.phase!=='fly')break
 pilot()
 step(stepSize)
 if(s.ground&&!runwayAt(s.x,s.z))off=true
 }
 if(ramp)endRamp()
 return [s.landed&&!off&&!s.crash, Math.round(s.time),s.contact?.failure||(!s.landed?'timeout':off?'off':'ok'),Math.round(s.spd),Math.round(s.alt),Math.round(target().d*6076),s.contact?.rate]
 }
 if(env.SCHOOL){
 if(!browser)webgl={rampReady:true}
 function tick(n){for(let j=0;j<n;j++)step(.04)}
 for(let i of syllabus){
 if(browser){
 show('training')
 const button=document.querySelector('[data-course="'+i+'"]')
 verify(!button.disabled&&document.querySelectorAll('[data-course]:disabled').length===syllabus.length-rankOf(i),'Course locks '+i)
 button.click()
 verify(attempt.i===i&&attempt.phase==='brief','Briefing '+i)
 $('reportGo').click()
 }else{enroll(i);$('reportGo').onclick()}
 endRamp()
 coach()
 verify(!$('coach').hidden&&$('coachText').textContent,'Missing instructor '+i)
 toggle('ap');toggle('nav');cycleWeather()
 verify(!s.ap&&!s.nav&&s.weather===mission.weather,'Lesson settings '+i)
 if(i===9){toggle('engine');toggle('brake');keys.add('Digit0');while(s.spd<9&&s.time<12)step(.04);keys.clear();s.throttle=0;toggle('brake');tick(80)}
 else if(i===0){toggle('engine');toggle('brake');s.throttle=1;while(s.spd<58&&s.time<25)step(.04);keys.add('ArrowDown');tick(650);changeFlaps(-1);tick(1000)}
 else if(i===1||i===4){keys.add(s.alt<3000?'ArrowDown':'ArrowUp');tick(340);keys.clear();tick(1210)}
 else if(i===10){keys.add('ArrowRight');while(diff(attempt.goal,s.hdg)>3&&s.time<20)step(.04);keys.clear();tick(180)}
 else if(i===7){toggle('engine');toggle('brake');s.throttle=1;tick(180);toggle('brake');tick(120)}
 else console.log(fly(),attempt.ils)
 console.log(i,mission.title,attempt.phase,$('reportBody').textContent)
 verify(records[i]&&attempt.passed&&!s.ap&&!s.nav,mission.title+' '+$('reportBody').textContent)
 results.push([mission.title,records[i].score,$('reportBody').textContent])
 }
 return results
 }
 let total=0,errors={},samples={},times={}
 for(const a of airports.slice(0,+env.LIMIT||28))for(const b of airports)if(a!==b)for(const type of Object.keys(aircrafts)){
 setup({dep:a[0],arr:b[0],aircraft:type,weather:env.WEATHER||'clear',start:env.FINAL?'approach':'ground',quick:!env.FINAL})
 const r=fly()
 total++
 if(!r[0]){const k=type+' '+r[2];errors[k]=(errors[k]||0)+1;samples[k]??=[a[0],b[0],r]}
 else{const v=times[type]??=[999,0];v[0]=Math.min(v[0],r[1]);v[1]=Math.max(v[1],r[1])}
 }
 console.log(total,errors,samples,times)
 assert.deepStrictEqual(errors,{})
}
module.exports=test
if(require.main===module)new Function(...Object.keys(sandbox),'localStorage','assert','html','source','noop',code+';\n'+source+';\n('+test.toString()+')()')(...Object.values(sandbox),{getItem:()=>null,setItem:noop},assert,html,source,noop)
