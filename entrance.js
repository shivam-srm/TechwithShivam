(() => {
  const root=document.documentElement;
  const screen=document.querySelector('#entrance');
  if(!screen||!root.classList.contains('introducing')){
    screen?.remove();
    return;
  }
  const signature=screen.querySelector('.signature');
  const wordmark=screen.querySelector('.wordmark');
  const meter=screen.querySelector('.meter');
  const progress=meter.querySelector('.meter-track i');
  const count=meter.querySelector('.percent span');
  const first=wordmark.querySelector('.given b');
  const last=wordmark.querySelector('.family b');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const listeners=new AbortController();
  const opts={signal:listeners.signal,once:true};
  const ease='cubic-bezier(.72,0,.15,1)';
  const lift='cubic-bezier(.22,.72,.2,1)';
  let frame=0,finished=false,assetsReady=false;
  function finish(){
    if(finished)return;
    finished=true;
    clearTimeout(window.introFallback);
    cancelAnimationFrame(frame);
    listeners.abort();
    root.classList.remove('introducing','unveiling');
    screen.remove();
    document.dispatchEvent(new Event('introready'));
  }
  if(reduce.matches||!signature.animate||scrollY>5){finish();return}
  screen.addEventListener('click',finish,opts);
  window.addEventListener('keydown',finish,opts);
  window.addEventListener('wheel',finish,{...opts,passive:true});
  window.addEventListener('touchmove',finish,{...opts,passive:true});
  window.addEventListener('pagehide',finish,opts);
  document.addEventListener('visibilitychange',finish,opts);
  window.addEventListener('hashchange',finish,opts);
  reduce.addEventListener('change',finish,opts);
  function leave(){
    if(finished)return;
    signature.animate([{transform:'translateY(0)'},{transform:'translateY(-12vh)'}],
      {duration:520,fill:'forwards',easing:ease});
    const cover=[{clipPath:'inset(0 0 0% 0)'},{clipPath:'inset(0 0 100% 0)'}];
    screen.querySelector('.veil').animate(cover,{duration:535,easing:ease,fill:'forwards'});
    const wipe=screen.animate(cover,{duration:550,delay:84,easing:ease,fill:'forwards'});
    setTimeout(()=>{if(!finished)root.classList.add('unveiling')},228);
    wipe.finished.then(finish,finish);
  }
  function start(){
    if(finished||!screen.isConnected)return;
    // Keep the wordmark inside the viewport even while a fallback font is in use.
    const maxWidth=innerWidth*.9;
    if(wordmark.scrollWidth>maxWidth){
      const size=parseFloat(getComputedStyle(wordmark).fontSize);
      wordmark.style.fontSize=size*maxWidth/wordmark.scrollWidth+'px';
    }
    const delta=wordmark.getBoundingClientRect();
    const s=first.getBoundingClientRect(),r=last.getBoundingClientRect();
    const left=delta.left+(delta.width-s.width-r.width)/2;
    const offsets=[left-s.left,left+s.width-r.left];
    // Two initials separate into their final positions. Each word rises from the baseline.
    [first,last].forEach((ch,i)=>{
      const position='translateX('+offsets[i]+'px)';
      ch.animate([
        {transform:position+' translateY(88%)',opacity:0,offset:0,easing:lift},
        {transform:position,opacity:1,offset:.28},
        {transform:position,opacity:1,offset:.425,easing:ease},
        {transform:'translateX(0)',opacity:1}
      ],{duration:780,fill:'both'});
    });
    for(const [i,ch] of [...wordmark.querySelectorAll('b:not(:first-child)')].entries()){
      ch.animate([{transform:'translateY(105%)'},{transform:'translateY(0%)'}],
        {duration:387,delay:732+(i<5?i*32:155+(i-5)*32),easing:lift,fill:'both'});
    }
    meter.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],
      {duration:300,delay:280,easing:lift,fill:'both'});
    signature.classList.add('ready');
    const startTime=performance.now();
    let passTime=0;
    function update(now){
      if(finished)return;
      const elapsed=now-startTime;
      if(!passTime && elapsed>=1150 && (assetsReady||elapsed>=1940))passTime=now;
      const running=elapsed<1150 ? .91*(1-(1-elapsed/1150)**1.3):.91;
      const value=passTime ? .91+.09*Math.min(1,(now-passTime)/145):running;
      const pct=Math.min(100,Math.floor((value+.00001)*100));
      progress.style.transform='scaleX('+value+')';
      count.textContent=String(pct).padStart(2,'0');
      if(pct===100)setTimeout(leave,155);
      else frame=requestAnimationFrame(update);
    }
    frame=requestAnimationFrame(update);
  }
  const limit=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const display=document.fonts.load('860 96px Archivo','SHIVAM RAI');
  Promise.allSettled([display,document.fonts.load('500 18px DM'),document.fonts.load('500 20px Space'),
    document.querySelector('.portrait .face').decode()]).then(()=>{assetsReady=true});
  Promise.race([display,limit(235)]).then(start,start).catch(finish);
})();
