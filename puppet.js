// A small neck rig. Body travel, head rotation and the release spring have
// separate time scales so that the face follows a pull with a little weight.
const button=document.querySelector('.portrait');
const joint=button.querySelector('.joint');
const head=button.querySelector('.head');
const face=button.querySelector('.face');
const title=document.querySelector('.headline-switch');
const intro=document.querySelector('.intro');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const rad=Math.PI/180;
let active=true, photo=button.classList.contains("flipped"), drag=null, swallow=false, renderMesh=null;
let aimX=0,aimY=0,near=0,scrollTilt=0,nodStart=-2000,look=1;
let tick=0,last=0,width=1,cx=0,cy=0,downRoom=0,scrollTop=0;
const springs=[];
function axis(){
  const a={value:0,speed:0};
  springs.push(a);
  return a;
}
const travelX=axis(), travelY=axis(), roll=axis(), yaw=axis(), pitch=axis(), lift=axis();
function bounds(){
  const box=button.getBoundingClientRect(), area=intro.getBoundingClientRect();
  width=Math.max(button.offsetWidth,1);
  cx=box.left+box.width*.5;
  cy=box.top+box.height*.53;
  downRoom=clamp(area.bottom-box.bottom-5,10,width*.15);
  scrollTop=clamp(-area.top/Math.max(area.height,1),0,1);
}
function canMove(){
  return active&&!reduce.matches&&!document.hidden&&!document.documentElement.classList.contains('introducing');
}
function wake(){
  if(!tick&&canMove())tick=requestAnimationFrame(frame);
}
function pose(x,y,bank,turn,nod,raise){
  joint.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0) rotate('+bank.toFixed(2)+'deg) scale('+(1+raise).toFixed(4)+')';
  if(renderMesh){
    renderMesh(turn*rad,nod*rad);
  }else{
    head.style.transform='translateZ(1px) rotateY('+turn.toFixed(2)+'deg) rotateX('+nod.toFixed(2)+'deg)';
  }
}
function frame(now){
  tick=0;
  if(!canMove())return;
  const dt=last?Math.min(.04,(now-last)/1000):1/60;
  last=now;
  const n=Math.ceil(dt*120), step=dt/n;
  let moving=false;
  function to(a,target,w,z){
    for(let i=0;i<n;i++){
      a.speed+=((target-a.value)*w*w-2*z*w*a.speed)*step;
      a.value+=a.speed*step;
    }
    if(Math.abs(a.value-target)<.0007&&Math.abs(a.speed)<.012){a.value=target;a.speed=0}
    else moving=true;
    return a.value;
  }
  const held=drag?.held, t=(now-nodStart)/1000;
  // Slight anticipation, a downbeat aligned with the lettering, then recovery.
  const beat=t>=0&&t<.96&&!held&&!photo
    ? -1.6*Math.exp(-(((t-.12)/.08)**2))+7.4*Math.exp(-(((t-.35)/.112)**2))-1.9*Math.exp(-(((t-.57)/.105)**2)):0;
  const idle=!photo&&!held;
  const ax=idle?aimX:0,ay=idle?aimY:0,h=idle?near:0;
  const u=held?drag.x:width*ax*.023,v=held?drag.y:width*(ay*.015+beat*.002-h*.009);
  const x=to(travelX,u,held?48:17,held ? .96 : .51);
  const y=to(travelY,v,held?48:18,held ? .96 : .56);
  const bank=to(roll,held?drag.x/width*31:ax*3.7+h*2.6+look*beat*.22,16,.62);
  const turn=to(yaw,held?drag.x/width*33:ax*9.5+look*beat*.3,19,.79);
  const nod=to(pitch,held?drag.y/width*29:ay*6.5+beat+(photo?0:scrollTilt),21,.72);
  const raise=to(lift,held ? .037 : h*.018,19,.66);
  pose(x,y,bank,turn,nod,raise);
  if(moving||t<.96)wake();else last=0;
}
function stop(){
  cancelAnimationFrame(tick);last=tick=0;
  aimX=aimY=near=scrollTilt=0;nodStart=-2000;
  drag=null;
  button.classList.remove('dragging');
  springs.forEach(a=>{a.value=a.speed=0});
  pose(0,0,0,0,0,0);
}
function track(e){
  if(!canMove()||photo||!e.isPrimary)return;
  if(drag){
    if(e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.startX,dy=e.clientY-drag.startY;
    if(!drag.held){
      if(Math.hypot(dx,dy)<(e.pointerType==='touch'?9:5))return;
      drag.held=true;
      button.classList.add('dragging');
    }
    const maxX=Math.min(width*.34,Math.max(20,(innerWidth-width*.84)/2));
    const maxY=dy<0?width*.235:downRoom;
    drag.x=maxX*Math.tanh(dx/maxX);
    drag.y=maxY*Math.tanh(dy/maxY);
  }else{
    if(e.pointerType==='touch')return;
    aimX=Math.tanh((e.clientX-cx)/(width*.83));
    aimY=Math.tanh((e.clientY-cy)/(width*.65));
    near=Math.max(0,1-Math.hypot(e.clientX-cx,e.clientY-cy)/(width*.58));
  }
  wake();
}
function release(e){
  if(!drag||e.pointerId!==drag.id)return;
  if(drag.held){
    swallow=true;
    // Permit the spring to bounce without inheriting an unbounded flick.
    travelX.speed=clamp(travelX.speed,-width*.7,width*.7);
    travelY.speed=clamp(travelY.speed,-width*.4,width*.4);
  }
  drag=null;
  aimX=aimY=near=0;
  button.classList.remove('dragging');
  wake();
}
button.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  swallow=false;
  if(!canMove()||photo)return;
  bounds();
  drag={id:e.pointerId,startX:e.clientX,startY:e.clientY,x:0,y:0,held:false};
  button.setPointerCapture(e.pointerId);
});
button.addEventListener('click',e=>{
  if(swallow&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation()}
  swallow=false;
},true);
for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,release);
button.addEventListener('portraitflip',e=>{
  photo=e.detail;
  if(!photo&&canMove()){roll.speed=-43;pitch.speed=31}
  else nodStart=-2000;
  wake();
});
document.addEventListener('pointermove',track,{passive:true});
document.documentElement.addEventListener('pointerleave',()=>{if(!drag){aimX=aimY=near=0;wake()}});
title.addEventListener('rolechange',e=>{
  if(!canMove()||photo||drag)return;
  look=e.detail?1:-1;nodStart=performance.now();wake();
});
function update(){
  bounds();
  if(!canMove())return;
  scrollTilt=scrollTop*-9;
  wake();
}
function visibility(){
  button.classList.toggle('sleep',!canMove());
  if(canMove())update();else stop();
}
if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
  active=entry.isIntersecting;visibility();
}).observe(button);
window.addEventListener('scroll',()=>{if(active)update()},{passive:true});
window.addEventListener('resize',update,{passive:true});
window.addEventListener('blur',stop);
button.addEventListener('animationend',update);
document.addEventListener('visibilitychange',visibility);
document.addEventListener('introready',visibility);
reduce.addEventListener('change',visibility);
visibility();

