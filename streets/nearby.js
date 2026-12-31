// Small per-material upgrade cache. The distant and original 288/352px
// atlases remain valid until a matching, complete WebGL texture is ready.
class IslandNearViews {
  constructor(gl,control){
    this.gl=gl;
    this.stats=control.dataset;
    this.items=new Set();this.ready=[];this.requests=0;
    this.live=0;this.cap=32*1048576;this.draws=0;this.lastCheck=0;this.errors=0;
    this.aniso=gl.getExtension('EXT_texture_filter_anisotropic');
    this.focus=new Set(['212b9aeb603234e5a8f2:0','88fe5afc71e72653729e:2','88fe5afc71e72653729e:5','88fe5afc71e72653729e:8','88fe5afc71e72653729e:9','291376b3c957d1ee9962:20','291376b3c957d1ee9962:19','9286ff84cf1265a24517:7','a85dc888537cec69889a:35','a85dc888537cec69889a:36','445c2a77e33a745b7768:9','9962020af5aeba81b899:43']);
    this.disabled=matchMedia('(pointer:coarse)').matches||navigator.connection?.saveData===true||
      (navigator.deviceMemory!==undefined&&navigator.deviceMemory<=2);
  }
  prepare(c,mesh){
    if(this.disabled||!Object.hasOwn(IslandMaterials,c.tile.hash))return;
    const bySlot=new Map();
    for(const [slot,pitch,radius,length] of IslandMaterials[c.tile.hash]){
      const model=c.tile.models.find(b=>slot>=b.slot&&slot<b.slot+b.materials);
      if(!model||pitch<256||pitch>1536||!Number.isInteger(slot)||length>1048576)continue;
      const item={c,slot,pitch,radius,length,model,bytes:Math.ceil(pitch*pitch*16/3),dist:Infinity,retries:0,retryAt:0};
      bySlot.set(slot,item);this.items.add(item);
    }
    c.detailSlots=bySlot;
    c.spans=[];const {vertices,indices}=mesh;
    // Preserve triangle order including transparent edges and overlapping overhangs.
    for(let i=0;i<indices.length;i+=3){
      const detail=bySlot.get(vertices[indices[i]*6+3]);
      const prior=c.spans[c.spans.length-1];
      if(prior&&prior.detail===detail)prior.n+=3;
      else c.spans.push({detail,n:3,offset:i*indices.BYTES_PER_ELEMENT});
    }
  }
  async fetchOne(b){
    this.requests++;b.busy=true;
    try{
      const url=new URL('./streets/near/'+b.c.tile.hash+'-'+b.slot+'-'+b.pitch+'.webp',location.href);
      const r=await fetch(url,{credentials:'omit',redirect:'error',mode:'same-origin'});
      if(!r.ok)throw Error('survey '+r.status);
      const data=await r.blob();
      if(data.size!==b.length)throw Error('length mismatch');
      if(!b.selected||!this.items.has(b))return;
      const bitmap=await createImageBitmap(data,{premultiplyAlpha:'none',colorSpaceConversion:'none'});
      if(bitmap.width!==b.pitch||bitmap.height!==b.pitch){bitmap.close();throw Error('texture dimensions')}
      if(!b.selected||!this.items.has(b)){bitmap.close();return}
      b.bitmap=bitmap;this.ready.push(b);
    } catch(e){
      b.retryAt=performance.now()+(++b.retries===1?4000:30000);
      this.stats.detailErrors=String(++this.errors);
    } finally {b.busy=false;this.requests--}
  }
  clear(b){
    if(b.bitmap){b.bitmap.close();b.bitmap=null}
    if(b.texture){this.gl.deleteTexture(b.texture);b.texture=null;this.live-=b.bytes}
    b.selected=false;
  }
  drop(c){
    if(!c.detailSlots)return;
    for(const b of c.detailSlots.values()){this.clear(b);this.items.delete(b)}
    c.spans=null;c.detailSlots=null;
  }
  refresh(eye,matrix,visible){
    const mode=document.documentElement.dataset.renderBudget;
    const low=this.disabled||mode==='low';
    let budget=low?0:mode==='medium'?this.cap/2:this.cap;
    const wanted=[];
    for(const b of this.items){
      const a=b.model.b,x=eye[0],z=eye[2];
      b.dist=Math.hypot(Math.max(0,a[0]-x,x-a[3]),Math.max(0,a[2]-z,z-a[5]));
      b.front=visible(a,matrix,eye);
      b.selected=false;
      if((b.c.tile.hash==='88fe5afc71e72653729e'&&(b.slot===1||b.slot===10))||(b.c.tile.hash==='18a75f5c9b5f7ed4f75e'&&(b.slot===2||b.slot===4)))continue;
      if(!low&&b.c.level>=0&&b.dist<(mode==='medium'?Math.min(72,b.radius):b.radius)+(b.texture?30:0)&&(b.front||b.texture||b.dist<54)){
        b.rank=b.dist+(b.front?0:72)-(b.texture?12:0)-b.pitch*.012-(this.focus.has(b.c.tile.hash+':'+b.slot)?35:0);
        wanted.push(b);
      }
    }
    this.queue=[];
    const now=performance.now();
    for(const b of wanted.sort((a,b)=>a.rank-b.rank)){
      if(b.bytes>budget)continue;
      budget-=b.bytes;
      b.selected=true;
      if(!b.texture&&!b.bitmap&&!b.busy&&b.retryAt<now)this.queue.push(b);
    }
    for(const b of this.items)if(!b.selected)this.clear(b);
  }
  frame(eye,matrix,visible,now){
    if(now-this.lastCheck>245||!this.queue){this.refresh(eye,matrix,visible);this.lastCheck=now}
    while(this.queue.length&&this.requests<1&&this.ready.length<1){
      const b=this.queue.shift();if(this.items.has(b)&&b.selected)this.fetchOne(b);
    }
    while(this.ready.length){
      const b=this.ready.shift();if(!this.items.has(b)||!b.bitmap||!b.selected)continue;
      const gl=this.gl;
      b.texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,b.texture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,b.bitmap);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      if(this.aniso) gl.texParameterf(gl.TEXTURE_2D,this.aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(this.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      gl.generateMipmap(gl.TEXTURE_2D);b.bitmap.close();b.bitmap=null;this.live+=b.bytes;break;
    }
    this.stats.detailMiB=(this.live/1048576).toFixed(1);
    this.stats.detailPending=String(this.ready.length+this.queue.length+this.requests);
    this.draws=0;
  }
  draw(c,pipe){
    const gl=this.gl, a=c.atlas;
    let tex;
    const chunk=(detail,n,start)=>{
      const texture=detail?.texture||c.texture;
      if(tex!==texture){
        gl.bindTexture(gl.TEXTURE_2D,texture);tex=texture;
        if(detail?.texture){gl.uniform3f(pipe.atlas,detail.pitch,0,0);this.draws++}
        else gl.uniform3f(pipe.atlas,a.side,a.cols,a.gutter);
      }
      gl.drawElements(gl.TRIANGLES,n,gl[c.type],start);
    };
    if(c.spans?.some(r=>r.detail?.texture)){
      for(const r of c.spans)chunk(r.detail,r.n,r.offset);
    }else chunk(null,c.count,0);
  }
}
