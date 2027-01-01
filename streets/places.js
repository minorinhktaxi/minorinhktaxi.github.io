// Local changes to the already decoded 4820f19 map, also used by the light game.
// x,z in local metres. Footway points in the TD register are not vehicle targets.
const IslandPlaces=(()=>{
 'use strict';
 const close=(a,b)=>Math.abs(a-b)<.002;
 const matches=(p,[x,z])=>p&&close(p.x,x)&&close(p.z,z);
 // Only the two incorrectly snapped southbound stops. Keep the distinct 108,
 // the unrelated stops nearby and cross-harbour traffic in the opposite direction.
 const moves=[
  {index:259,lines:'112,N122',was:[140.198588,-2048.283003],actor:[139.588159,-2047.312963],style:0,
   // Clear the TD 117076 dropped kerb. The lateral pavement projection and
   // this small longitudinal setback are estimates, not surveyed pole bases.
   pole:[129.911119,4.159,-2049.950,-.059796],wait:[130.98,4.169,-2051.05,1.020204]},
  {index:285,lines:'116',was:[140.737650,-2058.807359],actor:[140.127322,-2057.837256],style:6,
   pole:[130.376428,4.13765,-2058.910,.044219],wait:[130.891676,4.139458,-2059.933777,1.124219]}
 ];
 function move(p,[x,y,z,yaw]){p.x=x;p.z=z;if('y'in p)p.y=y;if('yaw'in p)p.yaw=yaw}
 function core(data){
  const r=data.roads.find(r=>r.id===4251);
  if(!r||r.cn!=='羅素街'||r.lev!==0||!r.one)throw Error('Unexpected Russell Street record');
  if(!data.taxiStops.some(o=>o.rank==='russell-urban')){
   data.taxiStops.push({r,s:64,dir:1,name:r.name,cn:r.cn,rank:'russell-urban',
    x:236.995,y:4.148542,z:-2071.532,yaw:1.95931,
    walk:{x:237.94168,y:4.28566,z:-2069.21837,yaw:.388513}});
  }
  for(const m of moves){
   const p=data.busStops[m.index];
   if(p.index!==m.index||p.routes.join(',')!==m.lines)throw Error('Unrecognised Canal Road stop');
   if(close(p.x,m.pole[0])&&close(p.z,m.pole[2]))continue;
   if(!matches(p,m.was)||!matches(p.queue[0],m.actor))throw Error('Unexpected boarding line');
   move(p,m.pole);move(p.queue[0],m.wait);
  }
 }
 // Queue actors live in a separate stream. Re-apply on chunk eviction/re-entry.
 function attach(key,cells,crowd){
  if(key!==4079&&key!==4080&&key!==-17&&key!==-16)return;
  for(const m of moves){
   for(const q of crowd?.queue??[])if(q.actor.style===m.style&&matches(q.pose,m.actor))move(q.pose,m.wait);
   for(const c of cells.values())for(const p of c.gardenClear??[]){
    if(matches(p,m.was))move(p,m.pole);else if(matches(p,m.actor))move(p,m.wait)
   }
  }
 }
 return Object.freeze({core,attach});
})();
