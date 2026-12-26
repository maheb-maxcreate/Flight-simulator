const s=require('node:fs').readFileSync(__dirname+'/../world.js','utf8')
const get=(a,b)=>s.substring(s.indexOf(' function '+a+'('),s.indexOf(' function '+b+'('))
const bake=new Function('clamp','sin',get('blendColor','samplePhoto')+';return bakeStrip')((v,a,b)=>Math.min(b,Math.max(v,a)),Math.sin)
const job={route:{short:{length:1000}}}
function zone(lo,hi,val){
const map={height:hi-lo,width:1024}
const pen={getImageData:()=>({data:new Uint32Array(1024*map.height).fill(val)})}
return {limits:[lo+540,hi-540],strip:{unit:1,start:lo,end:hi,map,pen}}
}
bake(job,zone(-600,1040,0xff000000));bake(job,zone(-40,1600,0xffffffff))
let jump=0
for(let x=0;x<1024;x++){
 let prev=0
 for(let y=-45;y<=1045;y++){
 const v=job.atlas.data[(job.atlas.top-y)*1024+x]&255
 jump=Math.max(jump,Math.abs(v-prev));prev=v
 }
}
console.log('Worst one-foot intensity jump across black/white boundaries',jump,'of 255')
require('node:assert/strict').equal(jump,1)
