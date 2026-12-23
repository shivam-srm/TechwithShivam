'use strict';
const one = (s,root=document)=>root.querySelector(s);
const all = (s,root=document)=>[...root.querySelectorAll(s)];
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const page = document.body;
const menu = one('#menu');
const project = one('#projectModal');
const contact = one('#contactModal');
const content = one('#case-content');
const email = 'shivamrai83170@gmail.com';
const repo = 'https://github.com/shivam-srm/';
function toggleMenu(open){
  page.classList.toggle('menu-open',open);
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open?'Close navigation':'Open navigation');
}
menu.addEventListener('click',()=>toggleMenu(!page.classList.contains('menu-open')));
document.addEventListener('click',event=>{
  if(!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('focusin',e=>{if(!e.target.closest('.navbar'))toggleMenu(false)});
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&page.classList.contains('menu-open')){toggleMenu(false);menu.focus()}
});
const navLinks=all('nav a').map(a=>[a,one(a.hash)]);
function scrollState(){
  page.classList.toggle('scrolled',scrollY>72);
  navLinks.forEach(([link,target])=>{
    const r=target.getBoundingClientRect(), pos=innerHeight*.35;
    const active=r.top<pos&&r.bottom>pos;
    link.classList.toggle('here',active);
    if(active)link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll',scrollState,{passive:true});
scrollState();
all('dialog').forEach(d=>{
  one('.close',d).addEventListener('click',()=>d.close());
  d.addEventListener('click',e=>{if(e.target===d)d.close()});
});
all('[data-compose]').forEach(btn=>btn.addEventListener('click',e=>{
  e.preventDefault();toggleMenu(false);
  contact.showModal();contact.scrollTop=0;
}));
const form=one('#enquiry');
form.message.addEventListener('input',()=>form.message.setCustomValidity(''));
form.addEventListener('submit',event=>{
  event.preventDefault();
  const values=new FormData(form),sender=values.get('sender').trim(),message=values.get('message').trim();
  if(!message){form.message.setCustomValidity('Please write a message.');form.message.reportValidity();return}
  const subject=values.get('topic')+' — '+sender;
  const body='Hi Shivam,\n\n'+message+'\n\n'+sender;
  one('#draftNote').textContent='If your email app didn’t open, copy my email above and send your message manually.';
  window.location.href='mailto:'+email+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
});
all('[data-copy]').forEach(button=>{
  const label=one('span',button);
  button.setAttribute('aria-label','Copy '+email);
  label.setAttribute('aria-live','polite');
  let reset;
  button.addEventListener('click',async()=>{
    try{
      await navigator.clipboard.writeText(email);
      label.textContent='Email copied!';
      clearTimeout(reset);reset=setTimeout(()=>label.textContent=email,1800);
    }catch{
      label.textContent=email;
      const range=document.createRange();range.selectNodeContents(label);
      window.getSelection().removeAllRanges();window.getSelection().addRange(range);
      label.title='Copy the selected address';
      if(contact.open)one('#draftNote').textContent='Copy the selected email address using your device’s copy command.';
    }
  });
});
const cases={
  reviewpilot:{
    title:'ReviewPilot', category:'AI code review · In development', tech:['Next.js','TypeScript','GitHub OAuth','Prisma'],
    intro:'I’m building a GitHub dashboard for reviewing pull requests. This example shows how I want ReviewPilot to catch a missed edge case, explain its impact and suggest a change.',
    repo:'ReviewPilot--AI-Powered-PR-Code-Reviewer',
    demo:'<h3>Sample pull request</h3><p>Follow a review of a checkout total. This example uses a prepared review.</p><pre id="diff"></pre><div class="result" id="feedback" aria-live="polite"></div><button class="button primary" id="review">Show review</button>',
    setup(root){
      const lines=one('#diff',root),note=one('#feedback',root),button=one('#review',root);
      let step=0;
      function render(){
        lines.textContent=step===2?'cart.ts\n\n+ const total = items.reduce(\n+   (sum, item) =>\n+     sum + item.price * item.qty,\n+   0\n+ );':'cart.ts\n\n+ const total = items.reduce(\n+   (sum, item) => sum + item.price,\n+   0\n+ );';
        note.innerHTML=['','<p><strong>Quantity is missing.</strong> A pair of ₹400 items counts as ₹400 here. Multiply the unit price by the quantity before adding it to the total.</p>','<p><strong>Corrected total</strong> · 2 × ₹400 = ₹800. The example now accounts for each unit in the cart.</p>'][step];
        button.textContent=['Show review','Show suggested fix','Replay example'][step];
      }
      button.onclick=()=>{step=(step+1)%3;render()};render();
    }
  },
  sharevault:{
    title:'ShareVault',category:'File sharing & document Q&A',tech:['OpenRouter','LLM APIs','React','Express','MongoDB','AWS S3'],
    intro:'I built ShareVault to share documents with guests. It sends extracted text to OpenRouter for summaries, sensitive-data checks and questions about a file. The server checks permissions and expiry before issuing each S3 link.',
    repo:'sharevault',
    demo:'<h3>Try temporary access</h3><p>Set a lifetime for a sample file, then revoke access to see what a guest would see. This demo runs locally.</p><div class="choice" aria-label="Access duration"><button data-hours="1">1 hour</button><button data-hours="24">24 hours</button><button data-hours="168">7 days</button></div><div class="result" role="status" id="guest"></div><div class="inline"><a class="button primary" id="read" download="project-notes.txt">Download sample</a><button class="control" id="revoke">Revoke access</button></div>',
    setup(root){
      const guest=one('#guest',root),revoke=one('#revoke',root),read=one('#read',root);
      const durations=all('[data-hours]',root);
      const sample='data:text/plain;charset=utf-8,'+encodeURIComponent('ShareVault · Project notes\n\nExample only\nA guest link expires after a set time. Revoking the link stops future downloads without removing the original file.');
      let revoked=false, hours=24, expiry, timer;
      function setTime(h){
        hours=h;revoked=false;expiry=new Date(Date.now()+h*3600000);
        clearTimeout(timer);timer=setTimeout(render,h*3600000+50);render();
      }
      function render(){
        const expired=Date.now()>=expiry,disabled=revoked||expired;
        durations.forEach(btn=>btn.setAttribute('aria-pressed',String(!disabled&&Number(btn.dataset.hours)===hours)));
        guest.textContent='project-notes.txt · '+(revoked?'Access revoked':expired?'Link expired':'Accessible until '+expiry.toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}));
        if(disabled)read.removeAttribute('href');else read.href=sample;
        read.setAttribute('aria-disabled',String(disabled));
        revoke.textContent=disabled?'Restore access':'Revoke access';
      }
      read.onclick=e=>{if(revoked||Date.now()>=expiry){e.preventDefault();render()}};
      durations.forEach(b=>b.onclick=()=>setTime(Number(b.dataset.hours)));
      revoke.onclick=()=>{if(revoked||Date.now()>=expiry)setTime(hours);else{revoked=true;render()}};
      setTime(24);return ()=>clearTimeout(timer);
    }
  },
  bloemed:{
    title:'Bloemed',category:'Web development internship',tech:['HTML','SCSS','Bootstrap','JavaScript','Canvas'],
    intro:'I built a responsive catalog for Bloemed Pharmaceuticals. Visitors can browse products by category and explore the company’s domestic and international work. I added lazy loading to the product images and used Canvas for motion on the homepage.',
    repo:'bloemed-website',
    demo:'<h3>Homepage preview</h3><a class="bloe-view" href="assets/bloemed.webp" target="_blank" rel="noopener" aria-label="Open full-size homepage preview"><img width="1870" height="866" alt="Bloemed Pharmaceuticals homepage showing the product navigation and laboratory photography" src="assets/bloemed.webp"></a><p>Open the image for a full-size view.</p>'
  },
  cognora:{
    title:'Cognora AI', category:'MCA project · In progress',tech:['RAG','Vector search','TF-IDF','Cosine similarity'],
    intro:'My MCA project explores how to answer questions from course materials and cite the page behind each answer. The first step is finding the right passage.',
    demo:'<h3>Search sample notes</h3><p>Try the retrieval step on six passages. Your browser ranks the text using TF-IDF and cosine similarity. Results are excerpts from the notes.</p><form class="inline" id="lookup"><input name="query" aria-label="Search the notes" placeholder="Ask about vector search" required maxlength="130"><button class="control" type="submit">Search</button></form><button class="suggestion" data-query="What are embeddings?">What are embeddings?</button><button class="suggestion" data-query="How does RAG work?">How does RAG work?</button><button class="suggestion" data-query="How do citations help?">How do citations help?</button><div class="result" id="sources" aria-live="polite"></div>',
    setup(root){
      const notes=[
        ['An embedding represents the meaning of a piece of text as a list of numbers. Passages with similar meanings tend to have similar embeddings.',2],
        ['Chunking splits a long document into shorter passages. A small overlap between chunks can preserve context across a page break.',3],
        ['A vector search compares a question with indexed passages. Cosine similarity measures how closely two vectors point in the same direction.',4],
        ['Retrieval-augmented generation (RAG) starts by retrieving passages related to a question. A language model uses these passages to write an answer.',5],
        ['A grounded prompt tells the model to use only the supplied text. If the text lacks evidence, the model should say it cannot answer.',6],
        ['A citation links a statement to the passage and page it came from. Readers can open the source and verify that the evidence supports the statement.',8]
      ];
      const f=one('#lookup',root),results=one('#sources',root);
      const stop=new Set('an a the is it and from to in by as that can or if be for with on of have are do does how what why where this its most who all these using use about should i my'.split(' '));
      const tokenize=text=>(text.toLowerCase().match(/[a-z]+/g)||[]).filter(w=>w.length>1&&!stop.has(w)).map(w=>w.replace(/s$/,''));
      const documents=notes.map(([text])=>tokenize(text));
      const idf=new Map();
      for(const words of documents){
        for(const w of new Set(words))idf.set(w,(idf.get(w)||0)+1);
      }
      for(const [w,count] of idf)idf.set(w,1+Math.log((1+notes.length)/(1+count)));
      function unit(words){
        const terms=new Map();
        for(const w of words)if(idf.has(w))terms.set(w,(terms.get(w)||0)+idf.get(w));
        const length=Math.hypot(...terms.values())||1;
        return new Map([...terms].map(([w,tfidf])=>[w,tfidf/length]));
      }
      const index=documents.map(unit);
      const search=()=>{
        const query=unit(tokenize(f.query.value));
        const ranked=index.map((v,i)=>({i,score:[...query].reduce((sum,[term,weight])=>sum+weight*(v.get(term)||0),0)}))
          .filter(m=>m.score>0).sort((a,b)=>b.score-a.score).slice(0,2);
        results.replaceChildren();
        if(!ranked.length){
          results.textContent='I couldn’t find a source in these notes. Try “embeddings”, “RAG” or “citations”.';
          return;
        }
        for(const {i,score} of ranked){
          const [text,page]=notes[i],p=document.createElement('p'),source=document.createElement('small');
          p.textContent=text;
          source.textContent='Retrieval notes · page '+page+' · cosine similarity '+score.toFixed(2);
          p.append(source);results.append(p);
        }
      };
      f.onsubmit=e=>{e.preventDefault();search()};
      all('[data-query]',root).forEach(b=>b.onclick=()=>{f.query.value=b.dataset.query;search()});
    }
  }
};
let dispose,fromCard=false,previousAnchor="";
function route(){
  const key=location.hash.split('/')[1];
  if(!location.hash.startsWith('#project/')||!Object.hasOwn(cases,key)){
    if(project.open){fromCard=false;project.close()}
    return;
  }
  const data=cases[key];
  if(dispose)dispose();
  content.innerHTML='<article class="case"><div class="case-header"><div><h2 id="caseTitle">'+data.title+'</h2><small>'+data.category+'</small></div></div><p>'+data.intro+'</p><div class="chips">'+data.tech.join(' · ')+'</div><div class="demo">'+data.demo+'</div>'+(data.repo?'<a class="quiet" target="_blank" rel="noopener" href="'+repo+data.repo+'"><img class="brandicon" width="18" height="18" src="assets/icons/github.svg" alt="">View source on GitHub</a>':'')+'</article>';
  dispose=data.setup?.(content);
  if(!project.open)project.showModal();
  content.scrollTop=0;
}
document.addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#project/"]');
  if(!link)return;
  if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.button!==0)return;
  e.preventDefault();previousAnchor=location.hash;fromCard=true;
  history.pushState({project:link.hash.split('/')[1]},'',link.hash);
  route();
});
project.addEventListener('close',()=>{
  if(dispose)dispose();
  dispose=undefined;
  if(location.hash.startsWith('#project/')){
    if(fromCard){
      // Keep the previous section address even in embedded browsers without history traversal.
      const startingPoint=previousAnchor;
      history.back();
      setTimeout(()=>{
        if(!project.open&&location.hash.startsWith('#project/'))history.replaceState(null,'',location.pathname+location.search+startingPoint);
      },280);
    }
    else history.replaceState(null,'',location.pathname+location.search);
  }
  fromCard=false;
});
window.addEventListener('hashchange',route);
route();


