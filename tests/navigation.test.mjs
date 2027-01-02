import test from 'node:test';
import assert from 'node:assert/strict';
import {basis,guide,nearest,pointer} from '../site/navigation.js';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
const regions=JSON.parse(readFileSync(new URL('../site/regions.json',import.meta.url)));
const wells=[...html.matchAll(/^ \['(\w+)','([^']+)',(-?\d+),(-?\d+),(-?\d+),(\d+)\]/gm)]
 .map(([,id,name,x,y,z,r])=>({id,name,pos:[+x,+y,+z],radius:+r}));
test('every well has its own story',()=>{
 assert.equal(wells.length,19);
 for(const w of wells)assert.equal(regions.find(r=>r.id===w.id)?.name,w.name);
});
for(const target of wells)test(target.name+' settles from either side and behind',()=>{
 for(const fps of [20,60,144]){
  for(const origin of [[0,0,110],[420,-150,-1780],[-400,220,-100]]){
   const ship={pos:origin,yaw:Math.PI-.001,pitch:-1,sp:0};
   const distance=()=>Math.hypot(...target.pos.map((v,i)=>v-ship.pos[i]));
   let last=distance();
   for(let i=0;i<fps*15;i++){
    if(guide(ship,target,1/fps,false))break;
    assert.ok(distance()<=last+.0001);
    last=distance();
   }
   assert.ok(Math.abs(distance()-target.radius*1.55)<1e-6);
   const back=basis(ship.yaw,ship.pitch)[2];
   assert.ok(back.reduce((sum,b,i)=>sum+b*(ship.pos[i]-target.pos[i]),0)/distance()>.999);
  }
 }
});
test('short turn across pi, reduced motion and portal',()=>{
 const s={pos:[0,0,0],yaw:Math.PI-.01,pitch:0,sp:0};
 guide(s,{pos:[-1,0,100],radius:10},.05,false);
 assert.ok(s.yaw>Math.PI-.01&&s.yaw<Math.PI+.01);
 assert.ok(guide(s,{isPortal:true},.05,true));
 assert.deepEqual(s.pos,[0,0,-1640]);
});
test('pointer starts at rest, preserves zero coordinates and resets after idle',()=>{
 const p=pointer(null,0,0,10);
 assert.equal(p.mvx,0);assert.equal(pointer(p,.1,0,20).mvx,10);
 assert.equal(pointer(p,1,0,400).mvx,0);
});
test('nearest projection wins even in overlapping hit areas',()=>{
 const nodes=[{sx:12,sy:1,target:'a'},{sx:22,sy:1,target:'b'}];
 assert.equal(nearest(nodes,21,2),'b');assert.equal(nearest(nodes,50,1),undefined);
});
