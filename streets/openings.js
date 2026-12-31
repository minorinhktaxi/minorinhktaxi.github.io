// Re-use the two surveyed bores on the streamed LandsD shell too.
// The main game's paged and fallback openings already use islandBoreCuts.
// Protect the exact triangle order and UVs. Do NOT attach these indices to
// a new survey, an exterior sibling, the lining, terrain, or a collision mesh.
const IslandOpenings=(()=>{
 'use strict';
 const target='ad9c20cddece67fa9eb0',id='B365271273301063A0';
 const half=value=>{
  const e=value>>10&31, m=value&1023;
  return (value&32768?-1:1)*(e?(1+m/1024)*Math.pow(2,e-15):m/16777216);
 };
 const check=(x,reason)=>{if(!x)throw Error('Portal surface mismatch: '+reason)};
 const matches=key=>key===target||Object.hasOwn(IslandShellCuts,key);
 // The south-facing return has two inward kinks. Interpolate between its
 // surveyed lower and upper arrises, leaving all perimeter vertices fixed.
 // Coordinates are in the local frame at the end of road 5534. Neither the
 // retained liner aperture nor the driving / collision meshes change here.
 function flank(src,vertices,v){
   const a=6*v;
   const u=src[a],h=src[a+1],w=src[a+2];
   if(!(u===32239&&h===5189&&w===27394||u===31618&&h===2612&&w===28312))return;
   const x=-99.491+102.565*u/65535, z=705.754+137.364*w/65535;
   const east=x*.001,south=z*.001;
   const X=x-.170706871+east*(-.804569984-east*.000027930895-south*.0640298405)+south*(-.0210576552+south*.0000279492182)+53.25;
   const Z=z+.377356441+east*(.021061628+east*.0320454994-south*.0000483173689)+south*(.0187918674+south*.000553301126)-758.76;
   const y=17.452+40.878*h/65535-17.9723077;
   const len=Math.hypot(3.03,5.6),s=(-3.03*X+5.6*Z)/len,l=(5.6*X+3.03*Z)/len;
   const low=5.149+(6.516-5.149)*(s+.346)/(5.39+.346);
   const t=(s-.651)/(5.396-.651);
   const high=6.619+(7.442-6.619)*t,top=5.543+(4.118-5.543)*t;
   const delta=low+(high-low)*(y+.47)/(top+.47)-l;
   check(delta>.35&&delta<.78,'wing profile');
   vertices[a]+=5.6*delta/len/102.565;
   vertices[a+2]+=3.03*delta/len/137.364;
 }
 // South portal, B365271273301063A0 only. IDs use the pre-cut survey order.
 // These are the outward-facing glass panes and concrete ribs on either
 // side of the glazed gallery. Keep the highway lining and the other three
 // buildings in this tile on their original materials.
 function finish(i){
   if((i>=4&&i<=8)||(i>=148&&i<=153)||(i>=308&&i<=318))return -2;
   if(i>=388&&i<=396)return -3;
   if(i===397||i===398)return -4;
   if(i>=661&&i<=664)return -8;
   if((i>=141&&i<=144)||(i>=162&&i<=183)||(i>=284&&i<=287)||
      (i>=290&&i<=303)||(i>=319&&i<=326))return -5;
   if((i>=117&&i<=140)||(i>=258&&i<=283)||(i>=154&&i<=157)||
      (i>=304&&i<=307))return -6;
   if((i>=77&&i<=96)||(i>=488&&i<=501))return -7;
   if((i>=145&&i<=147)||(i>=184&&i<=235)||(i>=346&&i<=354)||
      (i>=380&&i<=387)||(i>=651&&i<=658)||(i>=665&&i<=684))return -1;
   return 0;
 }
 function cut(tile,bytes,mesh,plan){
   if(!matches(tile.hash))return mesh;
   const legacy=tile.hash===target;
   const extraPlan=legacy?null:IslandShellCuts[tile.hash];
   const rows=legacy?plan?.parts?.[0]?.rows:extraPlan.rows;
   if(legacy){
     check(plan?.id===id&&tile.models[0].id===id&&rows?.length===33&&plan.parts[0].n===2319,'survey');
     check(bytes.length===48120&&mesh.vertices.length===3672*6&&mesh.indices.length===5724,'size');
   }else{
     check(tile.models.length===1&&tile.models[0].id===extraPlan.ids[0]&&rows.length>0,'survey');
     check(bytes.length===extraPlan.length&&mesh.vertices.length===extraPlan.vertices*6&&mesh.indices.length===extraPlan.faces*3,'size');
   }
   let hash=2166136261;
   for(const b of bytes)hash=Math.imul(hash^b,16777619);
   check((hash>>>0)===(legacy?432445991:extraPlan.check),'checksum');
   const src=mesh.vertices,ix=mesh.indices,n=src.length/6;
   const material=i=>!legacy?0:(i===288||i===289||(i>=332&&i<=345)||(i>=355&&i<=379))?-1:finish(i);
   const fragments=new Map(rows);
   const add=rows.reduce((sum,row)=>sum+row[1].length/3,0);
   check(!legacy||add===450,'legacy cut');
   // Split by face only for the named finish. Shared positions and
   // interpolation weights must be bit-identical to the cut shell.
   let rim=0;
   if(legacy)for(let i=0;i<773;i++)if(material(i)&&!fragments.has(i))rim+=3;
   const count=n+add+rim;
   check(count<65536,'range');
   const indices=new Uint16Array(ix.length-rows.length*3+add),vertices=new Float32Array(count*6);
   for(let i=0;i<src.length;i+=6){
     for(let j=0;j<3;j++)vertices[i+j]=src[i+j]/65535;
     vertices[i+3]=src[i+3];vertices[i+4]=half(src[i+4]);vertices[i+5]=half(src[i+5]);
     if(legacy&&vertices[i+3]===0)flank(src,vertices,i/6);
   }
   let out=0,extra=n;
   const coat=(i,slot)=>{
     const x=vertices[i]*102.565-46.105,z=vertices[i+2]*137.364-52.61;
     vertices[i+3]=slot;
     // Use a shared metre grid on contiguous panes, including the return
     // below the eave. Map the splayed inside walls along the bore.
     const r=Math.hypot(3.03,5.6);
     const across=(5.6*x+3.03*z)/r,depth=(-3.03*x+5.6*z)/r;
     vertices[i+4]=slot===-1?depth:across+.015*depth;
     vertices[i+5]=vertices[i+1]*40.878-.52;
   };
   for(let i=0;i<ix.length;i+=3){
     const w=fragments.get(i/3),slot=material(i/3);
     if(!w&&slot){
       for(let j=0;j<3;j++){
         const from=ix[i+j]*6;check(vertices[from+3]===0,'return material');
         vertices.copyWithin(extra*6,from,from+6);
         coat(extra*6,slot);indices[out++]=extra++;
       }
       continue;
     }
     if(!w){indices[out++]=ix[i];indices[out++]=ix[i+1];indices[out++]=ix[i+2];continue}
     check((!legacy||i<2319&&w.length>0)&&w.length%9===0,'face');
     const a=6*ix[i],b=6*ix[i+1],c=6*ix[i+2];
     check(vertices[a+3]===vertices[b+3]&&vertices[a+3]===vertices[c+3],'material');
     for(let k=0;k<w.length;k+=3){
       const x=w[k],y=w[k+1],z=w[k+2];
       check(Math.abs(x+y+z-1)<1e-6&&Math.min(x,y,z)>=-1e-6,'weights');
       for(let j=0;j<6;j++)vertices[6*extra+j]=x*vertices[a+j]+y*vertices[b+j]+z*vertices[c+j];
       if(slot)coat(6*extra,slot);
       indices[out++]=extra++;
     }
   }
   check(out===indices.length&&extra===count&&vertices.every(Number.isFinite),'output');
   return {vertices,indices,type:mesh.type,expanded:true};
 }
 return Object.freeze({cut,target,matches});
})();
