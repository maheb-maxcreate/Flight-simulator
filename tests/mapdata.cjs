const assert=require('node:assert/strict')
global.window={}
require('../geo.js')
const geo=window.SkylineGeo
function v(n){return n<128?[n]:[128+n%128,...v(Math.floor(n/128))]}
const scalar=(key,n)=>[8*key,...v(n)]
const field=(key,bytes)=>[8*key+2,...v(bytes.length),...bytes]
const str=(key,value)=>field(key,Buffer.from(value))
function layer(name,type,key,value){
 const properties=typeof value==='string'?str(1,value):scalar(4,value)
 const geo=type===3?[9,4000,4000,26,150,0,0,120,149,0,15]:[9,4000,4000,10,200,200]
 const feature=[...scalar(1,10),...field(2,[0,0]),...scalar(3,type),...field(4,geo.flatMap(v))]
 return field(3,[...scalar(15,2),...str(1,name),...field(2,feature),...str(3,key),...field(4,properties),...scalar(5,4096)])
}
const url='https://tiles.openfreemap.org/example/{z}/{x}/{y}.pbf'
const bytes=Uint8Array.from([...layer('building',3,'render_height',54),...layer('aeroway',2,'class','taxiway'),...layer('transportation',2,'class','primary')])
let calls=0
global.fetch=async path=>{calls++;return {ok:true,json:async()=>({tiles:[url]}),arrayBuffer:async()=>bytes.buffer}}
async function test(){
 const args=geo.tileGeo(4810.5,6161.5,14)
 const result=await geo.mappedFeatures(...args)
 assert.equal(result.length,2)
 assert.equal(result[0].tags.highway,'primary')
 assert.equal(result[1].tags.height,54)
 assert.equal(result[1].geometry.length,5)
 assert.deepEqual(result[1].geometry[0],result[1].geometry[4])
 const prev=calls
 await geo.mappedFeatures(...args)
 assert.equal(prev,calls)
 const airport=await geo.mappedFeatures(...args,true)
 assert(airport.some(f=>f.tags.aeroway==='taxiway'))
 assert(airport.some(f=>f.tags.height===54))
 global.fetch=async()=>({ok:true,arrayBuffer:async()=>new Uint8Array([255,255,127]).buffer})
 assert.deepEqual(await geo.mappedFeatures(48,14),[])
 console.log('Vector tile building, road, airport, cache and invalid payload passed')
}
test().catch(e=>{console.error(e);process.exitCode=1})
