// 3D garden, round 3. Real projects only: every project is a bed, every task a plant, every agent a gardener.
const $=i=>document.getElementById(i),cap=s=>s?s[0].toUpperCase()+s.slice(1):s,Q=new URLSearchParams(location.search),TEST=Q.has('test');
const WORK=false; // one garden only
const lift=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>document.body.classList.add('up')));
const swap=()=>{};
const calm=matchMedia('(prefers-reduced-motion:reduce)');let D={projects:[],agents:[],practice:[],parked:[],finished:[],needs:[],open:[],workDone:false,lang:null};
const nowOf=p=>{const a=D.agents.filter(n=>n.project===p.name);return a.find(n=>n.state==='waiting')||a.find(n=>!n.helper)},nextOf=p=>p.tasks.findIndex(t=>!t.done);
const look=(p,i)=>p.tasks[i].done?'bloom':i!==nextOf(p)?'seed':nowOf(p)?.state==='waiting'?'you':'grow';
const words={bloom:'Done',seed:'Not started',grow:'Growing now',you:'Needs you'};
const S={view:'over',bed:null,sel:0,thing:null,who:null};let G=null; // G is the 3D side, or null in the plain version

/* ---------- 3D ---------- */
async function start3D(){
 const T=await import('three'),R=new T.WebGLRenderer({canvas:$('c'),antialias:true,alpha:true,powerPreference:'low-power'});
 R.setPixelRatio(Math.min(devicePixelRatio,1.5));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.shadowMap.autoUpdate=false;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(20,1,1,400),V=(x,y,z)=>new T.Vector3(x,y,z);
 let seed=7;const rnd=(a=1,b)=>{seed=(seed*16807)%2147483647;const r=seed/2147483647;return b===undefined?r*a:a+r*(b-a)};
 const YOU='#f8c640';
 // Smooth, chunky shapes. Boxes get rounded corners that stay the same size however long the box is.
 const ballG=new T.SphereGeometry(1,16,11),shape={ball:ballG,gem:ballG,tube:new T.CylinderGeometry(1,1,1,16),cone:new T.ConeGeometry(1,1,12),post:new T.CylinderGeometry(.85,1,1,16),leaf:new T.SphereGeometry(1,10,7),stone:new T.SphereGeometry(1,14,8),arch:new T.CylinderGeometry(1,1,1,18,1,false,0,Math.PI)};
 const round=([w,h,d])=>{const g=new T.BoxGeometry(1,1,1,5,5,5),P=g.attributes.position,M=g.attributes.normal,q=Math.min(.09,Math.min(w,h,d)*.46),H=[w/2-q,h/2-q,d/2-q],v=V(0,0,0);for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).normalize();P.setXYZ(i,Math.sign(v.x)*H[0]+v.x*q,Math.sign(v.y)*H[1]+v.y*q,Math.sign(v.z)*H[2]+v.z*q);M.setXYZ(i,v.x,v.y,v.z)}return g};
 const tone=WORK?{'#8aa866':'#b39a62','#9ab673':'#bfa76c','#a3bd7c':'#c7b179','#a9b577':'#c2a468','#98ad6a':'#ad9159','#b9b683':'#cdb381','#94aa6b':'#a98a57','#a3b374':'#bb9c63','#b4b480':'#c9ae7a','#9cb070':'#b2955c','#6f9f63':'#b5633f','#7dab6c':'#c57b47','#5f9164':'#a04f3a','#6a9a60':'#a95c3e','#78a86b':'#bd7746','#658f5c':'#8a5a44','#749d66':'#a5714c','#7a9c5a':'#96783f','#c47a62':'#5c7186','#b06a55':'#4d6074','#ece1c9':'#b5796a','#d9ccb2':'#8d5b50','#6d93a5':'#e9dfcb','#7f9db0':'#5c7186','#b9806a':'#6f7f8f','#7d9a6d':'#7c6a4a','#e9a2a2':'#d98a4f'}:{};
 const part=(g,color,p=[0,0,0],s=1,r=[0,0,0],j=.025)=>{const box=g==='box';return{g:box?round(s):shape[g]||g,color:tone[color]||color,m:new T.Matrix4().compose(V(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),box?V(1,1,1):Array.isArray(s)?V(...s):V(s,s,s)),j}};
 const merge=parts=>{const P=[],M=[],C=[],c=new T.Color,hsl={};for(const q of parts){const g=(q.g.index?q.g.toNonIndexed():q.g.clone()).applyMatrix4(q.m),a=g.attributes.position.array,b=g.attributes.normal.array,n=a.length/3;c.set(q.color);if(q.color!==YOU){c.getHSL(hsl);c.setHSL(hsl.h,hsl.s*.86,Math.min(1,hsl.l*1.04))}c.multiplyScalar(1+(rnd()-.5)*2*q.j);for(let i=0;i<a.length;i++){P.push(a[i]);M.push(b[i])}for(let i=0;i<n;i++)C.push(c.r,c.g,c.b);g.dispose()}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(M,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));return g};
 const paper=new T.MeshLambertMaterial({vertexColors:true}),glow=new T.MeshBasicMaterial({vertexColors:true});
 const mesh=(parts,mat=paper,cast=true)=>{const m=new T.Mesh(merge(parts),mat);m.castShadow=cast;m.receiveShadow=mat===paper;return m};
 const kinds=[['#e8806a','#6fae6a','daisy'],['#c78bd0','#5fa873','tulip'],['#f4ead6','#86b45e','pom'],['#f09aa8','#5f9f7c','daisy'],['#7fb6dc','#7aae62','pom'],['#ef9a62','#5aa36c','tulip'],['#e27a9b','#79b06a','star'],['#a79be8','#6aa85c','star'],['#f3b7a0','#5fa873','pom'],['#d9e6f2','#6fae6a','tulip'],['#d86f6f','#86b45e','daisy']];
 const WOOD='#c39a6e',SOIL='#80604c';
 const leaves=(green,h,n)=>[part('tube','#5b8f4f',[0,h/2,0],[.028,h,.028]),...Array.from({length:n},(_,i)=>{const a=i*2.4,y=h*(.22+.62*i/n),l=.23-.012*i;return part('leaf',green,[Math.cos(a)*l*.85,y+.05,Math.sin(a)*l*.85],[l,.035,l*.46],[0,-a,.45],.1)})];
 const plants={
  seed:()=>[part('ball','#7a5840',[0,.03,0],[.19,.1,.19]),part('leaf','#e9dcb8',[.0,.13,0],[.055,.085,.055])],
  grow:k=>leaves(k[1],.62,6).concat(part('leaf','#a9cf82',[0,.68,0],[.06,.12,.06])),
  you:k=>[...leaves(k[1],.7,5)],
  bloom:k=>{const h=.72,c=k[0],b=leaves(k[1],h,4),r=[];if(k[2]==='daisy'||k[2]==='star'){const n=k[2]==='star'?5:8,w=k[2]==='star'?.12:.075;for(let i=0;i<n;i++){const a=i/n*6.283;r.push(part('leaf',c,[Math.cos(a)*.17,h+.05+Math.cos(a+1.57)*0,Math.sin(a)*.17],[.17,.035,w],[0,-a,.28],.08))}r.push(part('ball',c==='#e8806a'||c==='#d86f6f'?'#fbeeda':'#a5524a',[0,h+.07,0],[.085,.065,.085]))}
   if(k[2]==='tulip')for(let i=0;i<6;i++){const a=i/6*6.283;r.push(part('leaf',c,[Math.cos(a)*.085,h+.15,Math.sin(a)*.085],[.055,.19,.095],[0,-a,-.22],.1))}
   if(k[2]==='pom')r.push(part('ball',c,[0,h+.12,0],.2,[0,0,0],.12));return b.concat(r)}};
 const canParts=[part('tube','#8fc7dd',[0,0,0],[.2,.34,.2]),part('tube','#6fa9c2',[0,.18,0],[.17,.02,.17]),part('tube','#8fc7dd',[-.32,.06,0],[.035,.42,.035],[0,0,.85]),part('cone','#a9d8ea',[-.49,.2,0],[.09,.1,.09],[0,0,-2.3]),part(new T.TorusGeometry(.15,.03,5,10),'#6fa9c2',[.24,.02,0])];

 // ---------- The place: everything sits square to the screen, and the land runs past every edge ----------
 const asp=innerWidth/innerHeight,cols=asp<.8?2:asp<1.35?3:4,DX=5.6,BW=4.1,G0=cols*DX+1.3,elev=asp<.8?.58:.48,DEEP=asp<.8?3.3:4.4,TOP=5.6,FRONT=3.5;
 const seen=(G0+.6)/asp/Math.sin(elev),B=Math.max(8.2,Math.min(asp<.8?22:16,seen*.9-TOP-FRONT)),H0=TOP+B+FRONT,zT=-H0/2,zB=zT+TOP,zF=H0/2,W=G0/2,half=H0/2,mid=0,back=zT+1;
 const SWX=1.7,SWZ=.95,px=cols%2?DX/2:0,at={house:[-W+2.75,zT+1.75],stall:[-W+6.25,zT+1.5],shed:[W-2.35,zT+1.6],pots:[-W+1.7,zT+3.75],board:asp<.8?[W-4.75,zT+3.3]:[W-5.4,zT+1.7],mail:[-W+.95,zF-2.5],box:[-Math.max(3.05,G0/4),zF-1.35],gate:[px,zF-.2],swap:[px+SWX,zF-SWZ],pond:[Math.max(px+3.5,G0/4),zF-1.65]},pond={x:at.pond[0],z:at.pond[1],r:1.35},things={};
 const porch=V(at.house[0]+.75,0,at.house[1]+2.05),inside3=V(at.house[0]+.75,0,at.house[1]+.35),stallFront=V(at.stall[0],0,at.stall[1]+1.25);
 const fixed=[[at.house[0],at.house[1],2,1.2],[at.stall[0],at.stall[1],1.15,.5],[at.shed[0],at.shed[1]-.45,1.75,.5],[at.pots[0],at.pots[1],1.05,.3],[...at.board,.75,.35],[at.gate[0],at.gate[1],1.1,.2],[pond.x,pond.z,pond.r*.95,pond.r*.8]];
 let beds=[],rows=0;const solid=[],resolid=()=>{solid.length=0;solid.push(...fixed,...beds.map(b=>[b.tx,b.tz,BW/2,b.d/2]))},inside=(x,z,m)=>solid.some(s=>Math.abs(x-s[0])<s[2]+m&&Math.abs(z-s[1])<s[3]+m);
 const base=Math.max(2,Math.round(B/(asp<.8?5.4:7))),DZ=()=>B/rows,slotAt=i=>[(i%cols-(cols-1)/2)*DX,zB+.15+(Math.floor(i/cols)+.5)*DZ()-.25];
 {const world=[],quad=(w,d)=>new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),pad=(c,x,z,w,d,y,r=0)=>world.push(part(quad(w,d),c,[x,y,z],1,[0,r,0],0)),IN=(x,z,m=0)=>Math.abs(x)<W+m&&Math.abs(z)<half+m;
  pad('#8aa866',0,-20,240,240,-.05);pad('#9ab673',0,0,G0,H0,0);for(let x=-W;x<W-.1;x+=2.7)pad('#a3bd7c',Math.min(x+.675,W-.6),0,1.35,H0,.008);
  // Quiet fields and a lane outside
  [['#a9b577',-W-13,zT-13,24,17],['#98ad6a',-W+3,zT-16,14,19],['#b9b683',W-1,zT-14,17,15],['#94aa6b',W+15,zT-12,20,17],['#a3b374',-W-13,3,20,19],['#b4b480',W+13.5,4,21,18],['#9cb070',-W-12,zF+15,22,15],['#a9b577',W+12,zF+15,22,15]].forEach(f=>pad(...f.slice(0,3),f[3]-1.2,f[4]-1.2,-.03));
  pad('#cfc3a6',0,zF+2.5,240,2.1,-.02);
  // Gravel path: from the door, down between the beds, out through the gate
  const gz=zB-.35;pad('#d8ccb0',(porch.x+px)/2,gz,Math.abs(px-porch.x)+1,1,.016);pad('#d8ccb0',porch.x,(porch.z+gz)/2-.2,1,gz-porch.z+.6,.017);pad('#d8ccb0',px,(gz+zF+2.4)/2,1,zF+2.4-gz,.018);
  const tree=(x,z,s)=>{const g=['#6f9f63','#7dab6c','#5f9164'][Math.floor(rnd(3))];world.push(part('post','#8a6a4e',[x,.5*s,z],[.13*s,1*s,.13*s]),part('ball',g,[x,1.5*s,z],[.8*s,.85*s,.8*s]),part('ball',g,[x+.42*s,1.15*s,z+.2*s],.5*s),part('ball',g,[x-.42*s,1.2*s,z+.1*s],.5*s))},bush=(x,z,s)=>world.push(part('ball','#6a9a60',[x,.2*s,z],[.45*s,.36*s,.42*s]),part('ball','#78a86b',[x+.38*s,.15*s,z+.1],[.28*s,.25*s,.28*s]));
  // Hedges at the back and sides, low wall in front
  for(let x=-W;x<=W+.01;x+=G0/Math.round(G0/1.1))world.push(part('box','#658f5c',[x,.48,zT-.05],[1.25,1,.7],[0,0,0],.018));
  const hz=half*2-.4;for(let i=0,n=Math.round(hz/1.1);i<=n;i++)for(const s of[-1,1])world.push(part('box','#658f5c',[s*(W+.1),.42,zT+i*hz/n],[.7,.88,1.25],[0,0,0],.018));
  for(let x=-W+.3,i=0;x<W;x+=.62,i++)if(Math.abs(x-px)>1.2)world.push(part('box',['#cfc4ae','#c2b7a2','#d8cdb8'][i%3],[x,.17,zF-.2],[.66,.36,.36]));
  // Field hedges, trees, two far cottages
  for(const[x0,z0,x1,z1]of[[-W-30,zT-4.3,-W-1.6,zT-4.3],[W+1.6,zT-5,W+30,zT-5],[-W-1.6,zT-5.6,W+1.6,zT-5.6],[-2,zT-24,-2,zT-6.4]]){const L=Math.hypot(x1-x0,z1-z0),n=Math.round(L/1.5);for(let i=0;i<=n;i++)world.push(part('ball','#749d66',[x0+(x1-x0)*i/n,.25,z0+(z1-z0)*i/n],[1,.55,.6],[0,x0===x1?1.57:0,0]))}
  for(const[x,z,s]of[[-W+.8,zT-1.7,1.25],[-W+3.6,zT-2.3,1],[1.4,zT-2,1.3],[W-3.8,zT-2.4,1.05],[W-.6,zT-1.6,1.3],[-W-2.2,zT+3,1.3],[W+2.3,zT+5,1.4],[-W-2.6,4,1.2],[W+2.4,7,1.2],[-W-2,zF-2,1.3],[W+2.6,-1.5,1.1]])tree(x,z,s*rnd(1,1.15));
  for(let i=0;i<46;i++){const x=rnd(-34,34),z=i%4?rnd(zT-24,zF-1):rnd(zF+4.6,zF+14);if(!IN(x,z,2.6)&&Math.abs(z-zF-2.5)>2)i%3?tree(x,z,rnd(.9,1.5)):bush(x,z,rnd(.9,1.5))}
  for(let i=0;i<9;i++)bush(-W+1.2+i*(G0-2.4)/8,zF+4.2+rnd(1),rnd(.8,1.3));
  for(const[x,z]of[[W+8,zT-9],[-W-9,zT-10]])world.push(part('box','#e4d8bf',[x,1,z],[4,2,2.6]),part('box','#b9806a',[x,2.4,z+.75],[4.4,.16,2],[.62,0,0]),part('box','#b9806a',[x,2.4,z-.75],[4.4,.16,2],[-.62,0,0]));
  for(let i=0;i<40;i++){const x=rnd(-W+.8,W-.8),z=rnd(zT+1,zF-.9);if(!fixed.some(s=>Math.abs(x-s[0])<s[2]+.3&&Math.abs(z-s[1])<s[3]+.3)&&Math.abs(x-px)>.8)world.push(...(i%3?[part('leaf','#7a9c5a',[x,.05,z],[.05,.12,.04],[0,0,.3]),part('leaf','#7a9c5a',[x+.07,.05,z],[.04,.1,.04],[0,0,-.4])]:[part('ball','#f6f1e4',[x,.03,z],[.07,.035,.07])]))}
  // House, with a doorway they really walk through
  {const[x,z]=at.house,w='#ece1c9',r='#c47a62',b=(c,p,s,q)=>world.push(part('box',c,[x+p[0],p[1],z+p[2]],s,q));
   b(w,[-.95,1.3,.95],[2.1,2.6,.22]);b(w,[1.7,1.3,.95],[.6,2.6,.22]);b(w,[.75,2.5,.95],[1.4,.4,.22]);b(w,[-1.9,1.3,0],[.22,2.6,2]);b(w,[1.9,1.3,0],[.22,2.6,2]);b(w,[0,1.3,-.95],[4,2.6,.22]);b('#5a4638',[.75,1.15,-.3],[1.2,2.3,.1]);
   b(r,[0,3.05,.68],[4.5,.2,1.75],[.62,0,0]);b(r,[0,3.05,-.68],[4.5,.2,1.75],[-.62,0,0]);b('#b06a55',[0,3.55,0],[4.55,.2,.3]);b('#d9ccb2',[-1.2,3.6,-.35],[.5,1.3,.5]);b('#b9806a',[-1.2,4.28,-.35],[.6,.16,.6]);
   b('#f6efdf',[-.98,1.5,1.05],[1.3,1.1,.1]);b('#7d9a6d',[-.98,.82,1.16],[1.3,.22,.26]);for(let i=0;i<4;i++)world.push(part('ball','#e9a2a2',[x-1.45+i*.31,1,z+1.18],.12));b('#cfc4ae',[.75,.05,1.3],[1.35,.1,.5])}
  // Shed for the tools
  {const x=at.shed[0],z=at.shed[1];for(let i=0;i<9;i++)world.push(part('box',i%2?'#b08a62':'#ba946b',[x-1.44+i*.36,.95,z-.75],[.37,1.9,.09]));for(const s of[-1,1])world.push(part('box','#94704e',[x+s*1.62,1,z-.72],[.14,2,.16]),part('box','#94704e',[x+s*1.62,.8,z-.1],[.12,1.6,.12]));world.push(part('box','#7f9db0',[x,2.08,z-.5],[3.8,.12,1.15],[.26,0,0]),part('box','#a27b56',[x,1.42,z-.68],[3,.07,.07]))}
  // Stall
  {const[x,z]=at.stall;world.push(part('box','#b98f66',[x,.72,z],[2.2,.12,.95]),part('box','#a27b56',[x,.36,z+.3],[2.05,.6,.1]));for(const s of[-1,1])world.push(part('tube','#94704e',[x+s*1.02,.95,z-.38],[.05,1.9,.05]),part('tube','#94704e',[x+s*1.02,.35,z+.4],[.05,.7,.05]));for(let i=0;i<6;i++)world.push(part('box',i%2?'#f3ead7':'#8fb0a0',[x-.95+i*.38,1.95,z-.3],[.39,.08,.8],[.3,0,0]))}
  {const{x,z,r:q}=pond;world.push(part('ball','#7fb3bd',[x,.0,z],[q,.04,q*.85],[0,0,0],0),part('ball','#93c3ca',[x-q*.2,.028,z-q*.15],[q*.55,.02,q*.4],[0,0,0],0));for(let i=0;i<15;i++){const a=i/15*6.283;world.push(part('ball',i%2?'#cfc4ae':'#ddd3bb',[x+Math.cos(a)*q*1.02,.04,z+Math.sin(a)*q*.87],[rnd(.2,.27),.1,rnd(.16,.2)],[0,-a+1.57,0]))}for(const[a,h]of[[-2.3,.8],[-2.05,.62],[-2.5,.55]])world.push(part('tube','#6f9a5f',[x+Math.cos(a)*q*.95,h/2,z+Math.sin(a)*q*.8],[.03,h,.03]),part('ball','#8a6244',[x+Math.cos(a)*q*.95,h,z+Math.sin(a)*q*.8],[.06,.15,.06]))}
  {const[x,z]=at.gate;for(const s of[-1,1])world.push(part('box','#94704e',[x+s*.75,.75,z],[.2,1.5,.2]),part('ball','#ffb27a',[x+s*.75,1.62,z],.13,[0,0,0],0));world.push(part('box','#94704e',[x,1.42,z],[1.7,.16,.16]))}
  // Pumpkins where the flower box would be
  if(WORK)for(const[dx,dz,k]of[[-1,0,1],[-.1,.25,.75],[.75,-.05,1.15],[.35,-.75,.6]]){const x=at.box[0]+dx,z=at.box[1]+dz;for(let i=0;i<6;i++){const a=i/6*6.283;world.push(part('ball',i%2?'#cf7a3c':'#d98846',[x+Math.cos(a)*.17*k,.27*k,z+Math.sin(a)*.17*k],[.22*k,.27*k,.22*k]))}world.push(part('tube','#6d7a45',[x,.56*k,z],[.045*k,.16*k,.045*k],[0,0,.25]))}
  scene.add(mesh(world))}
 const put=(name,x,y,z,parts,mat,cast)=>{const m=mesh(parts,mat,cast);m.position.set(x,y,z);scene.add(m);(things[name]??=[]).push(m);return m};
 put('house',at.house[0]-.98,1.5,at.house[1]+1.12,[-.29,.29].flatMap(x=>[-.23,.23].map(y=>part('box','#ffc58f',[x,y,0],[.5,.4,.04],[0,0,0],0))),glow,false);
 const slats=n=>[...Array.from({length:4},(_,i)=>part('box','#c98f57',[.16+i*.31,.5,0],[.24,.92,.08])),part('box',WOOD,[.63,.3,.06],[1.24,.1,.05]),part('box',WOOD,[.63,.72,.06],[1.24,.1,.05])];
 const door=put('gate',at.gate[0]-.63,0,at.gate[1],slats()),front=put('house',at.house[0]+.12,0,at.house[1]+1.02,[part('box','#6d93a5',[.63,1.14,0],[1.24,2.26,.1]),part('ball','#ead9b0',[1.08,1.1,.09],.07)]);
 // The easel. What's on it opens as big, sharp cards
 put('board',at.board[0],0,at.board[1],[part('box','#94704e',[-.5,.85,0],[.1,1.8,.1],[-.14,0,.1]),part('box','#94704e',[.5,.85,0],[.1,1.8,.1],[-.14,0,-.1]),part('box','#94704e',[0,.8,-.42],[.1,1.7,.1],[.3,0,0]),part('box','#94704e',[0,1.2,.06],[1.5,1.1,.08],[-.14,0,0]),part('box','#d8c39d',[0,1.2,.1],[1.32,.92,.06],[-.14,0,0],0),part('box','#fffdf6',[-.3,1.24,.145],[.5,.6,.03],[-.14,0,0],0),part('box','#fffdf6',[.34,1.34,.13],[.42,.34,.03],[-.14,0,0],0),part('box','#0f8f63',[-.42,1.12,.18],[.09,.22,.02],[-.14,0,0],0),part('box','#0f8f63',[-.29,1.2,.17],[.09,.38,.02],[-.14,0,0],0),part('box','#0f8f63',[-.16,1.15,.175],[.09,.28,.02],[-.14,0,0],0)]);
 const flag={};
 // ---------- Beds: one per real project. All the same size, in an even grid ----------
 const spot=(b,i)=>{const r=Math.floor(i/b.c),inRow=Math.min(b.c,b.N-r*b.c);return V(b.x+(i%b.c-(inRow-1)/2)*b.sx,.34,b.z+(r-(b.r-1)/2)*b.sz)};
 const measure=b=>{b.N=Math.min(b.p.tasks.length,24);const w=BW-.5,d=b.d-.35;let best=null;for(let c=1;c<=Math.max(1,b.N);c++){const r=Math.ceil(b.N/c),k=Math.min(w/c,d/r);if(!best||k>best.k+.001)best={k,c,r}}b.c=best.c;b.r=best.r;b.sx=Math.min(1.05,w/b.c);b.sz=Math.min(1,d/b.r);b.s=Math.max(.62,Math.min(1.3,best.k*1.25))};
 const wipe=g=>g.traverse(o=>o.geometry?.dispose());
 const drawBed=b=>{measure(b);for(const g of b.plants){b.g.remove(g);wipe(g)}b.plants=[];for(let i=0;i<b.N;i++){const l=look(b.p,i),g=new T.Group,z=b.s*(1+(i*53%10)/90);g.position.copy(spot(b,i)).sub(V(b.x,0,b.z));g.rotation.y=(i*37%10)/10-.5;g.scale.setScalar(z);const m=mesh(plants[l](b.k));m.geometry.computeBoundingBox();g.userData={z,top:Math.max(.2,m.geometry.boundingBox.max.y*.92)};g.add(m);if(l==='you')g.add(mesh([part('leaf',YOU,[0,.92,0],[.17,.26,.17],[0,0,0],0)],glow));b.g.add(g);b.plants.push(g)}};
 const frame=b=>{if(b.box){b.g.remove(b.box);wipe(b.box)}const w=BW,d=b.d,h=.42,t=.13,a=[part('box',SOIL,[0,.17,0],[w-.1,.34,d-.1],[0,0,0],0),part('box',WOOD,[0,h/2,d/2],[w+t,h,t]),part('box',WOOD,[0,h/2,-d/2],[w+t,h,t]),part('box',WOOD,[w/2,h/2,0],[t,h,d]),part('box',WOOD,[-w/2,h/2,0],[t,h,d])];for(const x of[-1,1])for(const z of[-1,1])a.push(part('box','#a27b56',[x*w/2,.27,z*d/2],[.22,.54,.22]));for(let i=0;i<9;i++)a.push(part('ball',i%2?'#8c6c57':'#735443',[rnd(-.45,.45)*w,.345,rnd(-.42,.42)*d],[rnd(.05,.12),.03,rnd(.05,.1)]));b.box=mesh(a);b.g.add(b.box)};
 // The bed's name, painted on a wooden sign at its front edge. Inside a bed only its own sign shows. Lights up when pointed at; yellow with a "!" when it needs you
 const LEAN=.46,TALL=.7,ink=(w,h,f)=>{const c=document.createElement('canvas'),k=200;c.width=Math.round(w*k);c.height=Math.round(h*k);const x=c.getContext('2d');x.scale(k,k);x.textAlign='center';x.textBaseline='middle';f(x);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=R.capabilities.getMaxAnisotropy();const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));return m};
 const pen=document.createElement('canvas').getContext('2d'),FACE='Rockwell,Georgia,serif',unsign=b=>{if(b.sign){b.g.remove(b.sign);b.sign.traverse(o=>{o.geometry?.dispose();if(o.material?.map){o.material.map.dispose();o.material.dispose()}});b.sign=null}};
 // One painted plank. arrow adds a pointed end
 const plank=(face,name,w,size,hot,you,arrow)=>{const lit=hot||you,panel=hot?(you?'#ffe08a':'#f3eedd'):you?YOU:'#4b3426',dark='#1b2a22';
  const q=(TALL+.1)*.7071,r=(TALL-.07)*.7071;face.add(mesh([part('box','#a27b56',[0,0,0],[w+.12,TALL+.1,.09]),...(arrow?[part('box','#a27b56',[w/2+.05,0,0],[q,q,.088],[0,0,Math.PI/4])]:[])]),mesh([part('box',panel,[0,0,.03],[w-.04,TALL-.07,.09],[0,0,0],0),...(arrow?[part('box',panel,[w/2-.03,0,.03],[r,r,.089],[0,0,Math.PI/4],0)]:[])],lit?glow:paper,false));
  const t=ink(w,TALL,x=>{x.translate(w/2,TALL/2);x.strokeStyle=lit?'#1b2a2218':'#ffffff12';x.lineWidth=.012;for(const[y,k]of[[-.2,.03],[-.06,-.025],[.1,.02],[.23,-.03]]){x.beginPath();x.moveTo(-w/2+.1,y);x.bezierCurveTo(-w/6,y+k,w/6,y-k,w/2-.1,y+k/2);x.stroke()}
   x.fillStyle=lit?'#1b2a2255':'#d9c7a0';for(const q of[-1,1]){x.beginPath();x.arc(q*(w/2-.14),0,.03,0,7);x.fill()}
   x.font=size+'px '+FACE;if(!lit){x.fillStyle='#1d120b';x.fillText(name,.014,.04)}x.fillStyle=lit?dark:'#fbf1d9';x.fillText(name,0,.022)});t.position.z=.082;face.add(t);};
 const drawSign=b=>{const hot=S.view==='over'&&S.hot?.bed===b.name,you=D.agents.some(a=>a.project===b.name&&a.state==='waiting'),key=[hot,you,b.d].join();if(b.sign&&b.sign.key===key)return false;unsign(b);
  pen.font='100px '+FACE;const say=b.name.length>30?b.name.slice(0,28).trim()+'…':b.name,per=pen.measureText(say).width/100,size=Math.min(.45,(BW-.75)/per),w=Math.max(1.7,per*size+.62),g=b.sign=new T.Group,face=new T.Group;g.key=key;b.signW=w;
  g.add(mesh([-1,1].map(s=>part('box','#8a6646',[s*(w/2-.34),.4,-.1],[.13,.86,.1]))));plank(face,say,w,size,hot,you);const dark='#1b2a22';
  if(you){const d=mesh([part(new T.CylinderGeometry(.33,.33,.1,28).rotateX(Math.PI/2),YOU,[0,.62,.02],1,[0,0,0],0)],glow,false),e=ink(.6,.6,x=>{x.fillStyle=dark;x.font='700 .48px "Lucida Sans","Segoe UI",sans-serif';x.fillText('!',.3,.32)});e.position.set(0,.62,.09);face.add(d,e)}
  face.position.y=.35;face.rotation.x=-LEAN;if(hot)face.scale.setScalar(1.06);g.add(face);g.position.set(0,0,b.d/2+.24);b.g.add(g);return true};
 const SWAPW=1.5,SWAPY=1.22;let post=null;const drawSwap=()=>{return false;const hot=S.view==='over'&&S.hot?.thing==='swap';if(post&&post.key===hot)return false;if(post){scene.remove(post);post.traverse(o=>{o.geometry?.dispose();if(o.material?.map){o.material.map.dispose();o.material.dispose()}})}
  const g=post=new T.Group,face=new T.Group;g.key=hot;g.add(mesh([part('box','#8a6646',[0,.82,-.1],[.17,1.64,.15]),part('ball','#a27b56',[0,1.68,-.1],.13)]));plank(face,WORK?'Home':'Work',SWAPW,.45,hot,false,true);face.position.y=SWAPY;face.rotation.x=-LEAN;if(hot)face.scale.setScalar(1.06);g.add(face);g.position.set(at.swap[0],0,at.swap[1]);scene.add(g);return true};
 // Point at a bed, and the plants and gardeners in front of its sign turn see-through
 const clear=new Map([paper,glow].map(m=>{const c=m.clone();c.transparent=true;c.depthWrite=false;return[m,c]})),solidOf=new Map([...clear].map(([m,c])=>[c,m])),veil={k:0};let faint=[];
 const dress=(g,map)=>g.traverse(o=>{if(map.has(o.material))o.material=map.get(o.material)}),fade=to=>{const from=veil.k;anims=anims.filter(a=>a.who!==veil);run({who:veil,soft:1,ms:200,step:u=>{veil.k=from+(to-from)*u;for(const c of solidOf.keys())c.opacity=1-.86*veil.k},end:()=>{if(!to){faint.forEach(g=>dress(g,solidOf));faint=[];draw()}}})};
 const onScreen=(pts)=>{let l=9,r=-9,b=9,t=-9;for(const p of pts){p.project(cam);l=Math.min(l,p.x);r=Math.max(r,p.x);b=Math.min(b,p.y);t=Math.max(t,p.y)}return{l,r,b,t}};
 const covering=b=>{const y=.35,z=b.z+b.d/2+.24,h=TALL/2*Math.cos(LEAN),k=TALL/2*Math.sin(LEAN),w=b.signW/2,q=onScreen([V(b.x-w,y-h,z+k),V(b.x+w,y-h,z+k),V(b.x-w,y+h,z-k),V(b.x+w,y+h,z-k)]);
  return beds.filter(o=>o!==b&&!o.leaving&&!o.young&&o.z>b.z+1).flatMap(o=>o.plants.filter(g=>{const s=g.scale.x,x=o.x+g.position.x,z=o.z+g.position.z,e=.34*s,p=onScreen([V(x-e,.34,z),V(x+e,.34,z),V(x-e,.34+(g.userData.top+.12)*s,z),V(x+e,.34+(g.userData.top+.12)*s,z)]);return p.l<q.r&&p.r>q.l&&p.b<q.t&&p.t>q.b})).concat(everyone().filter(o=>{const g=o.g.position;if(!g||!o.g.visible||o.busy||g.z<z)return false;const p=onScreen([V(g.x-.45,0,g.z),V(g.x+.45,0,g.z),V(g.x-.45,1.9,g.z),V(g.x+.45,1.9,g.z)]);return p.l<q.r&&p.r>q.l&&p.b<q.t&&p.t>q.b}).map(o=>o.g))};
 const seeThrough=()=>{const b=S.view==='over'&&S.hot?.bed&&beds.find(b=>b.name===S.hot.bed&&!b.leaving&&!b.young),l=b?covering(b):[];if(!l.length){if(faint.length&&veil.to!==0){veil.to=0;fade(0)}return}
  if(veil.to===1&&l.length===faint.length&&l.every((g,i)=>g===faint[i]))return;faint.filter(g=>!l.includes(g)).forEach(g=>dress(g,solidOf));l.forEach(g=>dress(g,clear));faint=l;veil.to=1;fade(1)};
 const nameSigns=()=>{seeThrough();let n=drawSwap()?1:0;for(const b of beds){if(drawSign(b))n++;const see=S.view!=='bed'||S.bed===b.name;if(b.sign.visible!==see){b.sign.visible=see;n++}}if(n)draw(true)};
 const place=b=>{b.g.position.set(b.x,0,b.z)};
 const addBed=(p,slot,k)=>{const b={p,name:p.name,slot,k:kinds[k%kinds.length],ki:k,plants:[],g:new T.Group,d:0};[b.tx,b.tz]=slotAt(slot);b.x=b.tx;b.z=b.tz;b.d=Math.min(DEEP,DZ()-1.2);place(b);frame(b);drawBed(b);drawSign(b);scene.add(b.g);beds.push(b);beds.sort((a,c)=>a.slot-c.slot);resolid();return b};
 const dropBed=b=>{unsign(b);scene.remove(b.g);wipe(b.g);beds=beds.filter(x=>x!==b);resolid()};
 // The grid grows or shrinks by whole rows; beds glide to their new places
 const relayout=need=>{const r=Math.max(base,Math.ceil(need/cols));if(r===rows)return false;rows=r;const mv=beds.map(b=>{const f=[b.x,b.z],d=Math.min(DEEP,DZ()-1.2);[b.tx,b.tz]=slotAt(b.slot);if(d!==b.d){b.d=d;frame(b);drawBed(b);drawSign(b)}return[b,f]});resolid();if(mv.length)run({ms:1100,shade:1,step:u=>{const e=u*u*(3-2*u);for(const[b,f]of mv){b.x=f[0]+(b.tx-f[0])*e;b.z=f[1]+(b.tz-f[1])*e;place(b)}}});return true};
 const freeSlot=()=>{let i=0;while(beds.some(b=>b.slot===i))i++;return i};
 const ring=mesh([part(new T.TorusGeometry(.33,.035,8,28),'#fbf3e4',[0,0,0],1,[Math.PI/2,0,0],0)],glow,false);ring.visible=false;scene.add(ring);
 // The flower box is not used here
 let boxMeshes=[];const drawBox=()=>{return;boxMeshes.forEach(m=>{scene.remove(m);m.geometry.dispose()});const[x,z]=at.box,a=[part('box','#7fb0c0',[0,.3,0],[3.5,.5,.62]),part('box','#5f8f9f',[0,.56,0],[3.66,.1,.76]),part('box',SOIL,[0,.6,0],[3.4,.06,.5])],y=[];things.box=[];
  D.practice.forEach((q,i)=>{const px=-1.44+i*.48,h=q.done?.55+(i%3)*.09:.3;a.push(part('tube','#5b8f4f',[px,.6+h/2,0],[.028,h,.028]),part('leaf','#6fae6a',[px+.1,.75,0],[.12,.03,.06],[0,0,.5]));if(q.done){for(let j=0;j<6;j++){const t=j/6*6.283;a.push(part('leaf','#fbf3e4',[px+Math.cos(t)*.12,.62+h+Math.sin(t)*.12,.03],[.115,.065,.03],[0,0,t]))}a.push(part('ball','#e8806a',[px,.62+h,.07],.065))}else(i===6?y:a).push(part('leaf',i===6?YOU:'#a9cf82',[px,.62+h+.06,0],i===6?[.11,.17,.11]:[.06,.1,.06]))});
  boxMeshes=[put('box',x,0,z,a)];if(y.length)boxMeshes.push(put('box',x,0,z,y,glow))};
 // Covered pots for parked projects, bunches on the stall for finished ones
 let potG=null,stallG=null;const drawPots=n=>{if(potG){scene.remove(potG);wipe(potG)}potG=new T.Group;for(let i=0;i<Math.min(n,6);i++){const m=mesh([part('post','#c08468',[0,.2,0],[.25,.4,.25],[Math.PI,0,0]),part('ball','#cbbf9f',[0,.42,0],[.27,.17,.27]),part('tube','#8f7f5e',[0,.4,0],[.262,.04,.262])]);m.position.set(at.pots[0]-.8+(i%3)*.72,0,at.pots[1]+(i>2?.55:0));potG.add(m)}scene.add(potG)};
 const bunch=k=>[-.11,.11,0].flatMap((x,i)=>plants.bloom(k).map(p=>({...p,m:new T.Matrix4().makeTranslation(x,-.1+(i===2?.08:0),i===2?-.09:.05).multiply(p.m)}))).concat(part('cone','#efe4cc',[0,.2,0],[.24,.45,.24],[Math.PI,0,0]));
 const drawStall=list=>{if(stallG){scene.remove(stallG);wipe(stallG)}stallG=new T.Group;list.slice(-8).forEach((q,i)=>{const m=mesh(bunch(kinds[q.k%kinds.length]));m.scale.setScalar(.62);m.position.set(at.stall[0]-.75+(i%4)*.5,.78,at.stall[1]+(i>3?-.2:.25));stallG.add(m)});scene.add(stallG)};
 // Light follows the clock. "Done with work" brings the evening early.
 const sun=new T.DirectionalLight,sky=new T.HemisphereLight,lamp=new T.PointLight('#ffae70',0,9,1.6);lamp.position.set(porch.x-.4,2.2,porch.z+.5);scene.add(sun,sun.target,sky,lamp);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.radius=5;sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;const reach=Math.max(W,half)+7;Object.assign(sun.shadow.camera,{left:-reach,right:reach,top:reach,bottom:-reach,near:1,far:90});
 const hours=[[0,'#d3d9ff',1.95,'#c2cde0','#6f7d68',2.05,'#28504f'],[5.5,'#c0c6ff',1.9,'#b0c2de','#5a7463',2.1,'#2b5554'],[7.5,'#ffd9ae',2.7,'#dfe8e0','#7d8a68',1.9,'#3b6d5d'],[12,'#fff0d2',2.8,'#e6efe8','#87936e',1.95,'#3f7664'],[16.5,'#ffdfb0',2.8,'#e4e8da','#8b8c68',1.9,'#3f705f'],[19,'#ffc096',2.6,'#cfc8e0','#7c786c',2.1,'#4c6660'],[21,'#d9d8f8',1.95,'#c6cde0','#737e6a',2.05,'#2d5452'],[24,'#d3d9ff',1.95,'#c2cde0','#6f7d68',2.05,'#28504f']];
 const light=()=>{let h=Q.has('t')?+Q.get('t'):new Date().getHours()+new Date().getMinutes()/60;if(D.workDone)h=Math.max(h,19);let i=0;while(i<hours.length-2&&hours[i+1][0]<=h)i++;const a=hours[i],b=hours[i+1],u=(h-a[0])/(b[0]-a[0]),mix=k=>new T.Color(a[k]).lerp(new T.Color(b[k]),u),num=k=>a[k]+(b[k]-a[k])*u;
  sun.color=mix(1);sun.intensity=num(2);sky.color=mix(3);sky.groundColor=mix(4);sky.intensity=num(5);document.body.style.setProperty('--glow','#'+mix(6).getHexString());lamp.intensity=h<7||h>18?6:0;
  const s=Math.max(-1,Math.min(1,(h-12.5)/7));sun.position.set((-s*14-5)*1.8,(h<6||h>20?15:19-Math.abs(s)*8)*1.8,18);sun.target.position.set(0,0,mid)};

 // Camera: find the closest spot where all these points fit inside the free part of the window
 const probe=new T.PerspectiveCamera(20,1,1,400),fit=(pts,elev,turn,box)=>{probe.aspect=innerWidth/innerHeight;probe.updateProjectionMatrix();const dir=V(Math.sin(turn)*Math.cos(elev),Math.sin(elev),Math.cos(turn)*Math.cos(elev)),to=pts.reduce((a,p)=>a.add(p),V(0,0,0)).divideScalar(pts.length);let dist=30;
  for(let k=0;k<40;k++){probe.position.copy(to).addScaledVector(dir,dist);probe.lookAt(to);probe.updateMatrixWorld();let l=9,r=-9,t=-9,b=9;for(const p of pts){const q=p.clone().project(probe);l=Math.min(l,q.x);r=Math.max(r,q.x);b=Math.min(b,q.y);t=Math.max(t,q.y)}
   const g=Math.max((r-l)/(box.r-box.l),(t-b)/(box.t-box.b)),hh=Math.tan(10*Math.PI/180)*dist,e=probe.matrixWorld.elements,mx=((l+r)-(box.l+box.r))/2*hh*probe.aspect,my=((t+b)-(box.t+box.b))/2*hh;to.add(V(e[0],e[1],e[2]).multiplyScalar(mx)).add(V(e[4],e[5],e[6]).multiplyScalar(my));dist*=1+(g-1)*.7}
  return{pos:to.clone().addScaledVector(dir,dist),to}};
 const around=(x,z,w,d,h)=>[-1,1].flatMap(a=>[-1,1].flatMap(b=>[0,h].map(y=>V(x+a*w/2,y,z+b*d/2))));
 const shot=()=>{const b=S.view==='bed'&&beds.find(b=>b.name===S.bed);if(b){const n=D.agents.filter(a=>a.project===b.name).length;return fit(around(b.tx+(n===1?.45:0),b.tz,BW+(n>1?2.3:n?1.5:.2),b.d,1.9),.74,0,{l:-.92,r:.92,t:.62,b:-.46})}
  if(S.view==='thing'){const[x,z]=at[S.thing],w={box:4,shed:4,house:5,stall:3.4,pots:3}[S.thing]||3;return fit(around(x,z,w,1,S.thing==='house'?3.4:2),.62,0,{l:-.86,r:.86,t:.62,b:-.42})}
  return fit([V(-W,0,zT-.3),V(W,0,zT-.3),V(-W,0,zF+.1),V(W,0,zF+.1),V(-W+1,3.5,zT+1),V(W-1,2.2,zT+1)],elev,0,{l:-.985,r:.985,t:asp<.8?.85:.8,b:-.95})};
 let eye=null;const setCam=e=>{eye=e;cam.position.copy(e.pos);cam.lookAt(e.to)};

 // Draw only when something moves. Camera up to 60 frames a second, everything else 30, small idle movements (slow) 20. Soft ones run on their own and hold nothing up.
 const stats=window.stats={frames:0,ms:0,gpu:R.getContext().getParameter(R.getContext().getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||7937)};let anims=[],raf=0,last=0,prev=0;
 // While a page covers the garden, everything in it stands still, and changes to the gardeners wait. Then they play in full view
 let held=null;const covered=()=>document.hidden||!$('board').hidden,uncover=()=>setTimeout(()=>{if(covered())return;const h=held;held=null;if(h)crew(false,h.all);draw(true)});

 const labels=()=>{const v=V(0,0,0);for(const el of $('labels').children){const w=el.at?.();if(!w)continue;if(el.bed||el.thing==='swap'){const b=el.bed?beds.find(b=>b.name===el.bed):{signW:SWAPW+.5};if(b){const a=w.clone().project(cam),c=V(w.x+b.signW/2,w.y,w.z).project(cam),t=V(w.x,w.y+TALL/2*Math.cos(LEAN),w.z-TALL/2*Math.sin(LEAN)).project(cam),W2=Math.round((c.x-a.x)*innerWidth),H2=Math.round((t.y-a.y)*innerHeight),z=W2+'x'+H2;if(el.z!==z){el.z=z;el.style.width=W2+'px';el.style.height=H2+'px'}}}v.copy(w).project(cam);el.sx=(v.x+1)/2*innerWidth;el.sy=(1-v.y)/2*innerHeight;el.style.transform=`translate(${Math.min(innerWidth-el.offsetWidth-8,Math.max(8,el.sx-el.offsetWidth/2)).toFixed(1)}px,${(el.sy-el.offsetHeight/2).toFixed(1)}px)`}if(!honkEl.hidden){v.copy(goose.g.position).setY(2.1).project(cam);honkEl.style.transform=`translate(${((v.x+1)/2*innerWidth).toFixed(1)}px,${((1-v.y)/2*innerHeight).toFixed(1)}px) translate(-50%,-100%)`}};
 // A small sign above a gardener's head: name and one or two general words, never the task itself (clicking shows that). Shown when you point at them, or reach them with the Tab key
 let tagged=null;const saying=p=>p===picker?p.doing||(p.going?'Going home':'Heading out'):!p.job?'Going home':!p.arrived?'Heading out':status(p.job),mood=p=>p===picker||!p.job||!p.arrived?saying(p):p.job.state==='waiting'?'Needs you':p.job.state==='resting'?'Idle':{trowel:'Building',shears:'Fixing',lens:'Researching'}[p.tool]||'Working';
 const signs=()=>{const nav=$('crew');if(!nav.children.length)for(const p of everyone()){const b=document.createElement('button');b.className='lab tag';b.append(document.createElement('b'),document.createElement('span'));b.p=p;b.onclick=()=>{if(p.job&&S.view==='over')who(p.job.id)};b.onfocus=b.onblur=()=>draw();nav.append(b)}
  for(const el of nav.children){const p=el.p;if(el.hidden!==!p.out)el.hidden=!p.out;if(!p.out)continue;const says=mood(p),called=p.name+(p.job?.lead?' · lead':''),t=called+'\n'+says;if(el.t!==t){el.t=t;el.children[0].textContent=called;el.children[1].textContent=says}
   const on=!p.grabbed&&!(p.h>0)&&(tagged===p&&p.g.visible||el===document.activeElement);el.classList.toggle('on',on);el.classList.toggle('you',!!p.arrived&&p.job?.state==='waiting');if(!on)continue;
   const v=p.g.position.clone().setY(2.05).project(cam),w=el.offsetWidth,h=el.offsetHeight;el.style.transform=`translate(${Math.min(innerWidth-w-8,Math.max(8,(v.x+1)/2*innerWidth-w/2)).toFixed(1)}px,${Math.max(8,(1-v.y)/2*innerHeight-h).toFixed(1)}px)`}};
 const paint=()=>{const t=performance.now();if(S.hot?.bed&&S.view==='over'||faint.length)seeThrough();R.render(scene,cam);labels();signs();stats.frames++;stats.ms+=performance.now()-t;stats.calls=R.info.render.calls;stats.triangles=R.info.render.triangles};
 const loop=t=>{raf=0;const fast=anims.some(a=>a.fast);if(t-last<(fast?15:anims.length&&anims.every(a=>a.slow)?47:32)){raf=requestAnimationFrame(loop);return}const dt=Math.min(.04,Math.max(.004,(t-last)/1000));last=t;if(covered()){paint();return}if(prev&&t-prev>250)for(const a of anims)if(a.t0!=null)a.t0+=t-prev-33;prev=t;let shade=false;for(const a of[...anims]){if(!anims.includes(a))continue;a.t0??=t;const u=a.tick?(a.tick(dt)?1:0):Math.min(1,(t-a.t0)/a.ms);a.step?.(u);shade||=a.shade;if(u===1){anims=anims.filter(x=>x!==a);a.end?.()}}if(shade)R.shadowMap.needsUpdate=true;paint();if(anims.length)raf=requestAnimationFrame(loop)};
 const draw=shade=>{if(shade)R.shadowMap.needsUpdate=true;if(!raf)raf=requestAnimationFrame(t=>{last=0;loop(t)})};
 const run=a=>{if(calm.matches){a.step(1);a.end?.();draw(a.shade);return}anims.push(a);draw()};
 let lifted=null;const ringTo=()=>{const lb=S.view==='bed'&&beds.find(b=>b.name===S.bed),lg=lb&&lb.plants[S.sel]||null;if(lifted&&lifted!==lg)lifted.scale.setScalar(lifted.userData.z);if(lg)lg.scale.setScalar(lg.userData.z*1.22);lifted=lg;const b=S.view==='bed'&&beds.find(b=>b.name===S.bed);ring.visible=!!b;if(b)ring.position.copy(spot(b,S.sel)).add(V(0,.05,0))};
 const go=()=>{ringTo();
  const b=shot(),a=eye;if(!a||a.pos.distanceTo(b.pos)<.01){setCam(b);draw();return}anims=anims.filter(x=>!x.cam);const f={pos:a.pos.clone(),to:a.to.clone()};run({cam:1,fast:1,ms:1100,step:u=>{const e=u<.5?4*u**3:1-(-2*u+2)**3/2;setCam({pos:f.pos.clone().lerp(b.pos,e),to:f.to.clone().lerp(b.to,e)})}})};
 const gate=()=>{const from=door.rotation.y,to=D.workDone?0:-1.15;run({ms:900,shade:1,step:u=>door.rotation.y=from+(to-from)*(1-(1-u)**3)})};door.rotation.y=D.workDone?0:-1.15;
 // The good moment: the plant dips, pops open and throws petals
 const petals=new T.InstancedMesh(shape.leaf,new T.MeshBasicMaterial,34);petals.visible=false;petals.frustumCulled=false;scene.add(petals);
 const burst=(p,color)=>{if(calm.matches)return;petals.material.color.set(color);petals.visible=true;const q=Array.from({length:34},(_,j)=>({a:j*2.4,v:.5+(j*37%10)/9,up:1.5+(j*53%10)/7,r:j}));const m=new T.Matrix4,e=new T.Euler,qt=new T.Quaternion;run({ms:2100,step:u=>{const t=u*2.1;q.forEach((o,j)=>{e.set(o.r+t*4,o.r*2+t*3,t*2);const z=u>.7?(1-u)/.3:1;m.compose(V(p.x+Math.cos(o.a)*o.v*t*.75,Math.max(.4,p.y+.9+o.up*t-1.5*t*t),p.z+Math.sin(o.a)*o.v*t*.75),qt.setFromEuler(e),V(.09*z,.02*z,.055*z));petals.setMatrixAt(j,m)});petals.instanceMatrix.needsUpdate=true},end:()=>petals.visible=false})};
 const bloom=(b,i)=>{const g=b.plants[i];if(!g)return;const s=g.userData.z,pop=u=>1+2.7*(u-1)**3+1.7*(u-1)**2;run({ms:900,shade:1,step:u=>g.scale.setScalar(s*Math.max(.05,pop(u)))});burst(spot(b,i),b.k[0])};
 const tools={water:canParts.map(p=>({...p})),trowel:[part('tube','#a5524a',[0,.2,0],[.05,.3,.05]),part('tube','#c9d3d2',[0,0,0],[.025,.16,.025]),part('leaf','#c9d3d2',[0,-.22,0],[.13,.22,.03])],
  shears:[-1,1].flatMap(s=>[part('leaf','#c9d3d2',[s*.05,-.2,0],[.05,.25,.025],[0,0,s*.22]),part('tube','#c46a55',[s*.1,.2,0],[.04,.34,.04],[0,0,s*-.42])]),lens:[part(new T.TorusGeometry(.17,.035,5,12),'#8a5c37',[0,-.16,0]),part('tube','#bfe0ea',[0,-.16,0],[.15,.015,.15],[Math.PI/2,0,0]),part('tube','#8a5c37',[0,.18,0],[.04,.32,.04])]};
 const hooks={};Object.keys(tools).forEach((k,i)=>{const m=mesh(tools[k]);m.position.set(at.shed[0]-1.08+i*.72,.98,at.shed[1]-.52);m.scale.setScalar(k==='water'?1:1.25);scene.add(m);hooks[k]=m});
 const N=.45,cell=(x,z)=>[Math.round(x/N),Math.round(z/N)],free=(x,z)=>!inside(x,z,.24)&&Math.abs(x)<W-.6&&z>zT+.8&&z<zF-.65;
 const route=(a,b,me)=>{const still=me?everyone().filter(q=>q!==me&&q.out&&!q.busy).flatMap(q=>[...(q.arrived&&q.g.visible?[q.g.position]:[]),...(q.claim?[q.claim]:[])]).filter(q=>q.distanceTo(b)>.9):[],by=(x,z,d)=>still.some(q=>Math.hypot(x-q.x,z-q.z)<d);const s=cell(a.x,a.z),e=cell(b.x,b.z),id=c=>c[0]+','+c[1],open=[[0,s]],cost={[id(s)]:0},from={};while(open.length){open.sort((p,q)=>p[0]-q[0]);const[,c]=open.shift();if(id(c)===id(e))break;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){if(!i&&!j)continue;const n=[c[0]+i,c[1]+j],w=cost[id(c)]+Math.hypot(i,j)+(by(n[0]*N,n[1]*N,.66)?60:by(n[0]*N,n[1]*N,.95)?4:0);if(id(n)!==id(e)&&!free(n[0]*N,n[1]*N)||w>=(cost[id(n)]??1e9))continue;cost[id(n)]=w;from[id(n)]=c;open.push([w+Math.hypot(n[0]-e[0],n[1]-e[1]),n])}}
  let P=[b.clone()],c=from[id(e)];while(c&&id(c)!==id(s)){P.unshift(V(c[0]*N,0,c[1]*N));c=from[id(c)]}P.unshift(a.clone());
  const see=(p,q)=>{const L=p.distanceTo(q);for(let t=.15;t<L-.15;t+=.15){const r=p.clone().lerp(q,t/L);if(!free(r.x,r.z)||by(r.x,r.z,.66))return false}return true},out=[P[0]];let i=0;while(i<P.length-1){let j=P.length-1;while(j>i+1&&!see(P[i],P[j]))j--;out.push(P[j]);i=j}return out};
 const ray=new T.Raycaster,pt=new T.Vector2,hitRay=e=>{pt.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(pt,cam)};
 // ---------- Gardeners: Claude's jobs, two at most ----------
 const SC=1.6,shadeMat=new T.MeshBasicMaterial({color:'#24382c',transparent:true,opacity:.26,depthWrite:false}),blob=r=>{const m=new T.Mesh(new T.CircleGeometry(r,24).rotateX(-Math.PI/2),shadeMat);m.position.y=.03;return m};
 const nearFree=(x,z)=>{if(free(x,z))return V(x,0,z);for(let r=.25;r<14;r+=.25)for(let i=0;i<20;i++){const a=i/20*6.283,u=x+Math.cos(a)*r,v=z+Math.sin(a)*r;if(free(u,v))return V(u,0,v)}return V(at.shed[0],0,back+1)};
 const hatParts=(band,straw='#ead9b0')=>[part('ball',straw,[0,0,0],[.33,.035,.33]),part('ball',straw,[0,.07,0],[.185,.14,.185]),part('tube',band,[0,.045,0],[.19,.055,.19])];
 // An agent that leads helpers wears the same hat in soft blue, and its name tag says lead
 const LEAD='#adc2c9',hatOn=(p,lead)=>{if(!!p.lead===!!lead)return;p.lead=!!lead;p.hats=p.hats||[p.hat.geometry,p.fly.geometry,mesh(hatParts(p.band,LEAD),paper,false).geometry];p.hat.geometry=p.hats[lead?2:0];p.fly.geometry=p.hats[lead?2:1]};
 const wet=new T.MeshBasicMaterial({color:'#a9d8ea'}),crumb=new T.MeshLambertMaterial({color:'#a47c5e'}),snipped=new T.MeshLambertMaterial({color:'#86b45e'});
 const people=[['#5f8ba3','#e0b08e','#c9705c','#6b4a36'],['#a8655a','#9a6a4c','#6f9db8','#3c2f2a'],['#6d8f6a','#c99772','#b88a5a','#4a3a30'],['#8a78a8','#8a5c40','#7fa08a','#2f2622'],['#b98452','#e6bd9c','#5f8ba3','#8a5a3a'],['#567f86','#b07d58','#a8655a','#5a4334'],['#d8c9b0','#c08f6c','#7f9d78','#4a3428']].map(([suit,skin,band,hair],i)=>{const g=new T.Group,body=new T.Group;g.add(body);
  const legs=[-1,1].map(s=>{const l=new T.Group;l.add(mesh([part('tube',suit,[0,-.09,0],[.085,.22,.085]),part('ball','#55695a',[0,-.24,.03],[.1,.09,.14])],paper,false));l.position.set(s*.105,.32,0);body.add(l);return l});
  body.add(mesh([part('ball',suit,[0,.46,0],[.265,.25,.23]),part('ball','#f1e8d6',[0,.62,0],[.215,.16,.18]),part('box',suit,[0,.6,.165],[.2,.17,.06]),part('ball',skin,[0,.87,0],[.175,.17,.165]),part('ball',skin,[0,.86,.175],[.05,.045,.055]),part('ball','#33291f',[-.07,.91,.148],.02),part('ball','#33291f',[.07,.91,.148],.02),
   ...(i?[part('ball',hair,[0,.9,-.05],[.185,.16,.16]),part('ball',hair,[0,.84,-.2],.085)]:[part('ball',hair,[-.05,.805,.165],[.065,.028,.035],[0,0,.25]),part('ball',hair,[.05,.805,.165],[.065,.028,.035],[0,0,-.25]),part('ball',hair,[0,.89,-.05],[.18,.13,.15])])],paper,false));
  const arms=[-1,1].map(s=>{const a=new T.Group;a.add(mesh([part('ball','#f1e8d6',[0,-.1,0],[.07,.15,.075]),part('ball',skin,[0,-.27,0],.065)],paper,false));a.position.set(s*.25,.7,0);body.add(a);return a});
  const PK=i===6,hat=mesh(PK?[part('ball','#a9c0a0',[0,-.03,-.03],[.2,.17,.19]),part('ball','#a9c0a0',[0,-.17,-.2],[.08,.07,.06])]:hatParts(band),paper,false);if(PK)body.add(mesh([part('ball','#7f9d78',[0,.42,.05],[.24,.21,.215])],paper,false));hat.position.y=1;body.add(hat);const fly=mesh(hatParts(band),paper,false);fly.scale.setScalar(SC);fly.visible=false;scene.add(fly);
  const spot=blob(.32);g.add(spot);const held={};for(const k in tools){const m=k==='shears'?new T.Group:mesh(tools[k],paper,false);if(k==='shears')m.add(mesh(tools[k].slice(0,2),paper,false),mesh(tools[k].slice(2),paper,false));m.visible=false;m.scale.setScalar(k==='water'?.72:.85);m.position.set(k==='water'?.02:0,k==='water'?-.38:-.42,k==='water'?.06:.1);m.rotation.y=k==='water'?Math.PI/2:0;arms[1].add(m);held[k]=m}
  const lamp=new T.Group;lamp.add(mesh([part('box',YOU,[0,-.22,0],[.19,.24,.19],[0,0,0],0)],glow,false),mesh([part('box','#6b4e3a',[0,-.09,0],[.24,.05,.24]),part('box','#6b4e3a',[0,-.36,0],[.24,.05,.24]),part('tube','#6b4e3a',[0,-.03,0],[.02,.1,.02])],paper,false));lamp.visible=false;lamp.position.y=-.28;lamp.rotation.x=1.35;arms[1].add(lamp);held.lamp=lamp;
  const drops=new T.Group,bits=new T.Group;for(let i=0;i<5;i++){drops.add(new T.Mesh(ballG,wet));bits.add(new T.Mesh(ballG,i<3?crumb:snipped))}drops.visible=bits.visible=false;body.add(drops,bits);
  if(PK){const bk=new T.Group;bk.add(mesh([part('post','#b98f5f',[0,-.42,.1],[.19,.16,.15],[Math.PI,0,0]),part(new T.TorusGeometry(.17,.018,6,18,Math.PI),'#94704e',[0,-.36,.1])],paper,false));bk.position.x=-.05;arms[1].add(bk);held.basket=bk}
  g.scale.setScalar(SC);g.position.copy(inside3);g.visible=false;scene.add(g);return{i,g,out:false,body,legs,arms,hat,fly,spot,held,drops,bits,band,job:null,tool:null,want:null,busy:false,cross:false}});
 const stand=p=>{p.legs.forEach(l=>l.rotation.set(0,0,0));p.arms.forEach((a,i)=>a.rotation.set(0,0,i?.16:-.16));p.body.position.set(0,0,0);p.body.rotation.set(0,0,0);p.spot.scale.setScalar(1);p.drops.visible=p.bits.visible=false;p.held.water.rotation.x=0;p.held.shears.children.forEach(m=>m.rotation.z=0);p.held.lamp.rotation.set(1.35,0,0);if(p.held.basket)p.held.basket.visible=true;p.hat.position.y=1;p.body.scale.setScalar(1)};people.forEach(stand);
 const hold=(p,k)=>{for(const h in p.held)p.held[h].visible=h===k||h==='basket'},grip=p=>hold(p,p.job?.state==='waiting'?'lamp':goose.victim===p&&goose.loot==='tool'?null:p.tool);
 const pose=p=>{p.arms[1].rotation.x=p.job?.state==='waiting'?-1.35:p.tool?-.35:0};
 const act=(p,o)=>run({...o,who:p}),halt=p=>{anims=anims.filter(a=>a.who!==p);clearTimeout(p.timer);p.tending=p.waiting=false;stand(p)};
 // Meeting others on the way: two walkers each step to their own right, a standing one is passed on the free side, and where paths cross one waits
 const everyone=()=>[...people,picker],near=(p,o)=>{const x=o.g.position.x-p.g.position.x,z=o.g.position.z-p.g.position.z,d=Math.hypot(x,z)||.01,sx=Math.sin(p.g.rotation.y),sz=Math.cos(p.g.rotation.y);return{d,ahead:(x*sx+z*sz)/d,right:z*sx-x*sz}};
 const sidestep=(p,k)=>{const q=p.g.position,sx=Math.sin(p.g.rotation.y),sz=Math.cos(p.g.rotation.y);let w=0;for(const o of everyone())if(o!==p&&o.g.visible){const n=near(p,o),c=Math.min(.6,(1-n.d/2.4)*1.6);if(c>Math.abs(w)&&n.ahead>-.4)w=o.arrived&&n.right>0?-c:c}
  for(let i=0;i<3&&!free(q.x-sz*w,q.z+sx*w);i++)w=i<2?w/2:0;p.side=(p.side||0)+(w-(p.side||0))*.25;
  // and nobody stands inside anybody else
  let ox=(p.ox||0)*.93,oz=(p.oz||0)*.93;const x0=q.x-sz*p.side*k,z0=q.z+sx*p.side*k;for(const o of everyone())if(o!==p&&o.g.visible){const x=x0+ox*k-o.g.position.x,z=z0+oz*k-o.g.position.z,d=Math.hypot(x,z);if(d<1){const f=(1-d)*.45;ox+=(d>.02?x/d:-sz)*f;oz+=(d>.02?z/d:sx)*f}}
  const l=Math.hypot(ox,oz);if(l>.9){ox*=.9/l;oz*=.9/l}if(!free(x0+ox*k,z0+oz*k)){ox*=.6;oz*=.6;if(!free(x0+ox*k,z0+oz*k))ox=oz=0}p.ox=ox;p.oz=oz;q.x=x0+ox*k;q.z=z0+oz*k};
 const yields=p=>{const all=everyone(),i=all.indexOf(p);return!p.cross&&!indoors(p)&&all.some((o,j)=>{if(j>=i||!o.g.visible||o.arrived||o.waiting||o.busy||indoors(o))return false;const n=near(p,o);return n.d<1.15&&n.ahead>.15})};
 // Follow a line of points; gait(d) moves the legs
 const follow=(who,P,speed,gait,then)=>{const L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+P[i].distanceTo(P[i-1]));const total=L.at(-1);if(total<.05)return then?.();
  let was=0,held=0,hold=0;const me={ms:total/speed*1000,step:u=>{const now=performance.now(),dt=Math.min(100,was?now-was:0);was=now;if(who.held&&!calm.matches&&u<1){if(held<2500&&(now<hold||yields(who))){if(now>=hold)hold=now+350;who.waiting=true;held+=dt;me.t0+=dt}else who.waiting=false}const d=u*total;let i=1;while(i<L.length-1&&L[i]<d)i++;const a=P[i-1],b=P[i],k=(d-L[i-1])/((L[i]-L[i-1])||1);who.g.position.lerpVectors(a,b,Math.min(1,k));let turn=Math.atan2(b.x-a.x,b.z-a.z)-who.g.rotation.y;turn=Math.atan2(Math.sin(turn),Math.cos(turn));who.g.rotation.y+=calm.matches?turn:turn*.3;if(who.held&&!calm.matches)sidestep(who,Math.min(1,(total-d)/.5));gait(d)},end:()=>{who.waiting=false;stand(who);then?.()}};act(who,me)};
 const inWay=p=>people.some(o=>{if(o===p||!o.arrived||o.busy)return false;const n=near(p,o);return n.d<1.25&&n.ahead>.6&&Math.abs(n.right)<.62});
 const walk=(p,to,then,speed,again=3)=>{const x=p.cross?1.5:1,t0=performance.now();follow(p,route(p.g.position.clone().setY(0),to,p),speed||(p.cross?3.1:2.2),d=>{if(again&&!calm.matches&&performance.now()-t0>500&&p.g.position.distanceTo(to)>1.6&&inWay(p)){halt(p);return walk(p,to,then,speed,again-1)}const s=Math.sin(d*(p.cross?6.5:5.2));p.legs[0].rotation.x=s*.6*x;p.legs[1].rotation.x=-s*.6*x;p.arms[0].rotation.x=-s*.45*x;p.arms[1].rotation.x=p.job?.state==='waiting'?-1.2:p.tool?-.25:s*.45*x;p.body.position.y=Math.abs(s)*.045*x;p.body.rotation.z=s*.04*x;p.body.rotation.x=p.cross?.12:0},()=>{pose(p);then?.()})};
 // ---------- Tending: while a job is working, its gardener goes from plant to plant and does what suits the tool ----------
 const oneOf=l=>l[Math.floor(Math.random()*l.length)],soft=u=>u<=0?0:u>=1?1:u*u*(3-2*u),armX=p=>p.job?.state==='waiting'?-1.35:p.tool?-.35:0;
 // One pose: every joint slides from its resting place (e=0) to the given place (e=1)
 const joint=(p,o,e)=>{const m=(k,n)=>n+((o[k]??n)-n)*e;p.body.position.set(0,m('y',0),m('z',0));p.body.rotation.set(m('rx',0),m('ry',0),m('rz',0));p.arms[0].rotation.set(m('a0x',0),0,m('a0z',-.16));p.arms[1].rotation.set(m('a1x',armX(p)),0,m('a1z',.16));p.legs[0].rotation.x=m('l0',0);p.legs[1].rotation.x=m('l1',0);p.held.water.rotation.x=m('can',0);p.held.shears.children.forEach((q,i)=>q.rotation.z=(i?1:-1)*m('snip',0));p.held.lamp.rotation.set(m('lx',1.35),0,m('lz',0));p.hat.position.y=m('hat',1)};
 const showBits=(p,from,to,f)=>{p.bits.visible=true;p.bits.children.forEach((m,i)=>m.visible=!!(i>=from&&i<to&&f(m,i-from)))};
 const jobs={
  water:(p,t,T)=>{const on=soft((t-.5)/.6)*soft((T-.5-t)/.5),a=-1.22+.05*Math.sin(t*1.9),can=1.1+.72*on+.05*Math.sin(t*3.1);p.drops.visible=on>.75;
   if(on>.75){const c=Math.cos(can),s=Math.sin(can),y1=-.38+.72*(.2*c-.49*s),z1=.06+.72*(.2*s+.49*c),r=a+.13,y=.7*Math.cos(.13)+y1*Math.cos(r)-z1*Math.sin(r),z=.7*Math.sin(.13)+y1*Math.sin(r)+z1*Math.cos(r);p.drops.children.forEach((m,i)=>{const f=(t*1.7+i/5)%1,k=.036*Math.min(1,f*7,(1-f)*7);m.position.set(.26+Math.sin(i*2.4)*.05*(.4+f),y-(.25*f+.75*f*f)*(y-.2),z+.02+.13*f);m.scale.set(k*.85,k*1.35,k*.85)})}
   return{a1x:a,a1z:0,can,a0x:-1,a0z:.5,rx:.13,ry:.24*Math.sin(t*1.05),rz:-.04}},
  trowel:(p,t)=>{const c=1.15,f=t%c/c,n=Math.floor(t/c),up=f<.3?0:f<.5?soft((f-.3)/.2):1-soft((f-.55)/.4),dip=f<.3?Math.sin(f/.3*Math.PI/2):f<.5?1-soft((f-.3)/.2):0,tau=(f-.36)*c;
   showBits(p,0,3,(m,i)=>{const y=.4+(2+i*.3)*tau-4.8*tau*tau;if(t<.6||tau<0||y<.33)return 0;m.position.set(.12+(n%2?-1:1)*(.2+i*.28)*tau,y,.78+(i-.6)*.34*tau);m.scale.setScalar(.066-.01*i);return 1});
   return{y:-.13,z:.06,rx:.44+.09*dip-.05*up,ry:.12*Math.sin(t*.9),l0:1.35,l1:-1.05,a1x:-1.02+.3*dip-.5*up,a1z:-.08,a0x:-1.12,a0z:.05}},
  shears:(p,t)=>{const c=1.7,f=t%c,n=Math.floor(t/c),o=f<.36?Math.sin(f/.36*Math.PI):f>.44&&f<.8?Math.sin((f-.44)/.36*Math.PI):0,tau=f-.72,to=(n%3-1)*.26,was=((n+2)%3-1)*.26;
   showBits(p,3,5,(m,i)=>{const q=tau-i*.08,y=.6-.62*q;if(t<1||q<0||y<.21)return 0;m.position.set(.05+Math.sin(q*9+i)*.05+i*.07,y,.86+i*.05);m.rotation.set(q*3,i,Math.sin(q*9)*.6);m.scale.set(.055,.014,.032);return 1});
   return{a1x:-1.3-.1*Math.sin(t*1.3),a1z:-.28,a0x:-1.2-.1*Math.sin(t*1.3),a0z:.42,snip:.34*o,rx:.2+.05*Math.sin(t*1.3),ry:n?was+(to-was)*soft(f/.3):to}},
  lens:(p,t)=>{const s=Math.tanh(2.2*Math.sin(t*1.15)),d=Math.tanh(2*Math.sin(t*.8-.6));return{rx:.3+.09*d,ry:.27*s,rz:.07*s,z:.03*d,a1x:-1.8,a1z:-.44,a0x:-.35,a0z:.12}}};
 const rests={
  brow:(p,t)=>({a0x:-2.5,a0z:.62+.16*Math.sin(t*8),rx:-.05,rz:.05}),
  look:(p,t,T)=>({ry:.62*Math.sin(t/T*6.283),rx:-.04,l0:.1*Math.sin(t*5),l1:-.1*Math.sin(t*5)}),
  stretch:(p,t)=>({a0z:-2.65-.08*Math.sin(t*6),a1x:p.tool==='water'?-.2:0,a1z:p.tool==='water'?.3:2.5,rx:-.15,y:.03,hat:1.02}),
  admire:(p,t)=>({rx:.1+.05*Math.sin(t*5),rz:.11,a0x:.25,a0z:-.4}),
  hat:(p,t,T)=>({a0x:-2.75,a0z:.42,hat:1+.05*Math.sin(t/T*Math.PI),rx:.04})};
 const waits={
  swing:(p,t,T)=>{const k=1-.6*t/T;return{a1x:-1.35+.13*k*Math.sin(t*4),lx:1.35-.13*k*Math.sin(t*4)+.42*k*Math.sin(t*4-.9),lz:.12*k*Math.sin(t*3)}},
  shift:(p,t,T)=>{const s=Math.sin(t/T*6.283);return{rz:.07*s,ry:.12*s,l0:.16*Math.max(0,s),l1:.16*Math.max(0,-s),lz:-.1*s}},
  up:(p,t)=>({rx:-.24,rz:.05*Math.sin(t*2),lx:1.55}),
  wave:(p,t)=>({rx:-.14,a0z:-2.45+.32*Math.sin(t*9),rz:.04})};
 // Light work with the free hand, for a gardener who is waiting. lit() keeps the lantern hanging straight whatever the body does
 const lit=(p,o,a1x=-1.2)=>p.job?.state==='waiting'?{...o,a1x,a1z:.3,lx:-a1x-(o.rx||0)}:o;
 const easyWork={
  pluck:(p,t)=>{const f=t%2.3/2.3,down=soft(f/.25)*(1-soft((f-.5)/.2)),tug=f>.25&&f<.5?Math.sin(t*22)*.05:0,toss=soft((f-.62)/.12)*(1-soft((f-.84)/.16));return lit(p,{y:-.1*down,rx:.12+.42*down+tug,ry:.1*Math.sin(t*.7),l0:.9*down,l1:-.7*down,a0x:-.7-.55*down-.9*toss,a0z:-.05-.5*toss},-1.2-.55*down)},
  pat:(p,t)=>lit(p,{rx:.3+.03*Math.sin(t*2),ry:.2*Math.sin(t*.9),a0x:-1.15+.14*Math.sin(t*5),a0z:.12+.25*Math.sin(t*.9),y:-.02}),
  sniff:(p,t,T)=>{const k=Math.sin(t/T*Math.PI);return lit(p,{rx:.2+.3*k+.03*Math.sin(t*6),z:.05*k,a0x:-.95,a0z:.2,rz:.05*Math.sin(t)})},
  peek:(p,t)=>{const s=Math.tanh(2*Math.sin(t*1.1));return lit(p,{rx:.22,ry:.3*s,rz:.06*s,a0x:-.2,a0z:-.3},-1.45)}};
 // Places to stand round the bed, each next to a plant. Mates get a side each; the front stays free, so nobody hides the plants or the sign
 const zone=(p,all)=>{const b=bedOf(p),n=agents().filter(a=>a.project===b.name).length,i=Math.max(0,mates(p.job)),ex=BW/2+.5,ez=b.d/2+.5,h=b.d/2-.45,rows=b.r>2?Array.from({length:b.r},(_,r)=>(r-(b.r-1)/2)*b.sz):[-.85,.85],o=[];
  const add=(x,z)=>{x+=b.tx;z+=b.tz;let t=null,far=1e9;for(let k=0;k<b.N;k++){const q=spot(b,k),d=Math.hypot(q.x-x,q.z-z);if(d<far){far=d;t=q}}o.push({x,z,face:t?Math.atan2(t.x-x,t.z-z):Math.atan2(b.tx-x,b.tz-z)})},side=(s,f=()=>true)=>rows.map(z=>Math.max(-h,Math.min(h,z))).filter(f).sort((a,c)=>Math.abs(a+.6)-Math.abs(c+.6)).forEach(z=>add(s*ex,z)),rear=s=>add(s*1.45,-ez),up=z=>z<0,low=z=>z>=0;
  if(all){side(1);side(-1);rear(1);rear(-1)}else if(n<2){side(1);rear(1);rear(-1);side(-1)}else if(n===2){side(i?-1:1);rear(i?-1:1)}else if(n===3)i>1?(rear(-1),rear(1)):side(i?-1:1);else[()=>side(1,up),()=>side(-1,low),()=>side(-1,up),()=>side(1,low),()=>rear(-1),()=>rear(1)][i%6]();return o};
 const crowded=(x,z,p,d=1.1)=>everyone().some(q=>q!==p&&q.out&&(q.g.visible&&Math.hypot(q.g.position.x-x,q.g.position.z-z)<d||q.claim&&Math.hypot(q.claim.x-x,q.claim.z-z)<d));
 // The next free place with a clear way there, or null
 const nextPlace=p=>{if(goose.target===p||!bedOf(p))return null;const at=p.g.position,l=zone(p).filter(q=>Math.hypot(q.x-at.x,q.z-at.z)>.5&&!crowded(q.x,q.z,p)).sort(()=>Math.random()-.5);for(const q of l){const P=route(at.clone().setY(0),V(q.x,0,q.z),p);let len=0,ok=true;for(let i=1;i<P.length&&ok;i++){const d=P[i].distanceTo(P[i-1]);len+=d;for(let k=0;k<=d&&ok;k+=.3){const s=P[i-1].clone().lerp(P[i],k/(d||1));ok=!crowded(s.x,s.z,p,.9)}}if(ok&&len<11)return{...q,P,len}}return null};
 const turnTo=(p,to,k)=>{const d=to-p.g.rotation.y,t=Math.atan2(Math.sin(d),Math.cos(d));p.g.rotation.y+=t*k;return t};
 const begin=(p,mode)=>{const w=p.w;w.t=0;w.mode=mode;if(mode==='walk'){w.d=w.v=w.stuck=0;return}
  const pick=(set,l)=>{let k;do k=oneOf(l);while(k===w.was);w.was=k;return set[k]},st=p.job.state;
  if(mode==='call'){w.calm=0;w.f=pick(waits,['swing','up','wave']);w.T=2.8+Math.random()*.8}
  else if(mode==='work'){w.f=st==='working'?jobs[p.tool]||rests.look:bedOf(p)?pick(easyWork,Object.keys(easyWork)):waits.shift;w.T=4.6+Math.random()*3.2}
  else{w.f=pick(rests,st==='waiting'?['look','brow','admire','hat']:Object.keys(rests));w.T=1.5+Math.random()*.9}};
 const onward=p=>{const w=p.w;if(p.job.state==='waiting'&&w.calm>16)return begin(p,'call');if(w.mode==='work'&&Math.random()<.65)return begin(p,'rest');const q=Math.random()<.85&&nextPlace(p);if(q){w.P=q.P;w.len=q.len;p.claim=V(q.x,0,q.z);p.face=q.face;begin(p,'walk')}else begin(p,w.mode==='rest'?'work':'rest')};
 const stroll=(p,dt)=>{const w=p.w,P=w.P,q=p.g.position;let i=1,d=w.d;while(i<P.length-1&&d>P[i].distanceTo(P[i-1])){d-=P[i].distanceTo(P[i-1]);i++}const a=P[i-1],b=P[i],L=a.distanceTo(b)||1;q.lerpVectors(a,b,Math.min(1,d/L));
  const off=turnTo(p,Math.atan2(b.x-a.x,b.z-a.z),1-Math.exp(-dt*9)),hx=(b.x-a.x)/L,hz=(b.z-a.z)/L,met=everyone().some(o=>{if(o===p||!o.g.visible)return false;const x=o.g.position.x-q.x,z=o.g.position.z-q.z,r=Math.hypot(x,z);return r<1.05&&(x*hx+z*hz)>.3*r}),left=w.len-w.d;
  w.stuck=met?w.stuck+dt:0;const v=met?0:p.pace*Math.max(0,Math.cos(off))*Math.min(1,.25+left*1.6);w.v+=(v-w.v)*(1-Math.exp(-dt*8));w.d=Math.min(w.len,w.d+w.v*dt);
  const k=Math.min(1,w.v/1.1),s=Math.sin(w.d*5.4)*k;joint(p,{l0:s*.55,l1:-s*.55,a0x:-s*.4,y:Math.abs(s)*.04,rz:s*.04},1);if(left<.02)begin(p,'work');else if(w.stuck>2){p.claim=q.clone();begin(p,'rest')}};
 const tend=p=>{clearTimeout(p.timer);if(p.busy||!p.job||!p.out)return;p.tending=true;const st=p.job.state;
  if(calm.matches){if(st==='working'&&p.tool){joint(p,jobs[p.tool](p,2.2,6),1);p.drops.visible=p.bits.visible=false}draw();return}
  // Someone waiting for you strolls and does light work, and every so often faces you and lifts the lantern
  p.pace=(st==='working'?1.25:.9)+p.i*.05;p.w={calm:0};begin(p,st==='waiting'?'call':'work');p.w.T+=Math.random()*2;
  act(p,{soft:1,tick(dt){const w=p.w;this.slow=st!=='working'&&w.mode!=='walk';w.calm+=dt;w.t+=dt*(.94+p.i*.025);if(w.mode==='walk'){stroll(p,dt);return false}turnTo(p,w.mode==='call'?.15:p.face,1-Math.exp(-dt*6));p.drops.visible=p.bits.visible=false;joint(p,w.f(p,w.t,w.T),soft(w.t/.45)*soft((w.T-w.t)/.45));p.drops.rotation.x=p.bits.rotation.x=-p.body.rotation.x;if(w.t>=w.T){p.drops.visible=p.bits.visible=false;onward(p)}return false}})};
 // Straighten up before doing something else, so a changed job never makes anyone jump
 const parts=p=>[p.body,...p.legs,...p.arms,p.held.water],joints=p=>parts(p).map(o=>[o.position.clone(),o.quaternion.clone()]),ease=(p,was,then)=>{pose(p);if(calm.matches||!p.g.visible)return then();const now=joints(p),l=parts(p);if(!was.some((w,i)=>w[1].angleTo(now[i][1])>.08||w[0].distanceTo(now[i][0])>.03))return then();
  act(p,{ms:260,step:u=>l.forEach((o,i)=>{o.position.lerpVectors(was[i][0],now[i][0],soft(u));o.quaternion.slerpQuaternions(was[i][1],now[i][1],soft(u))}),end:()=>{stand(p);pose(p);then()}})};
 // ---------- Who does what ----------
 const agents=()=>D.agents,mates=a=>agents().filter(x=>x.project===a.project).findIndex(x=>x.id===a.id);
 const standAt=p=>{const b=bedOf(p),i=Math.max(0,mates(p.job));if(!b){const n=Math.max(0,agents().filter(a=>!beds.some(q=>q.name===a.project)).findIndex(a=>a.id===p.job.id));return{pos:nearFree(porch.x+1.2+n*.9,porch.z+.45),face:.2}}
  const z=zone(p),c=[...z,...zone(p,true)],q=c.find(q=>!crowded(q.x,q.z,p))||c[0];return{pos:V(q.x,0,q.z),face:q.face}};
 const bedOf=p=>beds.find(q=>q.name===p.job?.project&&!q.leaving&&!q.young),rack=(k,p)=>{const x=hooks[k].position.x,z=back+1.15,o=[0,-.95,.95].find(d=>free(x+d,z)&&!crowded(x+d,z,p,.9))??0;return p.claim=V(x+o,0,z)};
 const pickTool=s=>/build|creat|writ|design|mak|plant/i.test(s)?'trowel':/fix|debug|edit|review|clean/i.test(s)?'shears':/research|read|search|test|look|check/i.test(s)?'lens':'water';
 const hang=()=>{for(const k in hooks)hooks[k].visible=!people.some(p=>p.tool===k)};
 // The house door opens for whoever comes or goes, then shuts itself
 const latch={},swing=(to,then)=>{const f=front.rotation.y;anims=anims.filter(a=>a.who!==latch);if(Math.abs(f-to)<.01)return then?.();run({who:latch,ms:380,shade:1,step:u=>front.rotation.y=f+(to-f)*u*(2-u),end:then})},doorway=()=>swing(-1.75,()=>run({who:latch,ms:1500,step(){},end:()=>swing(0)}));
 const gaitOf=p=>d=>{const s=Math.sin(d*5.2);p.legs[0].rotation.x=s*.6;p.legs[1].rotation.x=-s*.6;p.body.position.y=Math.abs(s)*.045;pose(p)},indoors=p=>Math.abs(p.g.position.x-at.house[0])<2.1&&Math.abs(p.g.position.z-at.house[1])<1.35;
 const goIn=(p,then)=>{doorway();follow(p,[p.g.position.clone(),porch.clone(),inside3.clone()],2,gaitOf(p),()=>{p.g.visible=false;p.out=false;p.cross=false;draw();then?.()})};
 const comeOut=(p,wait,then)=>{p.out=true;p.arrived=p.going=false;p.g.position.copy(inside3);p.g.rotation.y=0;act(p,{ms:wait||1,step(){},end:()=>{doorway();act(p,{ms:260,step(){},end:()=>{p.g.visible=true;follow(p,[inside3.clone(),porch.clone()],1.7,gaitOf(p),then)}})}})};
 const claim=p=>{const s=standAt(p);p.claim=s.pos;p.face=s.face;return s.pos};
 const arrive=p=>{p.cross=false;p.arrived=true;if(calm.matches)p.g.rotation.y=p.job?.state==='waiting'?.15:p.face;grip(p);pose(p);draw();if(p.job&&S.who===p.job.id)card();tend(p)};
 const bye=(p,then)=>{if(calm.matches)return then();const f=p.g.rotation.y,d=turnTo(p,.15,0),T=1.7;act(p,{ms:T*1000,step:u=>{p.g.rotation.y=f+d*soft(u/.25);joint(p,waits.wave(p,u*T),soft((u-.15)/.15)*soft((1-u)/.15))},end:()=>{stand(p);pose(p);then()}})};
 const resume=p=>{p.busy=false;if(!p.out)return p.job&&comeOut(p,0,()=>resume(p));if(!p.g.visible||indoors(p)){p.g.visible=true;doorway();return follow(p,[p.g.position.clone(),porch.clone()],2,gaitOf(p),()=>resume(p))}const k=p.job&&p.job.state!=='waiting'?p.want:null;grip(p);
  if(p.tool&&p.tool!==k)return walk(p,rack(p.tool,p),()=>{p.tool=null;hang();draw(true);resume(p)});
  if(k&&!p.tool)return walk(p,rack(k,p),()=>{p.g.rotation.y=Math.PI;p.tool=k;hang();draw(true);resume(p)});
  if(p.job)walk(p,claim(p),()=>arrive(p));else walk(p,porch,()=>bye(p,()=>p.job?resume(p):goIn(p,()=>{if(p.job)resume(p)})),1.8)};
 // Match the gardeners to the agents. One figure per agent, six at most.
 const crew=(first,all)=>{if(!first&&covered()){held={all:!!all||!!held?.all};return}const list=agents().slice(0,6),changed=new Set;
  for(const p of people)if(p.job){const a=list.find(x=>x.id===p.job.id);if(!a){p.job=null;p.want=null;p.claim=null;p.arrived=false;changed.add(p)}else{if(a.state!==p.job.state||a.project!==p.job.project||pickTool(a.skill)!==pickTool(p.job.skill)||all)changed.add(p);p.job=a;hatOn(p,a.lead);p.want=a.state==='waiting'?null:pickTool(a.skill)}}
  for(const a of list){if(people.some(p=>p.job?.id===a.id))continue;const p=people.find(p=>!p.job&&!p.out)||people.find(p=>!p.job);if(!p)continue;p.job=a;hatOn(p,a.lead);p.name=nameOf(a.id);p.arrived=false;p.want=a.state==='waiting'?null:pickTool(a.skill);p.g.scale.setScalar(SC*(a.helper?.84:1));changed.add(p);if(first){p.out=true;p.g.visible=true;p.tool=p.want;p.g.position.copy(claim(p));p.g.rotation.y=p.face}}
  hang();let w=0,home=0;for(const p of[...changed].sort((a,b)=>!!a.job-!!b.job)){if(p.busy){grip(p);continue}if(first){stand(p);arrive(p);continue}if(!p.out&&!p.job)continue;const waiting=p.out&&!p.g.visible,was=joints(p);halt(p);if(!p.out||waiting){if(p.job)comeOut(p,1600*(home+w++),()=>resume(p));else p.out=false}else ease(p,was,p.job||calm.matches?()=>resume(p):(n=>()=>act(p,{ms:400+1700*n,step(){},end:()=>resume(p)}))(home++))}draw(true)};

 // ---------- Harvest and planting, by someone with a basket. One job at a time ----------
 const picker=people.pop(),chores=[];let choring=false;picker.name='Posy';picker.doing='';scene.remove(picker.fly);
 let petalsIn=null;const fill=c=>{const h=picker.held.basket;if(petalsIn){h.remove(petalsIn);petalsIn=null}if(c){petalsIn=mesh([[-.08,.02],[.08,.02],[0,-.06],[0,.08]].map(([x,z])=>part('ball',c,[x,-.31,.1+z],[.085,.07,.075])),paper,false);h.add(petalsIn)}};
 const P=f=>new Promise(r=>f(r)),pickGo=to=>P(r=>walk(picker,to,r)),bedSide=b=>nearFree(b.tx-BW/2-.62,b.tz+.2);
 const chore=async()=>{if(choring)return;choring=true;while(chores.length){const j=chores.shift();try{await j()}catch(e){console.warn(e)}picker.doing='';if(!chores.length&&picker.out){picker.going=true;await pickGo(porch);await P(r=>goIn(picker,r))}}choring=false};
 const add=f=>{chores.push(f);chore()},fetchPicker=()=>picker.out?(picker.going=false,Promise.resolve()):P(r=>comeOut(picker,0,r));
 const bow=(ms=420)=>P(r=>act(picker,{ms,step:u=>{const s=Math.sin(u*Math.PI);picker.body.rotation.x=.55*s;picker.arms[0].rotation.x=-1.5*s},end:()=>{stand(picker);r()}}));
 const harvest=(b,done)=>add(async()=>{b.leaving=true;relabel();if(!calm.matches){await fetchPicker();await pickGo(bedSide(b));picker.doing='Harvesting';picker.g.rotation.y=Math.PI/2;const list=[...b.plants],n=Math.max(1,Math.ceil(list.length/6));for(let i=0;i<list.length;i+=n){const few=list.slice(i,i+n),z=few.map(g=>g.scale.x),from=few.map(g=>g.position.clone()),to=picker.g.position.clone().add(V(.4,1.1,.25)).sub(V(b.x,0,b.z));run({ms:520,shade:1,step:u=>few.forEach((g,j)=>{g.position.lerpVectors(from[j],to,u*u);g.position.y+=Math.sin(u*Math.PI)*.7;g.scale.setScalar(z[j]*(1-.75*u))}),end:()=>few.forEach(g=>g.visible=false)});await bow(560);fill(b.k[0])}
   await pickGo(stallFront);picker.g.rotation.y=Math.PI;await bow();picker.doing='';picker.going=true}fill(null);done();draw(true);
  // bare soil for a moment, then grass again
  await P(r=>run({ms:900,step(){},end:r}));await P(r=>run({ms:900,shade:1,step:u=>b.g.scale.y=Math.max(.001,1-u*u),end:r}));dropBed(b);relabel();crew(false,true);tidy()});
 const plant=(b,ready)=>{b.g.visible=false;b.young=true;add(async()=>{if(!calm.matches){await fetchPicker();await pickGo(bedSide(b));picker.doing='Planting';picker.g.rotation.y=Math.PI/2;b.plants.forEach(g=>g.visible=false);b.g.visible=true;run({ms:1100,shade:1,step:u=>b.g.scale.y=Math.max(.01,u*(2-u))});await bow(560);await bow(560);
    const n=Math.max(1,Math.ceil(b.plants.length/8)),real=b.plants;const seeds=real.map(g=>{const m=mesh(plants.seed(b.k));m.position.copy(g.position);m.scale.setScalar(.01);b.g.add(m);return m});for(let i=0;i<seeds.length;i+=n){const few=seeds.slice(i,i+n);run({ms:380,shade:1,step:u=>few.forEach(m=>m.scale.setScalar(b.s*Math.max(.05,u*(2.6-1.6*u))))});await bow(400)}
    seeds.forEach(m=>{b.g.remove(m);m.geometry.dispose()})}b.g.visible=true;b.g.scale.y=1;b.young=false;drawBed(b);b.plants.forEach((g,i)=>{if(look(b.p,i)!=='seed'){const z=g.scale.x;run({ms:900,shade:1,step:u=>g.scale.setScalar(z*Math.max(.05,u*(2-u)))})}});ready();draw(true)})};
 const pop=(g)=>run({ms:700,shade:1,step:u=>g.children.forEach((m,i)=>{if(i===g.children.length-1)m.position.y=(m.y0??=m.position.y)+Math.sin(u*Math.PI)*.35})});
 const tidy=()=>{const n=beds.length,r=Math.max(base,Math.ceil(n/cols));if(r<rows&&!chores.length){beds.sort((a,b)=>a.slot-b.slot).forEach((b,i)=>b.slot=i);relayout(n);crew(false,true);onTidy()}};let onTidy=()=>{};
 // ---------- Pick up and throw ----------
 const MID=.55,HEAD=1.05,tilt=(p,a,h=0,flat=0)=>{p.body.rotation.set(a,0,0);p.body.position.set(0,h/SC+MID*(1-Math.cos(a))-flat*Math.abs(Math.sin(a)),-MID*Math.sin(a));p.spot.scale.setScalar(1/(1+h*.25))};
 const keepIn=v=>{const x=Math.max(-W+.7,Math.min(W-.7,v.x)),z=Math.max(zT+.9,Math.min(zF-.75,v.z)),hit=x!==v.x||z!==v.z;v.x=x;v.z=z;return hit};
 const aim=V(0,0,0),plane=new T.Plane(V(0,1,0),0),flail=(p,t,k=1)=>{p.legs[0].rotation.x=Math.sin(t*15)*.85*k;p.legs[1].rotation.x=-Math.sin(t*15+.4)*.85*k;p.arms.forEach((a,i)=>a.rotation.set(0,0,(i?1:-1)*(1.9+Math.sin(t*17+i)*.45)*k))};
 const aimAt=e=>{hitRay(e);plane.constant=-(1.1+HEAD*SC);if(ray.ray.intersectPlane(plane,aim))keepIn(aim)};
 const grab=(p,e)=>{halt(p);if(!p.hat.visible&&!p.fly.visible&&!(goose.victim===p&&goose.loot==='hat'))p.hat.visible=true;p.busy=true;p.grabbed=true;p.cross=false;p.vel=V(0,0,0);p.h=p.h||0;p.g.rotation.y=0;let t=0;aimAt(e);
  act(p,{fast:1,tick:dt=>{t+=dt;const k=1-Math.exp(-dt*15),o=p.g.position.clone();p.g.position.x+=(aim.x-o.x)*k;p.g.position.z+=(aim.z-o.z)*k;p.h+=(1.1-p.h)*k;p.vel.lerp(p.g.position.clone().sub(o).divideScalar(dt),.4);
   const lim=v=>Math.max(-.8,Math.min(.8,v)),rz=lim(-p.vel.x*.075)+Math.sin(t*5)*.07,rx=lim(p.vel.z*.075);p.body.rotation.set(rx,0,rz);p.body.position.set(Math.sin(rz)*HEAD,p.h/SC+HEAD*(1-Math.cos(rx)*Math.cos(rz)),-Math.sin(rx)*HEAD);p.spot.scale.setScalar(.8);flail(p,t)}})};
 const release=p=>{if(!p.grabbed)return;p.grabbed=false;halt(p);const v=p.vel,sp=Math.min(11,Math.hypot(v.x,v.z)),hard=sp>1.6;v.setY(0).setLength(hard?sp:0);let vy=hard?2.6+sp*.32:0,a=0,t=0,hits=0,to=null;if(hard)p.g.rotation.y=Math.atan2(v.x,v.z);
  if(hard&&p.hat.visible)dropHat(p,v);
  act(p,{fast:1,tick:dt=>{t+=dt;vy-=17*dt;p.h+=vy*dt;const q=p.g.position;q.x+=v.x*dt;q.z+=v.z*dt;if(keepIn(q)&&!to)v.multiplyScalar(-.4);if(hard)a+=dt*(hits?4:7.5);flail(p,t);tilt(p,a,Math.max(0,p.h));
   if(p.h>0||vy>0)return false;p.h=0;hits++;
   if(to){q.copy(to)}else if(!free(q.x,q.z)){to=nearFree(q.x,q.z);const T0=.55;v.set((to.x-q.x)/T0,0,(to.z-q.z)/T0);vy=17*T0/2;return false}else if(hard&&hits<2){vy=2.6;v.multiplyScalar(.4);return false}
   return true},end:()=>{document.body.classList.remove('drag');hard?getUp(p,a):softLanding(p)}})};
 const softLanding=p=>{stand(p);act(p,{ms:260,step:u=>{const s=Math.sin(u*Math.PI)*.12;p.body.scale.set(1+s,1-s*1.6,1+s)},end:()=>{p.body.scale.setScalar(1);p.cross=true;back2work(p)}})};
 const getUp=(p,a)=>{a=Math.atan2(Math.sin(a),Math.cos(a));const lie=-1.4;stand(p);
  act(p,{ms:200,step:u=>{tilt(p,a+(lie-a)*u,0,.32);const s=Math.sin(u*Math.PI)*.14;p.body.scale.set(1+s,1+s,1-s)},end:()=>{p.body.scale.setScalar(1);
   act(p,{ms:750,step:u=>{tilt(p,lie,0,.32);p.legs.forEach((l,i)=>l.rotation.x=-.35-.12*Math.sin(u*9+i*2));p.arms.forEach((m,i)=>m.rotation.set(0,0,(i?1:-1)*1.3))},end:()=>
    act(p,{ms:480,step:u=>{const e=u*u*(3-2*u);tilt(p,lie*(1-e),0,.32);p.legs.forEach(l=>l.rotation.x=-1.5*Math.sin(e*Math.PI)*.9)},end:()=>{stand(p);grip(p);
     act(p,{ms:950,step:u=>{const w=Math.sin(u*34)*Math.sin(u*Math.PI);p.arms[0].rotation.set(-.5+w*.55,0,.25);p.arms[1].rotation.set(-.5-w*.55,0,-.25);p.body.rotation.y=w*.12},end:()=>{stand(p);p.cross=true;fetchHat(p)}})}})})}})};
 const dropHat=(p,v)=>{p.hat.visible=false;const f=p.fly,a=V(p.g.position.x,p.h+SC,p.g.position.z),b=nearFree(a.x+v.x*.28+.7,a.z+v.z*.28+.5);f.visible=true;act(f,{ms:950,step:u=>{f.position.lerpVectors(a,b,u);f.position.y=a.y*(1-u)+4*1.5*u*(1-u)+.07*u;f.rotation.set(Math.sin(u*Math.PI)*.9,u*9,0)}})};
 const wearHat=p=>{p.fly.visible=false;p.hat.visible=true;act(p,{ms:240,step:u=>p.hat.position.y=1+.12*Math.sin(u*Math.PI),end:()=>back2work(p)})};
 const fetchHat=p=>{if(!p.fly.visible)return back2work(p);walk(p,p.fly.position.clone().setY(0),()=>act(p,{ms:420,step:u=>{p.body.rotation.x=.8*Math.sin(u*Math.PI);p.arms[0].rotation.x=-1.4*Math.sin(u*Math.PI);if(u>.5)p.fly.visible=false},end:()=>{stand(p);wearHat(p)}}))};
 const back2work=p=>goose.victim===p?chase(p):resume(p);
 const hop=p=>{if(p.busy||calm.matches||anims.some(a=>a.who===p&&!a.soft))return;const t=p.tending;halt(p);pose(p);act(p,{ms:420,step:u=>p.body.position.y=.16*Math.sin(u*Math.PI),end:()=>{if(t)tend(p)}})};

 // ---------- The goose: sleeps on the pond, wanders now and then, sometimes takes a hat or a tool ----------
 const goose=(()=>{const g=new T.Group,body=new T.Group,neck=new T.Group,mouth=new T.Group,W1='#f7f3e8',OR='#dd9350';g.add(body);
  body.add(mesh([part('ball',W1,[0,.42,0],[.27,.24,.37]),part('ball',W1,[0,.53,-.36],[.12,.085,.17],[.5,0,0]),part('ball','#cfd0c4',[-.235,.46,-.05],[.06,.16,.27],[-.12,0,0]),part('ball','#cfd0c4',[.235,.46,-.05],[.06,.16,.27],[-.12,0,0])],paper,false));
  neck.position.set(0,.5,.24);neck.add(mesh([part('tube',W1,[0,.22,.03],[.082,.5,.082],[.1,0,0]),part('ball',W1,[0,.02,0],[.14,.14,.14]),part('ball',W1,[0,.5,.08],[.115,.105,.14]),part('ball',OR,[0,.47,.25],[.06,.036,.12]),part('ball','#33291f',[-.085,.53,.13],.022),part('ball','#33291f',[.085,.53,.13],.022),part(new T.TorusGeometry(.092,.032,8,18),'#5f8ba3',[0,.13,.02],1,[Math.PI/2+.1,0,0]),part('ball','#5f8ba3',[.04,.07,.13],[.05,.075,.025],[0,0,.3])],paper,false));body.add(neck);mouth.position.set(0,.45,.36);neck.add(mouth);
  const legs=[-1,1].map(s=>{const l=new T.Group;l.add(mesh([part('tube',OR,[0,-.1,0],[.026,.2,.026]),part('ball',OR,[0,-.2,.05],[.085,.025,.12])],paper,false));l.position.set(s*.12,.22,0);body.add(l);return l});
  const sp=blob(.34);g.add(sp);g.scale.setScalar(1.55);scene.add(g);return{g,body,neck,mouth,legs,spot:sp,arms:[],home:pond?V(pond.x,0,pond.z):nearFree(at.tree1[0]-1.4,at.tree1[1]+1),out:false,victim:null,loot:null}})();
 const rest=()=>{const o=goose;o.out=false;o.g.position.copy(o.home);o.g.rotation.y=.7;o.body.position.y=pond?-.17:0;o.spot.visible=!pond;o.legs.forEach(l=>{l.visible=!pond;l.rotation.x=0});o.body.rotation.set(0,0,0);o.neck.rotation.set(.12,0,0);draw()};
 // follow() ends by calling stand(), which expects a gardener's shape, so the goose has its own
 const waddle=(to,speed,then)=>{const o=goose,c=o.g.position.clone().setY(0),s=nearFree(c.x,c.z),e=nearFree(to.x,to.z),P=[c,...route(s,e)];if(e.distanceTo(to)>.05&&to===o.home)P.push(to.clone());o.legs.forEach(l=>l.visible=true);o.spot.visible=true;const L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+P[i].distanceTo(P[i-1]));const total=L.at(-1);if(total<.05)return then();const wet=q=>pond&&Math.hypot(q.x-pond.x,q.z-pond.z)<pond.r*.9;
  act(o,{ms:total/speed*1000,step:u=>{const d=u*total;let i=1;while(i<L.length-1&&L[i]<d)i++;const a=P[i-1],b=P[i];o.g.position.lerpVectors(a,b,Math.min(1,(d-L[i-1])/((L[i]-L[i-1])||1)));let t=Math.atan2(b.x-a.x,b.z-a.z)-o.g.rotation.y;t=Math.atan2(Math.sin(t),Math.cos(t));o.g.rotation.y+=t*.3;const w=wet(o.g.position),k=Math.sin(d*7);o.body.position.y=w?-.17:Math.abs(k)*.03;o.legs.forEach((l,j)=>{l.visible=!w;l.rotation.x=(j?-k:k)*.7});o.spot.visible=!w;o.body.rotation.z=k*.09;o.neck.rotation.x=speed>3?.55:.08+Math.sin(d*7+1)*.07},end:()=>{o.legs.forEach(l=>l.rotation.x=0);o.body.rotation.z=0;o.neck.rotation.x=.05;then()}})};
 let honkT=0;const honkEl=$('honk'),honk=then=>{honkEl.hidden=false;clearTimeout(honkT);honkT=setTimeout(()=>honkEl.hidden=true,1300);if(calm.matches){draw();return}act({},{ms:520,step:u=>{const s=Math.sin(u*Math.PI);goose.neck.rotation.x=.05-.35*s;goose.neck.scale.y=1+.16*s;goose.body.rotation.x=-.08*s},end:()=>{goose.neck.scale.y=1;then?.()}})};
 const any=()=>{for(let i=0;i<60;i++){const x=(Math.random()*2-1)*(W-1.4),z=mid+(Math.random()*2-1)*(half-1.4);if(free(x,z)&&Math.hypot(x-goose.g.position.x,z-goose.g.position.z)>3.5)return V(x,0,z)}return nearFree(0,mid)};
 const goHome=()=>waddle(goose.home,1.7,rest);
 const wander=(steal=Math.random()<.6)=>{if(goose.out||calm.matches)return;goose.out=true;waddle(any(),1.7,()=>act(goose,{ms:900,step:u=>goose.neck.rotation.y=Math.sin(u*6.283)*.6,end:()=>{const p=steal&&people.filter(q=>!q.busy&&q.job&&q.out&&q.g.visible&&!indoors(q)&&!anims.some(a=>a.who===q&&a.ms>4000)).sort(()=>Math.random()-.5)[0];p?sneak(p):waddle(any(),1.7,()=>honk(goHome))}}))};
 const sneak=p=>{const c=p.tending&&p.claim||p.g.position,t=V(c.x,0,c.z+.95);goose.target=p;let wait=12;waddle(t,2.3,function there(){if(p.tending&&p.w?.mode==='walk'&&wait--)return act(goose,{ms:400,step(){},end:there});goose.target=null;if(p.busy||p.g.position.distanceTo(goose.g.position)>2)return honk(goHome);const tool=p.tool&&p.job?.state==='working'&&Math.random()<.5;goose.victim=p;document.body.classList.add('chase');goose.loot=tool?'tool':'hat';p.busy=true;halt(p);
   const m=mesh(tool?tools[p.tool]:hatParts(p.band,p.lead?LEAD:undefined),paper,false);m.scale.setScalar(tool?.9:1.05);if(!tool)p.hat.visible=false;grip(p);pose(p);goose.mouth.add(m);
   hopMad(p);waddle(any(),3.3,()=>waddle(any(),3.3,()=>{goose.waiting=true}));act({},{ms:650,step(){},end:()=>{if(!p.grabbed&&goose.victim===p&&!anims.some(a=>a.who===p&&(a.tick||a.ms!==420)))chase(p)}})})};
 const hopMad=p=>act(p,{ms:420,step:u=>{p.body.position.y=.16*Math.sin(u*Math.PI);p.arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*2.2*Math.sin(u*Math.PI))},end:()=>stand(p)});
 // Run to where the goose is; if it has moved on, run again
 const chase=p=>{p.busy=true;p.cross=true;const q=goose.g.position,to=nearFree(q.x+.7,q.z+.5);walk(p,to,()=>{if(goose.victim!==p)return resume(p);const d=Math.hypot(p.g.position.x-goose.g.position.x,p.g.position.z-goose.g.position.z);if(goose.waiting&&d<2.4){goose.waiting=false;goose.victim=null;document.body.classList.remove('chase');goose.mouth.clear();const hat=goose.loot==='hat';goose.loot=null;grip(p);honk(goHome);hat?wearHat(p):resume(p)}else act(p,{ms:260,step(){},end:()=>chase(p)})},3.5)};
 const later=()=>setTimeout(()=>{if(!document.hidden)wander();later()},(10+Math.random()*10)*60000);later();rest();
 const poke=()=>{if(goose.out||calm.matches)return honk();honk(()=>wander())};
 // A short breeze every minute, then stillness
 setInterval(()=>{if(covered()||calm.matches||anims.some(a=>!a.soft))return;const all=beds.flatMap(b=>b.plants);run({ms:3600,step:u=>all.forEach((g,i)=>g.rotation.z=u===1?0:Math.sin(u*9.4-g.position.x*.5)*.075*Math.sin(u*Math.PI))})},60000);
 setInterval(()=>{if(!document.hidden){light();draw(true)}},600000);

 const plantAt=(b,e)=>{const px=v=>{v.project(cam);return[(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]};let best=null;for(let i=0;i<b.plants.length;i++){const g=b.plants[i],p=spot(b,i),[x,y]=px(p.clone()),[u,w]=px(p.clone().add(V(0,g.userData.top*g.userData.z,0))),n=(u-x)**2+(w-y)**2,t=n?Math.min(1,Math.max(0,((e.clientX-x)*(u-x)+(e.clientY-y)*(w-y))/n)):0,d=Math.min(Math.hypot(e.clientX-x-t*(u-x),e.clientY-y-t*(w-y)),Math.hypot(e.clientX-u,e.clientY-w)*.75-8),[s]=px(p.clone().add(V(b.sx,0,0)));if(d<Math.abs(s-x)*.6&&(!best||d<best.d))best={d,plant:i}}return best};
 // Pointing. area = width, depth and height you can point at
 const area={house:[4,2.2,3.4],stall:[2.4,1,2],shed:[3.7,1.2,2.2],pots:[2.2,1,.7],mail:[1,1.1,1.9],box:[3.7,1,1.2],gate:[2,.6,1.7],swap:[2,.5,2],board:[1.7,.9,1.9]};
 const hit=e=>{hitRay(e);const r=ray.ray,bx=(x,z,w,d,h)=>r.intersectBox(new T.Box3(V(x-w/2,0,z-d/2),V(x+w/2,h,z+d/2)),V(0,0,0));
  {let best=null;const add=(q,o)=>{if(q){const d=q.distanceTo(cam.position);if(!best||d<best.d)best={d,...o}}};for(const p of[...people,picker])if(p.g.visible&&!(p.out&&indoors(p)&&!p.busy&&p.h>0))add(bx(p.g.position.x,p.g.position.z,.85,.7,1.9),{person:p});add(bx(goose.g.position.x,goose.g.position.z,1,1,1.7),{goose:1});if(best&&S.view==='bed'){const b=beds.find(b=>b.name===S.bed),q=b&&plantAt(b,e),o=best.person||goose;if(q&&q.d<innerWidth*(innerWidth<innerHeight?.018:.009)&&spot(b,q.plant).z>o.g.position.z)return q}if(best)return best}
  if(S.view==='bed'){const b=beds.find(b=>b.name===S.bed);return b?plantAt(b,e):null}
  let best=null;const add=(q,o)=>{if(q){const d=q.distanceTo(cam.position);if(!best||d<best.d)best={d,...o}}};for(const b of beds)if(!b.leaving&&!b.young)add(bx(b.x,b.z,BW+.2,b.d+.2,.8),{bed:b.name});for(const k in area)if(k==='house'||nowNamed()[k])add(bx(...at[k],...area[k]),{thing:k});return best};
 // A short press is a click. Moving more than a few pixels while pressing a gardener picks them up.
 const C=$('c');let press=null,moved=false,from=[0,0];const drop=()=>{if(press?.on)release(press.p);press=null};
 C.onpointerdown=e=>{moved=false;from=[e.clientX,e.clientY];const h=e.button===0&&hit(e);press=h&&h.person&&h.person!==picker&&!calm.matches?{p:h.person,x:e.clientX,y:e.clientY}:null;if(press)C.setPointerCapture(e.pointerId)};
 C.onpointermove=e=>{if(press){if(!press.on&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>7){press.on=moved=true;document.body.classList.add('drag');grab(press.p,e)}if(press.on)aimAt(e);return}const h=hit(e);C.style.cursor=h?h.person&&h.person!==picker?'grab':'pointer':'';UI.hover(h)};
 C.onpointerup=drop;C.onpointercancel=drop;C.onlostpointercapture=drop;C.onpointerleave=()=>{if(!press)UI.hover(null)};
 C.onclick=e=>{if(moved||Math.hypot(e.clientX-from[0],e.clientY-from[1])>7){moved=false;return}const h=hit(e);if(h?.goose)return poke();if(h?.person){const p=h.person;return p.job&&S.view==='over'?who(p.job.id):hop(p)}UI.click(h)};
 const size=()=>{R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();setCam(shot());draw()};
 let fitsAs=cols+(asp<.8),t0=0;addEventListener('resize',()=>{const a=innerWidth/innerHeight;if((a<.8?2:a<1.35?3:4)+(a<.8)!==fitsAs||Math.abs(a/asp-1)>.12){clearTimeout(t0);t0=setTimeout(()=>location.reload(),400)}size()});
 light();rows=base;resolid();size();drawSwap();draw(true);
 calm.addEventListener('change',()=>{for(const p of people)if(p.tending){halt(p);arrive(p)}});
 Object.assign(window.play??={},{names:()=>names,people,picker,goose,wander,poke,free,at,porch,anims:()=>anims.length,chores:()=>choring||chores.length>0,beds:()=>beds.map(b=>[b.name,b.slot,!!b.leaving,!!b.young]),px:q=>{const v=q.clone().project(cam);return[(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]}});
 play.faint=()=>faint.length;play.covering=n=>covering(beds.find(b=>b.name===n)).length;onTidy=()=>{for(const s of seen.beds){const b=beds.find(b=>b.name===s.name&&!b.leaving);if(b)s.slot=b.slot}save()};
 return{honk:poke,go:()=>{nameSigns();go()},nameSigns,ring:()=>{ringTo();draw()},nudge:draw,beds:()=>beds,uncover,busy:()=>anims.some(a=>!a.soft)||choring||!!held,crew,stall:l=>{drawStall(l);draw(true)},pots:n=>{drawPots(n);draw(true)},box:()=>{drawBox();draw(true)},flag:v=>{flag.visible=v;draw(true)},gate:()=>{gate();light();draw(true)},freeSlot,tag:p=>{if(tagged!==p){tagged=p;draw()}},says:id=>{const p=people.find(p=>p.job?.id===id);return p&&saying(p)},outNames:()=>people.filter(p=>p.out&&!p.job).map(p=>p.name),cols:()=>beds.find(b=>b.name===S.bed)?.c||1,
  where:n=>{const b=beds.find(b=>b.name===n&&!b.leaving);return b&&V(b.x,.35,b.z+b.d/2+.24)},thingAt:k=>k==='swap'?V(at.swap[0]+.13,SWAPY,at.swap[1]):V(at[k][0],{shed:2.55,gate:2.05,stall:2.45}[k]??0,at[k][1]+({box:.72,mail:.8,pots:.75,board:.6}[k]||0)),
  load:list=>{relayout(list.reduce((m,s)=>Math.max(m,s.slot+1),0));for(const s of list)addBed(s.p,s.slot,s.k);drawBox();door.rotation.y=D.workDone?0:-1.15;light();crew(true);relabel();draw(true);if(S.view==='over')setCam(shot())},
  update:()=>{for(const b of beds){const p=D.projects.find(p=>p.name===b.name);if(!p||b.leaving)continue;const was=b.p,L=q=>q.tasks.map((t,i)=>look(q,i)).join(),sig=L(p);if(sig===b.sig&&same(was.tasks,p.tasks))continue;const flips=was.tasks.length===p.tasks.length?p.tasks.flatMap((t,i)=>t.done&&!was.tasks[i].done?[i]:[]):[];b.p=p;b.sig=sig;if(b.young)continue;drawBed(b);flips.slice(0,4).forEach(i=>bloom(b,i))}ringTo();draw(true)},
  harvest:(n,done)=>{const b=beds.find(b=>b.name===n&&!b.leaving);b?harvest(b,done):done()},
  park:n=>{const b=beds.find(b=>b.name===n&&!b.leaving);if(!b)return;b.leaving=true;run({ms:900,shade:1,step:u=>b.g.scale.y=Math.max(.001,1-u*u),end:()=>{dropBed(b);relabel();crew(false,true);tidy()}})},
  plant:(p,slot,k)=>{relayout(slot+1);crew(false,true);plant(addBed(p,slot,k),()=>{relabel();crew(false,true)})}};
}

/* ---------- Words and buttons. Everything from the data goes in as plain text ---------- */
const theBed=()=>G?G.beds().find(b=>b.name===S.bed)?.p:D.projects.find(p=>p.name===S.bed);
const B={v:0,cards:[],title:'',point:0};
// One gardener's status in plain words
const status=a=>a.state==='waiting'?'Waiting for you: '+(a.needs||a.task):(a.state==='resting'?'Waiting for helpers: ':'Working: ')+a.task;
const nowNamed=()=>({shed:'Shed',board:'Board',pots:D.parked.length?'Parked':'',stall:seen?.stall.length?'Finished':''});
const isHot=el=>!!S.hot&&(!!S.hot.bed&&S.hot.bed===el.bed||!!S.hot.thing&&S.hot.thing===el.thing),hot=()=>{for(const el of $('labels').children)el.classList.toggle('hot',isHot(el));G?.nameSigns()};
const UI={
 hover(h){G?.tag(h?.person||null);if(S.view==='bed'){if(h&&h.plant!==undefined&&h.plant!==S.sel){S.sel=h.plant;card();G.ring()}return}S.hot=h&&(h.bed||h.thing)?h:null;hot()},
 click(h){if(!h)return S.view==='thing'?home():S.who&&who(null);if(h.plant!==undefined){S.sel=h.plant;card();G.ring()}else if(h.bed)openBed(h.bed);else openThing(h.thing)}};
const say=()=>{if(S.view!=='over')return;const you=D.agents.find(a=>a.state==='waiting'),n=D.agents.length;$('today').textContent=!started?'':you?you.project+' needs you':n?n+' at work':D.projects.length||D.parked.length?'All quiet':'Give Claude a task to plant a bed';$('today').onclick=()=>you&&D.projects.some(p=>p.name===you.project)&&openBed(you.project)};
let labelSig='';const labels=()=>{if(!G&&S.view!=='over')return;const list=G?G.beds().filter(b=>!b.leaving&&!b.young).map(b=>b.p):D.projects,t=nowNamed(),rows=list.map(p=>[p.name,D.agents.some(a=>a.project===p.name&&a.state==='waiting')]),sig=JSON.stringify([rows,t]);if(sig===labelSig&&$('labels').children.length)return;labelSig=sig;
 const L=$('labels'),had=L.contains(document.activeElement)&&document.activeElement.textContent;L.textContent='';
 const make=(text,cls,f)=>{const b=document.createElement('button');b.className=cls;b.append(text);b.onclick=f;b.onpointerenter=()=>UI.hover({bed:b.bed,thing:b.thing});b.onpointerleave=()=>UI.hover(null);L.append(b);if(had===text)b.focus({preventScroll:true});return b};
 for(const[name,you]of rows){const b=make(name,'lab sign'+(you?' you':''),()=>openBed(name));b.bed=name;b.at=()=>G?.where(name);if(you){const i=document.createElement('i');i.textContent='!';i.ariaHidden=true;b.prepend(i);b.setAttribute('aria-label',name+', needs you')}}
 for(const k in t)if(t[k]){const b=make(t[k],'lab '+(k==='swap'?'sign':'thing'),()=>openThing(k));b.thing=k;b.at=()=>G?.thingAt(k)}hot();G?.nudge()};
const relabel=()=>labels(); // the 3D side has its own labels(), which only moves them
const card=()=>{const c=$('card');let h='',p=[],btn=null;const a=S.who&&D.agents.find(x=>x.id===S.who);
 if(S.view==='over'){if(!a){S.who=null;c.hidden=true;return}h=nameOf(a.id)+(a.lead?' · lead':'');p=[a.project,G?.says(a.id)||status(a),a.steps?`Step ${a.step} of ${a.steps}`:a.helper?'Helper':'']}
 else if(S.view==='bed'){const q=theBed();if(!q)return home();S.sel=Math.min(S.sel,q.tasks.length-1);const t=q.tasks[S.sel],l=look(q,S.sel),w=nowOf(q);h=t.text;p=[l==='you'?'Needs you: '+(w.needs||w.task):l==='grow'&&w?`Claude is here${w.steps?`, step ${w.step} of ${w.steps}`:''}`:words[l]]}
 else if(S.thing==='shed'){h='Tools';p=['Watering can: everyday work','Trowel: building','Shears: fixing','Magnifier: research']}
 else if(S.thing==='pots'){h='Parked';p=D.parked.slice(0,6)}
 else if(S.thing==='stall'){h='Finished';p=seen.stall.slice(-6).map(x=>x.name)}
 else if(S.thing==='house'){const n=D.agents.length;h=n?`${n} out working`:'Everyone is home'}
 else h=D.workDone?'Work is done':'Still at work';
 c.hidden=false;c.textContent='';const d=document.createElement('div'),e=document.createElement('h2');e.textContent=h;d.append(e);for(const x of p)if(x){const y=document.createElement('p');y.textContent=x;d.append(y)}c.append(d);if(btn){const b=document.createElement('button');b.className='main';b.textContent=btn[0];b.onclick=btn[1];c.append(b)}};
const show=()=>{S.who=null;document.body.classList.toggle('away',S.view!=='over');$('back').hidden=S.view==='over';$('legend').hidden=true;$('help').setAttribute('aria-expanded',false);if(S.view!=='over'){$('today').textContent=S.view==='bed'?S.bed:'';$('today').onclick=null}else say();if(!G)plain();card();G?.go()};
const who=id=>{S.who=S.who===id?null:id;card()};
const openBed=n=>{S.view='bed';S.bed=n;const p=theBed();if(!p){S.view='over';return}S.sel=Math.max(0,nextOf(p));show();document.activeElement?.blur()};
const openThing=k=>{if(k==='swap')return swap();if(k==='board')return openBoard();S.view='thing';S.thing=k;show()};
const home=()=>{const b=S.bed,was=S.view;S.view='over';show();if(was==='bed')[...$('labels').children].find(x=>x.bed===b)?.focus({preventScroll:true,focusVisible:false})};
$('back').onclick=home;
$('help').onclick=()=>{const o=$('legend').hidden;$('legend').hidden=!o;$('help').setAttribute('aria-expanded',o)};
{const leaf=(x,y,r)=>`<ellipse cx="${x}" cy="${y}" rx="8" ry="4" transform="rotate(${r} ${x} ${y})" fill="#79b06a"/>`,stem='<path d="M25 44V22" stroke="#5b8f4f" stroke-width="3"/>'+leaf(17,34,25)+leaf(33,30,-25);
$('legend').innerHTML=[['<ellipse cx="25" cy="40" rx="14" ry="6" fill="#8a6244"/><ellipse cx="25" cy="33" rx="4" ry="6" fill="#e9dcb8"/>','Not started'],[stem+'<ellipse cx="25" cy="17" rx="4" ry="8" fill="#a9cf82"/>','Growing now'],[stem+[0,60,120,180,240,300].map(a=>`<ellipse cx="25" cy="7" rx="4.500" ry="7" transform="rotate(${a} 25 15)" fill="#e8806a"/>`).join('')+'<circle cx="25" cy="15" r="4" fill="#fbeeda"/>','Done'],[stem+'<ellipse cx="25" cy="14" rx="8" ry="12" fill="#f8c640"/>','Needs you'],['<path d="M17 46V30a8 8 0 0 1 16 0V46Z" fill="#4f86a0"/><circle cx="25" cy="19" r="7" fill="#d9a27c"/><ellipse cx="25" cy="14" rx="15" ry="4" fill="#e9dcb8"/><path d="M17 13q8-12 16 0Z" fill="#e9dcb8"/>','Claude is here']].map(([s,w])=>`<div><svg viewBox="0 0 50 50" aria-hidden="true">${s}</svg>${w}</div>`).join('')}
// Arrow keys: in the garden they move between beds, in a bed between plants
onkeydown=e=>{if((e.key==='h'||e.key==='H')&&!e.ctrlKey&&!e.metaKey&&!e.altKey)return G?.honk();if(e.key==='Escape')return S.view==='over'?($('legend').hidden=true):S.who&&S.view==='over'?who(null):home();const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return;e.preventDefault();
 if(S.view==='bed'){const n=theBed()?.tasks.length||0,c=G?G.cols():1,i=S.sel+d[0]+d[1]*c;if(i>=0&&i<n){S.sel=i;card();G?.ring()}return}
 if(S.view==='thing')return;const L=[...$('labels').children],a=document.activeElement;if(!L.includes(a))return(L.find(x=>x.classList.contains('you'))||L[0]).focus();if(!G)return L[(L.indexOf(a)+d[0]+d[1]*2+L.length)%L.length].focus();
 let best=null;for(const x of L){if(x===a)continue;const dx=x.sx-a.sx,dy=x.sy-a.sy,f=dx*d[0]+dy*d[1],o=Math.abs(dx*d[1])+Math.abs(dy*d[0]);if(f>20&&(!best||f+o*2<best.s))best={s:f+o*2,x}}best?.x.focus()};
// Plain version, when 3D can't start
const plain=()=>{document.body.classList.add('flat');labelSig='';if(S.view==='over')return labels();const L=$('labels');L.textContent='';if(S.view==='bed')theBed()?.tasks.forEach((t,i)=>{const b=document.createElement('button');b.className='lab'+(look(theBed(),i)==='you'?' you':'');b.textContent=(t.done?'✓ ':'')+t.text;b.onclick=()=>{S.sel=i;card()};L.append(b)})};
/* ---------- Data: read every five seconds, change only what changed ---------- */
const KEY=TEST?'garden3-test':'garden3';let seen=null;if(!WORK)try{seen=JSON.parse(localStorage.getItem(KEY))}catch{}if(!Array.isArray(seen?.beds))seen=null;
// Every job gets a name, kept for as long as it's out and after a reload. Never two alike at once
const NAMES='Basil Fern Clover Olive Sage Hazel Rosie Poppy Ivy Daisy Rowan Maple Willow Juniper Berry Lily'.split(' ');let names={};try{for(const[k,v]of Object.entries(JSON.parse(localStorage.getItem(KEY+'-names'))||{}))if(NAMES.includes(v))names[k]=v}catch{}
const nameOf=id=>names[id]||'Gardener',naming=()=>{const used=new Set(G?.outNames()||[]),was=JSON.stringify(names),fresh=[];for(const{id}of D.agents)names[id]&&!used.has(names[id])?used.add(names[id]):fresh.push(id);for(const id of fresh){let i=[...id].reduce((h,c)=>(h*31+c.charCodeAt(0))%9973,7);while(used.has(NAMES[i%NAMES.length]))i++;const n=NAMES[i%NAMES.length];delete names[id];names[id]=n;used.add(n)}
 const live=new Set(D.agents.map(a=>a.id)),old=Object.keys(names).filter(k=>!live.has(k));for(const k of old.slice(0,Math.max(0,old.length-20)))delete names[k];if(JSON.stringify(names)!==was)try{localStorage.setItem(KEY+'-names',JSON.stringify(names))}catch{}};
const save=()=>{for(const s of seen.beds){const p=D.projects.find(p=>p.name===s.name);if(p)s.t=p.tasks.map(t=>+t.done).join('')}if(!WORK)try{localStorage.setItem(KEY,JSON.stringify(seen))}catch{}};
const norm=d=>{const live=d.projects.filter(p=>!p.parked),over=p=>/^(finished|done)\b/i.test(p.status||''),lang=null;
 return{lang,projects:live.filter(p=>p!==lang&&!over(p)).map(p=>({name:p.name,tasks:p.tasks?.length?p.tasks:[{text:cap(p.next)||'Next step',done:false}]})),parked:d.projects.filter(p=>p.parked).map(p=>p.name),finished:live.filter(p=>p!==lang&&over(p)).map(p=>p.name),
  agents:(d.now||[]).flatMap(n=>[{...n,helpers:undefined,lead:!!(n.lead||n.helpers?.length)},...(n.helpers||[]).map((h,i)=>({id:n.id+'/'+i,project:n.project,task:h.task,skill:h.skill,state:'working',helper:true}))]).slice(0,6),practice:d.practice||[],needs:(d.email?.needs||[]).map(x=>x.title),mail:d.email||null,open:d.open||[],workDone:!!d.workDone}};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),nextKind=()=>{for(let k=0;;k++)if(!seen.beds.some(b=>b.k===k))return k};
