(() => {
  const root=document.documentElement;
  const template=document.querySelector('#entrance');
  const replay=document.querySelector('.replay-intro');
  if(!template)return;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const supported=typeof Audio==='function' && !!template.animate;
  // Reuse a single media element so a replay uses the already buffered cue.
  const clip=supported ? new Audio() : null;
  const key='shivam-intro-muted';
  let muted=false,active=null;
  try{muted=localStorage.getItem(key)==='1'}catch{}
  function saveMute(value){
    muted=value;
    try{localStorage.setItem(key,value?'1':'0')}catch{}
  }
  function showReplay(){
    if(replay)replay.hidden=!supported||reduce.matches;
  }
  showReplay();
  reduce.addEventListener('change',showReplay);
  const fresh=template.cloneNode(true);
  function replaySound(){
    if(!supported||reduce.matches||document.hidden)return;
    active?.('restart');
    const copy=fresh.cloneNode(true);
    document.body.prepend(copy);
    root.classList.add('introducing');
    show(copy,true);
  }
  replay?.addEventListener('click',replaySound);
  if(root.classList.contains('introducing'))show(template,false);
  else template.remove();

  function show(screen,explicit){
    const signature=screen.querySelector('.signature');
    const wordmark=screen.querySelector('.wordmark');
    const meter=screen.querySelector('.meter');
    const progress=meter.querySelector('.meter-track i');
    const count=meter.querySelector('.percent span');
    const first=wordmark.querySelector('.given b');
    const last=wordmark.querySelector('.family b');
    const sound=screen.querySelector('.intro-sound');
    const listeners=new AbortController();
    const opts={signal:listeners.signal,once:true};
    const ease='cubic-bezier(.72,0,.15,1)';
    const lift='cubic-bezier(.22,.72,.2,1)';
    let frame=0,finished=false,assetsReady=explicit;
    let startTime=null,playing=false,blocked=false,attempt=0;
    active=finish;
    clearTimeout(window.introFallback);
    const failSafe=setTimeout(finish,3400);
    function setSound(on){
      playing=on;
      if(!sound||!clip)return;
      sound.hidden=!!clip.error;
      sound.classList.toggle('playing',on);
      sound.querySelector('span').textContent=on?'Mute':muted?'Unmute':'Tap anywhere for sound';
    }
    function stopSound(){
      ++attempt;
      clip?.pause();
      playing=false;
    }
    function prepare(){
      if(!clip||clip.getAttribute('src'))return;
      clip.preload='auto';
      clip.src='assets/intro.mp3';
    }
    function position(){
      // A late start should join the reveal without restarting it.
      if(startTime===null||!clip.readyState)return;
      const elapsed=(performance.now()-startTime)/1000;
      if(Math.abs(clip.currentTime-elapsed)>.12){
        try{clip.currentTime=Math.min(elapsed,clip.duration||elapsed)}catch{}
      }
    }
    function play(){
      if(!clip||document.hidden||finished)return;
      const id=++attempt;
      blocked=false;
      function denied(error){
        if(finished||id!==attempt)return;
        blocked=error.name==='NotAllowedError';
        setSound(false);
      }
      try{
        prepare();
        position();
        // Request audible playback immediately. Only an active preloader
        // can retry after a browser's autoplay refusal.
        clip.play()?.catch(denied);
      }catch(error){denied(error)}
    }
    function finish(reason){
      if(finished)return;
      finished=true;
      active=null;
      clearTimeout(failSafe);
      cancelAnimationFrame(frame);
      listeners.abort();
      // Cancel pending playback too, so a slow connection can't start it later.
      if(reason!=='complete'||!playing||clip.currentTime<1.91)stopSound();
      const restoreFocus=document.activeElement===sound;
      screen.remove();
      root.classList.remove('unveiling');
      if(reason==='restart')return;
      root.classList.remove('introducing');
      if(restoreFocus)replay?.focus({preventScroll:true});
      document.dispatchEvent(new Event('introready'));
    }
    if(reduce.matches||!signature.animate||document.hidden||(!explicit&&scrollY>5)){finish();return}
    if(clip){
      clip.addEventListener('playing',()=>{
        if(clip.paused||(muted&&!explicit))return;
        position();
        blocked=false;
        setSound(true);
        if(explicit)saveMute(false);
      },{signal:listeners.signal});
      clip.addEventListener('error',()=>{
        blocked=false;
        stopSound();
        sound.hidden=true;
      },opts);
      // Buffer while the display font loads. Sound never gates the reveal.
      if(!muted||explicit)prepare();
    }
    sound?.addEventListener('click',event=>{
      event.stopPropagation();
      if(playing){
        saveMute(true);
        stopSound();
        setSound(false);
      }else{
        saveMute(false);
        play();
      }
    },{signal:listeners.signal});
    function tap(){
      if(blocked&&!muted)play();
      else finish();
    }
    screen.addEventListener('click',tap,{signal:listeners.signal});
    window.addEventListener('keydown',event=>{
      if(event.key==='Tab'&&document.activeElement!==sound&&!event.shiftKey&&sound&&!sound.hidden){
        event.preventDefault();sound.focus({preventScroll:true});return;
      }
      if([' ','Enter'].includes(event.key)){
        if(event.target===sound)return;
        if(blocked&&!muted){event.preventDefault();play();return}
      }
      finish();
    },{signal:listeners.signal});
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
      wipe.finished.then(()=>finish('complete'),finish);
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
      startTime=performance.now();
      if(explicit||!muted)play();
      else setSound(false);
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
    if(explicit){start();return}
    const limit=ms=>new Promise(resolve=>setTimeout(resolve,ms));
    const display=document.fonts.load('860 96px Archivo','SHIVAM RAI');
    Promise.allSettled([display,document.fonts.load('500 18px DM'),document.fonts.load('500 20px Space'),
      document.querySelector('.portrait .face').decode()]).then(()=>{assetsReady=true});
    Promise.race([display,limit(235)]).then(start,start).catch(finish);
  }
})();