// A second side for the portrait, with the same control on touch and keyboard.
const flipButton=one('.portrait');
flipButton.addEventListener('click',()=>{
  const flipped=flipButton.classList.toggle('flipped');
  flipButton.setAttribute('aria-label',flipped?'Show Shivam’s avatar':'Show Shivam’s photograph');
  flipButton.dispatchEvent(new CustomEvent('portraitflip',{detail:flipped}));
});
all('.art').forEach(art=>{
  art.addEventListener('pointermove',e=>{
    if(motion.matches||e.pointerType!=='mouse')return;
    const rect=art.getBoundingClientRect();
    art.style.setProperty('--tx',(0.5-(e.clientY-rect.top)/rect.height)*13+'deg');
    art.style.setProperty('--ty',((e.clientX-rect.left)/rect.width-.5)*14+'deg');
  });
  art.addEventListener('pointerleave',()=>{
    art.style.removeProperty('--tx');art.style.removeProperty('--ty');
  });
});


// Both titles occupy the same space. Leaving the introduction suspends the timer.
const headline=one('.headline-switch');
const controls=one('.role-controls');
const choices=all('.choice-role',controls);
const playback=one('.playback',controls);
let currentRole=0, roleTimer, inIntro=true, paused=motion.matches;
const roleDuration=4400;
let roleProgress;
function queueRole(){
  clearTimeout(roleTimer);
  roleProgress?.cancel();
  if(!paused && inIntro && !document.documentElement.classList.contains('introducing') && !document.hidden && !project.open && !contact.open){
    roleTimer=setTimeout(()=>displayRole(1-currentRole),roleDuration);
    if(!motion.matches){
      roleProgress=choices[currentRole].animate?.(
        [{backgroundSize:'0px 3px'},{backgroundSize:'32px 3px'}],
        {duration:roleDuration,easing:'linear',fill:'forwards'}
      );
    }
  }
}
function displayRole(index){
  if(index!==currentRole)headline.dispatchEvent(new CustomEvent('rolechange',{detail:index}));
  currentRole=index;
  headline.classList.toggle('ai',index===1);
  headline.setAttribute('aria-label','Show '+choices[1-index].getAttribute('aria-label'));
  choices.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===index)));
  queueRole();
}
function setPlayback(shouldPause){
  paused=shouldPause;
  playback.setAttribute('aria-label',paused?'Play role animation':'Pause role animation');
  playback.classList.toggle('paused',paused);
  queueRole();
}
controls.hidden=false;
headline.addEventListener('click',()=>displayRole(1-currentRole));
choices.forEach((el,i)=>el.addEventListener('click',()=>displayRole(i)));
playback.addEventListener('click',()=>setPlayback(!paused));
document.addEventListener('visibilitychange',queueRole);
document.addEventListener('introready',queueRole);
motion.addEventListener('change',()=>setPlayback(motion.matches));
for(const d of [project,contact]){
  d.addEventListener('close',queueRole);
  d.addEventListener('toggle',queueRole);
}
if('IntersectionObserver' in window){
  new IntersectionObserver(([entry])=>{
    inIntro=entry.isIntersecting;
    queueRole();
  }).observe(headline);
}
setPlayback(paused);