// What is new, finished or parked since last time
const plan=()=>{const act=D.projects.map(p=>p.name),beds=seen.beds.map(b=>b.name);return{add:act.filter(n=>!beds.includes(n)),gone:beds.filter(n=>!act.includes(n)),pots:D.parked,late:[...new Set([...seen.pots.filter(n=>!D.parked.includes(n)&&!act.includes(n)),...D.finished])].filter(n=>!beds.includes(n)&&!seen.stall.some(s=>s.name===n))}};
const idle=p=>!p.add.length&&!p.gone.length&&!p.late.length&&same(p.pots,seen.pots);
const waitingFor=new Set,stallNow=()=>G?.stall(seen.stall.filter(s=>!waitingFor.has(s.name)));
const commit=p=>{for(const n of p.gone){const s=seen.beds.find(b=>b.name===n);seen.beds=seen.beds.filter(b=>b!==s);if(p.pots.includes(n)){G?.park(n)}else{seen.stall=seen.stall.filter(x=>x.name!==n);seen.stall.push({name:n,k:s.k});waitingFor.add(n);const done=()=>{waitingFor.delete(n);stallNow();labels()};G?G.harvest(n,done):done()}}
 for(const n of p.late)seen.stall.push({name:n,k:nextKind()});if(p.late.length)stallNow();
 for(const n of p.add){seen.stall=seen.stall.filter(x=>x.name!==n);const s={name:n,k:nextKind(),slot:G?G.freeSlot():seen.beds.length};seen.beds.push(s);G?.plant(D.projects.find(q=>q.name===n),s.slot,s.k)}
 if(p.add.length)stallNow();if(!same(p.pots,seen.pots)){seen.pots=p.pots;G?.pots(p.pots.length)}save();labels()};
