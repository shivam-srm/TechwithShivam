const $=selector=>document.querySelector(selector);
const all=(selector,root=document)=>[...root.querySelectorAll(selector)];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const mobile=matchMedia('(max-width: 760px)');
const soft='cubic-bezier(.2,.79,.22,1)';
function animate(element,frames,options={}){
  if(!element||reduced.matches||!element.animate)return;
  return element.animate(frames,{duration:530,easing:soft,...options});
}
function focusIn(target,y=15,blur=5,options={}){
  return animate(target,[
    {opacity:.24,translate:'0 '+y+'px',filter:'blur('+(mobile.matches?blur*.55:blur)+'px)'},
    {opacity:1,translate:'0 0',filter:'blur(0px)'}
  ],options);
}
const title=$('.headline-switch');
let roll;
title.addEventListener('rolechange',()=>{
  roll?.cancel();
  roll=animate(title,[
    {filter:'blur(0px)'},{filter:'blur('+(mobile.matches?2.6:5.5)+'px)',offset:.48},
    {filter:'blur(0px)'}
  ],{duration:820,easing:'ease-in-out'});
});
function select(button,transition=true){
  const group=button.closest('.switches');
  if(button.getAttribute('aria-pressed')==='true')return;
  for(const item of all('button',group)){
    const on=item===button;
    item.setAttribute('aria-pressed',String(on));
    const target=document.getElementById(item.getAttribute('aria-controls'));
    target.hidden=!on;
    if(on&&transition)focusIn(target,9,3,{duration:360});
  }
}
all('.switches').forEach(group=>{
  const buttons=all('button',group);
  buttons.forEach((btn,i)=>{
    btn.addEventListener('click',()=>select(btn));
    btn.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();
      const n=e.key==='Home'?0:e.key==='End'?buttons.length-1:
        (i+buttons.length+(e.key==='ArrowRight'?1:-1))%buttons.length;
      buttons[n].focus({preventScroll:true});select(buttons[n]);
    });
  });
});
function destination(){
  const name=location.hash.slice(1);
  if(!['digits','ask','milestones','internships'].includes(name))return;
  const tab=$('.switches button[aria-controls="'+name+'"]');
  select(tab,false);
  const target=tab.closest('.journey')||$('#playground');
  requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'}));
}
window.addEventListener('hashchange',destination);
document.addEventListener('click',e=>{
  const link=e.target.closest('.source-links a');
  if(link?.hash && link.hash===location.hash){e.preventDefault();destination()}
});
destination();
all('.timeline details,.method').forEach(item=>{
  item.addEventListener('toggle',()=>{
    if(!item.open||item.closest('[hidden]'))return;
    focusIn(item.querySelector('div,p'),-6,2,{duration:350});
  });
});
// Native scrolling keeps anchor links, browser history and touch inertia intact.
if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(!isIntersecting)continue;
      observer.unobserve(target);
      if(reduced.matches||target.getBoundingClientRect().bottom<0)continue;
      if(target.matches('h2'))focusIn(target,22,8,{duration:740});
      else if(target.matches('.project')){
        const delay=!mobile.matches&&target.matches(':nth-child(even)')?80:0;
        animate(target.querySelector('.art'),[
          {clipPath:'inset(0 0 25% 0 round 15px)',opacity:.35,translate:'0 23px'},
          {clipPath:'inset(0 0 0 0 round 15px)',opacity:1,translate:'0 0'}
        ],{delay,duration:790,fill:'backwards'});
        focusIn(target.querySelector('.project-title'),10,4,{delay:delay+90,fill:'backwards'});
      }else{
        animate(target,[{opacity:.3,translate:'0 20px'},{opacity:1,translate:'0 0'}],{duration:620});
      }
    }
  },{rootMargin:'0px 0px -4% 0px'});
  all('main section h2,.project,.workbench,.board,.photo,.journey,.end-actions').forEach(el=>observer.observe(el));
}
// Damp pointer displacement and return to the original button centre on leave.
const targets=all('.navbar .talk,.explore,.resume,.section-title .quiet,.end .primary,.socials a,.question-line button,.stack-choices button,.switches button,.text-copy,.choice button');
let current=null,frame=0,x=0,y=0;
function pull(){
  frame=0;
  if(!current||reduced.matches)return;
  const r=current.getBoundingClientRect();
  const ax=Math.max(-1,Math.min(1,2*(x-r.left)/r.width-1));
  const ay=Math.max(-1,Math.min(1,2*(y-r.top)/r.height-1));
  const big=current.matches('.primary,.quiet');
  current.style.setProperty('--pull-x',(big?8:3)*ax+'px');
  current.style.setProperty('--pull-y',(big?4:2)*ay+'px');
}
function reset(el=current){
  if(!el)return;
  el.style.removeProperty('--pull-x');el.style.removeProperty('--pull-y');
  el.classList.remove('attracted');
  if(current===el)current=null;
}
targets.forEach(item=>{
  item.classList.add('magnet');
  item.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||reduced.matches)return;
    current=item;item.classList.add('attracted');
    x=e.clientX;y=e.clientY;
    if(!frame)frame=requestAnimationFrame(pull);
  },{passive:true});
  for(const type of ['pointercancel','pointerleave','blur'])item.addEventListener(type,()=>reset(item));
});
window.addEventListener('blur',()=>reset());
window.addEventListener('scroll',()=>reset(),{passive:true});
reduced.addEventListener('change',()=>reset());
document.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'||!e.isPrimary||reduced.matches)return;
  const item=e.target.closest('.magnet,.project,.key-mat button,.timeline summary,.draw-tools button,.method summary,.questions button,#menu,.playback,.choice-role');
  if(!item)return;
  const target=item.querySelector('.art,.key-mat img')||item;
  const box=item.getBoundingClientRect();
  const push=(e.clientX-box.left)/box.width-.5;
  animate(target,[
    {scale:1,translate:'0 0'},
    {scale:item.closest('.key-mat') ? .86 : .964,translate:(push*6)+'px 1px',offset:.32},
    {scale:1,translate:'0 0'}
  ],{duration:340});
},{passive:true});

// Both views open the same demo, so a switch never changes focus or the URL.
const gallery=$('.gallery-controls');
const views=all('button',gallery);
gallery.hidden=false;
for(const view of views){
  view.addEventListener('click',()=>{
    $('#work').classList.toggle('show-ui',view.dataset.view==='ui');
    views.forEach(btn=>btn.setAttribute('aria-pressed',String(view===btn)));
  });
}
for(const cover of all('.artifact')){
  function fallback(){cover.parentNode.classList.add('no-cover')}
  cover.addEventListener('error',fallback,{once:true});
  if(cover.complete&&!cover.naturalWidth)fallback();
}
