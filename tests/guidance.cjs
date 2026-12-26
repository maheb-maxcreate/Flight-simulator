const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const source=fs.readFileSync(__dirname+'/../index.html','utf8')
const f=source.slice(source.indexOf('function flightVector'),source.indexOf('function drawHUD'))
const a=source.match(/function ils\(\).*$/m)[0]
const s={roll:0,pitch:0,hdg:359,track:359,vs:0,gs:120,spd:120,x:0,z:-6076.12,alt:60+6076.12*Math.tan(Math.PI/60)}
const env={s,route:{arrivalLayout:{selected:{heading:0,elev:10,tx:0,tz:0}}},nm:6076.12,rad:Math.PI/180,diff:(a,b)=>(a-b+540)%360-180}
const [vector,ils]=vm.runInNewContext(f+a+';[flightVector,ils]',env)
assert(Math.hypot(...Object.values(vector(s)))<1e-6)
assert(ils().active&&Math.abs(ils().gs)<1e-6&&Math.abs(ils().loc)<1e-6)
s.track=1
assert(vector(s).x>0)
s.pitch=6
assert(vector(s).y>0)
s.vs=-500
const y=vector(s).y
s.travelFactor=25;s.gs*=25
assert(Math.abs(vector(s).y-y)<1e-6)
s.x=80;s.alt+=30
assert(ils().loc<0&&ils().gs>0)
s.x=-80;s.alt-=60
assert(ils().loc>0&&ils().gs<0)
s.z=35
assert(!ils().active)
console.log('Velocity cue wrap, pitch, time compression, localizer, glide slope and threshold passed')
