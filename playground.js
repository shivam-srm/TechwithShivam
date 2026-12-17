import {digitModel,examples,raster} from './digit-model.js';
import {retrieve} from './portfolio-search.js';

const el=id=>document.getElementById(id);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const input=el('ink'),ctx=input.getContext('2d'),viz=el('pixels').getContext('2d');
const undo=el('undo'),clear=el('clear'),status=el('digit-status'),digit=el('digit');
const bars=Array.from({length:3},()=>{
  const row=document.createElement('div');
  row.className='score';
  row.innerHTML='<span></span><i><b></b></i><span></span>';
  el('ranking').append(row);
  return {label:row.firstChild,fill:row.querySelector('b'),score:row.lastChild};
});
let model,loading=false,failed=false;
let lines=examples[0],showingExample=true,index=0,pen=null,renderFrame=0,announce=0,animation=0;
function displayScore(score){
  if(score<.001)return '<0.1%';
  if(score>.999)return '>99.9%';
  return (score*100).toFixed(1)+'%';
}
function paint(strokes){
  const n=input.width;
  ctx.resetTransform();
  ctx.clearRect(0,0,n,n);
  // Keep the stroke circular even in a landscape drawing area.
  const r=input.clientHeight/Math.max(1,input.clientWidth)||1;
  ctx.setTransform(r,0,0,1,(1-r)*n/2,0);
  ctx.strokeStyle=ctx.fillStyle='#df0040';
  ctx.lineJoin=ctx.lineCap='round';
  ctx.lineWidth=n*.068;
  for(const stroke of strokes){
    if(!stroke.length)continue;
    const [x,y]=stroke[0];
    ctx.beginPath();ctx.moveTo(x*n,y*n);
    if(stroke.length===1){
      ctx.arc(x*n,y*n,ctx.lineWidth/2,0,Math.PI*2);ctx.fill();continue;
    }
    for(let k=1;k<stroke.length-1;k++){
      const [a,b]=stroke[k],[c,d]=stroke[k+1];
      ctx.quadraticCurveTo(a*n,b*n,(a+c)*n/2,(b+d)*n/2);
    }
    const last=stroke[stroke.length-1];ctx.lineTo(last[0]*n,last[1]*n);ctx.stroke();
  }
}
function preview(pixels){
  viz.clearRect(0,0,280,280);
  for(let k=0;k<784;k++){
    const a=pixels?.[k]||0;
    viz.fillStyle=a>0?'rgba(255,255,255,'+a+')':'#ffffff0d';
    viz.fillRect(k%28*10,Math.floor(k/28)*10,8,8);
  }
}
function update(){
  renderFrame=0;
  if(!animation)paint(lines);
  const pixels=raster(lines);
  preview(pixels);
  const ranks=model&&pixels?model(pixels):null;
  const top=ranks?ranks[0].digit.toString():'–';
  if(top!==digit.textContent){
    digit.textContent=top;
    if(!reduced.matches)digit.animate?.([{translate:'0 7px',opacity:.6},{translate:'0 0',opacity:1}],{duration:170});
  }
  bars.forEach(({label,score,fill},i)=>{
    const rank=ranks?.[i];
    label.textContent=rank?rank.digit:'–';
    score.textContent=rank?displayScore(rank.score):'–';
    fill.style.transform='scaleX('+(rank?.score||0)+')';
  });
  undo.disabled=showingExample||lines.length===0;
  clear.disabled=lines.length===0;
  clearTimeout(announce);
  if(!model){status.textContent=failed?'The model could not load.':'Loading the neural network…';return}
  announce=setTimeout(()=>{
    status.textContent=!ranks?'Draw a digit, or try an example.':ranks[0].score<.62?
      'Closest match is '+top+'. Try a clearer stroke.':
      (showingExample?'Example':'Your drawing')+' matched '+top+'.';
  },pen===null?0:250);
}
function requestUpdate(){if(!renderFrame)renderFrame=requestAnimationFrame(update)}
async function load(){
  if(model||loading)return;
  loading=true;failed=false;
  el('retry-model').hidden=true;
  requestUpdate();
  try{
    const response=await fetch(new URL('./assets/digits.bin',import.meta.url));
    if(!response.ok)throw Error('Weights unavailable');
    model=digitModel(await response.arrayBuffer());
  }catch{
    failed=true;
    el('retry-model').hidden=false;
  }finally{loading=false;requestUpdate()}
}
function cancelExample(){cancelAnimationFrame(animation);animation=0}
function playSample(){
  cancelExample();
  lines=examples[index];showingExample=true;
  requestUpdate();
  if(reduced.matches)return;
  const total=lines.reduce((sum,l)=>sum+l.length,0);
  const started=performance.now();
  function frame(now){
    const portion=Math.max(0,Math.min(1,(now-started)/520));
    let count=Math.floor((1-(1-portion)**2)*total);
    const partial=lines.map(l=>{const visible=l.slice(0,Math.max(count,0));count-=l.length;return visible});
    paint(portion===1?lines:partial);
    animation=portion<1?requestAnimationFrame(frame):0;
  }
  animation=requestAnimationFrame(frame);
}
function getPoint(e){
  const box=input.getBoundingClientRect(),clip=v=>Math.max(0,Math.min(v,1));
  const x=clip((e.clientX-box.left)/box.width);
  return [.5+(x-.5)*box.width/box.height,clip((e.clientY-box.top)/box.height)];
}
input.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary||pen!==null)return;
  e.preventDefault();cancelExample();load();
  if(showingExample)lines=[];
  showingExample=false;pen=e.pointerId;input.setPointerCapture(pen);
  lines.push([getPoint(e)]);requestUpdate();
});
function extend(e){
  if(e.pointerId!==pen)return;
  const line=lines[lines.length-1],prev=line[line.length-1],pt=getPoint(e);
  if(Math.hypot(pt[0]-prev[0],pt[1]-prev[1])<.004)return;
  line.push(pt);requestUpdate();
}
input.addEventListener('pointermove',extend);
for(const event of ['pointerup','pointercancel','lostpointercapture'])input.addEventListener(event,e=>{
  if(pen!==e.pointerId)return;
  if(e.type==='pointerup')extend(e);
  pen=null;requestUpdate();
});
undo.addEventListener('click',()=>{
  if(pen!==null||showingExample)return;
  lines.pop();requestUpdate();
});
clear.addEventListener('click',()=>{
  if(pen!==null)return;
  cancelExample();showingExample=false;lines=[];requestUpdate();
});
el('example').addEventListener('click',()=>{
  if(pen!==null)return;
  index=(index+1)%examples.length;load();playSample();
});
el('retry-model').addEventListener('click',load);
if('ResizeObserver' in window)new ResizeObserver(requestUpdate).observe(input);
if('IntersectionObserver' in window){
  const ready=new IntersectionObserver(([entry])=>{
    if(entry.isIntersecting){ready.disconnect();load()}
  },{rootMargin:'500px'});
  ready.observe(el('playground'));
  const reveal=new IntersectionObserver(([entry])=>{
    if(entry.isIntersecting){
      reveal.disconnect();
      if(showingExample&&index===0)playSample();
    }
  },{threshold:.3});
  reveal.observe(input);
}else load();
update();