let raw='',hold='',holdRead=0,ver=0,started=false;
const newer=v=>{if(v&&ver&&v!==ver&&S.view==='over'&&!G?.busy()){location.reload();return true}ver=v||0};
const take=({read,...d})=>{if(newer(d.version))return;const j=JSON.stringify(d),old=D;
 if(j!==raw){raw=j;D=norm(d);naming();if(!started){started=true;
   if(!seen){seen={beds:D.projects.map((p,i)=>({name:p.name,slot:i,k:i})),pots:D.parked,stall:D.finished.map((n,i)=>({name:n,k:i}))};save()}
   G?.load(seen.beds.map(s=>({...s,p:D.projects.find(p=>p.name===s.name)||{name:s.name,tasks:[...(s.t||'0')].map(c=>({text:'',done:c==='1'}))}})));G?.pots(seen.pots.length);stallNow()}
  else{G?.update(old);if(!same(old.agents,D.agents))G?.crew();if(!same(old.practice,D.practice))G?.box();if(old.workDone!==D.workDone)G?.gate();save()}
  G?.flag(D.needs.length>0);labels();say();G?card():plain()}
 const p=plan();if(idle(p)){hold='';return}const h=JSON.stringify(p);if(h!==hold){hold=h;holdRead=read;return}if(WORK&&!TEST&&read===holdRead)return;hold='';commit(p);if(!G)plain()};
