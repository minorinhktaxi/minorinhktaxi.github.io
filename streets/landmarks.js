// Local additions anchored to the existing HK1980-transformed street meshes.
// Frontages, measured plate bounds and ground are distinct from art direction.
// No camera-facing sprites and no store advertisements copied from a photograph.
const IslandLandmarks=(()=>{
 'use strict';
 const metal=[.63,.67,.68],chrome=[.8,.83,.84],black=[.085,.099,.12],dark=[.22,.246,.265],
   white=[.92,.93,.91],concrete=[.68,.66,.615],red=[.82,.045,.055],cream=[.886,.823,.689],
   bronze=[.61,.452,.245],glass=[.108,.154,.172];
 const coord=(x,z,angle)=>{const c=Math.cos(angle),s=Math.sin(angle);
   return (u,y,v=0)=>[x+u*c+v*s,y,z-u*s+v*c]};
 function planter(d,point,a,low,high,height,trees){
   const length=high-low;
   // Plant inside the actual recessed soil. Keep the access stairs open.
   const center=(low+high)*.5;
   d.box(...point(center,(height+3.925)/2,4.594),length+.084,height-3.925,3.16,[.733,.615,.492],0,.388513);
   d.box(...point(center,height-.106,3.119),length+.177,.176,.318,[.812,.71,.577],0,.388513);
   d.box(...point(center,height-.05,4.65),length,.27,2.25,[.163,.242,.126],0,.389);
   for(let i=0;i<trees.length;i++){
     const [x,y,z]=point(trees[i],height,4.47+.21*(i%2));
     islandTreeMesh(d,{x,y,z,h:6.25+(.9*Math.sin(trees[i]*1.4)),kind:1,r:2.55+.37*Math.cos(i+.5),dbh:.172,seed:100081+i+(low<0?785:0),bed:false},a);
   }
   if(a)for(let u=low+.29;u<high;u+=.65){
     const [x,y,z]=point(u,height+.22,3.68+.14*Math.sin(u*2.3));
     leafTuft(d,x,y,z,.86,.53,u,.18,[.52,.76,.37]);
     leafTuft(d,x,y,z,.68,.44,u+1.6,.12,[.57,.84,.42]);
     if(a===2&&Math.cos(2.8*u)>.14)d.box(x,height+.39,z-.105,.135,.095,.118,[.861,.217,.225]);
   }
 }
 function russell(d,t,data,a){
   const p=coord(234.715,-2068.654,.388513);
   planter(d,p,a,3.4,27.6,5.044,[6.28,12.84,19.17,25.46]);
   planter(d,p,a,-16,-9.6,5.16,[-14.22,-10.55]);
   if(!a)return;
   // Base of the wall clock is part of survey 291376b3, not the old plaza tower.
   // Paving on both sides of the kerb varies with the road, including in LOD 1.
   function at(u,v=0){
     const q=p(u,0,v),ground=data.sample(q[0],q[2],0);
     q[1]=ground.height;return q;
   }
   const posts=(from,to,n,v)=>{
     let prev;
     for(let i=0;i<=n;i++){
       const q=at(from+(to-from)*i/n,v),[x,y,z]=q;
       d.beam([x,y-.042,z],[x,y+.96,z],.031,metal,true);
       d.beam([x,y-.027,z],[x,y+.074,z],.089,dark,true);
       d.beam([x,y+.878,z],[x,y+.941,z],.058,chrome,true);
       if(prev){
         let last;
         for(let j=0;j<=4;j++){
           const t=j/4,b=prev.map((v,k)=>v+(q[k]-v)*t);
           b[1]+=.826-.56*t*(1-t);
           if(last)d.beam(last,b,.019,black);
           last=b;
         }
       }
       prev=q;
     }
   };
   // Taxi boarding opening spans u=-2.8 to +4.45. Passenger marker is at
   // u=3.21 v=.70. No posts in the road or at the two ends of this opening.
   posts(4.45,22.8,9,.294);posts(-16.3,-2.8,7,.37);
   for(const u of [-19,-17.7,24.7,26.8,28.9]){
     const [x,y,z]=at(u,.46);
     d.box(x,y+.49,z,.136,1.04,.136,dark,0,.389);
     d.box(x,y+.94,z,.151,.093,.151,metal,0,.389);
   }
   if(a!==2)return;
   // Brick apron, following the baked footway triangulation at 0.8m samples.
   // Stay inside the kerb and outside the actual plaza steps.
   for(let u=-16;u<26;u+=.8){
     const e=Math.min(26,u+.8);
     for(let i=0;i<2;i++){
       const l=i?1.44:.14,h=i?2.43:1.44;
       const face=[at(u,h),at(e,h),at(e,l),at(u,l)];
       for(const q of face)q[1]+=.018;
       const tint=.021*Math.sin(9.32*u);
       d.quad(...face,[.625+tint,.42+tint,.327+tint]);
     }
   }
 }
 // Canal Road West, IL 8989. Calibrated to the actual bridge piers, kiosk,
 // island and retaining wall. Interior fixtures are a reconstruction.
 function station(d,t,data,a,solid){
   const y=4.945;
   const pad=[[111.29,-1928.65],[119.20,-1928.2],[119.15,-1918.6],[119.67,-1908.75],[120.3,-1899.4],[123.62,-1886.8],[124.17,-1880.22],[110.38,-1882.3]];
   const ground=([x,z])=>[x,Math.max(data.sample(x,z,0).height+.035,4.808+.0124*(x-110)),z];
   for(let i=1;i+1<pad.length;i++)d.tri(ground(pad[0]),ground(pad[i+1]),ground(pad[i]),[.526,.531,.533]);
   function fence(l,r,top){
     const w=Math.hypot(l[0]-r[0],l[1]-r[1]),theta=Math.atan2(l[1]-r[1],r[0]-l[0]),x=(l[0]+r[0])*.5,z=(l[1]+r[1])*.5;
     const centre=(Y,W,H,D,col)=>d.box(x,Y,z,W,H,D,col,0,theta);
     centre((4.47+top)/2,w,top-4.47,.24,[.464,.485,.493]);
     if(top<8.5){centre(top-.775,w,.647,.253,red);centre(top-.4,w,.127,.27,white)}
     else centre(6.36,w,.482,.276,white);
     centre(top+.04,w+.03,.16,.31,metal);centre(5.12,w,.34,.31,dark);
     if(a){
       const p=coord(x,z,theta);
       for(let u=-w/2;u<w/2;u+=2.1)d.box(...p(u,(top+4.9)/2),.047,top-4.9,.275,metal,0,theta);
     }
     solid.wall(l,r,4.46,top);
   }
   fence([118.82,-1929.27],[118.77,-1906.2],8.14);
   fence([118.77,-1906.2],[124.91,-1884.89],8.14);
   // The wall at the Leighton Road end already exists as a bare photographic
   // model. Use its plan for the silver finish, recessed slots and stripe.
   const back=[[110.83,-1874.43],[110.94,-1868.82],[122.89,-1867.24],[126.02,-1871.05],[127.54,-1884.50],[124.92,-1885]];
   for(let i=1;i<back.length;i++)fence(back[i-1],back[i],8.8);
   const south=coord(116.915,-1868.03,-.13146);
   for(let i=0;i<4;i++){
     const u=(i-1.5)*2.595;
     d.box(...south(u,7.178,.135),2.05,.972,.096,[.18,.204,.211],0,-.13146);
     if(a)for(let j=0;j<7;j++)d.box(...south(u,6.83+.122*j,.209),2.036,.038,.036,metal,0,-.13146)
   }
   // The original roadway is not reshaped. A fuel island is wholly within the
   // forecourt, avoiding the two surveyed bridge supports and the exit give-way.
   const pump=(x,z)=>{
     const p=coord(x,z,-.056);
     const box=(u,Y,v,W,H,D,col)=>d.box(...p(u,y+Y,v),W,H,D,col,0,-.056);
     box(0,-.056,0,1.56,.39,4.44,concrete);box(0,.126,0,1.52,.065,4.39,[.949,.7,.154]);
     box(0,.64,0,.79,.97,1.47,red);box(0,1.44,0,.71,.67,1.51,white);
     box(0,2.05,0,.93,.42,1.71,red);
     box(0,4.38,0,1.15,.55,3.77,red);box(0,4.045,0,1.12,.115,3.74,white);
     for(let v of [-1.35,1.35]){
       d.beam(p(0,y+4.67,v),p(0,10.87,v),.033,dark);
       d.beam(p(0,y+.13,v),p(0,y+.89,v),.076,red,true);
       d.beam(p(0,y+.61,v),p(0,y+.75,v),.08,white,true);
     }
     if(a)for(let side of [-1,1]){
       box(side*.373,1.456,0,.05,.44,1.29,black);
       box(side*.407,1.52,-.097,.03,.212,.679,[.598,.69,.654]);
       box(side*.578,4.4,0,.026,.26,1.32,[.97,.882,.644]);
       for(let j=-3;j<=3;j++)if(j!==0)box(side*.593,4.4,j*.358,.042,.255,.16,j>0?white:bronze);
       for(let v of [-.68,.58]){
         let last=p(side*.38,y+1.89,v);
         for(let j=0;j<=5;j++){
           const theta=Math.PI*j/5;
           const next=p(side*(.45+.123*Math.sin(theta)),y+1.045-.69*Math.sin(theta),v+.21*Math.cos(theta));
           d.beam(last,next,.028,black);last=next;
         }
         box(side*.437,1.018,v-.15,.108,.29,.086,v>0?[.107,.494,.232]:[.124,.292,.66]);
       }
     }
     for(let side of [-1,1]){
       const e=p(side*.47,0,-.83),f=p(side*.47,0,.83);solid.wall([e[0],e[2]],[f[0],f[2]],4.69,7.23)
     }
   };
   pump(114.62,-1919.68);pump(114.24,-1912.38);pump(113.51,-1899.18);pump(113.07,-1892.02);
   // Suspended, double-faced identification panels. Original wordmarks below.
   for(let z of [-1923,-1888]){
     d.box(112.84,9.28,z,4.38,1.46,.197,black);
     d.box(112.84,9.28,z,4.28,1.365,.216,white);
     d.box(112.84,8.689,z,4.27,.14,.223,red);
     for(let x of [111.63,114.05])d.beam([x,9.88,z],[x,11.06,z],.05,dark);
   }
 }
 function kiosk(d,ring){
   // Native footprint retains its exact five wall collisions. Only replace
   // this plot's generic street shop at times the survey layer is not active.
   const cx=115.45,cz=-1931.55;
   ring.forEach(([x,z],i)=>{
     const [X,Z]=ring[(i+1)%ring.length];
     for(const [lo,hi,col] of [[4.33,5.42,dark],[5.42,7.68,i===1||i===2?glass:red],[7.68,8.83,red],[8.83,9.33,metal]]){
       d.quad([x,lo,z],[X,lo,Z],[X,hi,Z],[x,hi,z],col);
     }
     d.tri([cx,9.33,cz],[X,9.33,Z],[x,9.33,z],metal);
     if(i===2)for(let j=0;j<=3;j++)d.box(x+(X-x)*j/3,6.54,z+(Z-z)*j/3,.084,2.28,.084,metal);
   })
 }
 // In original (non-survey) mode use the same surveyed street faces.
 // The native building's back, roof, footprints and collisions stay intact.
 // The angle of each strip is from the actual endpoints, relative to world X.
 function strip(d,p,angle){
   return (u,y,v,w,h,depth,tint)=>d.box(...p(u,y,v),w,h,depth,tint,0,angle)
 }
 function centre(d,a){
   const angle=.398,p=coord(239.638,-2049.276,angle),box=strip(d,p,angle);
   const tawny=[.709,.613,.478],frame=[.248,.263,.262];
   box(-.41,39.78,.104,31.03,71.5,.385,tawny);
   box(0,26.07,-.138,24.15,41.43,.26,[.215,.314,.364]);
   box(0,9.45,-.327,24.36,9.96,.22,glass);
   for(const u of [-12.39,12.39])box(u,26.12,-.498,1.34,43.81,1.41,cream);
   for(let i=0;i<36;i++){
     const alpha=i*Math.PI/36,beta=alpha+Math.PI/36;
     const q=(t,r,v)=>p(r*Math.cos(t),35.66+r*Math.sin(t),v);
     // Clad the corners above the arch and add the recessed stone trim.
     const xx=(t)=>p(11.98*Math.cos(t),48.85,-.298);
     d.quad(q(alpha,11.98,-.297),xx(alpha),xx(beta),q(beta,11.98,-.297),tawny);
     for(let [radius,width,v,col] of [[11.79,.84,-.327,cream],[11.2,.118,-.404,bronze],[10.56,.11,-.392,metal],[10.26,.32,-.312,frame]])
       d.quad(q(alpha,radius,-.35),q(beta,radius,-.35),q(beta,radius-width,v),q(alpha,radius-width,v),col)
   }
   box(0,13.26,-1.516,29.99,.7,3.54,cream);
   box(0,13.034,-3.237,29.99,.15,.21,bronze);
   box(0,12.683,-.65,24.34,.285,.82,frame);
   for(let i=-5;i<=5;i++){
     const u=i*1.98,top=35.54+Math.sqrt(Math.max(0,10.58**2-u*u));
     box(u,(top+12.9)*.5,-.294,.094,top-13.1,.093,metal);
     box(u,8.62,-.455,.114,8.35,.15,chrome);
   }
   for(let y=15.54;y<43;y+=3.67){
     const l=y<35.54?21:Math.sqrt(10.58**2-(y-35.54)**2)*2;
     box(0,y,-.28,l,.131,.076,frame)
   }
   for(let y=50;y<75;y+=2.51)box(-.41,y,-.129,31,.089,.1,[.479,.428,.358]);
   for(let u of [-8.72,-3.67,3.67,8.72]){
     box(u,8.79,-.935,1.039,8.24,1.33,cream);box(u,5.08,-.935,1.14,1.294,1.46,tawny)
   }
   box(0,9.67,-.485,22.83,.41,.155,bronze);
   for(let i=0;i<32;i++){
     const point=(j,r)=>p(Math.cos(j*Math.PI/16)*r,19.89+Math.sin(j*Math.PI/16)*r,-.56);
     d.tri(p(0,19.89,-.56),point(i,3.348),point(i+1,3.348),cream);
     if(a)d.beam(point(i,3.14),point(i+1,3.14),.13,bronze)
   }
 }
 function books(d,a){
   const angle=.62925,p=coord(981.36,-2223.73,angle),box=strip(d,p,angle);
   const buff=[.78,.678,.494],block=[.715,.596,.421],blue=[.281,.388,.412];
   // Central recessed staircase and colonnade, flanked by the two tall piers.
   box(0,38.21,-.269,44.16,51.99,.51,buff);
   box(0,28.15,-.576,24.76,30.12,.136,blue);
   box(0,18.44,-.522,16.91,5.88,.036,block);
   for(let side of [-1,1]){
     box(side*17.28,38.23,-.56,9.99,52,.65,block);
     for(let i=0;i<2;i++)for(let j=0;j<11;j++){
       const u=side*(15.31+4.07*i),y=16.1+j*4.48;
       if(j!==8||i===1){
         box(u,y,-.92,2.12,2.03,.062,glass);
         box(u,y-1.06,-.99,2.17,.12,.195,cream);
         if(a)box(u,y,-.96,.056,2.05,.079,metal);
       }
     }
     box(side*20.31,64.27,-.568,3.96,.59,1.18,cream);
     box(side*12.48,35.99,-.808,.88,47.1,.865,buff)
   }
   for(let i=-7;i<=7;i++)box(i*1.63,27.76,-.687,.094,30.61,.104,dark);
   for(let i=0;i<=6;i++)box(0,14.39+i*4.32,-.742,24.12,.572,.154,[.199,.245,.25]);
   box(0,48.35,-.69,24.28,11.22,.16,glass);
   for(let u of [-9.25,-3.13,3.13,9.25])box(u,48.4,-1.06,.94,11.12,1.87,cream);
   for(let y of [42.98,53.704])box(0,y,-1.255,27.13,1.13,2.26,buff);
   for(let u=-10.2;u<=10.21;u+=1.7)box(u,59.366,-.568,1.18,4.19,.134,dark);
   // The sign occupies its own uninterrupted stone field over the curtain wall.
   box(0,18.451,-.841,17.06,5.911,.069,buff);
 }
 function sogopodium(d,a){
   const p=coord(443.38,-2244.98,.0414),box=strip(d,p,.0414);
   box(0,10.756,.321,85.3,13.47,.49,[.734,.705,.635]);
   box(0,6.708,.635,81,5.22,.18,glass);
   box(0,9.118,1.02,82.4,.54,1.82,chrome);
   box(0,10.322,.721,80.15,1.68,.31,[.278,.33,.365]);
   for(let i=-9;i<=9;i++){
     box(i*4.37,6.58,.806,.44,4.74,.435,metal);
     if(a)box(i*4.37+1.939,6.44,.763,.161,4.48,.181,bronze)
   }
   box(0,23.15,.57,72.34,20.15,.56,black);
   for(let y=34;y<85.9;y+=4.893){
     box(0,y,.814,72.11,1.17,.413,[.446,.432,.41]);
     box(0,y+1.83,.613,71.99,2.57,.21,[.27,.302,.325]);
   }
   for(let i=-5;i<=5;i++)box(i*6.97,59.84,.97,.47,52.78,.231,metal);
 }
 function native(d,g,a){
   if(g===14445)centre(d,a);
   if(g===18739)books(d,a);
   if(g===14544)sogopodium(d,a);
 }
 function district(d,t,data,a,c){
   if(t.i===1&&t.j===-16)russell(d,t,data,a);
   if(t.i===0&&t.j===-15)station(d,t,data,a,c);
 }
 // Graphics use physical coordinates and a normal offset, never screen space.
 // They are local canvas artwork generated once at approach, with mip levels.
 const face=(g,text,x,y,w,h,family,ink,tracking=0)=>{
   g.save();g.font=family;g.fillStyle=ink;g.textBaseline='alphabetic';
   const m=g.measureText(text),total=m.width+tracking*(Array.from(text).length-1);
   const height=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
   g.translate(x-w/2,y+h*m.actualBoundingBoxAscent/height-h/2);
   g.scale(w/total,h/height);let left=0;
   if(tracking===0)g.fillText(text,0,0);
   else for(const c of text){g.fillText(c,left,0);left+=g.measureText(c).width+tracking}
   g.restore();
 };
 const ui='700 112px Arial,sans-serif',zh='700 120px "PingFang HK","Microsoft JhengHei",sans-serif';
 function city(g,w,h){
   // Original still on the 71.68 m × 19.2 m display. It carries no live ads.
   const sky=g.createLinearGradient(0,0,w*.8,h);
   sky.addColorStop(0,'#052550');sky.addColorStop(.31,'#184e99');sky.addColorStop(.62,'#6352bf');sky.addColorStop(.87,'#ef6281');sky.addColorStop(1,'#ff9969');
   g.fillStyle=sky;g.fillRect(0,0,w,h);
   const disc=(cx,cy,r,col)=>{g.beginPath();g.arc(cx,cy,r,0,2*Math.PI);g.fillStyle=col;g.fill()};
   disc(.79*w,.58*h,.37*h,'#ffd59a');
   const clouds=g.createLinearGradient(0,0,w,0);clouds.addColorStop(0,'#32c6e1');clouds.addColorStop(.45,'#8782e6');clouds.addColorStop(1,'#fa96ab');
   for(let j=0;j<3;j++){
     g.beginPath();g.moveTo(0,h);
     for(let i=0;i<=72;i++){
       const x=i/72,y=.73+.07*j+.059*Math.sin(x*21+j*.72)+.028*Math.sin(x*83+4*j);
       g.lineTo(x*w,y*h)
     }
     g.lineTo(w,h);g.closePath();g.fillStyle=[clouds,'#2353a1','#092d62'][j];g.fill();
   }
   for(let i=0;i<39;i++){
     const x=w*(.495+.0136*i),roof=h*(.79-.12*Math.cos(6.83*i)-.074*Math.sin(3.71*i));
     g.fillStyle=i%3===0?'#18408d':'#122c69';g.fillRect(x,roof,.014*w,h-roof);
     g.fillStyle='#ffa190';g.fillRect(x,roof,1.9,h-roof);
     g.fillStyle='#fbdeba';for(let k=0;k<4;k++)if((i+k)%4)g.fillRect(x+5,roof+7+k*9,4,2);
   }
   const tower=(f,ht,a)=>{
     g.save();g.translate(f*w,h*.91);const r=a*w;
     g.fillStyle='#052052';g.beginPath();g.moveTo(-r,0);g.lineTo(-r*.87,-h*ht);g.lineTo(r*.85,-h*ht*.89);g.lineTo(r,0);g.fill();
     g.lineWidth=2.4;g.strokeStyle='#81d7fb';g.stroke();
     g.beginPath();g.moveTo(-r*.84,-h*ht);g.lineTo(r*.91,-h*ht*.52);g.lineTo(-r,-h*ht*.2);g.lineTo(0,0);
     g.moveTo(r*.83,-h*ht*.89);g.lineTo(-r*.91,-h*ht*.52);g.lineTo(r,-h*ht*.2);g.moveTo(-r*.86,-h*ht);g.lineTo(-r*.86,-h*(ht+.061));g.stroke();g.restore();
   };
   tower(.69,.56,.017);
   g.fillStyle='#113272';g.fillRect(.834*w,.29*h,.025*w,.62*h);
   for(let i=0;i<11;i++){g.fillStyle=i%2?'#6d6be1':'#62bed7';g.fillRect(.835*w+w*.002*i,.328*h+Math.abs(i-5)*2,1.7,.56*h)}
   g.fillStyle='#092456';g.fillRect(.484*w,.898*h,.516*w,.102*h);
   for(let i=0;i<44;i++){g.fillStyle=['#ea87a8','#68d5da','#5c67c8'][i%3];g.fillRect((.51+(i*.1723)% .49)*w,(.91+i%6*.014)*h,(.005+i%4*.003)*w,1.7)}
   g.lineWidth=3;g.strokeStyle='#ffd396';g.beginPath();g.moveTo(0,.775*h);g.bezierCurveTo(w*.18,h*1.055,w*.34,h*.59,w*.54,h*.784);g.stroke();
   face(g,'SOGO',w*.264,h*.39,w*.348,h*.342,'800 196px Arial,sans-serif','#f9f8ef',9);
   face(g,'崇光銅鑼灣店',w*.184,h*.668,w*.187,h*.104,zh,'#ffedde',11);
   face(g,'CAUSEWAY BAY',w*.372,h*.671,w*.151,h*.058,ui,'#fff9e3',13);
   const shine=g.createLinearGradient(0,0,0,h);
   shine.addColorStop(0,'#fff2db2e');shine.addColorStop(.63,'#f6d3ff00');shine.addColorStop(1,'#081c440d');
   g.fillStyle=shine;g.fillRect(0,0,w,h);
 }
 // Square wall clock inside the round stone surround, distinct from the
 // former detached tower. Letterforms are laid out at runtime on four sides.
 function dial(g,w,h){
   g.save();g.scale(w/448,h/448);
   const sky=g.createLinearGradient(24,0,210,457);
   for(const [v,c] of [[0,'#235363'],[.34,'#457f8f'],[.71,'#75a6ae'],[1,'#356377']])sky.addColorStop(v,c);
   g.fillStyle=sky;g.fillRect(0,0,448,448);
   const gold=g.createLinearGradient(0,0,350,448);
   for(const [v,c]of [[0,'#bb7b4e'],[.28,'#fed39c'],[.62,'#ce8a52'],[.9,'#f4c28f'],[1,'#ae7142']])gold.addColorStop(v,c);
   for(let pass=0;pass<3;pass++){
     const ink=pass===0?'#243338':pass===1?'#7d442b':gold;
     g.save();g.translate(224+(pass===0?5:0),224+[9,4,0][pass]);
     if(pass===0){g.shadowBlur=10;g.shadowColor='#081d28';g.shadowOffsetY=5}
     g.strokeStyle=ink;g.fillStyle=ink;
     g.lineWidth=16;g.strokeRect(-216,-216,432,432);
     g.lineWidth=13;g.strokeRect(-80,-80,160,160);
     // The four corner glyphs span the diagonal. Retain the open centre.
     for(const [letter,angle,ww,hh,rr]of [
       ['T',-67,88,132,147],['I',-36,43,157,166],['M',0,111,134,145],
       ['E',37,81,156,169],['S',68,87,135,149],
       ['S',-108,84,133,147],['Q',-139,94,153,171],['U',-165,80,132,147],
       ['A',165,81,132,147],['R',139,96,156,170],['E',108,85,133,148]
     ]){
       g.save();g.rotate(angle*Math.PI/180);g.translate(0,-rr);
       if(Math.abs(angle)>90)g.rotate(Math.PI);
       face(g,letter,0,0,ww,hh,'bold italic 144px Georgia,serif',ink);
       g.restore()
     }
     for(const [angle,r] of [[-1.03,42],[1.047,61]]){
       g.save();g.rotate(angle);g.lineCap='round';g.lineWidth=12;
       g.beginPath();g.moveTo(0,11);g.lineTo(0,-r);g.stroke();g.restore()
     }
     g.beginPath();g.arc(0,0,10.5,0,2*Math.PI);g.fill();g.restore()
   }
   g.restore()
 }
 // Only the fine window framing over the measured recessed glass plane.
 // Preserve the original reflections, arch profile, stonework and clock depth.
 function tracery(g,w,h){
   g.save();g.scale(w/19.38,h/28.58);g.translate(9.69,8.64);
   const outline=[[-5.42,12.56],[-5.42,14.51],[-9.615,14.51],[-9.615,0],
     [-9.068,-2.27],[-7.97,-4.32],[-6.42,-6.08],[-4.49,-7.40],[-2.31,-8.23],[0,-8.52],
     [2.31,-8.23],[4.49,-7.40],[6.42,-6.08],[7.97,-4.32],[9.068,-2.27],[9.615,0],
     [9.615,14.51],[6.06,14.51],[6.06,19.85],[-5.42,19.85]];
   g.beginPath();outline.forEach(([x,y])=>g.lineTo(x,y));g.closePath();g.clip();
   const path=new Path2D();
   for(let i=-8;i<=8;i++){
     const x=i*1.194;path.moveTo(x,0);path.lineTo(x,20.2)
   }
   for(let j=0;j<=10;j++){
     const y=j*2.026;path.moveTo(-9.68,y);path.lineTo(9.68,y)
   }
   for(let j=1;j<=7;j++){
     path.moveTo(-j*1.194,0);path.ellipse(0,0,j*1.194,j*1.058,0,Math.PI,2*Math.PI)
   }
   for(let j=1;j<12;j++){
     const angle=j*Math.PI/12;path.moveTo(1.194*Math.cos(angle),-1.058*Math.sin(angle));
     path.lineTo(9.66*Math.cos(angle),-8.6*Math.sin(angle))
   }
   for(const [off,width,col] of [[.038,.088,'#283539'],[0,.071,'#7d8a8a'],[-.023,.031,'#d6d9d3']]){
     g.save();g.translate(off,off);g.strokeStyle=col;g.lineWidth=width;g.stroke(path);g.restore()
   }
   g.restore()
 }
 function lowerGlass(g,w,h){
   g.save();
   // Thin framing only, so the original atrium and reflections remain visible.
   const pane=w/8;
   for(let i=0;i<=8;i++){
     g.fillStyle='#302b25';g.fillRect(pane*i-1.2,0,2.4,h);
     g.fillStyle='#d9c597';g.fillRect(pane*i-.6,0,.8,h)
   }
   for(const y of [h*.095,h*.83,h*.977]){
     g.fillStyle='#352b24';g.fillRect(0,y,w,3);
     g.fillStyle='#c2a885';g.fillRect(0,y,w,1)
   }
   g.restore()
 }
 function relief(g,text,x,y,w,h,font,colour,space=0){
   face(g,text,x+2.1,y+3.5,w,h,font,'#271d16',space);
   face(g,text,x-1,y-1.75,w,h,font,'#f5d99d',space);
   face(g,text,x,y,w,h,font,colour,space);
 }
 function library(g,w,h){
   // Lettering only; retain wall joints, aged sandstone and survey shadows.
   relief(g,'香港中央圖書館',w*.5,h*.432,w*.813,h*.377,'500 144px "BiauKai","Kaiti TC","KaiTi",serif','#413b31',26);
   relief(g,'HONG KONG CENTRAL LIBRARY',w*.5,h*.751,w*.676,h*.076,'600 80px "Times New Roman",serif','#4c3824',5.8)
 }
 function stone(g,w,h){
   const a=g.createLinearGradient(0,0,0,h);a.addColorStop(0,'#ac916c');a.addColorStop(.15,'#c5b491');a.addColorStop(1,'#c9b892');
   g.fillStyle=a;g.fillRect(0,0,w,h);
   for(let i=1;i<6;i++){g.fillStyle='#5a493438';g.fillRect(0,h*i/6,w,1.7);for(let j=0;j<5;j++)g.fillRect(w*(j+.5*(i%2))/4,h*(i-1)/6,1.8,h/6)}
   library(g,w,h);
 }
 function fire(g,w,h){
   g.fillStyle='#cfbea2';g.fillRect(0,0,w,h);
   g.fillStyle='#42322646';g.fillRect(0,0,w,4);g.fillRect(0,h-4,w,4);
   for(let i=1;i<13;i++)g.fillRect(w*i/13,0,1.1,h);
   relief(g,'灣仔消防局',.394*w,h*.528,.163*w,h*.34,zh,'#211d1a',17);
   relief(g,'WAN CHAI FIRE STATION',.64*w,.524*h,.258*w,.266*h,'bold 90px "Times New Roman",serif','#211d1a',4);
 }
 function fuel(g,w,h){
   g.fillStyle='#f5f5f1';g.fillRect(0,0,w,h);
   g.fillStyle='#c51124';g.fillRect(0,h*.895,w,h*.105);
   face(g,'中國石化',w*.5,h*.312,w*.53,h*.357,zh,'#131b1a',6);
   face(g,'SINOPEC',w*.5,h*.684,w*.52,h*.184,'800 112px Arial','#d01923',9);
 }
 function roofstrip(g,w,h){
   g.fillStyle='#ededed';g.fillRect(0,0,w,h);
   const step=w*.25;
   for(let i=0;i<4;i++){
     const u=step*i;
     g.fillStyle='#bf1e2a';g.fillRect(u+.383*step,h*.031,.612*step,.938*h);
     face(g,'SINOPEC',u+.187*step,h*.519,.289*step,.291*h,ui,'#b81222',3);
     face(g,'中國石化',u+.692*step,h*.508,.467*step,.516*h,zh,'#fcf7f0',5)
   }
 }
 function fascia(g,w,h){
   g.fillStyle='#d61925';g.fillRect(0,0,w,h);
   face(g,'中國石化',.382*w,.522*h,.132*w,.583*h,zh,'#fff',12);
   face(g,'SINOPEC',.563*w,.523*h,.159*w,.396*h,ui,'#fff',8);
 }
 // The lower, wraparound screen is separate from the upper stone clock.
 // Original static artwork. Share one atlas over the three measured faces.
 function skyClock(g,w,h){
   g.scale(w/768,h/600);
   const sky=g.createLinearGradient(0,0,42,600);
   for(const [p,c] of [[0,'#8bd4ec'],[.42,'#1993c6'],[.81,'#46bdd7'],[1,'#80d4de']])sky.addColorStop(p,c);
   g.fillStyle=sky;g.fillRect(0,0,768,600);
   function mist(x,y,w,h,alpha){
     g.save();g.translate(x,y);g.scale(w,h);
     const a=g.createRadialGradient(0,0,0,0,0,1);
     a.addColorStop(0,'#fffef7');a.addColorStop(.64,'#eaf8fdba');a.addColorStop(1,'#def7ff00');
     g.globalAlpha=alpha;g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore()
   }
   mist(384,70,320,248,.97);
   for(const [x,y,r] of [[25,86,134],[634,163,79],[735,86,70],[184,434,89],[409,388,114],[692,475,76],[332,594,92]]){
     mist(x,y,r*2,r*.58,.47);
     for(let i=0;i<17;i++){
       const t=i/8-1,sz=r*(.27+.16*Math.cos(i*2.6+x));
       mist(x+t*r*1.37,y-r*(.57-.39*t*t+.11*Math.sin(45*t+y)),sz,sz*.98,.79);
     }
     mist(x,y-r*.21,r*1.54,r*.51,.88)
   }
   g.fillStyle='#202a32';g.fillRect(0,0,768,8);g.fillRect(0,590,768,10);
   g.fillRect(0,0,7,600);g.fillRect(761,0,7,600);
   g.translate(388,163);
   g.textAlign='center';g.textBaseline='middle';g.font='bold 28px Georgia,serif';
   g.fillStyle='#143452';
   const numerals=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
   for(let i=0;i<60;i++){
     g.save();g.rotate(i*Math.PI/30);
     if(i%5===0)g.fillText(numerals[i/5],0,-100,44);
     g.fillRect(-1,-83,2,i%5===0?9:4);g.restore()
   }
   g.fillStyle='#102739';
   for(const [angle,r,b] of [[-1.03,56,7],[1.047,79,5]]){
     g.save();g.rotate(angle);g.beginPath();g.moveTo(0,-r);
     g.lineTo(b,-24);g.lineTo(2,12);g.lineTo(-2,12);g.lineTo(-b,-24);g.fill();g.restore()
   }
   g.beginPath();g.arc(0,0,7,0,Math.PI*2);g.fill()
 }
 const specs=[];
 function panel(anchor,A,B,lo,hi,offset,key,w,h,paint,dist=158,u=0,v=1){
   const l=Math.hypot(B[0]-A[0],B[1]-A[1]),nx=(A[1]-B[1])/l,nz=(B[0]-A[0])/l;
   const at=(a,y)=>[a[0]+nx*offset,y,a[1]+nz*offset];
   const tl=at(A,hi),tr=at(B,hi),bl=at(A,lo),br=at(B,lo);
   specs.push({anchor,key,w,h,paint,dist,x:(tl[0]+br[0])/2,z:(tl[2]+br[2])/2,nx,nz,r:l*.5,
    data:[...tl,u,0,...bl,u,1,...br,v,1,...tl,u,0,...br,v,1,...tr,v,0]})
 }
 const faceOn=(A,B,lo,hi,off,key,w,h,paint,dist)=>panel('',A,B,lo,hi,off,key,w,h,paint,dist);
 const S='a85dc888537cec69889a',T='291376b3c957d1ee9962',L='9286ff84cf1265a24517';
 const a=[407.5707,-2243.001],b=[479.1893,-2245.969];
 panel(S,a,b,13.5,32.7,.122,'cvision',1536,412,city,322);
 panel('!'+S,a,b,13.5,32.7,1.297,'cvision',1536,412,city,322);
 // B368731553801063A0, slot 13, below the metal crest. Intersect the
 // offset planes at each fold to keep the artwork joined at grazing angles.
 {
   const pts=[[285.6352,-2075.2468],[284.6521,-2077.6392],[282.339,-2078.6274],[280.0259,-2077.6658]];
   const u=[0],normals=pts.slice(1).map(([x,z],i)=>{
     const dx=x-pts[i][0],dz=z-pts[i][1],len=Math.hypot(dx,dz);
     u.push(u[i]+len);return [-dz/len,dx/len]
   });
   const edges=pts.map((p,i)=>{
     const l=normals[i-1]||normals[0],r=normals[i]||normals[2];
     return p.map((c,k)=>c+.027*(l[k]+r[k])/(1+l[0]*r[0]+l[1]*r[1]))
   });
   for(let i=0;i<3;i++)panel('bfcc8d3324c762d44ba0',edges[i],edges[i+1],5.08,10.944,0,
     'russell-corner',576,450,skyClock,105,u[i]/u[3],u[i+1]/u[3]);
 }
 // Model 291376b3, material 19. Draw only while this model is in use.
 const archEnd=u=>{
   const q=coord(239.638,-2049.276,.3932)(u-.08,0,.60+.0018*u);
   return [q[0],q[2]]
 };
 panel(T,archEnd(9.69),archEnd(-9.69),21.53,50.11,.049,'russell-glass',640,944,tracery,118);
 // Recessed bay directly below the clock, faces 36169 and 36170.
 const lowerEnd=u=>{
   const q=coord(239.638,-2049.276,.3932)(u,0,1.6259+.01315*u);
   return [q[0],q[2]]
 };
 panel(T,lowerEnd(4.71),lowerEnd(-4.94),11.82,19.03,.032,'russell-lower',384,288,lowerGlass,80);
 panel(T,[241.14,-2049.899],[238.136,-2048.653],18.16,21.62,.046,'clock',416,448,dial,139);
 panel('!'+T,[241.14,-2049.899],[238.136,-2048.653],18.16,21.62,.773,'clock',416,448,dial,139);
 panel(L,[988.199,-2228.706],[974.528,-2218.767],15.515,21.386,.055,'hkcl',1024,352,stone,162);
 panel('!'+L,[988.199,-2228.706],[974.528,-2218.767],15.515,21.386,.925,'hkcl',1024,352,stone,162);
 panel('445c2a77e33a745b7768',[141.22,-2167.75],[157.45,-2174.25],7.48,8.71,.039,'wan-chai',1024,80,fire,114);
 for(let z of [-1923,-1888]){
   faceOn([110.712,z],[114.968,z],8.601,9.948,.124,'sinopec',512,160,fuel);
   faceOn([114.968,z],[110.712,z],8.601,9.948,.124,'sinopec',512,160,fuel)
 }
 faceOn([118.82,-1929.27],[118.77,-1906.2],6.926,8.11,.153,'east',1024,72,fascia);
 faceOn([118.77,-1906.2],[118.82,-1929.27],6.926,8.11,.169,'east',1024,72,fascia);
 faceOn([111.18,-1868.82],[122.74,-1867.24],6.119,6.601,.195,'south',1536,64,roofstrip);
 faceOn([111.48,-1932.31],[115.87,-1929.42],7.73,8.756,.13,'counter',512,120,fuel);
 const gpu=new WeakMap();
 function setup(gl){
   function compile(type,body){
     const sh=gl.createShader(type);gl.shaderSource(sh,'#version 300 es\n'+body);gl.compileShader(sh);
     if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
     return sh
   }
   const program=gl.createProgram();
   for(let sh of [compile(gl.VERTEX_SHADER,`layout(location=0) in vec3 v;layout(location=1) in vec2 uv;
 uniform vec3 eye;uniform mat4 vp;out vec2 t;out float d;
 void main(){vec3 delta=v-eye;gl_Position=vp*vec4(delta,1.);t=uv;d=length(delta);}`),
   compile(gl.FRAGMENT_SHADER,`precision highp float;uniform sampler2D image;uniform float night;in vec2 t;in float d;out vec4 outColor;
 void main(){vec4 c=texture(image,t);if(c.a<.35)discard;
 vec3 face=mix(c.rgb,c.rgb*vec3(.64,.70,.81),night);
 vec3 sky=mix(vec3(.823,.876,.913),vec3(.119,.155,.245),night);
 outColor=vec4(mix(face,sky,smoothstep(36.,720.,d)*.95),1.);}`)]){
     gl.attachShader(program,sh);gl.deleteShader(sh)
   }
   gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
   const vao=gl.createVertexArray();gl.bindVertexArray(vao);
   const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(specs.flatMap(q=>q.data)),gl.STATIC_DRAW);
   gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);
   gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(1,2,gl.FLOAT,false,20,12);
   const result={program,vao,vb,night:gl.getUniformLocation(program,'night'),eye:gl.getUniformLocation(program,'eye'),vp:gl.getUniformLocation(program,'vp'),tex:new Map()};
   gpu.set(gl,result);return result
 }
 function getTexture(gl,pass,spec){
   if(pass.tex.has(spec.key))return pass.tex.get(spec.key);
   const canvas=document.createElement('canvas');canvas.width=spec.w;canvas.height=spec.h;
   const ctx=canvas.getContext('2d',{alpha:true});
   spec.paint(ctx,spec.w,spec.h);
   const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);gl.generateMipmap(gl.TEXTURE_2D);
   const ext=gl.getExtension('EXT_texture_filter_anisotropic');if(ext)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
   pass.tex.set(spec.key,t);return t
 }
 let test=()=>false;
 // Times Square podium support from LandsD Individualised Models via CSDI.
 // Only enabled for complete paths on the loaded podium. Do not affect
 // taxi queues, kerbs, deck height, passengers or the fallback geometry.
 const walkGroups={"38734":[0,1,2,3,4,5],"38740":[15,16,17,18,19,20,21,22,2,1,0],"38795":[6,7,5],"38819":[23,24,25,26,27,28,29,30,31,32,0],"39053":[6,8,9,10],"41415":[5,11,12,13],"41419":[9,14,10]};
 const walkPlanes=[
   [277.4422988,5.1070822,-2071.9040609,0.0386143,-0.1425508,-0.083448,0.0346605,-0.187089,-0.1621438],
   [277.4422988,5.1070822,-2071.9040609,0.3126996,-1.4277813,-0.396188,1.4625909,-0.1621438,-0.1766952],
   [277.4422988,5.1070822,-2071.9040609,-0.0455438,-0.1384448,-0.0376522,0.1719195,-0.1766952,0.0145514],
   [264.2609349,4.930387,-2074.7909226,-0.6033869,0.2427783,0.1945863,0.0784762,0,0.1912466],
   [251.3310991,4.9553322,-2067.7509407,0.0719903,0.1748178,-0.0095527,-0.2238842,0.1663014,-0.0249452],
   [251.3310991,4.9553322,-2067.7509407,0.0057238,0.1341479,0.0684215,0.0911763,0.2016404,0.1663014],
   [240.7986628,5.1569726,-2059.8470806,-0.0923491,-0.2806629,-0.0411309,0.0008059,-0.1808527,0.0394966],
   [251.3310991,4.9553322,-2067.7509407,-0.2089043,-0.2783793,0.1153352,0.2802125,0.0207877,0.2016404],
   [240.7986628,5.1569726,-2059.8470806,-0.0411931,0.0006168,0.0282882,0.0859721,0.0394966,0.0166301],
   [240.971965,5.1736027,-2048.2724249,-0.0293937,-0.0785545,-0.0115414,0.0774403,0.0228664,0.027024],
   [206.8259555,5.2006267,-2043.0324887,0.0699108,0.0774002,0.0362377,-0.0726704,0,-0.0041575],
   [269.5633502,5.1673664,-2059.7768978,0.0002828,-0.1158941,-0.0347917,0.0110229,-0.0457329,-0.0103938],
   [269.5633502,5.1673664,-2059.7768978,-0.0345553,-0.0858783,-0.0002108,0.0863988,-0.0103938,0.0062363],
   [271.4523908,5.2006267,-2053.8100999,-0.0287924,-0.1584786,-0.0310235,0.0098218,-0.0332603,-0.027024],
   [216.0419514,5.2006267,-2038.4368598,4.4845454,0.1998229,-0.2000975,-0.083201,0,-0.0041575],
   [282.3908167,5.2006267,-2059.0056415,-0.1028955,-0.2475729,-0.1839754,0.3039487,-0.0207877,0],
   [279.1681464,5.2006267,-2057.6662447,-0.1829316,-0.2318442,-0.4768712,0.0937146,-0.0207877,0],
   [275.3050855,5.1694452,-2062.0836323,-0.0424137,0.1942723,0.3479991,-0.1302214,0.0291027,0.0103938],
   [278.4342997,5.179839,-2061.4004599,0.2918589,-1.3368355,-0.4996236,0.824725,-0.0103938,-0.0103938],
   [278.4342997,5.179839,-2061.4004599,0.1590386,-0.2625238,-0.3653939,-0.2519131,0.0207877,-0.0103938],
   [276.5038143,5.1694452,-2062.5699601,0.1588242,-0.2630581,-0.041253,-0.1028423,0.0311815,-0.0478116],
   [277.253352,5.2006267,-2071.4017471,-0.0857213,0.0355504,0.035037,0.1221872,-0.0789931,0],
   [277.253352,5.2006267,-2071.4017471,-0.6605324,-2.3035211,-0.0857354,0.0355015,-0.0935445,-0.0789931],
   [282.6263267,4.8804966,-2083.9436191,0.2534081,0.5701084,0.1057668,-0.240786,0.0311815,-0.3991233],
   [285.542632,4.965726,-2080.772768,0.8453476,-0.7774858,-0.6129177,0.2483419,-0.0540479,-0.0852294],
   [285.542632,4.965726,-2080.772768,-0.1291945,-0.1965496,-0.193648,0.1781026,-0.0852294,0.027024],
   [282.6263267,4.8804966,-2083.9436191,-0.2514224,-0.0143661,0.3318095,0.2081269,0.1226473,0.1122534],
   [282.6263267,4.8804966,-2083.9436191,-0.2504583,-0.1570995,0.1106731,0.2127576,0.0311815,0.1226473],
   [276.6999678,4.9116781,-2080.8608217,-1.8766814,0.7472359,2.1930811,-0.6163921,0.1060171,0.0914658],
   [276.6999678,4.9116781,-2080.8608217,-1.0099375,0.2838552,1.5774288,-0.2235838,0.1579863,0.1060171],
   [276.6999678,4.9116781,-2080.8608217,-3.8297898,0.5428322,4.5416039,-0.503017,0.187089,0.1579863],
   [276.6999678,4.9116781,-2080.8608217,-4.0048354,0.4435658,4.2561591,-0.3527479,0.1954041,0.187089],
   [276.6999678,4.9116781,-2080.8608217,-0.3805163,0.031537,0.0447091,0.107942,0.0083151,0.1954041]
 ];
 function walkHeight(id,x,y,z){
   if(x<214||x>285||z< -2084||z> -2039||y<2.9||y>5.32)return y;
   const group=walkGroups[id];if(!group||!test(T))return y;
   let top=y;
   for(const i of group){
     const p=walkPlanes[i],dx=x-p[0],dz=z-p[2],u=p[3]*dx+p[4]*dz,v=p[5]*dx+p[6]*dz;
     if(u<-.00001||v<-.00001||u+v>1.00001)continue;
     top=Math.max(top,p[1]+u*p[7]+v*p[8]);
   }
   return top
 }
 // End podium support.
 function draw(r){
   const eye=r.islandCamera?.eye;if(!eye||r.orthoHeight||r.layer)return;
   const x=eye[0],z=eye[2];if(x< -86||x>1205||z<-2590||z> -1645)return;
   let visible;
   for(let i=0;i<specs.length;i++){
     const s=specs[i],dx=x-s.x,dz=z-s.z;
     if(dx*s.nx+dz*s.nz<0||dx*dx+dz*dz>(s.dist+s.r)**2)continue;
     if(s.anchor&&(s.anchor[0]==='!'?test(s.anchor.slice(1)):!test(s.anchor)))continue;
     (visible??=[]).push(i);
   }
   if(!visible)return;
   const gl=r.gl;
   const program=gl.getParameter(gl.CURRENT_PROGRAM);if(program!==r.program)return;
   const matrix=gl.getUniform(r.program,r.u.uVP),origin=gl.getUniform(r.program,r.u.uEye);
   const vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING),buf=gl.getParameter(gl.ARRAY_BUFFER_BINDING);
   const active=gl.getParameter(gl.ACTIVE_TEXTURE),cull=gl.isEnabled(gl.CULL_FACE);
   gl.activeTexture(gl.TEXTURE0);const texture=gl.getParameter(gl.TEXTURE_BINDING_2D);
   try{
     const pass=gpu.get(gl)||setup(gl);
     gl.useProgram(pass.program);gl.disable(gl.CULL_FACE);gl.bindVertexArray(pass.vao);
     gl.uniformMatrix4fv(pass.vp,false,matrix);gl.uniform3fv(pass.eye,origin);
     gl.uniform1f(pass.night,document.documentElement.dataset.driveTime==='night'?1:0);
     for(const i of visible){
       gl.bindTexture(gl.TEXTURE_2D,getTexture(gl,pass,specs[i]));
       gl.drawArrays(gl.TRIANGLES,i*6,6);
     }
   }finally{
     gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.useProgram(program);
     gl.bindTexture(gl.TEXTURE_2D,texture);gl.activeTexture(active);
     if(cull)gl.enable(gl.CULL_FACE);
   }
 }
 return Object.freeze({district,kiosk,draw,native,walkHeight,connect:f=>{test=f}});
})();
