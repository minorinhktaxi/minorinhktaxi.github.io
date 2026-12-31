// Canal Road Flyover. At this grade separation, A01 is shared by the
// main deck and both ramps. Never interpolate from one to the other.
// Section coordinates are metres in the island world, s = -z.
// Sources and release checks in the local engineering notes.
const IslandCanal=(()=>{
 'use strict';
 const {rows,seats,prepost,L,Rr}=CanalSections;
 const sizes=new Map([[-15,[2769,1044]],[-16,[1646,709]],[-17,[1167,432]],[-18,[1677,660]],[4080,[1261,578]],[4079,[889,399]],[4078,[977,372]]]);
 const check=(c,w)=>{if(!c)throw Error('Canal Road grid mismatch: '+w)};
 const area=(a,b,c)=>(b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]);
 const lerp=(a,b,f)=>a.map((n,i)=>n+(b[i]-n)*f);
 const range=(v,a,b)=>Math.max(a,Math.min(b,v));
 function seat(s,i){
   const v=seats[s][i],p=[];
   for(let j=0;j<v.length;j+=2)p.push([v[j],v[j+1],-s]);
   return p;
 }
 const point=(u,s,i)=>[u[i],u[i+1],-s];
 const routes=new Map([[111649,1],[111650,0],[111651,0],[111652,0],[4973,0],[5288,2],[111646,0],[111647,0],[111648,0]]);
 const list=[],rim=[],runs=[],mids=[];
 const edgeKey=(p,q)=>[Math.floor((p[0]+q[0])/256)*4096+Math.floor((p[2]+q[2])/256)];
 function face(a,b,c,group){
   let d=area(a,b,c);if(Math.abs(d)<1e-9)return;
   if(d<0){[b,c]=[c,b];d=-d}
   const o={a,b,c,den:d,lev:1},k=Math.floor((a[0]+b[0]+c[0])/384)*4096+Math.floor((a[2]+b[2]+c[2])/384);
   list.push([k,o,group])
 }
 function stitch(p,q,group){
   let i=0,j=0;
   const frac=(r,k)=>(r[k][0]-r[0][0])/(r[r.length-1][0]-r[0][0]);
   while(i<p.length-1||j<q.length-1){
     if(j===q.length-1||(i<p.length-1&&frac(p,i+1)<frac(q,j+1)))face(p[i],q[j],p[++i],group);
     else face(p[i],q[j],q[++j],group);
   }
 }
 function boundary(a,b,side,kind){
   const dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz);
   const p=[...a,-side*dz/l,side*dx/l,kind==='centre'?.79:.195],q=[...b,...p.slice(3)];
   const e={a:p,b:q,lev:1,medianInternal:true},k=edgeKey(a,b)[0];
   rim.push([k,e]);return e;
 }
 // Upstream and downstream median extensions follow the measured wall,
 // seating the divider on the unaltered road at each section.
 function centre(v){
   let last=mids.at(-1);
   if(last){
     let dx=v[0]-last[0],dz=v[2]-last[2],w=.20*Math.hypot(dx,dz)/Math.abs(dz);
     const p=(a,f)=>[a[0]+f*w,a[1],a[2]];
     for(const f of [-1,1])boundary(p(last,f),p(v,f),-f,'centre');
     runs.push([edgeKey(last,v)[0],'centre',last,v,w]);
   }
   mids.push(v)
 }
 function side(a,b,f,rail){
    boundary(a,b,f,'kerb');const k=edgeKey(a,b)[0];
    const i=rail==='outer'?0:1;
    const width=i?.226:.446;
    runs.push([k,'rail',a,b,width*f,rail]);
 }
 const divide=s=>[s[1],s[2],-s[0]];
 function setup(){
   for(const q of prepost)if(q[0]<1948)centre(divide(q));
   let prev;
   for(let [s,m,n,b] of rows){
     const mid=point(m,s,2);centre(mid);
     let left=point(m,s,0),right=point(m,s,4);
     let C=[left,mid,right],N=n?[point(n,s,0),point(n,s,2)]:null,S=b?[point(b,s,0),point(b,s,2)]:null;
     if(s===1948||s===2206){
       C=seat(s,0);left=C[0];right=C.at(-1)
     }
     if(s===1982){N=seat(s,0);S=seat(s,1)}
     // At a confluence the gap has a solid nose on its last cross section.
     // The next band shares every joint with that section. No coincident
     // triangles, no ramp face stretching diagonally to the other deck.
     // Keep the north gore's two sides separate through the crossfall transition.
     // Their final pair lies on the outgoing deck. Rails, paint and tyres share it.
     const joint=CanalSections.north.find(p=>p[0]===s);
     if(s===2115.25){
       check(joint&&joint[1]===121.065&&joint[3]===121.91,'north nose');
       N=[left,point(joint,s,1)];left=point(joint,s,3);C=[left,mid,right]
     }else if(joint)C.splice(1,0,point(joint,s,1),point(joint,s,3));
     if(s===2197){
       S=[[117.74,11.90,-s],right];right=[116.38,11.93,-s];C=[left,mid,right]
     }
     // Carry the two vertices of the south gore to the next section
     // before collapsing the crossfall to the original three-point seat.
     if(s===2201)C.splice(2,0,[114.60,11.814,-s],[116.10,11.796,-s]);
     const a={C,N,S,s};
     if(prev){
       const c=prev.C;
       stitch(c,C,0);
       const a0=prev.N&&N, a1=prev.S&&S;
       side(c[0],left,-1,a0?'inner':'outer');
       side(c.at(-1),right,1,a1?'inner':'outer');
       if(a0){
         stitch(prev.N,N,1);side(prev.N[0],N[0],-1,'outer');side(prev.N.at(-1),N.at(-1),1,'inner');
       }
       if(a1){
         stitch(prev.S,S,2);side(prev.S[0],S[0],-1,'inner');side(prev.S.at(-1),S.at(-1),1,'outer');
       }
     }
     if(s===2115.25){runs.push([edgeKey(N[1],C[0])[0],'nose',N[1],C[0]]);a.C=[...N,...C];a.N=null}
     if(s===2197){runs.push([edgeKey(C[2],S[0])[0],'nose',C[2],S[0]]);a.C=[...C,...S];a.S=null}
     prev=a;
   }
   for(const q of prepost)if(q[0]>2206)centre(divide(q));
   for(const [key] of list)check(sizes.has(key),'tile '+key)
 }
 function sample(x,s,group){
   let best=Infinity,result;
   for(const [,o,h] of list){
     const {a,b,c,den}=o;if(s<Math.min(-a[2],-b[2],-c[2])-1e-6||s>Math.max(-a[2],-b[2],-c[2])+1e-6)continue;
     const p=[x,0,-s],u=area(p,b,c)/den,v=area(a,p,c)/den,w=1-u-v;
     if(u>=-1e-6&&v>=-1e-6&&w>=-1e-6)return u*a[1]+v*b[1]+w*c[1];
     if(h!==group)continue;
     for(const [f,g] of [[a,b],[b,c],[c,a]]){
       if(f[2]===g[2]||s<Math.min(-f[2],-g[2])||s>Math.max(-f[2],-g[2]))continue;
       let q=lerp(f,g,(s+f[2])/(f[2]-g[2])),d=Math.abs(q[0]-x);
       if(d<best){best=d;result=q[1]}
     }
   }
   return result
 }
 function core(data){
   for(let r of data.roads){
     const group=routes.get(r.id);if(group===undefined)continue;
     check(r.lev===1&&r.one,'direction '+r.id);
     const [xs,ys,zs]=r.points;
     for(let i=0;i<xs.length;i++){
       const s=-zs[i];
       if(s<(group===0?1948:1982)||s>2206)continue;
       const y=sample(xs[i],s,group);
       check(Number.isFinite(y)&&Math.abs(y-ys[i])<4,'guide '+r.id+' @ '+s);
       ys[i]=y;
     }
   }
 }
 function crop(o){
   if(o.lev!==1)return [o];
   const v=o.c?[o.a,o.b,o.c]:[o.a,o.b];
   if(!v.some(p=>p[0]>76&&p[0]<154))return [o];
   const s=v.map(p=>-p[2]),end=2206,start=Math.min(...s)<1982&&o.a[1]<9?1982:1948;
   if(Math.max(...s)<=start||Math.min(...s)>=end)return [o];
   if(Math.min(...s)>=start&&Math.max(...s)<=end)return [];
   let q=[],k=Math.min(...s)<start?start:end,lo=k===start;
   for(let i=0;i<v.length;i++){
     let p=v[i],r=v[(i+1)%v.length],a=lo?-p[2]<=k:-p[2]>=k,b=lo?-r[2]<=k:-r[2]>=k;
     if(a)q.push(p);
     if(a!==b&&(o.c||!i)){
       let h=lerp(p,r,(k+p[2])/(p[2]-r[2]));h[2]=-k;q.push(h)
     }
   }
   if(!o.c)return q.length===2&&Math.hypot(q[0][0]-q[1][0],q[0][2]-q[1][2])>1e-7?[{...o,a:q[0],b:q[1]}]:[];
   let out=[];
   for(let i=1;i<q.length-1;i++){
     const a=q[0],b=q[i],c=q[i+1],den=area(a,b,c);
     if(den>1e-8)out.push({...o,a,b,c,den})
   }
   return out
 }
 function register(cells,type,o){
   const p=o.c?[o.a,o.b,o.c]:[o.a,o.b],pad=o.c?.002:1.5,
         x=p.map(q=>q[0]),z=p.map(q=>q[2]);
   for(let i=Math.floor((Math.min(...x)-pad)/16);i<=Math.floor((Math.max(...x)+pad)/16);i++)
     for(let j=Math.floor((Math.min(...z)-pad)/16);j<=Math.floor((Math.max(...z)+pad)/16);j++){
       const c=cells.get(i*4096+j);
       if(c)(c[type]??=[]).push(o)
     }
 }
 function anchors(k,t,lamps){
   function find(z,band){
     const s=-z;let j=rows.findIndex(r=>r[0]>=s);
     let a=rows[j-1],b=rows[j],f=(s-a[0])/(b[0]-a[0]);
     if(band==='C')return lerp(a[1].slice(2,4),b[1].slice(2,4),f);
     const i=band==='W'?2:3,col=band==='W'?0:2;
     const edge=r=>r[i]?r[i].slice(col,col+2):r[1].slice(col*2,col*2+2);
     const [x,y]=lerp(edge(a),edge(b),f);return [x+(col?.206:-.206),y]
   }
   for(let [id,p]of lamps){
     const band=({13696:'W',13693:'E',17581:'W',17580:'W',17579:'W',17578:'W',45558:'C',38313:'E',17570:'E',17571:'E'})[id];
     if(!p||!band)continue;
     check(p[7]===1&&-p[2]>1948&&-p[2]<2206,'lamp '+id);
     let [x,y]=find(p[2],band);p[0]=x;p[1]=y+(band==='C'?.786:.195)
   }
   if(k===-16){
     for(let o of t.signs){
       if(o.lev!==1||!o.original)continue;
       if(o.original[0]===122.64){const [x,y]=find(o.z,'C');o.x=x;o.y=y+.78}
       if(o.original[0]===114.4){const [x,y]=find(o.z,'W');o.x=x;o.y=y+.195}
     }
     const [q,r,a]=t.lines.slice(1,4);
     check(q.pts[0][0]===125.58&&r.pts[0][0]===123.64&&a.pts[0][0]===121.35&&[q,r,a].every(l=>l.lev===1&&l.code==='1109'),'median paint');
     // TD 980049 was split into two snapped segments at the spurious hole.
     // Keep one chain and its real neighbour reference at the other tile.
     const mid=[a.pts[0],...L,q.pts[0]];
     q.pts=mid.reverse();q.next=a.before;t.lines.splice(3,1);
     r.pts=[r.pts[0],...Rr,r.pts.at(-1)];
   }
   if(k===4079){
     for(let o of t.signs){
       if(o.lev!==1||o.original?.[0]!==136.56)continue;
       let [x,y]=find(o.z,'E');o.x=x;o.y=y+.19
     }
   }
   if(k===4080){
     const q=t.guides.find(o=>o.id===191);
     check(q&&Math.abs(q.y-10.6021)<.01&&q.ends.length===1,'gantry');
     const top=sample(q.x,-q.z,0),dy=top-q.y,at=q.at;
     q.at=(u,h,z=0)=>at(u,h+dy,z);q.y=top;
     const u=q.ends[0][0],p=q.at(u,0,-.58),[x,y]=find(p[2],'E');
     q.ends=[[u+(x-p[0])/q.c,y+.19]];
     // Obsolete lip between the joined road and its sloping pavement.
     // The new inner kerb includes the full vertical face in this interval.
     const lip=p=>p.every(([x,y,z])=>x>131&&x<132&&y>4.8&&y<6&&z< -1986&&z> -1999);
     check(t.retaining.filter(lip).length===13,'old ramp lip');
     t.retaining=t.retaining.filter(p=>!lip)
   }
 }
 function attach(k,t,cells,lamps){
   const size=sizes.get(k);if(!size)return;
   check(t.triangles.length===size[0]&&t.edges.length===size[1],'tile '+k);
   const memo=new Map(),cut=o=>{if(o.lev!==1)return [o];if(!memo.has(o))memo.set(o,crop(o));return memo.get(o)};
   t.triangles=t.triangles.flatMap(cut);t.edges=t.edges.flatMap(cut);
   for(const c of cells.values()){
     c.tri=c.tri.flatMap(cut);if(c.edge)c.edge=c.edge.flatMap(cut)
   }
   for(const [owner,o]of list){
     if(k===owner)t.triangles.push(o);register(cells,'tri',o)
   }
   for(const [owner,o]of rim){
     if(k===owner)t.edges.push(o);register(cells,'edge',o)
   }
   anchors(k,t,lamps)
 }
 // Solid dividers and railings share their baselines with the drivable
 // faces. The thin deck rim is continuous even when facade streaming is off.
 const cement=[.59,.568,.533],lit=[.738,.715,.671],shade=[.435,.428,.407],dark=[.288,.28,.261],green=[.122,.325,.258],patina=[.216,.448,.368],steel=[.565,.578,.548];
 function district(d,t,detail,c){
   if(!sizes.has(t.key))return;
   for(const [k,type,a,b,w,label]of runs){
     if(k!==t.key)continue;
     const dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz);
     const pos=(q,u,h)=>[q[0]+u,q[1]+h,q[2]],start=(u,h)=>pos(a,u,h),end=(u,h)=>pos(b,u,h);
     const band=(u,h,v,y,color)=>d.quad(start(u,h),end(u,h),end(v,y),start(v,y),color);
     const wall=(u,h)=>{if(detail)c.wall([a[0]+u,a[2]],[b[0]+u,b[2]],Math.min(a[1],b[1])-.02,Math.max(a[1],b[1])+h)};
     if(type==='nose'){
       band(0,-.76,0,.182,shade);wall(0,.7);
       if(detail){
         const x=lerp(a,b,.5),p=(u,h,z=0)=>[x[0]+u,x[1]+h,x[2]+z];
         d.box(...p(0,.286),length*.84,.57,.39,cement);
         for(let f of [-1,1]){
           d.box(...p(0,.407,.201*f),.374,.513,.026,[.939,.806,.296]);
           for(let h of [.245,.419,.593])d.beam(p(-.155,h-.05,.22*f),p(.155,h+.05,.22*f),.033,[.169,.17,.159],false)
         }
       }
       continue
     }
     if(type==='centre'){
       const lip=w*.9,top=w*.665;
       band(-w,-.036,-w,.145,shade);band(-w,.145,-lip,.237,cement);band(-lip,.237,-top,.78,cement);
       band(-top,.78,top,.78,lit);
       band(top,.78,lip,.237,[.541,.537,.521]);band(lip,.237,w,.145,cement);band(w,.145,w,-.036,shade);
       if(detail){
         for(let f of [-1,1]){
           const x=f*lip;
           d.beam(start(x,.211),end(x,.211),.0068,shade,false);
           d.beam(start(f*(top+.003),.774),start(f*(w+.002),.08),.011,shade,false);
         }
       }
       wall(-w,.78);wall(w,.78);
       if(-a[2]===1840||-b[2]===2250){
        const p=-a[2]===1840?start:end;d.quad(p(-w,0),p(w,0),p(top,.78),p(-top,.78),cement)
       }
       continue
     }
     const side=Math.sign(w),v=w*.53;
     if(side>0){band(0,-.76,0,.195,cement);band(0,.195,w,.195,lit);band(w,.195,w,-.76,shade)}
     else{band(w,-.76,w,.195,shade);band(w,.195,0,.195,lit);band(0,.195,0,-.76,cement)}
     // Two continuous painted rails and a light galvanised intermediate bar.
     // Keep posts through the far LOD, omit their foot plates there.
     for(let h of [.462,.765,1.076]){
       if(!detail&&h===.765)continue;
       d.beam(start(v,h),end(v,h),h===1.076?.046:.034,h===.765?steel:h===1.076?patina:green,false)
     }
     let count=Math.max(1,Math.round(length/(label==='inner'?1.82:2.05)));
     for(let j=0;j<count;j++){
       const p=lerp(a,b,j/count);
       d.beam(pos(p,v,.173),pos(p,v,1.087),.049,green,false);
       if(detail===2){
         d.box(...pos(p,v,.219),.149,.049,.193,shade);
         d.box(...pos(p,v,.754),.118,.102,.127,green)
       }
     }
     wall(0,1.095)
   }
 }
 setup();
 return {attach,core,district}
})();
