/* Optional Lands Department 3D layer for the public HK Taxi fork.
 * Roads, taxi physics, traffic, fares and controls remain simulator-owned.
 */
(() => {
  'use strict';
  if (window.__landsdDemo) return;
  window.__landsdDemo = true;
  const base = new URL('./buildings/data/', location.href);
  if (base.origin !== location.origin) return;
  const renderMode=()=>document.documentElement.dataset.renderBudget;
  const config = matchMedia('(pointer: coarse)').matches
    ? {sky:560,near:102,budget:86*1048576}
    : {sky:900,near:153,budget:176*1048576};
  const stat=(key,v)=>{v=String(v);if(control.dataset[key]!==v)control.dataset[key]=v};
  const g2Cuts = (function surveyCuts(path,sha,edit){
 let table=null,ok=0,fail=0;
 const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 return {
  async load(){
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
   try{
    const r=await fetch(path,{credentials:'omit',redirect:'error',mode:'same-origin',signal:controller.signal});
    if(!r.ok)throw Error('Missing survey plan');
    const b=await r.arrayBuffer();
    if(await digest(b)!==sha)throw Error('Unexpected survey plan');
    const data=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
    stat('cutPlan',Object.keys(data).length);table=data
   }catch(e){stat('cutPlan','original');console.warn('Using original survey',e)}
   finally{clearTimeout(timer)}
  },
  async apply(tile,bytes,m){
   if(!table||!Object.hasOwn(table,tile.hash))return m;
   try{
    const plan=table[tile.hash];
    if(await digest(bytes)!==plan[0])throw Error('Survey has changed');
    const result=edit(m,plan);stat('cutTiles',++ok);return result
   }catch(e){stat('cutFallback',++fail);console.warn('Using unmodified model',tile.hash,e);return m}
  }
 }
})("./assets/fd524b00488241bf.bin","fd524b00488241bfba2081d831c1bd697ff45f29808f6ba8c78f4892c691a217",function editSurvey(m,plan){
 const [,nv,ni,faces,panels=[]]=plan,src=m.vertices,index=m.indices;
 if(m.expanded||nv*6!==src.length||ni!==index.length||!faces.length||panels.length%18)throw Error('Invalid shell dimensions');
 const q=10000000;
 let count=0,last=-1;
 for(const f of faces){
  if(!Number.isInteger(f[0])||f[0]<=last||f[0]>=ni/3||(f.length-1)%6)throw Error('Invalid shell index');
  count+=(f.length-1)/2;last=f[0]
 }
 const half=v=>{
  const e=(v>>10)&31,u=v&1023;
  if(e===31)throw Error('Invalid shell texture coordinate');
  return (v&32768?-1:1)*(e?(1+u/1024)*Math.pow(2,e-15):u/16777216)
 };
 const n=nv+count+panels.length/6;
 if(n>1600000)throw Error('Excessive shell vertex count');
 const v=new Float32Array(n*6),ids=new Uint32Array(ni-3*faces.length+count+panels.length/6);
 for(let i=0;i<src.length;i+=6){
  v[i]=src[i]/65535;v[i+1]=src[i+1]/65535;v[i+2]=src[i+2]/65535;
  v[i+3]=src[i+3];v[i+4]=half(src[i+4]);v[i+5]=half(src[i+5])
 }
 let j=0,at=0,end=nv;
 for(let f of faces){
  const pos=f[0]*3;
  if(pos>j){ids.set(index.subarray(j,pos),at);at+=pos-j}
  const a=index[pos]*6,b=index[pos+1]*6,c=index[pos+2]*6,slot=v[a+3];j=pos+3;
  if(slot!==v[b+3]||slot!==v[c+3]||slot===undefined)throw Error('Crossed survey materials');
  const cache=new Map();
  for(let k=1;k<f.length;k+=2){
   const u=f[k],w=f[k+1];
   if(!Number.isInteger(u)||!Number.isInteger(w)||u<0||w<0||u+w>q)throw Error('Bad survey point');
   if(u===q){ids[at++]=a/6;continue}
   if(w===q){ids[at++]=b/6;continue}
   if(u===0&&w===0){ids[at++]=c/6;continue}
   const key=u*(q+1)+w;
   if(cache.has(key)){ids[at++]=cache.get(key);continue}
   const i=end*6;cache.set(key,end);
   for(let h=0;h<6;h++)v[i+h]=h===3?slot:(u*v[a+h]+w*v[b+h]+(q-u-w)*v[c+h])/q;
   ids[at++]=end++
  }
 }
 ids.set(index.subarray(j),at);at+=ni-j;
 for(let k=0;k<panels.length;k+=6){
  const i=end*6;
  v[i]=panels[k]/q;v[i+1]=panels[k+1]/q;v[i+2]=panels[k+2]/q;
  v[i+3]=panels[k+5];v[i+4]=panels[k+3]/1000000;v[i+5]=panels[k+4]/1000000;
  if(!Number.isFinite(v[i]+v[i+1]+v[i+2]+v[i+4]+v[i+5]))throw Error('Invalid wall face');
  ids[at++]=end++
 }
 if(at!==ids.length)throw Error('Invalid shell count');
 return {expanded:true,vertices:v.slice(0,end*6),indices:end<65536?new Uint16Array(ids):ids,type:end<65536?'UNSIGNED_SHORT':'UNSIGNED_INT'}
});
  const grid = [
    [-.170706871,.377356441],[-.804569984,.021061628],
    [-.0210576552,.0187918674],[-.000027930895,.0320454994],
    [-.0640298405,-.0000483173689],[.0000279492182,.000553301126]
  ];
  const project = (east,south) => {
    const x=east*.001,z=south*.001;
    const d=i=>grid[0][i]+x*(grid[1][i]+x*grid[3][i]+z*grid[4][i])
      +z*(grid[2][i]+z*grid[5][i]);
    return [east+d(0),south+d(1)];
  };
  const worldBounds = b => {
    const p=[project(b[0],b[2]),project(b[0],b[5]),
      project(b[3],b[2]),project(b[3],b[5])];
    const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);
    return [Math.min(...xs),b[1],Math.min(...zs),
      Math.max(...xs),b[4],Math.max(...zs)];
  };
  const edge=96,cell=(i,j)=>i*4096+j;
  const distance=(x,z,b)=>Math.hypot(Math.max(0,b[0]-x,x-b[3]),
    Math.max(0,b[2]-z,z-b[5]));
  const eachCell=(x0,z0,x1,z1,fn)=>{
    for(let i=Math.floor(x0/edge);i<=Math.floor(x1/edge);i++)
      for(let j=Math.floor(z0/edge);j<=Math.floor(z1/edge);j++)fn(cell(i,j));
  };
  const host=document.getElementById('mk'),toolbar=document.getElementById('driveTools');
  if(!host||!toolbar)return;
  const control=document.createElement('button');
  control.type='button';control.className='icon';control.id='landsdToggle';
  control.textContent='HK 3D';
  control.style.cssText='width:61px!important;min-width:61px;height:44px;min-height:44px;font:700 12px/1.15 system-ui;letter-spacing:0;white-space:nowrap;border-left:1px solid #ffffff26!important';
  control.setAttribute('aria-label','切換地政總署 3D 建築。按 F8');
  control.setAttribute('aria-keyshortcuts','F8');
  control.setAttribute('aria-pressed','true');
  control.title='Government 3D buildings · 地政總署實景建築 · F8';
  toolbar.prepend(control);
  const status=document.createElement('span');
  status.id='landsdStatus';status.setAttribute('role','status');
  status.setAttribute('aria-live','polite');
  status.style.cssText='position:fixed;z-index:2147483000;left:max(12px,env(safe-area-inset-left));top:calc(max(8px,env(safe-area-inset-top)) + 56px);max-width:min(52vw,410px);display:none;padding:5px 9px;border-radius:7px;background:#08111ddd;color:#f5f7f9;border:1px solid #ffffff30;font:10px/1.35 system-ui;pointer-events:auto';
  const sourceLink=document.createElement('a');
  sourceLink.href='https://portal.csdi.gov.hk/csdi-webpage/doc/TNC';
  sourceLink.target='_blank';sourceLink.rel='noopener noreferrer';
  sourceLink.textContent='CSDI 來源及條款';
  sourceLink.title='香港特別行政區政府地政總署 · Common Spatial Data Infrastructure (CSDI) Portal';
  sourceLink.style.cssText='color:#ffe071';
  status.append(document.createTextNode('香港特區政府地政總署 · '),sourceLink);
  // Do not overlap the fare panel or obscure the rider's destination.
  const note=document.createElement('style');
  note.textContent='body.taxi-on:not(.taxi-phone) #landsdStatus{inset:auto auto 6px 50%!important;transform:translateX(-50%);max-width:min(96vw,495px)!important;font-size:11px!important}';
  document.head.append(note);
  host.append(status);
  const tripCredit=sourceLink.cloneNode(true);
  tripCredit.className='tripCredit';
  tripCredit.textContent='地政總署 · CSDI';
  tripCredit.setAttribute('aria-label',sourceLink.title+' · 來源及條款');
  document.getElementById('tdPhase')?.after(tripCredit);
  const message=t=>{if(status.dataset.message!==t){status.dataset.message=t;sourceLink.previousSibling.textContent='香港特區政府地政總署 · '+t+' · '}};
  const complete=t=>t.group?t.group.every(g=>!!g.parts[0].vao):!!t.parts[0].vao;
  let index=null,layer=null,failed=false,enabled=true,loadStart=false;
  const fail=err=>{
    if(failed)return;
    control.dataset.error=String(err?.message||err);
    failed=true;enabled=false;control.disabled=true;
    control.setAttribute('aria-pressed','false');
    control.style.background='#762b31';control.textContent='HK 3D!';
    message('暫時無法載入 · '+String(err?.message||err).slice(0,100));
    for(const world of index?.worlds||[])refresh(world);
    console.error('Lands Department web layer',err);
  };
  const refresh=world=>{
    if(!world?.cache)return;
    for(const entry of world.cache.values())entry.detail=-1;
    world.anchor=null;
  };
  // A projected overlap cannot identify a tower over its own podium.
  // Link the native plot to its exact survey owner across loading, evictions
  // and F8. Multi-file shells are usable only after their final piece is ready.
  const plots=new Map([
    [3995,'B313241351501063A0'],[3996,'B313261351202063A0'],
    [14445,'B367981548502063A0'],[14446,'B367451548401063A0'],[14447,'B368551548301063A0'],
    [14544,'B370311573002063A0'],[14531,'B370121572501063A0'],[14532,'B370501571601063A0'],
    [18737,'B375841567402063A0'],[18739,'B375861567001063A0'],[21202,'B367061539701063A0']
  ]);
  const owners=new Set(plots.values());
  class SurveyIndex{
    constructor(){this.cells=new Map();this.distant=new Map();this.ids=new Map();
      this.tiles=[];this.worlds=new Set();this.matches=new WeakMap();}
    near(x,z,r,map=this.cells){
      const found=new Set();
      eachCell(x-r,z-r,x+r,z+r,k=>{for(const m of map.get(k)||[])found.add(m)});
      return Array.from(found).filter(m=>(m.dist=distance(x,z,m.b))<r)
        .sort((a,b)=>a.dist-b.dist);
    }
    replacement(record){
      if(this.matches.has(record))return this.matches.get(record);
      const direct=plots.get(record.id);
      if(direct){
        const owner=this.ids.get(direct);
        return owner&&complete(owner.tile)?1:0;
      }
      const ring=record.ring;if(!ring?.length)return 0;
      const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
      const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...zs),b=Math.max(...zs);
      const x=(l+r)/2,z=(t+b)/2,seen=new Set();let found=false;
      eachCell(l-1,t-1,r+1,b+1,k=>{
        if(found)return;
        for(const m of this.cells.get(k)||[]){
          const q=m.b;
          if(seen.has(m.id))continue;
          seen.add(m.id);
          const w=Math.min(q[3],r)-Math.max(q[0],l),h=Math.min(q[5],b)-Math.max(q[2],t);
          if(w<=0||h<=0)continue;
          const area=w*h/Math.max(.1,(r-l)*(b-t));
          // Keep the simulator building until the replacement mesh has made
          // it to WebGL. The layer invalidates native district meshes when a
          // survey tile becomes resident so the handoff happens automatically.
          // A storey and a tower can share almost the entire footprint.
          // Reject a vertically disjoint podium even at 100% planar overlap.
          if(record.raised&&q[4]<record.bottom+.08*(record.top-record.bottom))continue;
          if((area>.38||(area>.15&&distance(x,z,q)<1.6))&&complete(m.tile)){
            found=true;break;
          }
        }
      });
      const result=found?1:0;
      this.matches.set(record,result);
      return result;
    }
  }
  const vertexSource=[
    '#version 300 es',
    'layout(location=0) in vec3 vertex;layout(location=1) in vec2 uv;layout(location=2) in float slot;',
    'uniform mat4 vp;uniform vec3 eye;uniform vec3 base;uniform vec3 size;uniform vec2 grid[6];',
    'flat out vec2 origin;out vec2 tex;out vec3 local;',
    'void main(){vec3 pos=vertex*size+base;float x=pos.x*.001,z=pos.z*.001;',
    'vec2 off=grid[0]+x*(grid[1]+x*grid[3]+z*grid[4])+z*(grid[2]+z*grid[5]);',
    'local=(pos-eye)+vec3(off.x,0.,off.y);origin=vec2(slot,0.);tex=uv;',
    'gl_Position=vp*vec4(local,1.);}'
  ].join('\n');
  const fragmentSource=[
    '#version 300 es','precision highp float;',
    'in vec2 tex;in vec3 local;flat in vec2 origin;uniform sampler2D image;',
    'uniform float horizon;uniform vec3 atlasInfo;uniform float night;uniform vec3 eye;out vec4 result;',
    "uniform highp sampler2D uShadow;",
    "uniform float uFullShade,uShadowOn;",
    "uniform mat4 uShadeMid,uShadeFar,uShadeRoof,uSunVp;",
    "const vec3 sun=normalize(vec3(-.645,.727,.236));",
    "vec3 vWorld;vec4 vShadow;",
    "float atlasEdge(vec3 p){",
    " return min(min(p.x,1.-p.x),min(p.y,1.-p.y));",
    "}",
    "// Receiver-plane bias in shadow texels, independent of the street gradient.",
    "float atlasVisibility(vec3 p,vec2 quadrant,float scale,vec3 n){",
    " vec2 local=p.xy*2048.-.5;",
    " vec2 base=floor(local+.5);",
    " vec2 rem=local-base;",
    " vec3 east=normalize(cross(vec3(0.,1.,0.),sun));",
    " vec3 north=cross(sun,east);",
    " float approach=dot(n,sun);",
    " vec2 slope=vec2(dot(n,east),dot(n,north))*scale/(1440.*(abs(approach)>.075?approach:.075));",
    " slope=clamp(slope,vec2(-.00035),vec2(.00035));",
    " float receiver=p.z-.032/1440.-.19*scale/1440.;",
    " float w=0.;",
    " // Separable subpixel weights avoid crawling along thin overhead structures.",
    " for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){",
    "  vec2 off=vec2(float(i),float(j)),d=off-rem;",
    "  vec2 tap=base+off+quadrant;",
    "  vec2 weights=max(vec2(0.),vec2(1.5)-abs(d));",
    "  float value=texelFetch(uShadow,ivec2(tap),0).r;",
    "  w+=step(receiver+dot(slope,off-rem),value)*weights.x*weights.y;",
    " }",
    " vec2 integral=2.5-abs(rem);",
    " return w/(integral.x*integral.y);",
    "}",
    "float distantVisibility(vec3 p){",
    " float edge=atlasEdge(p);",
    " if(edge<.005)return 1.;",
    " vec2 tex=(p.xy+vec2(0.,1.))*.5;",
    " float w=0.;",
    " for(int i=0;i<=1;i++)for(int j=0;j<=1;j++)",
    "  w+=step(p.z-.00017,textureLod(uShadow,tex+(vec2(i,j)-.5)/4096.,0.).r);",
    " return mix(1.,w*.25,smoothstep(.005,.14,edge));",
    "}",
    "float sunVisibility(vec3 n){",
    " if(uShadowOn<.5)return 1.;",
    " vec3 sc=vShadow.xyz*.5+.5;",
    " float edge=atlasEdge(sc);",
    " float near=1.;",
    " if(edge>.003)near=atlasVisibility(sc,vec2(0.),.037109375,n);",
    " if(edge>.125)return near;",
    " float mid=1.;",
    " if(uFullShade>.5){",
    "  vec3 q=(uShadeMid*vec4(vWorld,1.)).xyz*.5+.5;",
    "  float weight=atlasEdge(q);",
    "  if(weight>.004)mid=atlasVisibility(q,vec2(2048.,0.),.13378906,n);",
    "  if(weight<.128){",
    "   vec3 p=(uShadeFar*vec4(vWorld,1.)).xyz*.5+.5;",
    "   mid=mix(distantVisibility(p),mid,smoothstep(.004,.128,weight));",
    "  }",
    " }",
    " return mix(mid,near,smoothstep(.003,.125,edge));",
    "}",
    "float streetCover(){",
    " if(uFullShade<.5)return 0.;",
    " vec3 p=(uShadeRoof*vec4(vWorld,1.)).xyz*.5+.5;",
    " float edge=atlasEdge(p);",
    " if(edge<.015)return 0.;",
    " vec2 uv=.5+.5*p.xy;",
    " float z=textureLod(uShadow,uv,0.).r;",
    " float blocked=smoothstep(.6,2.2,(p.z-z)*1440.);",
    " float w=2.*blocked;",
    " for(int i=0;i<4;i++){",
    "  vec2 d=vec2((i==0||i==1)?.0048:-.0048,(i==0||i==2)?.0048:-.0048);",
    "  float ledge=textureLod(uShadow,uv+d,0.).r;",
    "  w+=smoothstep(1.4,4.,1440.*(p.z-ledge));",
    " }",
    " return w*(1./6.)*smoothstep(.015,.16,edge);",
    "}",
    'void main(){vec2 size=vec2(textureSize(image,0));float pitch=atlasInfo.x,columns=atlasInfo.y,gutter=atlasInfo.z;',
    'vec2 start=columns<.5?vec2(0.):vec2(mod(origin.x,columns),floor(origin.x/columns))*pitch+gutter;',
    'vec2 uv=(start+(pitch-2.*gutter)*fract(tex))/size;',
    'vec2 dx=(pitch-2.*gutter)*dFdx(tex)/size,dy=(pitch-2.*gutter)*dFdy(tex)/size;',
    'vec4 photo;',
    // Only the guarded Aberdeen entrance shell uses these negative slots.
    // The glass and its mullions stay on the sloped survey triangles.
    "if(origin.x < -8.5){",
    " bool soffit=origin.x < -9.5;",
    " float d=length(local);",
    " vec2 cell=soffit?tex/vec2(2.65,1.46):tex/vec2(1.18,.61);",
    " vec2 uvEdge=abs(fract(cell+.5)-.5);",
    " vec2 aa=max(fwidth(cell),vec2(.001));",
    " vec2 gap=(1.-smoothstep(vec2(.0028),vec2(.005)+aa*.63,uvEdge))*min(vec2(1.),vec2(.013)/aa);",
    " vec2 rnd=fract(floor(cell)*vec2(.12917,.10317));rnd+=dot(rnd,rnd.yx+19.19);",
    " float patina=fract((rnd.x+rnd.y)*rnd.x);",
    " float variation=.011*sin(tex.x*4.1+sin(tex.y*1.34))+.009*sin(tex.y*6.52+cos(tex.x*9.3))+.007*cos(tex.y*3.32+tex.x*18.2);",
    " float joint=max(gap.x,gap.y);",
    " float textureFade=(1.-smoothstep(16.,71.,d));",
    " float detail=(variation+(patina-.5)*.037-.092*joint)*textureFade;",
    " vec3 granite=vec3(.454,.463,.451)+detail;",
    " if(soffit){",
    "   float rib=1.-smoothstep(.012,.023+aa.x*.4,uvEdge.x);",
    "   granite=vec3(.306,.321,.333)+detail*.74-rib*.052*textureFade;",
    " }else{",
    "   float y=tex.y;",
    "   float toe=1.-smoothstep(.53,.56,y);",
    "   float coving=smoothstep(4.31,4.34,y);",
    "   float ledge=1.-smoothstep(.022,.04+.36*fwidth(y),abs(y-.56));",
    "   granite=mix(granite,vec3(.272,.291,.293)+detail*.65,max(toe,coving));",
    "   granite+=.059*ledge;",
    "   granite*=.74+.26*smoothstep(.09,.71,y);",
    "   granite*=1.-.24*smoothstep(2.91,4.55,y);",
    " }",
    " photo=vec4(granite,1.);",
    "}else if(origin.x < -7.5){",
    '  vec2 wall=vec2((tex.x+.08)/1.235,(tex.y-.14)/2.57);',
    '  vec2 edge=abs(fract(wall+.5)-.5);',
    '  vec2 frame=1.-smoothstep(vec2(.012),vec2(.019)+fwidth(wall)*.72,edge);',
    '  vec3 tint=vec3(.112,.153,.167)+.035*cos(tex.x*.77)+.03*tex.y;',
    '  photo=vec4(mix(tint,vec3(.255,.29,.29),max(frame.x,frame.y)),1.);',
    '}else if(origin.x < -4.5){',
    '  float dist=length(local);',
    '  float streak=.028*sin(tex.x*15.7+sin(tex.x*9.))+ .024*sin(tex.x*4.1+.45*sin(tex.y));',
    '  float patina=streak+.025*cos(34.*tex.x+sin(8.*tex.y))+.012*sin(19.*tex.y+11.*tex.x);',
    '  float face=origin.x < -6.5?.573:origin.x < -5.5?.774:.638;',
    '  float shade=1.-.23*smoothstep(9.,14.2,tex.y)*step(-5.5,origin.x);',
    '  face*=shade+patina*(1.-smoothstep(23.,83.,dist));',
    '  photo=vec4(face*vec3(1.,.98,.916),1.);',
    '}else if(origin.x < -1.5){',
    '  bool lobby=origin.x < -3.5;',
    '  float startY=origin.x < -2.5?5.69:5.85;',
    '  vec2 st=vec2((tex.x-.25)/1.235,(tex.y-startY)/(lobby?.957:.656));',
    '  vec2 width=max(fwidth(st),vec2(.002));',
    '  vec2 offset=abs(fract(st+.5)-.5);',
    '  vec2 band=vec2(.039,.036);',
    '  vec2 frame=clamp((band-offset)/width+.5,0.,1.)-clamp((-band-offset)/width+.5,0.,1.);',
    '  float shade=clamp((tex.y-startY)/6.5,0.,1.);',
    '  float pane=fract(sin(dot(floor(st),vec2(7.371,4.153)))*4021.39);',
    '  vec3 glass=mix(vec3(.19,.51,.60),vec3(.095,.235,.29),shade);',
    '  if(lobby)glass=vec3(.084,.169,.194);',
    '  glass+=.026*pane+.018*cos(tex.x*.8+tex.y*.5);',
    '  glass*=1.-.18*(1.-smoothstep(.0,.119,offset.y))-.12*(1.-smoothstep(.0,.09,offset.x));',
    '  photo=vec4(mix(glass,vec3(.91,.928,.912)*(lobby?.66:1.),max(frame.x,frame.y)),1.);',
    '}else if(origin.x<-.5){',
    '  vec2 cell=tex/vec2(1.52,1.16);',
    '  vec2 line=abs(fract(cell+.5)-.5);',
    '  vec2 joint=1.-smoothstep(vec2(.002),vec2(.007)+min(vec2(.056),.62*fwidth(cell)),line);',
    '  float mottling=.009*sin(tex.y*6.+sin(tex.x*6.))+.012*cos(tex.x*11.+.4*sin(tex.y*4.));',
    '  float rain=.013*sin(18.*tex.x+.7*sin(9.*tex.x))+.007*sin(37.*tex.x);',
    '  float tone=.49+.078*smoothstep(.12,.81,tex.y)-.067*smoothstep(2.9,5.5,tex.y);',
    '  tone+=(mottling+rain-.076*max(joint.x,joint.y))*(1.-smoothstep(12.,48.,length(local)));',
    '  photo=vec4(tone*vec3(1.,.983,.936),1.);',
    '}else{photo=textureGrad(image,uv,dx,dy);if(photo.a<.38)discard;}',
    'vec3 n=normalize(cross(dFdx(local),dFdy(local)));',
    'float lit=.936+.13*max(0.,dot(n,normalize(vec3(-.645,.727,.236))))+.05*n.y;',
    'float fog=smoothstep(35.,horizon,length(local));',
    'if(night>.5){',
    '  vec3 world=local+eye;vec2 wall=abs(n.x)>abs(n.z)?world.zy:world.xy;',
    '  vec2 cell=wall/vec2(3.1,3.25);vec2 id=floor(cell);vec2 edge=abs(fract(cell)-.5);',
    '  vec2 rnd=fract(id*vec2(.1031,.0973));rnd+=dot(rnd,rnd.yx+19.19);',
    '  float seed=fract((rnd.x+rnd.y)*rnd.x);',
    '  float room=(1.-smoothstep(.21,.28,edge.x))*(1.-smoothstep(.19,.25,edge.y));',
    '  float shine=step(-.25,origin.x)*(1.-step(1.5,night))*smoothstep(5.,9.,world.y)*step(.69,seed)*room*(1.-smoothstep(.16,.5,abs(n.y)))*(1.-smoothstep(140.,350.,length(local)));',
    '  vec3 glow=mix(vec3(.94,.674,.3),vec3(.54,.755,.94),step(.94,seed));',
    '  vec3 blue=photo.rgb*vec3(.267,.325,.466)+vec3(.02,.024,.043);',
    '  result=vec4(mix(blue+shine*glow*.56,vec3(.119,.155,.245),fog*.92),1.);return;',
    '}',
    "if(uShadowOn>.5){",
    " vWorld=local+eye;",
    " vShadow=uSunVp*vec4(vWorld,1.);",
    " float side=max(0.,dot(n,sun));",
    " float visibility=side>.015?sunVisibility(n):0.;",
    " vWorld+=n*.42;",
    " float cover=streetCover();",
    " float range=1.-smoothstep(uFullShade>.5?148.:28.,uFullShade>.5?330.:78.,length(local));",
    " float shade=visibility*side;",
    " vec3 sky=vec3(.80,.846,.925)*(.989+.083*n.y);",
    " vec3 light=sky*(1.-.173*cover)+vec3(.351,.307,.227)*shade;",
    " vec3 colour=mix(photo.rgb*lit,photo.rgb*light,range);",
    " result=vec4(mix(colour,vec3(.823,.876,.913),fog*.92),1.);return;",
    "}",
    'result=vec4(mix(photo.rgb*lit,vec3(.823,.876,.913),fog*.92),1.);}'
  ].join('\n');
  function makePipeline(gl){
    const p=gl.createProgram();
    for(const [kind,src] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]){
      const sh=gl.createShader(kind);gl.shaderSource(sh,src);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p,sh);gl.deleteShader(sh);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    const old=gl.getParameter(gl.CURRENT_PROGRAM);
    gl.useProgram(p);gl.uniform2fv(gl.getUniformLocation(p,'grid[0]'),grid.flat());
    gl.uniform1f(gl.getUniformLocation(p,'horizon'),config.sky+60);gl.useProgram(old);
    return {p,vp:gl.getUniformLocation(p,'vp'),eye:gl.getUniformLocation(p,'eye'),
      base:gl.getUniformLocation(p,'base'),size:gl.getUniformLocation(p,'size'),
      sunVp:gl.getUniformLocation(p,'uSunVp'),mid:gl.getUniformLocation(p,'uShadeMid'),far:gl.getUniformLocation(p,'uShadeFar'),
      roof:gl.getUniformLocation(p,'uShadeRoof'),shadow:gl.getUniformLocation(p,'uShadow'),
      direct:gl.getUniformLocation(p,'uShadowOn'),cascades:gl.getUniformLocation(p,'uFullShade'),
      night:gl.getUniformLocation(p,'night'),atlas:gl.getUniformLocation(p,'atlasInfo')};
  }
  const inView=(box,m,eye,pad=0)=>{
    for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
      let d=m[15]+sign*m[12+axis];
      for(let i=0;i<3;i++){
        const n=m[4*i+3]+sign*m[4*i+axis];
        d+=n*(box[i+(n>0?3:0)]-eye[i])+Math.abs(n)*pad;
      }
      if(d<-.15)return false;
    }
    return true;
  };
  const readTile=async(tile,signal)=>{
    const url=new URL(tile.hash.slice(0,2)+'/'+tile.hash+'.bin',base);
    if(url.origin!==location.origin||!url.pathname.startsWith(base.pathname))
      throw Error('Cross-origin map request blocked');
    const response=await fetch(url,{method:'GET',credentials:'omit',redirect:'error',
      referrerPolicy:'no-referrer',cache:'force-cache',signal});
    if(!response.ok)throw Error('HTTP '+response.status+' for public map tile');
    const data=new Uint8Array(await response.arrayBuffer());
    if(data.byteLength!==tile.bytes||data.byteLength>16*1024*1024)
      throw Error('Public map tile size mismatch');
    return data;
  };
  async function inflateMesh(bytes,offset,len,nv,ni){
    if(!('DecompressionStream' in window))throw Error('請用新版 Chrome、Edge 或 Safari');
    const stream=new Blob([bytes.subarray(offset,offset+len)]).stream()
      .pipeThrough(new DecompressionStream('gzip'));
    const raw=new Uint8Array(await new Response(stream).arrayBuffer());
    const width=nv<65536?2:4,required=nv*12+ni*width;
    if(raw.byteLength!==required)throw Error('Invalid surveyed mesh size');
    const vertices=new Uint16Array(nv*6);
    let pos=0;
    for(let f=0;f<6;f++){
      let sum=0;const start=pos;pos+=nv*2;
      for(let i=0;i<nv;i++){
        const d=raw[start+i]|(raw[start+nv+i]<<8);
        sum=(sum+d)&65535;vertices[i*6+f]=sum;
      }
    }
    const indices=width===2?new Uint16Array(ni):new Uint32Array(ni);
    let sum=0;
    for(let i=0;i<ni;i++){
      let d=0;
      for(let b=0;b<width;b++)d|=raw[pos+b*ni+i]<<(8*b);
      sum=width===2?(sum+d)&65535:(sum+d)>>>0;indices[i]=sum;
    }
    return {vertices,indices,type:width===2?'UNSIGNED_SHORT':'UNSIGNED_INT'};
  }
  const makeImage=(bytes,type)=>createImageBitmap(new Blob([bytes],{type}),{
    premultiplyAlpha:'none',colorSpaceConversion:'none'});
  function addTo(map,obj){
    eachCell(obj.b[0],obj.b[2],obj.b[3],obj.b[5],key=>{
      if(!map.has(key))map.set(key,[]);
      map.get(key).push(obj);
    });
  }
  async function loadIndex(){
    const response=await fetch(new URL('index.json',base),{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
    if(!response.ok)throw Error('Survey index unavailable');
    const manifest=await response.json();
    if(manifest.format!=='HTX1'||manifest.reference[0]!==836590||manifest.reference[1]!==813466||
       manifest.models!==22048||manifest.triangles!==16193212||
       !Array.isArray(manifest.tiles)||manifest.tiles.length!==2927)
      throw Error('Survey build is incomplete or incompatible');
    const out=new SurveyIndex();
    for(const [hash,rawBox,count,triangles,bytes,photo,rows] of manifest.tiles){
      if(!/^[0-9a-f]{20}$/.test(hash)||!Number.isInteger(count)||count<0||
         !Number.isInteger(triangles)||triangles<1||bytes>16*1024*1024||
         photo>16*1024*1024||!Array.isArray(rows)||rows.length>256)
        throw Error('Invalid survey tile');
      const tile={hash,b:worldBounds(rawBox),rawBase:rawBox.slice(0,3),
        rawSize:rawBox.slice(3).map((v,i)=>Math.max(.001,v-rawBox[i])),
        models:[],parts:[],triangles,bytes,photo};
      const part={tile,want:-1,level:-1,busy:false,failures:[0,0],retry:[0,0],bytes:0};
      tile.parts.push(part);out.tiles.push(tile);addTo(out.distant,tile);
      let materialSlot=0;
      for(const [id,box,slot,materials] of rows){
        if(typeof id!=='string'||box.length!==6||slot!==materialSlot||
           !Number.isInteger(materials)||materials<1||slot+materials>256)
          throw Error('Invalid survey material order');
        const model={id,b:worldBounds(box),slot,materials,tile,dist:Infinity};
        tile.models.push(model);addTo(out.cells,model);materialSlot+=materials;
        if(!out.ids.has(id))out.ids.set(id,model);
        else {
          const other=out.ids.get(id).tile;
          if(rows.length!==1||other.models.length!==1||other.b.some((v,i)=>v!==tile.b[i]))throw Error('Ambiguous building fragments');
          tile.group=other.group??=[other];tile.group.push(tile);
        }
      }
      if(materialSlot<1||count>rows.length)throw Error('Empty survey tile');
    }
    if(out.ids.size!==manifest.models)throw Error('Survey building count mismatch');
    return out;
  }
  // Replacing the native buildings must not recreate the terrain, street
  // furniture, collision walls or markings of the same 128 m district.
  function changed(world,entry){
    if(entry.plots)entry.plots.dirty=true;
    else{entry.detail=-1;world.anchor=null}
  }
  function refreshPlots(entry,data,position,renderer,initial){
    const batch=entry.plots;
    const decision=batch.records.map(record=>index.replacement(record));
    if(!initial&&entry.surveyState.every((pair,i)=>pair[1]===decision[i])){
      batch.dirty=false;return;
    }
    const visible=batch.records.filter((record,i)=>!decision[i]);
    const points=new MeshBuilder,owned=[];
    appendDistrictPlots(entry.t,data,entry.detail,position,renderer,points,owned,visible);
    if(owned.length)throw Error('Unexpected facade owner in native plots');
    const box=batch.streetBounds.slice(),v=points.v;
    for(let p=0;p<v.length;p+=12){
      for(let a=0;a<3;a++){
        const x=v[p+a];
        if(x<box[a])box[a]=x;
        if(x>box[a+3])box[a+3]=x;
      }
    }
    const old=batch.handle.mesh;
    batch.handle.mesh=v.length?points.upload(renderer.gl):null;
    entry.bounds=box;
    entry.surveyState=batch.records.map((r,i)=>[r,decision[i]]);
    batch.dirty=false;
    if(old)renderer.dispose(old);
  }
  class Buildings{
    constructor(idx,gl){
      this.idx=idx;this.gl=gl;this.detail=new IslandNearViews(gl,control);this.pipe=makePipeline(gl);this.blocks=[];
      this.ready=[];this.queue=[];this.loading=0;this.active=new Set();
      this.last=0;this.reads=0;this.drawn=0;this.errors=0;
      this.dirty=new Set();this.refreshPending=false;
      this.ext=gl.getExtension('EXT_texture_filter_anisotropic');this.bytes=0;
    }
    refreshNative(tile){
      if(tile.models.some(m=>owners.has(m.id))){
        // Do not wait for the general coalescing timer at the landmark.
        for(const world of this.idx.worlds)for(const entry of world.cache.values()){
          if(entry.landmarkOwners?.some(t=>t===tile||tile.group?.includes(t))){
            changed(world,entry);
          }
        }
      }
      this.g2Version=(this.g2Version||0)+1;
      this.dirty.add(tile);
      if(this.refreshPending)return;
      this.refreshPending=true;
      setTimeout(()=>{
        this.refreshPending=false;
        for(const world of this.idx.worlds){
          for(const entry of world.cache.values()){
            // Rebuild only districts containing potentially changed plots.
            for(const block of this.dirty){
              const a=entry.bounds,b=block.b;
              if(a[0]>b[3]||a[3]<b[0]||a[2]>b[5]||a[5]<b[2])continue;
              // Do not rebuild the whole district for atlas swaps or for a
              // tile that changes none of its actual replacement decisions.
              if(entry.surveyState?.some(([r,was])=>this.idx.replacement(r)!==was)){
                changed(world,entry);
              }
              break;
            }
          }
        }
        this.dirty.clear();
      },300);
    }
    drop(c){
      const gl=this.gl;
      this.detail.drop(c);
      if(c.vao)gl.deleteVertexArray(c.vao);
      if(c.buffer)gl.deleteBuffer(c.buffer);
      if(c.ebo)gl.deleteBuffer(c.ebo);
      if(c.texture)gl.deleteTexture(c.texture);
      this.bytes-=c.bytes;
      this.refreshNative(c.tile);
      this.active.delete(c);c.vao=c.buffer=c.ebo=c.texture=c.preview=null;c.level=-1;c.bytes=0;
      this.idx.matches=new WeakMap();
    }
    async decode(c,level){
      c.busy=true;let queued=false;
      try{
        if(level===0&&c.level===1&&c.preview){
          // Evict only the large atlas. Keep the VAO, building and original
          // 96px preview, so no hole or fetch occurs during a handover.
          const thumb=c.preview;
          const bitmap=await makeImage(thumb.bytes,thumb.type);
          if(c.want!==0){bitmap.close();return}
          this.ready.push({c,bitmap,level:0,side:96,cols:thumb.cols,gutter:4});
          queued=true;
        }else if(level===0){
          const bytes=await readTile(c.tile);
          if(c.want<0)return;
          const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
          if(String.fromCharCode(...bytes.subarray(0,4))!=='HTX1')throw Error('Bad tile signature');
          const nv=v.getUint32(4,true),ni=v.getUint32(8,true),length=v.getUint32(12,true);
          const slots=v.getUint8(16)+1,alpha=v.getUint8(17);
          const detailSize=v.getUint8(18)*16,detailColumns=v.getUint8(19);
          if(!nv||ni!==c.tile.triangles*3||slots>256||alpha>1||
             detailSize<128||detailSize>352||detailColumns<1||detailColumns>16||
             20+length>=bytes.length)throw Error('Bad web mesh header');
          let mesh=await inflateMesh(bytes,20,length,nv,ni);
          if(IslandOpenings.matches(c.tile.hash)){
            mesh=IslandOpenings.cut(c.tile,bytes,mesh,typeof islandBoreCuts==='undefined'?null:islandBoreCuts);
            if(c.tile.hash===IslandOpenings.target)control.dataset.boreFaces=String(mesh.indices.length/3);
            stat('opening'+c.tile.hash.slice(0,7).toUpperCase(),mesh.indices.length/3);
          }
          if(c.want<0)return;
          c.g2Alpha=!!alpha;
          mesh=await g2Cuts.apply(c.tile,bytes,mesh);
          if(c.want<0)return;
          const preview={bytes:bytes.slice(20+length),type:alpha?'image/webp':'image/jpeg',cols:Math.min(16,slots)};
          const bitmap=await makeImage(preview.bytes,preview.type);
          if(c.want<0){bitmap.close();return}
          c.preview=preview;
          c.tile.cache={detailSide:detailSize,detailColumns,cost:Math.ceil(slots/detailColumns)*detailColumns*detailSize*detailSize*16/3};
          this.ready.push({c,mesh,bitmap,level:0,side:96,cols:Math.min(16,slots),gutter:4});
          queued=true;this.reads++;
        }else if(level===1&&c.level===0){
          const tile=c.tile,url=new URL(tile.hash.slice(0,2)+'/'+tile.hash+'.webp',base);
          if(url.origin!==location.origin||!url.pathname.startsWith(base.pathname))
            throw Error('Cross-origin photo request blocked');
          const response=await fetch(url,{credentials:'omit',redirect:'error',
            referrerPolicy:'no-referrer',cache:'force-cache'});
          if(!response.ok)throw Error('HTTP '+response.status+' for high-resolution photographs');
          const bytes=new Uint8Array(await response.arrayBuffer());
          if(bytes.byteLength!==tile.photo||bytes.byteLength>16*1024*1024)
            throw Error('High-resolution photograph size mismatch');
          if(c.want<1)return;
          const bitmap=await makeImage(bytes,'image/webp');
          if(c.want<1){bitmap.close();return}
          this.ready.push({c,bitmap,level:1,side:tile.cache.detailSide,
            cols:tile.cache.detailColumns,gutter:8});
          queued=true;this.reads++;
        }
      }catch(err){
        // A network failure in one cell must not disable other districts.
        c.retry[level]=performance.now()+[1250,5400,30000,120000][Math.min(3,c.failures[level]++)];
        stat('retryCount',++this.errors);
        console.warn('Building fallback',c.tile.hash,level,err);
      }finally{if(!queued)c.busy=false;this.loading--;this.pump()}
    }
    pump(){
      while(this.queue.length&&this.loading<(renderMode()==='low'?1:3)&&this.ready.length<8){
        const c=this.queue.shift(),level=c.level<0?0:c.want;
        if(c.busy||c.want<0||c.retry[level]>performance.now()||c.level===level)continue;
        this.loading++;this.decode(c,level);
      }
    }
    update(x,z,matrix,eye){
      for(const tile of this.blocks)tile.parts[0].want=-1;
      this.blocks=this.idx.near(x,z,config.sky+50,this.idx.distant);
      this.queue=[];let remainingBytes=config.budget;
      const mode=renderMode(),near=mode==='low'?0:mode==='medium'?Math.min(72,config.near):config.near;
      const now=performance.now();
      for(const tile of this.blocks){
        const c=tile.parts[0],d=tile.dist;
        const front=inView(tile.b,matrix,eye,39);
        if(front)c.seen=now;
        // Keep a full circle at street range, and previously visible blocks
        // during short glances. Reject distant backwards loads on entry.
        c.want=d<config.sky+(c.vao?45:0)&&(front||d<234||now-c.seen<3500)?0:-1;
        const high=near>0&&d<near+(c.level===1?36:0)&&(front||d<68||(c.level===1&&now-c.seen<2400));
        if(c.want===0&&high&&tile.cache&&tile.cache.cost<=remainingBytes){
          c.want=1;remainingBytes-=tile.cache.cost;
        }
        const level=c.level<0?0:c.want;
        if(c.want>=0&&c.level!==c.want&&!c.busy&&now>=c.retry[level]){
          c.priority=c.level===1?-1:d+(c.vao?26:0)+(front?0:105);
          this.queue.push(c);
        }
      }
      this.retire=true;
      this.queue.sort((a,b)=>a.priority-b.priority);this.pump();
    }
    upload(item){
      const {c,bitmap,level,mesh}=item,gl=this.gl;
      c.busy=false;
      if(c.want<level||level===0&&c.level===1&&c.want!==0){bitmap.close();return}
      c.retry[level]=c.failures[level]=0;
      if(!c.vao){
        c.geom=mesh.vertices.byteLength+mesh.indices.byteLength;
        c.vao=gl.createVertexArray();gl.bindVertexArray(c.vao);
        c.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,c.buffer);
        gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);
        c.ebo=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,c.ebo);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
        for(const a of [0,1,2])gl.enableVertexAttribArray(a);
        if(mesh.expanded){
          gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);
          gl.vertexAttribPointer(1,2,gl.FLOAT,false,24,16);
          gl.vertexAttribPointer(2,1,gl.FLOAT,false,24,12);
        }else{
          gl.vertexAttribPointer(0,3,gl.UNSIGNED_SHORT,true,12,0);
          gl.vertexAttribPointer(1,2,gl.HALF_FLOAT,false,12,8);
          gl.vertexAttribPointer(2,1,gl.UNSIGNED_SHORT,false,12,6);
        }
        c.count=mesh.indices.length;c.type=mesh.type;
        this.detail.prepare(c,mesh);
        c.texture=gl.createTexture();this.active.add(c);
        this.idx.matches=new WeakMap();
        this.refreshNative(c.tile);
      }
      gl.bindTexture(gl.TEXTURE_2D,c.texture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);
      gl.generateMipmap(gl.TEXTURE_2D);
      if(this.ext)gl.texParameterf(gl.TEXTURE_2D,this.ext.TEXTURE_MAX_ANISOTROPY_EXT,level?2:1);
      this.bytes-=c.bytes||0;
      c.bytes=c.geom+bitmap.width*bitmap.height*5.34;
      this.bytes+=c.bytes;
      c.atlas={side:item.side,cols:item.cols,gutter:item.gutter};c.level=level;
      bitmap.close();
    }
    // The renderer submits the district mesh first. Commit completed
    // buildings before the district chooses its native mesh for this frame.
    // Promoting during draw used to submit both facades for one frame.
    prepare(){
      if(this.retire){
        this.retire=false;
        for(const c of this.active)if(c.want<0&&!c.busy)this.drop(c);
      }
      if(!this.ready.length)return;
      const gl=this.gl,active=gl.getParameter(gl.ACTIVE_TEXTURE);
      const vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING),buffer=gl.getParameter(gl.ARRAY_BUFFER_BINDING);
      gl.activeTexture(gl.TEXTURE0);
      const texture=gl.getParameter(gl.TEXTURE_BINDING_2D);
      try{
        const mode=renderMode(),limit=mode==='low'?1:mode==='medium'?2:4;
        for(let i=0;i<limit&&this.ready.length;i++)this.upload(this.ready.shift());
        this.pump();
      }finally{
        gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        gl.bindTexture(gl.TEXTURE_2D,texture);gl.activeTexture(active);
      }
    }
    draw(renderer){
      const gl=this.gl,pipe=this.pipe;
      if(gl.getParameter(gl.CURRENT_PROGRAM)!==renderer.program)return;
      const eye=gl.getUniform(renderer.program,renderer.u.uEye);
      const matrix=gl.getUniform(renderer.program,renderer.u.uVP);
      if(!eye||!matrix)throw Error('Simulator camera changed');
      if(performance.now()-this.last>220){
        const focus=renderer.islandCamera?.eye||eye;
        this.update(focus[0],focus[2],matrix,eye);this.last=performance.now();
      }
      const active=gl.getParameter(gl.ACTIVE_TEXTURE),vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING);
      const buffer=gl.getParameter(gl.ARRAY_BUFFER_BINDING),cull=gl.isEnabled(gl.CULL_FACE);
      gl.activeTexture(gl.TEXTURE0);const texture=gl.getParameter(gl.TEXTURE_BINDING_2D);
      let restoreSun=false,unit1;
      let drawn=0,models=0;
      try{
        gl.useProgram(pipe.p);gl.disable(gl.CULL_FACE);
        gl.uniformMatrix4fv(pipe.vp,false,matrix);gl.uniform3fv(pipe.eye,eye);
        const night=document.documentElement.dataset.driveTime==='night';
        gl.uniform1f(pipe.night,night?1:0);
        const shade=!night&&!renderer.orthoHeight&&renderer.shadows&&renderer.lightNear&&renderer.shadow&&!this.shadowFailed&&renderMode()!=="low";
        const broad=shade&&renderer.detail&&renderer.shadeMid&&renderer.shadeFar&&renderer.shadeRoof;
        gl.uniform1f(pipe.direct,shade?1:0);gl.uniform1f(pipe.cascades,broad?1:0);
        gl.uniform1i(pipe.shadow,shade?1:0);
        if(shade){
          gl.activeTexture(gl.TEXTURE1);unit1=gl.getParameter(gl.TEXTURE_BINDING_2D);restoreSun=true;
          gl.bindTexture(gl.TEXTURE_2D,renderer.shadow);gl.activeTexture(gl.TEXTURE0);
          gl.uniformMatrix4fv(pipe.sunVp,false,renderer.lightNear);
          if(broad){
            gl.uniformMatrix4fv(pipe.mid,false,renderer.shadeMid.vp);
            gl.uniformMatrix4fv(pipe.far,false,renderer.shadeFar.vp);
            gl.uniformMatrix4fv(pipe.roof,false,renderer.shadeRoof.vp);
          }
        }
        stat("surveyLight",broad?"full":shade?"near":"off");
        this.detail.frame(eye,matrix,inView,performance.now());
        for(const tile of this.blocks){
          const c=tile.parts[0];
          if(!c.vao||!complete(tile)||!inView(tile.b,matrix,eye))continue;
          gl.bindVertexArray(c.vao);
          gl.uniform3fv(pipe.base,tile.rawBase);gl.uniform3fv(pipe.size,tile.rawSize);
          const portal=night&&tile.hash===IslandOpenings.target;
          if(portal)gl.uniform1f(pipe.night,2);
          this.detail.draw(c,pipe);
          if(portal)gl.uniform1f(pipe.night,1);
          drawn++;models+=tile.models.length;
        }
      }finally{
        gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        if(restoreSun){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,unit1);gl.activeTexture(gl.TEXTURE0)}
        gl.bindTexture(gl.TEXTURE_2D,texture);gl.activeTexture(active);
        if(cull)gl.enable(gl.CULL_FACE);gl.useProgram(renderer.program);
      }
      stat('detailDraws',this.detail.draws);
      stat('drawn',drawn);stat('visible',models);
      stat('resident',this.active.size);
      stat('pending',this.queue.length+this.ready.length+this.loading);
      stat('mib',((this.bytes+this.detail.live)/1048576).toFixed(1));
      stat('reads',this.reads);
      if(status.style.display!=='block')status.style.display='block';
      message(enabled?'HK 3D':'原遊戲建築');
    }
  }