let fails=0,timer=0;const get=async(path,o)=>{const r=await fetch(path,{cache:'no-store',signal:AbortSignal.timeout(4000),...o});if(!r.ok)throw 0;return r.json()},note=t=>{if($('note').textContent!==t)$('note').textContent=t;$('note').hidden=!t};
const good=d=>Array.isArray(d?.projects),tryTake=d=>{try{take(d)}catch(e){console.error(e)}};
const pollHome=async()=>{let d=null;try{d=TEST?await play.source():await get('/data');if(!good(d))throw 0}catch{d=null}if(d){fails=0;note('');tryTake(d)}else if(++fails>1)note('Not updating');return TEST?1200:5000};
const poll=async()=>{clearTimeout(timer);let wait=5000;if(!document.hidden&&!swap.on)wait=await pollHome();if(!document.hidden)lift();clearTimeout(timer);timer=setTimeout(poll,wait)};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&window.ready){poll();G?.uncover()}});
// Test-only data, used only with ?test=1 and always marked on screen
if(TEST){const t=(...a)=>a.map(s=>({text:s.replace('+',''),done:s[0]==='+'})),mk=(name,tasks,status='running')=>({name,status,next:'Next step',tasks}),X={fail:'',extra:['Apples','Pears','Plums','Figs','Limes','Berries','Quinces'],n:0,projects:[mk('Carrots',t('+Dig','+Sow','Water','Weed','Pick')),mk('Beans',t('+Poles','+Sow','+Tie up')),mk('Peas',t('Sow','Net')),mk('Kale',t(...'+a +b +c +d +e +f +g h i j k l'.split(' ')))],now:[]};
 try{Object.assign(X,JSON.parse(sessionStorage.getItem('garden3-made-up')),{fail:''})}catch{} (window.play??={}).test=X;play.source=async()=>{sessionStorage.setItem('garden3-made-up',JSON.stringify(X));if(X.fail==='down')throw 0;if(X.fail==='empty')return{projects:[]};return JSON.parse(JSON.stringify({projects:X.projects,now:X.now,practice:['T','F','S','S','M','T','W'].map((day,i)=>({day,done:i%2===0})),open:[],email:X.email||null,workDone:false}))};
 const live=()=>X.projects.filter(p=>!p.parked),acts={'New project':()=>X.projects.push(mk(X.extra[X.n++%7]+(X.n>7?X.n:''),t('Dig','Sow','Water','Pick'))),Finish:()=>{const p=live().find(p=>p.tasks.every(t=>t.done))||live()[0];X.projects=X.projects.filter(q=>q!==p)},Park:()=>{const p=live().at(-1),i=X.projects.indexOf(p);X.projects[i]={name:p.name,parked:true}},Tick:()=>{const p=live().find(p=>p.tasks.some(t=>!t.done));if(p)p.tasks.find(t=>!t.done).done=true},
  'Agent in':()=>{const p=live()[X.now.length%live().length];X.now.push({id:'a'+Date.now(),project:p.name,task:'Test job',step:1,steps:3,state:'working',skill:['','building','fixing','research'][X.now.length%4],helpers:X.now.length===1?[{task:'Helping',skill:'research'}]:[]})},'Needs you':()=>{if(X.now[0])X.now[0].state=X.now[0].state==='waiting'?'working':'waiting'},'Agent out':()=>X.now.shift()};play.acts=acts;
 $('test').hidden=false;for(const k in acts){const b=document.createElement('button');b.textContent=k;b.onclick=acts[k];$('test').append(b)}}
