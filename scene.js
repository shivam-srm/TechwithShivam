// Keys stay native DOM buttons for touch, keyboard navigation and screen readers.
// Project their labels onto the keycaps when hardware rendering is available.
const board = document.querySelector('#board');
const buttons = [...board.querySelectorAll('[data-tech]')];
const info = document.querySelector('#tech-info');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const webExamples = [
  ['I built ShareVault’s upload flow with progress feedback, file previews and guest access controls.', 'ShareVault', 'sharevault'],
  ['I’m using Next.js to bring sign-in and the repository dashboard together in ReviewPilot.', 'ReviewPilot', 'reviewpilot'],
  ['I use TypeScript to describe the data that moves between ReviewPilot’s dashboard and the GitHub API.', 'ReviewPilot', 'reviewpilot'],
  ['I used JavaScript and Canvas to animate the Bloemed homepage and load catalog images as visitors scroll.', 'Bloemed', 'bloemed'],
  ['In ShareVault, the server checks who can read a file and when their link expires before granting access.', 'ShareVault', 'sharevault'],
  ['ShareVault keeps the file owner, sharing permissions and expiry time in MongoDB. The file itself lives in S3.', 'ShareVault', 'sharevault'],
  ['ShareVault stores uploads in S3. A guest gets a short-lived download link after the server checks their access.', 'ShareVault', 'sharevault'],
  ['I built this keyboard for my portfolio. Each key is a rounded 3D mesh with a real button positioned over it. Devices without WebGL use a CSS version.', 'Back to the introduction', null]
];
const aiExamples = [
  [info.querySelector('p').textContent, 'ShareVault', 'sharevault', 'OpenRouter'],
  ['For Cognora, I’m building retrieval-augmented generation around course PDFs. Try the retrieval step to see which passage would go into the model’s prompt.', 'Cognora AI', 'cognora', 'RAG'],
  ['ShareVault asks the model for a structured response with a summary and risk level. For Q&A, the prompt limits the answer to the selected file.', 'ShareVault', 'sharevault', 'Prompt engineering'],
  ['I’m exploring semantic search for Cognora. An embedding turns each passage into a vector so a question can match a related passage even when the wording differs.', 'Cognora AI', 'cognora', 'Embeddings'],
  ['My design for ReviewPilot uses Atlas Vector Search to find related code outside the changed lines. That context could help a reviewer spot a missing check.', 'ReviewPilot', 'reviewpilot', 'MongoDB Atlas Vector Search'],
  ['For ReviewPilot, I’m exploring how Gemini can explain a pull request bug in plain language. The example shows why a checkout total misses an item.', 'ReviewPilot', 'reviewpilot', 'Gemini'],
  ['I’m designing ReviewPilot’s model interface with the Vercel AI SDK. The review needs to return a file, an affected line and a suggested fix.', 'ReviewPilot', 'reviewpilot', 'Vercel AI SDK'],
  ['For ReviewPilot, I’m mapping a workflow that reads a diff, looks up related files and drafts a comment for a developer to check.', 'ReviewPilot', 'reviewpilot', 'Agentic workflows']
];
const layouts={
  ai:buttons.map(el=>[el.dataset.tech,el.querySelector('img').getAttribute('src')]),
  web:[['React','react'],['Next.js','nextdotjs'],['TypeScript','typescript'],['JavaScript','javascript'],['Node.js','nodedotjs'],['MongoDB','mongodb'],['AWS S3','amazonwebservices'],['Three.js','threedotjs']].map(([label,icon])=>[label,'assets/icons/'+icon+'.svg'])
};
let examples=aiExamples;
const layoutButtons=[...document.querySelectorAll('[data-layout]')];
layoutButtons.forEach(button=>button.addEventListener('click',()=>{
  const layout=button.dataset.layout;
  if(button.getAttribute('aria-pressed')==='true')return;
  examples=layout==='ai'?aiExamples:webExamples;
  layoutButtons.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
  layouts[layout].forEach(([label,path],i)=>{
    const el=buttons[i];
    el.dataset.tech=label;
    el.title=examples[i][3]||label;
    el.querySelector('span').textContent=label;
    el.querySelector('img').src=path;
    if(!reduced.matches)el.querySelector('img').animate?.([{transform:'translateY(-5px)',opacity:0},{transform:'translateY(0)',opacity:1}],{duration:280,delay:i*26,fill:'backwards'});
  });
  selectKey(0);
}));
let selected = 0, hover = -1, pressing = -1;
let aimX=0, aimY=0, refresh=()=>{
  board.style.setProperty('--board-x',14-aimY*10+'deg');
  board.style.setProperty('--board-y',aimX*12+'deg');
};
function selectKey(index) {
  selected=index;
  buttons.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
  const [detail,label,path]=examples[index];
  info.querySelector('h3').textContent=examples[index][3]||buttons[index].dataset.tech;
  info.querySelector('p').textContent=detail;
  const link=info.querySelector('a');
  link.href=path?'#project/'+path:'#top';
  link.textContent=path?'Explore '+label:label;
  if(path)link.setAttribute('aria-haspopup','dialog');
  else link.removeAttribute('aria-haspopup');
  if (!reduced.matches) info.animate?.([{opacity:.55,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:250,easing:'ease-out'});
  refresh();
}
buttons.forEach((el,i)=>{
  el.title=examples[i][3]||el.dataset.tech;
  el.addEventListener('click',()=>selectKey(i));
  el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=i;refresh()}});
  el.addEventListener('pointerleave',()=>{hover=-1;pressing=-1;refresh()});
  el.addEventListener('pointerdown',()=>{pressing=i;refresh()});
  el.addEventListener('keydown',e=>{
    const positions={ArrowLeft:(i+7)%8,ArrowRight:(i+1)%8,ArrowDown:(i+4)%8,ArrowUp:(i+4)%8,Home:0,End:7};
    if(Object.hasOwn(positions,e.key)){
      e.preventDefault();buttons[positions[e.key]].focus();selectKey(positions[e.key]);
    }
  });
});
for(const name of ['pointerup','pointercancel'])window.addEventListener(name,()=>{if(pressing!==-1){pressing=-1;refresh()}});
board.addEventListener('pointermove',e=>{
  if(reduced.matches||e.pointerType!=='mouse')return;
  const r=board.getBoundingClientRect();
  aimX=(e.clientX-r.left)/r.width-.5;aimY=(e.clientY-r.top)/r.height-.5;refresh();
});
board.addEventListener('pointerleave',()=>{aimX=aimY=0;refresh()});
async function build(){
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!gl)return;
  const T=await import('./assets/3d.js');
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:true});
  const scene=new T.Scene(), group=new T.Group();
  const camera=new T.OrthographicCamera(-2.53,2.53,2.53/1.68,-2.53/1.68,.1,20);
  camera.position.z=9;camera.updateMatrixWorld();
  group.rotation.set(-.36,0,.07);
  scene.add(group,new T.HemisphereLight(0xffffff,0x696972,1.75));
  function light(x,y,z,intensity){
    const l=new T.DirectionalLight(0xffffff,intensity);l.position.set(x,y,z);scene.add(l);
  }
  light(-3,4,5,2.45);light(3,1,-2,1.25);
  function solid(geometry,color,z) {
    const material=new T.MeshStandardMaterial({color,roughness:.62,metalness:.09});
    const mesh=new T.Mesh(geometry,material);
    mesh.position.z=z;group.add(mesh);return mesh;
  }
  solid(new T.RoundedBoxGeometry(4.48,2.41,.35,4,.14),0x363638,-.19);
  solid(new T.RoundedBoxGeometry(4.265,2.19,.11,3,.055),0x101011,-.035);
  const capShape=new T.RoundedBoxGeometry(.955,.955,.355,4,.102);
  const keys=buttons.map((_,i)=>{
    const key=solid(capShape,0x434346,.19);
    key.position.set((i%4-1.5)*1.04,i<4?.52:-.52,i===selected?.09:.19);
    return key;
  });
  const point=new T.Vector3();
  let pending=0,visible=true,failed=false;
  function render(){
    pending=0;
    if(!visible||failed)return;
    let moving=false;
    function smooth(value,target) {
      if(reduced.matches||Math.abs(target-value)<.0007)return target;
      moving=true;
      return value+(target-value)*.23;
    }
    group.rotation.x=smooth(group.rotation.x,-.36-aimY*.17);
    group.rotation.y=smooth(group.rotation.y,aimX*.24);
    keys.forEach((key,i)=>{
      key.position.z=smooth(key.position.z,pressing===i?.045:i===selected?.09:i===hover?.235:.19);
      key.material.color.setHex(i===selected?0xe0003d:i===hover?0x5b5b5c:0x424245);
    });
    renderer.render(scene,camera);
    keys.forEach((key,i)=>{
      point.set(0,0,.1775).applyMatrix4(key.matrixWorld).project(camera);
      buttons[i].style.setProperty('--cx',(point.x+1)*50+'%');
      buttons[i].style.setProperty('--cy',(1-point.y)*50+'%');
    });
    if(moving)refresh();
  }
  function size(){
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    renderer.setSize(board.clientWidth,board.clientHeight,false);
    render();
  }
  refresh=()=>{if(!pending&&visible&&!failed)pending=requestAnimationFrame(render)};
  size();
  canvas.setAttribute('aria-hidden','true');board.prepend(canvas);
  board.classList.add('webgl');
  const resize=new ResizeObserver(size);
  const watch=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()});
  resize.observe(board);watch.observe(board);
  canvas.addEventListener('webglcontextlost',()=>{
    failed=true;resize.disconnect();watch.disconnect();canvas.remove();board.classList.remove('webgl');
  },{once:true});
}
if('IntersectionObserver' in window && 'ResizeObserver' in window){
  const observer=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)return;
    observer.disconnect();
    build().catch(()=>{board.classList.remove('webgl');board.querySelector('canvas')?.remove()});
  },{rootMargin:'350px'});
  observer.observe(board);
}