function makeCasters(gl){
 const program=gl.createProgram(),source=[
  vertexSource,
  ['#version 300 es','precision highp float;',
   'in vec2 tex;flat in vec2 origin;uniform sampler2D image;uniform vec3 atlasInfo;',
   'void main(){',
   'if(atlasInfo.x>0.&&origin.x>=0.){',
   'vec2 wh=vec2(textureSize(image,0));float pitch=atlasInfo.x,c=atlasInfo.y,g=atlasInfo.z;',
   'vec2 b=vec2(mod(origin.x,c),floor(origin.x/c))*pitch+g;',
   'vec2 uv=(b+(pitch-2.*g)*fract(tex))/wh;',
   'if(textureLod(image,uv,0.).a<.38)discard;',
   '}}'].join('\n')
 ];
 for(let i=0;i<2;i++){
  const h=gl.createShader(i?gl.FRAGMENT_SHADER:gl.VERTEX_SHADER);
  gl.shaderSource(h,source[i]);gl.compileShader(h);
  if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));
  gl.attachShader(program,h);gl.deleteShader(h)
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const loc=k=>gl.getUniformLocation(program,k);
 const vp=loc('vp'),base=loc('base'),size=loc('size'),atlas=loc('atlasInfo'),image=loc('image'),warp=loc('grid[0]');
 const coefficients=grid.flat(),origin=[0,0,0];
 return (renderer,matrix,near,layer)=>{
  let draws=0,triangles=0;
  try{
   gl.useProgram(program);gl.uniform1i(image,4);gl.activeTexture(gl.TEXTURE4);
   gl.uniform2fv(warp,coefficients);gl.uniformMatrix4fv(vp,false,matrix);
   for(const c of layer.active){
    const t=c.tile;
    if(!c.vao||!c.count||!inView(t.b,matrix,origin,.2)||!complete(t))continue;
    const a=c.atlas;
    gl.uniform3fv(base,t.rawBase);gl.uniform3fv(size,t.rawSize);
    gl.uniform3f(atlas,c.g2Alpha?a.side:0,a.cols,a.gutter);
    if(c.g2Alpha)gl.bindTexture(gl.TEXTURE_2D,c.texture);
    gl.bindVertexArray(c.vao);
    gl.drawElements(gl.TRIANGLES,c.count,gl[c.type],0);
    draws++;triangles+=c.count/3
   }
  }finally{
   gl.useProgram(renderer.depth);gl.bindVertexArray(null);
   gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,renderer.streetTextures[8])
  }
  if(near){stat('shadowTiles',draws);stat('shadowFaces',triangles)}
  else stat('broadShadowTiles',draws);
 }
}
function castSurvey(renderer,matrix,near){
 if(!enabled||!layer||renderer.gl!==layer.gl||renderer.orthoHeight||
   renderMode()==='low'||document.documentElement.dataset.driveTime==='night'||layer.shadowFailed)return;
 try{
  const draw=layer.castDepth??=makeCasters(renderer.gl);
  draw(renderer,matrix,near,layer)
 }catch(e){layer.shadowFailed=true;stat('shadowFallback',1);console.warn('Standard shadows retained',e)}
}
  async function initialise(){
    if(loadStart)return;loadStart=true;
    [index]=await Promise.all([loadIndex(),g2Cuts.load()]);
    const frontages=new Map(index.tiles.map(tile=>[tile.hash,tile]));
    IslandLandmarks.connect(key=>enabled&&frontages.has(key)&&complete(frontages.get(key)));
    const original=window.buildDistrictTile,update=DistrictWorld.prototype.update;
    const draw=Renderer.prototype.draw,worldState=new WeakMap(),seen=new WeakSet();
    if(typeof original!=='function'||typeof update!=='function'||typeof draw!=='function')
      throw Error('Simulator renderer is not ready');
    let replaced=0;
    let buildCalls=0,buildingTests=0,worldUpdates=0;
    const setButton=()=>{
      control.setAttribute('aria-pressed',String(enabled));
      control.style.background=enabled?'#fbd965':'#233543';
      control.style.color=enabled?'#12202b':'#f5f7f9';
      control.textContent=enabled?'HK 3D':'Original';
    };
    control.onclick=()=>{
      enabled=!enabled;setButton();
      if(!enabled)message('原遊戲建築');
      for(const w of index.worlds)refresh(w);
    };
    addEventListener('keydown',event=>{
      if(event.code==='F8'&&!event.repeat){control.click();event.preventDefault()}
    },true);
    window.buildDistrictTile=function(tile,data,...args){
      buildCalls++;
      control.dataset.buildCalls=String(buildCalls);
      if(!enabled||!tile.buildings?.length)return original.call(this,tile,data,...args);
      const originalBuildings=tile.buildings,surveyState=[];
      // Tin Hau's car park trims the completed district mesh. Keep its
      // original combined pass, as well as any non-WebGL fallback.
      const split=!(tile.i===9&&tile.j===-20)&&args[2]?.gl&&!args[2].gl.isSoftware;
      const records=[];
      tile.buildings=originalBuildings.filter(record=>{
        buildingTests++;
        const plot=data.foundationPlot?.get(record.id)??record.id;
        if(data.facades?.byPlot?.has(plot)||record.hall)return true;
        const why=index.replacement(record);surveyState.push([record,why]);
        if(split)records.push(record);
        if(!why)return !split;
        if(!seen.has(record)){seen.add(record);replaced++}
        return false;
      });
      control.dataset.replaced=String(replaced);
      control.dataset.buildingTests=String(buildingTests);
      try{
        const entry=original.call(this,tile,data,...args);entry.surveyState=surveyState;
        if(records.length){
          // The renderer draws and releases these alongside its existing fallback
          // meshes, including shadows and LOD eviction. Never keep a second VAO.
          const handle={model:{low:false},mesh:null};
          entry.plots={records,handle,streetBounds:entry.bounds.slice(),dirty:false};
          entry.mesh.fallback.push(handle);
          refreshPlots(entry,data,args[1],args[2],true);
        }
        for(const record of originalBuildings)if(plots.has(record.id)){
          const owner=index.ids.get(plots.get(record.id));
          if(owner)(entry.landmarkOwners??=[]).push(owner.tile);
        }
        return entry;
      }finally{tile.buildings=originalBuildings}
    };
    window.buildDistrictTile=LandsTerrain.wrap(window.buildDistrictTile,()=>enabled,control.dataset);
    const terrain=(attempt=0)=>fetch(new URL('./contrib/landsd-buildings/addon/island/hills.bin',location.href),
      {credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'})
      .then(r=>{if(!r.ok)throw Error('Terrain HTTP '+r.status);return r.blob()})
      .then(blob=>LandsTerrain.load(blob))
      .then(()=>{
        control.dataset.terrainReady='true';
        if(enabled)for(const world of index.worlds)refresh(world);
      }).catch(err=>{
        stat('terrainRetries',attempt+1);
        console.warn('Using original Island terrain',err);
        if(attempt<2)setTimeout(()=>terrain(attempt+1),1800*(attempt+1));
      });
    terrain();
    DistrictWorld.prototype.update=function(renderer,position,force,...rest){
      worldUpdates++;if(worldUpdates%30===1)stat('worldUpdates',worldUpdates);
      index.worlds.add(this);
      if(enabled&&layer&&layer.gl===renderer.gl){
        try{layer.prepare()}catch(err){fail(err)}
      }
      if(!worldState.has(this)||worldState.get(this)!==enabled){
        worldState.set(this,enabled);refresh(this);force=true;
      }
      renderer.g2Pass=castSurvey;
      renderer.g2Version=enabled?(layer?.g2Version||0)+1:0;
      const result=update.call(this,renderer,position,force,...rest);
      if(enabled)for(const entry of this.cache.values()){
        if(!entry.plots?.dirty)continue;
        try{refreshPlots(entry,this.data,position,renderer,false)}
        catch(err){fail(err);break}
      }
      return result;
    };
    Renderer.prototype.draw=function(mesh,model,depth,...rest){
      const value=draw.call(this,mesh,model,depth,...rest);
      if(enabled&&mesh?.district&&!depth&&!this.orthoHeight){
        try{if(!layer||layer.gl!==this.gl)layer=new Buildings(index,this.gl);layer.draw(this)}
        catch(err){fail(err)}
      }
      return value;
    };
    setButton();
    control.dataset.models=String(index.ids.size);
    control.dataset.tiles=String(index.tiles.length);
  }
  initialise().catch(fail);
})();
