/* 3D 对战场：Three.js 画场景和小精灵，特效仍然画在上面的 2D 画布里。
   摄像机定好以后，小精灵的脚正好落在 2D 特效瞄准的屏幕位置（screen.html 的 POS），两边对得上。
   用法：const A=ARENA3D.create(THREE,canvas); A.resize(W,H,dpr,pos,hs); A.setScene('volcano'); A.setCard(side,look,img); A.draw(state) */
(function(root){
const SCENES={meadow:'草地',beach:'海边',volcano:'火山',snow:'雪山'};

/* 内置小精灵在 3D 里用哪些零件 */
const B3={
 otter:{ears:'round',extras:['tail'],mark:'belly'},
 frog:{extras:['frogeyes'],mark:'belly',spots:1},
 turtle:{extras:['shell','fins'],mark:'belly'},
 satay:{extras:['flame','stick'],mark:'belly'},
 crab:{extras:['claws','stalks'],mark:'belly'},
 hornbill:{extras:['wings','beak'],mark:'belly'},
 durian:{extras:['spikesAll','stem'],mark:'belly'},
 orchid:{extras:['petals'],mark:'belly'},
 pandan:{ears:'long',extras:['leaf'],mark:'belly'}
};

function create(THREE,canvas){
 const R=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;
 const scene=new THREE.Scene();
 const cam=new THREE.PerspectiveCamera(36,16/9,.1,400);
 const FINAL={pos:new THREE.Vector3(0,3.3,10.5),at:new THREE.Vector3(0,.95,0)};
 const grad=new THREE.DataTexture(new Uint8Array([110,190,255]),3,1,THREE.RedFormat);grad.minFilter=grad.magFilter=THREE.NearestFilter;grad.needsUpdate=true;
 const MC=new Map();
 const toon=(col,o={})=>{const k=col+JSON.stringify(o);if(MC.has(k))return MC.get(k);const m=new THREE.MeshToonMaterial({color:col,gradientMap:grad,...o});MC.set(k,m);return m};
 const basic=(col,o={})=>new THREE.MeshBasicMaterial({color:col,...o});
 const SPH=new THREE.SphereGeometry(1,40,28),CONE=new THREE.ConeGeometry(1,1,24),CYL=new THREE.CylinderGeometry(1,1,1,24);
 const mesh=(g,m,o={})=>{const x=new THREE.Mesh(g,m);if(o.p)x.position.set(...o.p);if(o.s)x.scale.set(...o.s);if(o.r)x.rotation.set(...o.r);x.castShadow=o.shadow!==false;return x};

 /* ---------- 灯光 ---------- */
 const hemi=new THREE.HemisphereLight(0xffffff,0x557744,1.1);scene.add(hemi);
 const sun=new THREE.DirectionalLight(0xffffff,1.6);sun.position.set(-6,12,8);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:1,far:50});sun.shadow.bias=-.0006;scene.add(sun);
 const glowL=new THREE.PointLight(0xff6a2a,0,40);glowL.position.set(0,6,-14);scene.add(glowL);

 /* ---------- 场景 ---------- */
 const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{top:{value:new THREE.Color()},bot:{value:new THREE.Color()}},
  vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 top,bot;varying vec3 v;void main(){float h=clamp(v.y*1.6+.08,0.,1.);gl_FragColor=vec4(mix(bot,top,pow(h,.8)),1.);}'});
 const sky=new THREE.Mesh(new THREE.SphereGeometry(300,32,16),skyMat);scene.add(sky);
 let world=null,tick=[],plats=[];
 const rnd=(a,b)=>a+Math.random()*(b-a);
 let seed=1;const sr=()=>(seed=seed*16807%2147483647)/2147483647;
 const flakes=(n,col,size,area,fall)=>{const g=new THREE.BufferGeometry(),p=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=rnd(-area,area);p[i*3+1]=rnd(0,14);p[i*3+2]=rnd(-area,area*.5)}
  g.setAttribute('position',new THREE.BufferAttribute(p,3));const pts=new THREE.Points(g,new THREE.PointsMaterial({color:col,size,transparent:true,opacity:.9,depthWrite:false,blending:fall<0?THREE.AdditiveBlending:THREE.NormalBlending}));
  tick.push((t,dt)=>{for(let i=0;i<n;i++){p[i*3+1]-=fall*dt*(.6+(i%7)/10);p[i*3]+=Math.sin(t+i)*dt*.3;if(p[i*3+1]<0)p[i*3+1]=14;if(p[i*3+1]>14)p[i*3+1]=0}g.attributes.position.needsUpdate=true});return pts};
 const cloud=(x,y,z,k)=>{const g=new THREE.Group();for(const [dx,dy,r] of [[0,0,1],[1,.2,.8],[-1,.25,.75],[.3,.5,.85],[-.4,-.1,.7]])g.add(mesh(SPH,toon('#ffffff'),{p:[dx*k,dy*k,0],s:[r*k,r*k*.8,r*k*.8],shadow:false}));g.position.set(x,y,z);
  tick.push((t,dt)=>{g.position.x+=dt*.4;if(g.position.x>70)g.position.x=-70});return g};
 const tree=(x,z,k)=>{const g=new THREE.Group();g.add(mesh(CYL,toon('#8a5a2b'),{p:[0,.9*k,0],s:[.18*k,1.8*k,.18*k]}));
  for(const [dx,dy,r,c] of [[0,2.3,1,'#3f9e45'],[.5,1.9,.75,'#4fb352'],[-.5,2,.7,'#368a3c']])g.add(mesh(SPH,toon(c),{p:[dx*k,dy*k,0],s:[r*k,r*k,r*k]}));g.position.set(x,0,z);return g};
 const pine=(x,z,k)=>{const g=new THREE.Group();g.add(mesh(CYL,toon('#6b4426'),{p:[0,.4*k,0],s:[.16*k,.8*k,.16*k]}));
  for(let i=0;i<3;i++){const y=(1+i*.75)*k,r=(1.1-i*.28)*k;g.add(mesh(CONE,toon('#2f6f4c'),{p:[0,y,0],s:[r,1.1*k,r]}));g.add(mesh(CONE,toon('#ffffff'),{p:[0,y+.32*k,0],s:[r*.6,.5*k,r*.6]}))}g.position.set(x,0,z);return g};
 const palm=(x,z,k,lean)=>{const g=new THREE.Group();let px=0,py=0;for(let i=0;i<7;i++){const s=mesh(CYL,toon(i%2?'#a8743c':'#94632f'),{p:[px,py+.3*k,0],s:[(.2-i*.015)*k,.62*k,(.2-i*.015)*k],r:[0,0,-lean*i*.06]});g.add(s);px+=Math.sin(lean*i*.06)*.6*k;py+=.58*k}
  for(let i=0;i<7;i++){const a=i/7*Math.PI*2,l=mesh(SPH,toon(i%2?'#2f9e4f':'#3cb85c'),{p:[px+Math.cos(a)*.9*k,py+.1*k,Math.sin(a)*.9*k],s:[1.1*k,.08*k,.32*k],r:[0,-a,-.35]});g.add(l)}
  g.add(mesh(SPH,toon('#6b4a1f'),{p:[px,py-.15*k,.15*k],s:[.22*k,.22*k,.22*k]}));g.position.set(x,0,z);return g};
 const rock=(x,z,k,col)=>mesh(new THREE.DodecahedronGeometry(1,0),toon(col),{p:[x,k*.4,z],s:[k,k*.7,k*.9],r:[sr()*3,sr()*3,0]});
 const ground=(col,r=80)=>{const m=mesh(new THREE.CircleGeometry(r,64),toon(col),{r:[-Math.PI/2,0,0],shadow:false});m.receiveShadow=true;return m};
 const plat=(side,top,rim,o={})=>{const g=new THREE.Group();const a=mesh(CYL,toon(rim,o.rimE?{emissive:rim,emissiveIntensity:.6}:{}),{p:[0,.06,0],s:[1.75,.14,1.75],shadow:false});a.receiveShadow=true;
  const b=mesh(CYL,toon(top,o.topO?{transparent:true,opacity:o.topO}:{}),{p:[0,.14,0],s:[1.55,.06,1.55],shadow:false});b.receiveShadow=true;g.add(a,b);g.userData.side=side;return g};
 const BUILD={
  meadow(g){skyMat.uniforms.top.value.set('#4fa6ef');skyMat.uniforms.bot.value.set('#d8f1ff');scene.fog=new THREE.Fog('#cfeaf7',26,95);hemi.color.set('#ffffff');hemi.groundColor.set('#5b8a3c');sun.color.set('#fff6e0');sun.intensity=1.7;glowL.intensity=0;
   g.add(ground('#7fcf5a'));
   for(let i=0;i<9;i++){const a=-Math.PI*.95+i/8*Math.PI*.9;g.add(mesh(SPH,toon(i%2?'#5fae48':'#6fbf52'),{p:[Math.cos(a)*55,-4,Math.sin(a)*40-25],s:[16,10,10],shadow:false}))}
   for(const [x,z,k] of [[-9,-6,1.3],[-6.5,-9,1],[8.5,-7,1.4],[11,-4,1],[-12,-2,1.2],[5,-12,1.1],[-2,-14,1.3],[14,-11,1.5]])g.add(tree(x,z,k));
   const fc=['#ffffff','#ffd23f','#ff7aa2','#c77dd8'];for(let i=0;i<70;i++){const x=rnd(-16,16),z=rnd(-12,6);if(Math.abs(x)<5&&z>-4)continue;g.add(mesh(SPH,toon(fc[i%4]),{p:[x,.12,z],s:[.12,.12,.12],shadow:false}))}
   for(const [x,y,z,k] of [[-30,16,-50,3],[10,20,-60,4],[40,14,-45,3],[-60,22,-70,4.5]])g.add(cloud(x,y,z,k));
   return[['#d4f0a2','#4e9a3c'],['#d4f0a2','#4e9a3c']]},
  beach(g){skyMat.uniforms.top.value.set('#5aa8e8');skyMat.uniforms.bot.value.set('#ffe2b8');scene.fog=new THREE.Fog('#ffe7c8',30,110);hemi.color.set('#fff4e0');hemi.groundColor.set('#d9b26b');sun.color.set('#ffe0b0');sun.intensity=1.8;glowL.intensity=0;
   g.add(ground('#f3d58f'));
   const sea=new THREE.Mesh(new THREE.PlaneGeometry(260,120,80,30),toon('#2aa7d9',{transparent:true,opacity:.92}));sea.rotation.x=-Math.PI/2;sea.position.set(0,.05,-72);g.add(sea);
   const sp=sea.geometry.attributes.position,base=sp.array.slice();tick.push(t=>{for(let i=0;i<sp.count;i++){const x=base[i*3],y=base[i*3+1];sp.array[i*3+2]=Math.sin(x*.25+t*1.4)*.25+Math.cos(y*.3+t)*.2}sp.needsUpdate=true});
   const foam=mesh(new THREE.PlaneGeometry(260,1.2),basic('#ffffff',{transparent:true,opacity:.8}),{r:[-Math.PI/2,0,0],p:[0,.09,-12.2],shadow:false});g.add(foam);tick.push(t=>{foam.position.z=-12.2+Math.sin(t*.9)*.5;foam.material.opacity=.55+.3*Math.sin(t*.9)});
   g.add(mesh(SPH,basic('#fff1b8',{fog:false}),{p:[30,18,-150],s:[9,9,9],shadow:false}));
   for(const [x,z,k,l] of [[-9,-5,1.1,1],[-12,-8,1.3,.6],[9,-6,1.2,-1],[13,-3,1,-.7]])g.add(palm(x,z,k,l));
   for(const [x,z,k] of [[-6,-9,.8],[7,-10,1],[12,-9,.6],[-14,-4,.9]])g.add(rock(x,z,k,'#9a9a9a'));
   for(let i=0;i<12;i++)g.add(mesh(SPH,toon(['#ff8a65','#fff3e0','#ffb74d'][i%3]),{p:[rnd(-15,15),.08,rnd(-10,5)],s:[.18,.08,.14],shadow:false}));
   for(const [x,y,z,k] of [[-30,18,-60,3],[25,22,-70,3.5]])g.add(cloud(x,y,z,k));
   return[['#ffe6a8','#d9b26b'],['#ffe6a8','#d9b26b']]},
  volcano(g){skyMat.uniforms.top.value.set('#2b1030');skyMat.uniforms.bot.value.set('#ff7a3c');scene.fog=new THREE.Fog('#7a2a26',24,90);hemi.color.set('#ffb08a');hemi.groundColor.set('#3a1d1d');sun.color.set('#ff9a6a');sun.intensity=1.3;glowL.intensity=60;
   g.add(ground('#4a3434'));
   const vc=mesh(new THREE.CylinderGeometry(4,22,9,40,1,true),toon('#3a2626'),{p:[0,3.5,-55],shadow:false});g.add(vc);
   const lava=mesh(new THREE.CircleGeometry(4,32),basic('#ffb02e',{fog:false}),{r:[-Math.PI/2,0,0],p:[0,8.02,-55],shadow:false});g.add(lava);
   const rim=mesh(new THREE.TorusGeometry(4,.45,10,40),basic('#ffb02e',{fog:false}),{r:[Math.PI/2,0,0],p:[0,8,-55],shadow:false});g.add(rim);
   for(let i=0;i<5;i++){const x=(i-2)*2.2,y=3.4,rr=22-18*((y+1)/9),zz=-55+Math.sqrt(rr*rr-x*x)+.15;const r=mesh(new THREE.PlaneGeometry(.8,9.4),basic('#ff6a1a',{fog:false}),{p:[x,y,zz],r:[-1.107,Math.atan2(x,rr)*.9,0],shadow:false});r.rotation.order='YXZ';g.add(r)}
   const pools=[];for(const [x,z,k] of [[-8,-6,1.6],[9,-8,2],[-13,-12,2.5],[13,-3,1.2]]){const p=mesh(new THREE.CircleGeometry(k,24),basic('#ff7a1a'),{r:[-Math.PI/2,0,0],p:[x,.03,z],shadow:false});pools.push(p);g.add(p)}
   tick.push(t=>{const k=.5+.5*Math.sin(t*2.2);lava.material.color.setRGB(1,.62+.15*k,.18);rim.material.color.setRGB(1,.55+.2*k,.15);for(const p of pools)p.material.color.setRGB(1,.4+.12*Math.sin(t*1.7+p.position.x),.08);glowL.intensity=50+20*k});
   for(const [x,z,k] of [[-6,-8,1.2],[6.5,-9,1.5],[11,-5,1],[-11,-4,1.3],[2,-13,1.8],[-4,-14,1.1]])g.add(rock(x,z,k,'#2e2222'));
   g.add(flakes(260,'#ffb347',.14,22,-1.4));
   return[['#5a4040','#ff6a1a',1],['#5a4040','#ff6a1a',1]]},
  snow(g){skyMat.uniforms.top.value.set('#7fb2e6');skyMat.uniforms.bot.value.set('#eef6ff');scene.fog=new THREE.Fog('#e6f0fb',22,90);hemi.color.set('#f4f8ff');hemi.groundColor.set('#9fb8d6');sun.color.set('#ffffff');sun.intensity=1.5;glowL.intensity=0;
   g.add(ground('#f6f9ff'));
   for(const [x,z,h,r] of [[-34,-60,9,16],[2,-72,11,20],[36,-62,9.5,15],[-64,-56,7.5,14],[66,-58,8,13]]){g.add(mesh(CONE,toon('#aebfd6'),{p:[x,h/2-1,z],s:[r,h,r],shadow:false}));g.add(mesh(CONE,toon('#ffffff'),{p:[x,h*.78,z],s:[r*.42,h*.45,r*.42],shadow:false}))}
   for(const [x,z,k] of [[-9,-6,1.3],[-6,-10,1.1],[9,-7,1.4],[12,-4,1],[-13,-3,1.2],[4,-13,1.2],[-2,-15,1.4],[15,-12,1.6]])g.add(pine(x,z,k));
   for(let i=0;i<14;i++){const x=rnd(-16,16),z=rnd(-12,4);if(Math.abs(x)<5&&z>-4)continue;g.add(mesh(SPH,toon('#ffffff'),{p:[x,0,z],s:[rnd(.6,1.4),rnd(.3,.6),rnd(.6,1.2)],shadow:false}))}
   g.add(flakes(500,'#ffffff',.12,24,1.3));
   return[['#d8f2ff','#8fc8e8',0,.85],['#d8f2ff','#8fc8e8',0,.85]]}
 };
 let sceneName='';
 const setScene=name=>{if(!BUILD[name])name='meadow';if(name===sceneName&&world)return;sceneName=name;if(world){scene.remove(world);world.traverse(o=>{if(o.geometry&&![SPH,CONE,CYL].includes(o.geometry))o.geometry.dispose()})}
  tick=[];seed=7;world=new THREE.Group();const p=BUILD[name](world);plats=[];
  for(const [i,side] of [[0,'red'],[1,'blue']]){const [top,rim,e,o]=p[i];const pl=plat(side,top,rim,{rimE:!!e,topO:o});world.add(pl);plats.push(pl)}
  scene.add(world);place()};

 /* ---------- 小精灵 ---------- */
 const surf=(a,b,c,cy)=>(x,y)=>{const u=1-(x/a)**2-((y-cy)/b)**2;return c*Math.sqrt(Math.max(0,u))};
 const build=(look,img)=>{const g=new THREE.Group(),body=new THREE.Group();g.add(body);
  if(!look&&/\.png(\?|$)/i.test(img||'')){ /* 设计师画的透明 PNG：做成立着的剪影，脚下一块影子 */
   const tex=new THREE.TextureLoader().load(img);tex.colorSpace=THREE.SRGBColorSpace;
   body.add(mesh(new THREE.PlaneGeometry(2.4,2.4),new THREE.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.4,side:THREE.DoubleSide}),{p:[0,1.2,0],shadow:false}));
   body.add(mesh(new THREE.CircleGeometry(.8,32),new THREE.MeshBasicMaterial({color:'#000000',transparent:true,opacity:.22,depthWrite:false}),{p:[0,.02,0],r:[-Math.PI/2,0,0],shadow:false}));
   g.userData={h:2.4,body};return g}
  if(!look){ /* 没有画像的照片卡：做成一张立起来的圆形卡片 */
   const tex=new THREE.TextureLoader().load(img||'');tex.colorSpace=THREE.SRGBColorSpace;
   body.add(mesh(new THREE.CylinderGeometry(1,1,.12,48),toon('#ffffff'),{r:[Math.PI/2,0,0],p:[0,1.25,0]}));
   body.add(mesh(new THREE.CircleGeometry(.9,48),new THREE.MeshBasicMaterial({map:tex}),{p:[0,1.25,.07]}));g.userData={h:2.4,body};return g}
  const L=look,o=L.id==='custom'?{ears:L.ears,extras:L.extras||[L.extra],mark:L.mark}:(B3[L.id]||{});
  /* 自己设计的角色：大头小身子，有手有脚（内置的老角色还是圆球） */
  const chibi=L.id==='custom';
  const [rx,ry]=L.shape||[34,32],a0=rx/34,b0=ry/32,a=chibi?a0*.74:a0,b=chibi?b0*.66:b0,c=chibi?(a+b)/2*.92:(a+b)/2*.95,cy=chibi?1.58:b+.28;const z=surf(a,b,c,cy);
  const bodyC=L.body,dark=L.dark,belly=L.belly,ex=o.extras||[];
  const BY=chibi?.66:cy,BA=chibi?.5*a0:a,BB=chibi?.52:b,BC=chibi?.46:c;
  const main=mesh(SPH,toon(bodyC),{p:[0,cy,0],s:[a,b,c]});body.add(main);
  const line=mesh(SPH,basic(dark,{side:THREE.BackSide}),{p:[0,cy,0],s:[a*1.04,b*1.04,c*1.04],shadow:false});body.add(line);
  const add=(m)=>{body.add(m);return m};
  if(chibi){add(mesh(SPH,toon(bodyC),{p:[0,BY,0],s:[BA,BB,BC]}));add(mesh(SPH,basic(dark,{side:THREE.BackSide}),{p:[0,BY,0],s:[BA*1.05,BB*1.05,BC*1.05],shadow:false}));
   if(L.mark==='belly'||L.mark==='star'||ex.includes('beak'))add(mesh(SPH,toon(belly),{p:[0,BY-.05,BC*.3],s:[BA*.74,BB*.74,BC*.74],shadow:false}));
   if(L.mark==='star'){const sh=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?.07:.16,an=Math.PI/2+i*Math.PI/5;sh[i?'lineTo':'moveTo'](Math.cos(an)*r,Math.sin(an)*r)}
    add(mesh(new THREE.ShapeGeometry(sh),basic(dark),{p:[0,BY,BC*1.02+.005],shadow:false}))}
   if(!ex.includes('wings')&&!ex.includes('claws'))for(const s of [-1,1])add(mesh(SPH,toon(bodyC),{p:[s*(BA+.02),BY+.12,.14],s:[.12,.2,.12],r:[.3,0,s*.7]}))}
  else if(o.mark==='belly'||L.mark==='belly')add(mesh(SPH,toon(belly),{p:[0,cy-.28*b,c*.5],s:[.62*a,.58*b,.55*c],shadow:false}));
  if(o.spots||o.mark==='spots')for(const [x,y] of [[-.7,.1],[.75,.25],[.6,-.35],[-.55,-.4]])add(mesh(SPH,toon(dark,{transparent:true,opacity:.55}),{p:[x*a,cy+y*b,z(x*a,cy+y*b)*.97],s:[.14,.14,.08],shadow:false}));
  if(o.mark==='stripes')for(const s of [-1,1])for(const y of [0,-.3])add(mesh(new THREE.BoxGeometry(.3,.07,.07),toon(dark),{p:[s*.82*a,cy+y*b,z(s*.82*a,cy+y*b)*.8],r:[0,s*.9,0],shadow:false}));
  if(o.mark==='star'&&!chibi)add(mesh(SPH,toon(belly),{p:[0,cy-.3*b,c*.62],s:[.3*a,.28*b,.45*c],shadow:false}));
  /* 脚 */
  for(const s of [-1,1])add(chibi?mesh(SPH,toon(bodyC),{p:[s*.24*a0,.1,.18],s:[.17,.11,.24]}):mesh(SPH,toon(dark),{p:[s*.42*a,.14,.3*c],s:[.3,.17,.38]}));
  /* 眼睛 */
  let ey=chibi?cy-.02*b:cy+.14*b,eyeX=chibi?.36*a:.3*a,er=chibi?.15:L.ring?.15:.18,eyeZ=null;
  if(ex.includes('frogeyes')){for(const s of [-1,1])add(mesh(SPH,toon(bodyC),{p:[s*.4*a,cy+.82*b,.15*c],s:[.34,.32,.32]}));ey=cy+.86*b;eyeX=.4*a;eyeZ=.15*c+.3;er=.16}
  if(ex.includes('stalks')){for(const s of [-1,1])add(mesh(CYL,toon(dark),{p:[s*.3*a,cy+.95*b,.2*c],s:[.06,.5,.06]}));ey=cy+1.22*b;eyeX=.3*a;eyeZ=.2*c+.1}
  const eyes=[];for(const s of [-1,1]){const x=s*eyeX,zz=eyeZ!=null?eyeZ:z(x,ey);
   if((L.ring&&!chibi)||eyeZ!=null)add(mesh(SPH,toon('#ffffff'),{p:[x,ey,zz],s:[er*1.55,er*1.55,er*.9],shadow:false}));
   const e=add(mesh(SPH,basic('#1b1b2a'),{p:[x,ey,zz+.02],s:[er,er*(chibi?1.35:1.15),er*.7],shadow:false}));e.userData.sy=er*(chibi?1.35:1.15);eyes.push(e);
   add(mesh(SPH,basic('#ffffff'),{p:[x+.05,ey+(chibi?.08:.06),zz+.04+er*.55],s:[er*(chibi?.42:.36),er*(chibi?.42:.36),er*.2],shadow:false}));
   if(chibi)add(mesh(SPH,basic('#ffffff'),{p:[x-.04,ey-.09,zz+.04+er*.5],s:[er*.18,er*.18,er*.1],shadow:false}));
   const by=chibi?cy-.3*b:cy-.06*b,bx=s*(chibi?.6:.58)*a;add(mesh(SPH,basic('#ff7aa2',{transparent:true,opacity:.55}),{p:[bx,by,z(bx,by)+.01],s:chibi?[.16,.1,.04]:[.13,.08,.04],shadow:false}))}
  if(!ex.includes('beak')){const my=chibi?cy-.3*b:cy-.1*b;const m=mesh(new THREE.TorusGeometry(chibi?.07:.09,.022,8,20,Math.PI),basic('#2a1a12'),{p:[0,my,z(0,my)+.01],r:[0,0,Math.PI],shadow:false});add(m)}
  /* 耳朵 */
  const ears=o.ears||'none';
  for(const s of [-1,1]){
   if(ears==='round'){add(mesh(SPH,toon(dark),{p:[s*.6*a,cy+.78*b,-.05],s:[.3,.3,.2]}));add(mesh(SPH,toon(belly),{p:[s*.6*a,cy+.78*b,.1],s:[.15,.15,.1],shadow:false}))}
   if(ears==='pointy'&&chibi){const ear=new THREE.Group();ear.position.set(s*.5*a,cy+.78*b,0);ear.rotation.z=-s*.42;
    ear.add(mesh(CONE,toon(bodyC),{p:[0,.42,0],s:[.22,.95,.14]}));ear.add(mesh(CONE,toon(dark),{p:[0,.72,0],s:[.1,.34,.07]}));ear.add(mesh(CONE,toon(belly),{p:[0,.36,.07],s:[.12,.6,.05],shadow:false}));add(ear)}
   else if(ears==='pointy'){add(mesh(CONE,toon(bodyC),{p:[s*.5*a,cy+.95*b,0],s:[.3,.75,.22],r:[0,0,-s*.35]}));add(mesh(CONE,toon(belly),{p:[s*.5*a,cy+.92*b,.12],s:[.16,.45,.08],r:[0,0,-s*.35],shadow:false}))}
   if(ears==='long'){add(mesh(SPH,toon(bodyC),{p:[s*.36*a,cy+1.45*b,-.05],s:[.22,.72,.15],r:[0,0,-s*.2]}));add(mesh(SPH,toon(belly),{p:[s*.36*a,cy+1.45*b,.06],s:[.1,.5,.08],r:[0,0,-s*.2],shadow:false}))}
   if(ears==='horns')add(mesh(CONE,toon('#ffe7a3'),{p:[s*.42*a,cy+.95*b,0],s:[.13,.6,.13],r:[0,0,-s*.45]}));
   if(ears==='cat')add(mesh(CONE,toon(dark),{p:[s*.48*a,cy+.92*b,0],s:[.28,.6,.2],r:[0,0,-s*.38]}))}
  /* 其他零件 */
  const anim=[];
  for(const e of ex){
   if(e==='wings')for(const s of [-1,1]){const w=new THREE.Group();w.position.set(s*.92*BA,BY+(chibi?.14:.05),-.1);w.add(mesh(SPH,toon(ex.includes('beak')?dark:belly),chibi?{p:[s*.16,0,0],s:[.26,.1,.32],r:[0,0,s*.7]}:{p:[s*.3,0,0],s:[.42,.16,.55],r:[0,0,s*.5]}));add(w);anim.push(t=>{w.rotation.z=s*Math.sin(t*6)*.35})}
   if(e==='tail'){const ta=chibi?BA:a,tc=chibi?BC:c,cv=new THREE.CatmullRomCurve3([new THREE.Vector3(.3*ta,.35,-.6*tc),new THREE.Vector3(1.05*ta,.55,-.85*tc),new THREE.Vector3(1.35*ta,1.15,-.6*tc),new THREE.Vector3(1.2*ta,1.5,-.4*tc)]);
    const t=add(mesh(new THREE.TubeGeometry(cv,24,chibi?.1:.14,10),toon(chibi?bodyC:dark)));if(chibi)t.add(mesh(SPH,toon(dark),{p:[1.2*ta,1.5,-.4*tc],s:[.15,.15,.15]}));anim.push(k=>{t.rotation.y=Math.sin(k*3)*.15})}
   if(e==='spikes'||e==='spikesAll'){const n=e==='spikesAll'?26:7;for(let i=0;i<n;i++){let th,ph;if(n>7){th=i/n*Math.PI*2*2.6;ph=Math.acos(1-2*(i+.5)/n)}else{th=Math.PI*(.15+i/6*.7);ph=.35+.35*Math.abs(i-3)/3}
     const dir=new THREE.Vector3(Math.cos(th)*Math.sin(ph),Math.cos(ph),Math.sin(th)*Math.sin(ph)*(n>7?1:-1));if(n>7&&dir.z>.55&&dir.y<.6)continue;
     const p=new THREE.Vector3(dir.x*a,cy+dir.y*b,dir.z*c);const m=mesh(CONE,toon(dark),{p:[p.x,p.y,p.z],s:[.16,.42,.16]});m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir);add(m)}}
   if(e==='leaf'){add(mesh(SPH,toon('#3fae49'),{p:[.28,cy+1.05*b,0],s:[.5,.08,.24],r:[0,.3,.5]}));add(mesh(CYL,toon('#1f6e2a'),{p:[.05,cy+.95*b,0],s:[.03,.25,.03]}))}
   if(e==='stem')add(mesh(CYL,toon('#6b4a1a'),{p:[0,cy+1.08*b,0],s:[.05,.35,.05],r:[0,0,.3]}));
   if(e==='flame'){const f=new THREE.Group();f.position.set(0,cy+.9*b,0);for(const [h,r,col,y] of [[1,.36,'#ff7a1a',0],[.75,.24,'#ffc93f',.05],[.45,.13,'#fff3b0',.08]])f.add(mesh(CONE,toon(col,{emissive:col,emissiveIntensity:.7}),{p:[0,h/2+y,0],s:[r,h,r],shadow:false}));add(f);anim.push(t=>{f.scale.set(1+Math.sin(t*9)*.06,1+Math.sin(t*11)*.12,1)})}
   if(e==='stick')add(mesh(CYL,toon('#c48a4a'),{p:[0,cy,-.5*c],s:[.05,3.4,.05],r:[0,0,-.75]}));
   if(e==='antenna')for(const s of [-1,1]){add(mesh(CYL,toon(dark),{p:[s*.25*a,cy+1.05*b,0],s:[.035,.5,.035],r:[0,0,-s*.35]}));add(mesh(SPH,toon(belly),{p:[s*(.25*a+.2),cy+1.27*b,0],s:[.12,.12,.12]}))}
   if(e==='fins')for(const s of [-1,1])add(mesh(SPH,toon(dark),{p:[s*.95*a,.45,.2],s:[.4,.1,.25],r:[0,s*.4,-s*.3]}));
   if(e==='crown'){add(mesh(new THREE.CylinderGeometry(.32,.28,.18,10,1,true),toon('#ffd23f',{side:THREE.DoubleSide}),{p:[0,cy+.98*b,0]}));for(let i=0;i<5;i++){const an=i/5*Math.PI*2;add(mesh(CONE,toon('#ffd23f'),{p:[Math.cos(an)*.3,cy+.98*b+.18,Math.sin(an)*.3],s:[.07,.2,.07]}))}}
   if(e==='shell'){add(mesh(SPH,toon(dark),{p:[0,BY+.05,-.32*BC],s:[BA*1.12,BB*1.02,BC*.85]}));for(const [x,y] of [[0,.5],[-.5,.05],[.5,.05],[0,-.35]])add(mesh(SPH,toon('#9fe3dc'),{p:[x*BA,BY+y*BB,-.32*BC-BC*.78],s:[.18,.18,.05],shadow:false}))}
   if(e==='claws')for(const s of [-1,1]){const cl=new THREE.Group();cl.position.set(s*1.18*BA,BY+.15,.25);cl.add(mesh(SPH,toon(bodyC),{s:[.36,.3,.3]}));
    cl.add(mesh(CONE,toon(bodyC),{p:[s*.08,.36,0],s:[.14,.45,.14],r:[0,0,-s*.25]}));cl.add(mesh(CONE,toon(bodyC),{p:[s*.22,.28,0],s:[.1,.35,.1],r:[0,0,-s*.7]}));add(cl);anim.push(t=>{cl.rotation.z=s*Math.sin(t*4)*.12})}
   if(e==='beak'){add(mesh(CONE,toon('#ffb21f'),{p:[0,cy-.02*b,c*.95+.2],s:[.18,.55,.14],r:[Math.PI/2,0,0]}));add(mesh(SPH,toon(L.id==='custom'?dark:'#ff8a1f'),{p:[0,cy+.85*b,.1],s:[.22,.3,.5],r:[-.4,0,0]}))}
   if(e==='petals')for(let i=0;i<6;i++){const an=-Math.PI*.9+i/5*Math.PI*.8;add(mesh(SPH,toon('#ecb2f7'),{p:[Math.cos(an)*.65*a,cy+.75*b+Math.sin(-an)*.25,-.25],s:[.22,.45,.12],r:[0,0,an+Math.PI/2]}));if(i===0)add(mesh(SPH,toon('#ffd23f'),{p:[0,cy+1.05*b,0],s:[.12,.12,.12]}))}
  }
  const box=new THREE.Box3().setFromObject(g);g.userData={h:box.max.y,body,anim,eyes,main};return g};

 const CR={red:null,blue:null},K={red:'',blue:''};
 const disposeCr=o=>o&&o.traverse(x=>{if(x.geometry&&![SPH,CONE,CYL].includes(x.geometry))x.geometry.dispose()});
 const setCard=(side,look,img,key)=>{if(K[side]===key&&CR[side])return;K[side]=key;if(CR[side]){scene.remove(CR[side]);disposeCr(CR[side])}CR[side]=null;
  if(!look&&!img)return;const g=build(look,img);g.userData.pop=performance.now();CR[side]=g;scene.add(g);place()};

 /* ---------- 摆位：把屏幕上的 POS 投到地面上 ---------- */
 let W=1,H=1,POS=null,HS=1;const anchor={red:new THREE.Vector3(),blue:new THREE.Vector3()},size={red:1,blue:1},ppu={red:1,blue:1};
 const ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0),tmp=new THREE.Vector3();
 const camFinal=()=>{cam.position.copy(FINAL.pos);cam.lookAt(FINAL.at);cam.updateMatrixWorld()};
 const place=()=>{if(!POS)return;camFinal();
  for(const side of ['red','blue']){const [x,y,sc]=POS[side];ray.setFromCamera(new THREE.Vector2(x/W*2-1,-(y/H)*2+1),cam);ray.ray.intersectPlane(plane,anchor[side]);
   const a=anchor[side].clone().project(cam),b=anchor[side].clone().add(new THREE.Vector3(0,1,0)).project(cam);ppu[side]=Math.abs(b.y-a.y)*H/2;
   size[side]=HS*sc*.95/ppu[side];
   for(const p of plats)if(p.userData.side===side){p.position.set(anchor[side].x,0,anchor[side].z);p.scale.setScalar(size[side]*.78)}}};
 const resize=(w,h,dpr,pos,hs)=>{W=w;H=h;POS=pos;HS=hs;R.setPixelRatio(Math.min(2,dpr||1));R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();place()};

 /* ---------- 开场镜头 ---------- */
 let introT=-1;const intro=()=>{introT=performance.now()};
 const ease=t=>1-Math.pow(1-t,3);

 /* ---------- 每帧 ---------- */
 let lastT=performance.now(),clock=0;const flashC=new THREE.Color('#ffffff'),iceC=new THREE.Color('#8ff5ff');
 const draw=st=>{const now=performance.now(),dt=Math.min(.05,(now-lastT)/1000);lastT=now;clock+=dt;
  for(const f of tick)f(clock,dt);
  /* 镜头 */
  camFinal();
  if(st.lobby){const a=clock*.08;cam.position.set(Math.sin(a)*14,5,Math.cos(a)*14);cam.lookAt(0,1,-2)}
  else if(introT>0){const k=Math.min(1,(now-introT)/2400);if(k>=1)introT=-1;else{const e=ease(k),a=(1-e)*1.1;const p=new THREE.Vector3(Math.sin(a)*16*(1-e)+FINAL.pos.x*e,FINAL.pos.y+(1-e)*7,Math.cos(a)*16*(1-e)+FINAL.pos.z*e);cam.position.copy(p);cam.lookAt(FINAL.at)}}
  /* 小精灵 */
  for(const side of ['red','blue']){const g=CR[side];if(!g)continue;const u=g.userData,foe=side==='red'?'blue':'red',atk=st.atk===side,s=size[side];
   const pop=Math.min(1,(now-u.pop)/600),sp=pop<1?Math.sin(pop*Math.PI*.5)*(1+.25*Math.sin(pop*Math.PI)):1;
   g.scale.setScalar(s/u.h*sp);
   const to=anchor[foe].clone().sub(anchor[side]).setY(0).normalize(),toCam=cam.position.clone().sub(anchor[side]).setY(0).normalize();
   const look=toCam.clone().lerp(to,side==='red'?.22:.25).normalize();g.rotation.set(0,Math.atan2(look.x,look.z),0);
   const pu=ppu[side],s1=s;let off=new THREE.Vector3();
   if(atk&&st.dx)off.addScaledVector(to,Math.abs(st.dx)/pu);
   const isDef=!atk&&st.atk;let ko=0,tilt=0;
   if(isDef){off.addScaledVector(to,-st.recoil*s*.2);if(st.pa)off.x+=(Math.random()-.5)*.08*s;ko=st.ko||0;tilt=st.recoil*.3+ko*1.2}
   let dy=0,fade=0;if(isDef&&st.dodge){off.x+=st.dodge.x/pu;dy=-st.dodge.y/pu;fade=st.dodge.fade||0}
   if(atk&&st.arecoil){off.addScaledVector(to,-st.arecoil*s*.25);tilt=-st.arecoil*.3}
   const bob=(st.fr&&isDef)?0:Math.sin(clock*2.4+(side==='red'?0:1.3))*.04*s;
   g.position.set(anchor[side].x+off.x,dy+bob+(atk&&st.dx?Math.abs(st.dx)/pu*.15:0),anchor[side].z+off.z);
   u.body.rotation.set(-tilt,0,0);
   const br=1+Math.sin(clock*3+(side==='red'?0:2))*.025;u.body.scale.set(1/Math.sqrt(br),br,1/Math.sqrt(br));
   for(const f of u.anim||[])f(clock);
   if(u.main){const m=u.main.material,hit=(isDef&&st.hit)||(atk&&st.ahit),fr=isDef&&st.fr;if(hit||fr){if(!u.own){u.main.material=m.clone();u.own=1}u.main.material.emissive.copy(hit?flashC:iceC);u.main.material.emissiveIntensity=hit?1.2:.5}else if(u.own){u.main.material.emissiveIntensity=0}}
   g.visible=!(isDef&&ko>=1)&&fade<.7;if(fade>0)g.scale.multiplyScalar(1-fade*.4);if(isDef&&ko>0){g.position.y-=ko*s*.25}
   if(u.eyes)for(const e of u.eyes){const blink=(clock+(side==='red'?0:1.7))%3.4<.12;e.scale.y=blink?.02:e.userData.sy}}
  R.render(scene,cam)};
 return{setScene,setCard,resize,draw,intro,get scene(){return sceneName},SCENES}}

root.ARENA3D={create,SCENES,B3};
})(this);