const question=el('ask-text'),answer=el('answer');
const suggestions=[...document.querySelectorAll('.questions button')];
function respond(text){
  const data=retrieve(text);
  const heading=document.createElement('h3'),p=document.createElement('p'),sources=document.createElement('div');
  heading.textContent=data.title;p.textContent=data.body;
  sources.className='source-links';
  data.links.forEach(([title,url])=>{
    const anchor=document.createElement('a');
    anchor.href=url;anchor.textContent=title;
    if(url.startsWith('#project/'))anchor.setAttribute('aria-haspopup','dialog');
    if(url.startsWith('https:')){anchor.target='_blank';anchor.rel='noopener noreferrer'}
    if(url.endsWith('.pdf'))anchor.download=url;
    sources.append(anchor);
  });
  answer.replaceChildren(heading,p,sources);
  suggestions.forEach(btn=>btn.classList.toggle('selected',btn.textContent===text));
  if(!reduced.matches)answer.animate?.([{opacity:.35,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:270});
}
function showAnswer(q){
  respond(q);
  if(innerWidth<761){
    question.blur();
    requestAnimationFrame(()=>answer.scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'}));
  }
}
el('ask-form').addEventListener('submit',e=>{
  e.preventDefault();
  const q=question.value.trim();
  if(!q){question.focus();return}
  showAnswer(q);
});
suggestions.forEach(button=>button.addEventListener('click',()=>{
  question.value=button.textContent;showAnswer(question.value);
}));
respond(suggestions[0].textContent);