const tick=()=>{const d=new Date();if(Q.has('t'))d.setHours(+Q.get('t'),41);$('clock').textContent=d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}).replace(/ [AP]M/,'')};tick();setInterval(tick,5000);
try{if(Q.has('flat'))throw 0;G=await start3D()}catch(e){if(e)console.warn('3D is off:',e);G=null;plain()}
/* ---------- The board: Claude posts cards, they show up at once ---------- */
const mk=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e},sv=(tag,o,text)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const k in o)e.setAttribute(k,o[k]);if(text!==undefined)e.textContent=text;return e};
const nice=(v,u,short)=>{if(typeof v==='string')return v;const a=Math.abs(v),s=short&&a>=1e4?new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1}).format(a):a.toLocaleString('en-US',{maximumFractionDigits:2,minimumFractionDigits:u==='$'&&!short&&a%1?2:0});return(v<0?'−':'')+(u==='$'?'$'+s:s+(u?(u==='%'?'%':' '+u):''))};
const isDay=s=>/^\d{4}-\d\d-\d\d$/.test(s),day=s=>isDay(s)?new Date(s+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric'}):s;
const tableOf=(cols,rows)=>{const t=mk('table'),h=t.createTHead().insertRow(),num=cols.map((_,i)=>rows.every(r=>/^[−\-$]*[\d.,]+\s?[%\w]{0,6}$/.test(r[i]??'')));cols.forEach((c,i)=>h.append(mk('th',num[i]?'n':'',c)));const b=t.createTBody();for(const r of rows){const tr=b.insertRow();cols.forEach((_,i)=>tr.append(mk('td',num[i]?'n':'',r[i]??'')))}return t};
const HUES=['#0f8f63','#3a62c9','#d97a1e'];
const plotOf=c=>{const box=mk('div','plot'),xs=c.series[0].points.map(p=>p[0]),all=c.series.flatMap(q=>q.points.map(p=>p[1])),tip=mk('div','tip');tip.hidden=true;
 const draw=()=>{const w=box.clientWidth,h=box.clientHeight;if(!w)return;box.textContent='';const f=parseFloat(getComputedStyle(document.documentElement).fontSize),svg=sv('svg',{role:'img','aria-label':c.title+'. Latest: '+c.series.map(q=>(q.name?q.name+' ':'')+nice(q.points.at(-1)[1],c.unit)).join(', ')});box.append(svg,tip);
  // Clean steps that cover the data. Zero is included unless the data sits far from it
  let lo=Math.min(...all),hi=Math.max(...all);if(lo>0&&lo<hi*.6)lo=0;if(hi<0&&hi>lo*.6)hi=0;if(lo===hi){lo=Math.min(0,lo);hi=hi>0?hi:1}const raw=(hi-lo)/3,m=10**Math.floor(Math.log10(raw)),st=[1,2,2.5,5,10].map(k=>k*m).find(k=>k>=raw);lo=Math.floor(lo/st+1e-9)*st;hi=Math.ceil(hi/st-1e-9)*st;
  const ends=c.series.map(q=>(q.name?q.name+' ':'')+nice(q.points.at(-1)[1],c.unit,true)),ticks=[];for(let v=lo;v<=hi+st/2;v+=st)ticks.push(+v.toFixed(10));
  const L=Math.max(...ticks.map(t=>nice(t,c.unit,true).length))*f*1.25+f*1.4,Rr=Math.max(...ends.map(e=>e.length))*f*1.32+f*1.6,Tp=f*1.4,Bt=f*3.6,t=xs.every(isDay)?xs.map(x=>+new Date(x)):xs.map((_,i)=>i),t0=t[0],t1=t.at(-1);
  const X=i=>L+(t1===t0?.5:(t[i]-t0)/(t1-t0))*(w-L-Rr),Y=v=>Tp+(1-(v-lo)/(hi-lo))*(h-Tp-Bt);
  for(const v of ticks)svg.append(sv('line',{x1:L,x2:w-Rr,y1:Y(v),y2:Y(v),stroke:v===0?'#b9b7a6':'#e4e0d0'}),sv('text',{x:L-f,y:Y(v)+f*.7,'text-anchor':'end'},nice(v,c.unit,true)));
  svg.append(sv('text',{x:X(0),y:h-f*.6},day(xs[0])));if(xs.length>1)svg.append(sv('text',{x:X(xs.length-1),y:h-f*.6,'text-anchor':'end'},day(xs.at(-1))));
  const ys=c.series.map((q,i)=>({i,y:Y(q.points.at(-1)[1])})).sort((a,b)=>a.y-b.y);ys.forEach((e,k)=>{if(k)e.y=Math.max(e.y,ys[k-1].y+f*2.5)});
  c.series.forEach((q,i)=>{svg.append(sv('path',{d:q.points.map((p,j)=>(j?'L':'M')+X(j).toFixed(1)+' '+Y(p[1]).toFixed(1)).join(''),fill:'none',stroke:HUES[i],'stroke-width':Math.max(2,f*.3),'stroke-linejoin':'round','stroke-linecap':'round'}),sv('circle',{cx:X(xs.length-1),cy:Y(q.points.at(-1)[1]),r:f*.7,fill:HUES[i],stroke:'#fffdf6','stroke-width':2}),sv('text',{class:'end',x:w-Rr+f*1.2,y:ys.find(e=>e.i===i).y+f*.7},ends[i]))});
  const cross=sv('line',{y1:Tp,y2:h-Bt,stroke:'#44584b',visibility:'hidden'});svg.append(cross);
  box.onpointermove=e=>{const x=e.clientX-box.getBoundingClientRect().left;let j=0;for(let i=1;i<xs.length;i++)if(Math.abs(X(i)-x)<Math.abs(X(j)-x))j=i;cross.setAttribute('x1',X(j));cross.setAttribute('x2',X(j));cross.setAttribute('visibility','visible');tip.textContent=day(xs[j])+': '+c.series.map(q=>(q.name?q.name+' ':'')+nice(q.points[j][1],c.unit)).join(', ');tip.hidden=false;tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,X(j)-tip.offsetWidth/2))+'px'};
  box.onpointerleave=()=>{cross.setAttribute('visibility','hidden');tip.hidden=true}};
 new ResizeObserver(draw).observe(box);return box};