// Fit a shallow, rounded relief to the existing portrait. Its UVs stay fixed.
// The neutral orthographic projection uses the original image pixel for pixel.
function relief(x,y){
  const bulge=(cx,cy,rx,ry)=>Math.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2));
  const face=.198*bulge(.523,.56,.355,.50);
  const cheeks=.025*(bulge(.38,.63,.135,.14)+bulge(.665,.61,.135,.14));
  const nose=.063*bulge(.53,.59,.074,.086);
  const chin=.066*bulge(.55,.84,.22,.153);
  const hair=.098*bulge(.47,.21,.314,.16);
  const glasses=.054*bulge(.51,.505,.294,.115);
  const cups=.04*(bulge(.17,.657,.08,.195)+bulge(.894,.614,.073,.185));
  return face+cheeks+nose+chin+hair+glasses+cups-.08;
}
async function mountHead(){
  if(reduce.matches||navigator.connection?.saveData||!button.isConnected)return;
  await face.decode();
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!gl)return; // The CSS neck joint remains functional without graphics acceleration.
  const T=await import('./assets/3d.js');
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-.59,.59,.59,-.59,.01,8);
  camera.position.z=3;
  const map=new T.Texture(face);
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=map.minFilter=T.LinearFilter;map.generateMipmaps=false;map.needsUpdate=true;
  const geometry=new T.PlaneGeometry(1,1,74,78);
  const p=geometry.attributes.position;
  for(let i=0;i<p.count;i++)p.setZ(i,relief(.5+p.getX(i),.5-p.getY(i)));
  geometry.computeBoundingSphere();
  const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false});
  const mesh=new T.Mesh(geometry,material),neck=new T.Group();
  mesh.position.y=.22;neck.position.y=-.22;
  neck.add(mesh);scene.add(neck);
  function draw(turn,nod){
    neck.rotation.set(nod,turn,0,'YXZ');
    renderer.render(scene,camera);
  }
  function size(){
    const dim=Math.min(1120,Math.ceil(head.offsetWidth*1.18*Math.min(2.5,devicePixelRatio)));
    renderer.setSize(dim,dim,false);
    draw(yaw.value*rad,pitch.value*rad);
  }
  size();
  if(gl.isContextLost())return;
  canvas.setAttribute('aria-hidden','true');
  head.append(canvas);head.style.transform='translateZ(1px)';
  head.classList.add('rendered');renderMesh=draw;
  window.addEventListener('resize',size);
  canvas.addEventListener('webglcontextlost',()=>{
    renderMesh=null;
    window.removeEventListener('resize',size);
    head.classList.remove('rendered');canvas.remove();
    geometry.dispose();material.dispose();map.dispose();renderer.dispose();wake();
  },{once:true});
}
function enableDepth(){
  if(document.documentElement.classList.contains('introducing')){
    document.addEventListener('introready',enableDepth,{once:true});return;
  }
  if('requestIdleCallback' in window)requestIdleCallback(()=>mountHead().catch(()=>{}),{timeout:2000});
  else setTimeout(()=>mountHead().catch(()=>{}),850);
}
enableDepth();

