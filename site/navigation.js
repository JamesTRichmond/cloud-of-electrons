// Rows of the world-to-view matrix. The camera looks along local -Z.
export function basis(yaw,pitch) {
  const c=Math.cos(yaw), s=Math.sin(yaw), a=Math.cos(pitch), b=Math.sin(pitch);
  return [[c,0,s],[-s*b,a,c*b],[-s*a,-b,c*a]];
}

export function guide(ship,target,dt,reduced) {
  // Approach the portrait face-on, keeping the entire crown in view.
  const goal=target.isPortal ? [0,0,-1640] : target.pos;
  const delta=goal.map((x,i)=>x-ship.pos[i]);
  const distance=Math.hypot(...delta);
  const remaining=distance-(target.isPortal?0:target.radius*1.55);
  const [x,y,z]=delta;
  const angle=Math.atan2(x,-z)-ship.yaw;
  const turn=Math.atan2(Math.sin(angle),Math.cos(angle));
  const elevation=Math.atan2(y,Math.hypot(x,z))-ship.pitch;
  const mix=reduced?1:1-Math.exp(-6*dt);
  ship.yaw+=turn*mix;
  ship.pitch+=elevation*mix;
  const aligned=Math.max(Math.abs(turn),Math.abs(elevation))<.12;
  const speed=aligned?Math.min(480,remaining*3,ship.sp+600*dt):0;
  const arrived=reduced||remaining<=.25;
  const step=arrived?remaining:Math.min(speed*dt,remaining);
  if(distance) ship.pos=ship.pos.map((p,i)=>p+delta[i]*step/distance);
  ship.sp=arrived?0:speed;
  ship.warp=ship.sp/600;
  return arrived;
}

export function nearest(nodes,x,y) {
  let best=null, limit=Infinity;
  for(const node of nodes){
    if(!node)continue;
    const d=Math.hypot(node.sx-x,node.sy-y);
    if(d<limit && d<=Math.max(23,node.radius||0)){best=node;limit=d;}
  }
  return best?.target;
}

export function pointer(previous,x,y,now) {
  const dt=previous?(now-previous.time)/1000:0;
  const moving=dt>0 && dt<.18;
  return {mx:x,my:y,time:now,mvx:moving?(x-previous.mx)/dt:0,mvy:moving?(y-previous.my)/dt:0};
}