// Pie: biggest first, five slices at most and the rest together. Names, amounts and shares are written beside it
const pieInk=['#257de0','#f47230','#00b894','#f2a600','#ee7fac','#8b8f86'];
const pie=c=>{const sum=c.rows.reduce((a,r)=>a+r[1],0)||1;let rows=[...c.rows].sort((a,b)=>b[1]-a[1]);if(rows.length>6)rows=[...rows.slice(0,5),['Everything else',rows.slice(5).reduce((a,r)=>a+r[1],0)]];
 const box=mk('div','pie'),list=mk('table'),NS='http://www.w3.org/2000/svg',svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','-104 -104 208 208');svg.setAttribute('aria-hidden','true');let a=-Math.PI/2;
 rows.forEach(([n,v],i)=>{const ink=n==='Everything else'?pieInk[5]:pieInk[i],f=v/sum,b=a+f*2*Math.PI,p=document.createElementNS(NS,f>.999?'circle':'path');if(f>.999)p.setAttribute('r',100);else p.setAttribute('d',`M0 0L${100*Math.cos(a)} ${100*Math.sin(a)}A100 100 0 ${f>.5?1:0} 1 ${100*Math.cos(b)} ${100*Math.sin(b)}Z`);p.setAttribute('fill',ink);a=b;svg.append(p);
  const tr=list.insertRow(),dot=mk('i');dot.style.background=ink;const nm=mk('td');nm.append(dot,mk('span','',n));tr.append(nm,mk('td','n',nice(v,c.unit)),mk('td','n',f<.01?'<1%':Math.round(f*100)+'%'));
  for(const el of[p,tr]){el.onpointerenter=()=>{box.classList.add('on');p.classList.add('hot');tr.classList.add('hot')};el.onpointerleave=()=>{box.classList.remove('on');p.classList.remove('hot');tr.classList.remove('hot')}}});
 const side=mk('div');side.append(mk('div','big',nice(sum,c.unit)),list);box.append(svg,side);return[box]};
