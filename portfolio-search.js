// Search curated notes in the browser and return only their authored text and links.
const links={
 'ShareVault':'#project/sharevault','ReviewPilot':'#project/reviewpilot','Bloemed':'#project/bloemed','Cognora AI':'#project/cognora',
 Timeline:'#internships',Education:'#milestones','Selected work':'#work',About:'#about',Skills:'#skills','Draw a digit':'#digits',
 'Résumé':'Shivam_Rai_Resume.pdf',Email:'mailto:shivamrai83170@gmail.com',GitHub:'https://github.com/shivam-srm',
 LinkedIn:'https://www.linkedin.com/in/shivam-rai654/'
};
const notes=[
 ['AI projects','ai artificial intelligence machine learning genai generative llm models build projects built tools openrouter',
  'I use OpenRouter in ShareVault for summaries and questions about uploaded files. I’m also building Cognora AI for source-backed study notes and ReviewPilot for code reviews.',
  ['ShareVault','Cognora AI','ReviewPilot']],
 ['ShareVault','sharevault share vault file upload secure sharing expiry expires guest access private permissions sensitive documents summaries summarization files openrouter aws s3 security work',
  'ShareVault lets you share a file with a guest, set an expiry and revoke access. My Express server checks access before creating a temporary S3 link. OpenRouter powers document summaries and Q&A.',
  ['ShareVault','GitHub']],
 ['ReviewPilot','reviewpilot review pilot pr pull requests diffs reviewer code bugs checkout review coding developer',
  'I’m building a dashboard for reviewing GitHub pull requests. The portfolio demo walks through a checkout bug, explains why the total is wrong and shows a suggested fix.',
  ['ReviewPilot']],
 ['Cognora AI','cognora rag citations retrieval augmented generation source notes pdf research academic student embeddings vectors answer sources studying project master final year knowledge learning',
  'Cognora AI is my MCA project in progress. I want students to trace each answer to the exact page in their course material. You can try the retrieval step on six passages.',
  ['Cognora AI']],
 ['Internships','intern interned internships experience work history employers previous past companies career kaam industry roles employer worked',
  'I built a product catalog as a web development intern at Bloemed Pharmaceuticals. At Reflex Drive, I tested hardware components and verified fixes with engineers as a QA intern.',
  ['Timeline','Résumé']],
 ['Bloemed Pharmaceuticals','bloemed pharma pharmaceuticals pharmaceutical catalog category products company website frontend motion client animation canvas',
  'I built a responsive product catalog with HTML, SCSS, Bootstrap and JavaScript. I added lazy loading for product images and a Canvas animation on the homepage.',
  ['Bloemed','Timeline']],
 ['Reflex Drive','reflex drive qa quality assurance testing hardware test defect verification components',
  'As a QA intern at Reflex Drive, I tested hardware components, documented defects and worked with engineers to verify fixes.',
  ['Timeline','Résumé']],
 ['Education','education college studying university graduate graduation degree qualification studies school academics study mca bca srm master bachelor year 2027 chennai padhaai padhai',
  'I completed my BCA at Shri Ramswaroop Memorial College in 2025. I’m now pursuing an MCA at SRM Institute of Science and Technology in Chennai and expect to graduate in 2027.',
  ['Education','Résumé']],
 ['Working together','available availability join joining job jobs looking seeking hiring hire freelance paid openings internship start immediately opportunity roles fulltime open work collaborate recruitment kab',
  'I’m available for paid internships, full-time software roles and freelance web projects. I can start immediately. Email me the role or a short project brief.',
  ['Email','Résumé']],
 ['Tech stack','stack technologies skills tech frameworks languages tools mern frontend backend developer programming react next node tailwind typescript javascript python express mongodb java sql database docker git cloud',
  'I build interfaces with React, Next.js and TypeScript. My backend work uses Node.js, Express and MongoDB. I use S3 for file storage, Python for data work and OpenRouter for language models.',
  ['Skills','Résumé']],
 ['Contact','contact connect email reach mail address talk linkedin message touch sampark',
  'Email me at shivamrai83170@gmail.com or connect with me on LinkedIn. You can also browse my public work on GitHub.',
  ['Email','LinkedIn','GitHub']],
 ['Source code','github repository repos repositories source open links account',
  'My GitHub handle is shivam-srm. ShareVault and ReviewPilot both have public repositories linked from their project pages.',
  ['GitHub','ShareVault','ReviewPilot']],
 ['Résumé','resume curriculum vitae cv download qualifications',
  'My résumé covers my education, internships, projects and technical skills.',
  ['Résumé']],
 ['About Shivam','who shivam rai name about introduce introduction yourself location based live city hometown lucknow india from bio background kaun kahan',
  'I’m Shivam Rai, a full-stack developer and AI engineer from Lucknow. I study in Chennai and build tools for document search and code review.',
  ['About','Skills']],
 ['Handwriting recognition','mnist digit recognition classifier neural network handwriting handwritten draw playground learning accuracy prediction trained scores classify number drawing',
  'The model converts a sketch into 784 numbers. Two hidden layers transform those values into scores for ten digits. It classified 1,434 of 1,500 held-out MNIST examples correctly.',
  ['Draw a digit']],
 ['Selected work','projects built build created portfolio proud best applications apps example latest project personal products bana banaya banaye',
  'ShareVault is my file-sharing and document Q&A app. I’m working on ReviewPilot and Cognora AI, and I built the catalog for Bloemed Pharmaceuticals.',
  ['Selected work','ShareVault','ReviewPilot']]
];
const stop=new Set('a about also am an and are as at be by can could did do does for from get had has have he her his how i in is it its me my of on out please some tell that the their there they this to use used using was what when where which will with would you your ke kehte hai mein mai ka ki ko se ye kya mujhe batao bataoo'.split(' '));
function words(text){
  return [...new Set((text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/\b(?:ai|artificial intelligence)\b/g,'ai')
    .replace(/full[ -]time/g,'fulltime').replaceAll('.js','').match(/[a-z0-9]+/g)||[]).filter(x=>!stop.has(x)))];
}
const rows=notes.map(([title,terms,body,tags])=>({title,body,tags,words:words(terms)}));
const counts=new Map();
rows.forEach(r=>r.words.forEach(w=>counts.set(w,(counts.get(w)||0)+1)));
const pairs=w=>Array.from({length:w.length-1},(_,i)=>w.slice(i,i+2));
function similar(a,b){
  if(a===b)return 1;
  if(Math.min(a.length,b.length)<5||Math.abs(a.length-b.length)>2)return 0;
  const terms=pairs(a),target=new Set(pairs(b));
  const score=terms.filter(t=>target.has(t)).length*2/(a.length+b.length-2);
  return score>=.72?score*.8:0;
}
export function retrieve(text){
  let keys=words(text);
  if(keys.length>1)keys=keys.filter(w=>!['shivam','rai'].includes(w));
  if(!keys.length&&/\b(?:about|who|where|shivam)\b/i.test(text))keys.push('bio');
  const candidates=rows.map(row=>{
    let score=0;
    for(const key of keys){
      const weight=1+Math.log((rows.length+1)/(1+(counts.get(key)||0)));
      score+=weight*Math.max(...row.words.map(term=>similar(key,term)));
      if(['sharevault','reviewpilot','cognora','bloemed','reflex','mnist'].includes(key)&&row.words.includes(key))score+=9;
    }
    if(row.title==='Selected work'&&!keys.includes('ai')&&keys.some(k=>['projects','project','built','build','apps','portfolio'].includes(k)))score+=2;
    if(row.title==='Working together'&&keys.some(k=>['looking','available','hire','hireable','job','jobs','hiring','open','join'].includes(k)))score+=5;
    if(row.title==='Internships'&&keys.includes('work')&&!keys.includes('available'))score+=1;
    if(row.title==='Tech stack'&&keys.some(k=>['skills','tech','stack','technologies','tools','languages'].includes(k)))score+=3;
    return {row,score};
  }).sort((a,b)=>b.score-a.score);
  let hit=candidates[0].row;
  if(candidates[0].score<1.45||(keys.length===1&&['role','developer'].includes(keys[0])))hit={
    title:'No matching note',body:'I couldn’t find that in the portfolio. Try a project name, a skill or a question about my internships.',tags:['Selected work','Résumé']
  };
  return {title:hit.title,body:hit.body,links:hit.tags.map(label=>[label,links[label]])};
}