const pieces={pie,
 number:c=>{const t=nice(c.value,c.unit),e=mk('div','big',t);e.style.fontSize=Math.min(9,(c.half?37:80)/Math.max(1,t.length)/.6)+'rem';return[e]},
 bars:c=>{const g=mk('div','bars'),top=Math.max(...c.rows.map(r=>r[1]),1e-9);for(const[n,v]of c.rows){const d=mk('div'),i=mk('i');i.style.width=`calc((100% - 13rem)*${v/top})`;d.append(i,mk('b','',nice(v,c.unit)));g.append(mk('span','',n),d)}return[g]},
 line:c=>[plotOf(c)],
 table:c=>[tableOf(c.columns,c.rows)],
 note:c=>[mk('p','text',c.text)],
 steps:c=>{const o=mk('ol');for(const i of c.items)o.append(mk('li',i.done?'done':'',i.text));return[o]}};
const pinCard=(c,i)=>{if(c.kind==='bars'&&c.unit.startsWith('pie '))c={...c,kind:'pie',unit:c.unit.slice(4)};const e=mk('article','pin'+(c.half?' half':'')+(c.kind==='note'&&(c.text.length>400||c.text.includes('\n\n'))?' whole':'')+(B.point===i+1?' point':'')),h=mk('h3','',c.title);if(c.title||c.kind==='line')e.append(h);const body=mk('div');body.append(...pieces[c.kind](c));e.append(body);if(c.note)e.append(mk('p','sub',c.note));
 if(c.kind==='line'){const b=mk('button','','Numbers');let on=false;b.onclick=()=>{on=!on;b.textContent=on?'Chart':'Numbers';body.replaceChildren(on?tableOf(['',...c.series.map(q=>q.name||c.title)],c.series[0].points.map((p,j)=>[day(p[0]),...c.series.map(q=>nice(q.points[j][1],c.unit))])):plotOf(c))};h.append(b)}return e};
const under=()=>document.body.style.setProperty('--under',Math.max($('today').getBoundingClientRect().bottom,$('clock').getBoundingClientRect().bottom)+12+'px');new ResizeObserver(under).observe($('today'));addEventListener('resize',under);
const openBoard=()=>{under();const nums=B.cards.filter(c=>c.kind==='number');nums.forEach((c,i)=>c.half=nums.length>1&&!(nums.length%2&&i===nums.length-1));$('board').querySelector('h2').textContent=B.cards.length?B.title:'Nothing pinned yet';$('cards').replaceChildren(...B.cards.map(pinCard));$('board').hidden=false;$('cards').querySelector('.point')?.scrollIntoView({block:'nearest'})};
const closeBoard=()=>{if($('board').hidden)return;$('board').hidden=true;G?.uncover()};$('board').querySelector('button').onclick=closeBoard;
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('board').hidden){e.stopImmediatePropagation();closeBoard()}},true);
const follow=async()=>{for(;;){if(document.hidden){await new Promise(r=>document.addEventListener('visibilitychange',r,{once:true}));continue}
 try{const r=await fetch('/board?v='+B.v,{cache:'no-store',signal:AbortSignal.timeout(30000)});if(!r.ok)throw 0;const j=await r.json();if(j.v!==B.v){const first=!B.v;Object.assign(B,{v:j.v,title:j.title,point:j.point,cards:j.cards});
  if(!B.cards.length)closeBoard();else if(!first||Q.has('board'))openBoard();labels()}}catch{await new Promise(r=>setTimeout(r,3000))}}};
if(!TEST)follow();
poll();window.ready=true;
