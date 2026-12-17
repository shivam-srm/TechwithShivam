// Normalized strokes remain independent of device pixel density.
export const examples=[
  [[ [.23,.26],[.31,.237],[.49,.23],[.727,.23],[.76,.24],[.68,.334],[.555,.49],[.46,.65],[.408,.76],[.394,.815] ]],
  [[ [.306,.274],[.369,.228],[.496,.2],[.614,.21],[.679,.259],[.697,.333],[.648,.414],[.558,.47],[.456,.496],[.545,.49],[.646,.513],[.71,.585],[.715,.656],[.676,.731],[.568,.793],[.45,.818],[.363,.808],[.29,.769] ]],
  [[ [.57,.212],[.497,.20],[.415,.22],[.33,.29],[.272,.416],[.255,.568],[.28,.69],[.346,.77],[.432,.804],[.518,.795],[.602,.736],[.676,.627],[.711,.49],[.714,.381],[.681,.282],[.621,.221],[.545,.204],[.48,.211] ]],
  [[ [.278,.32],[.331,.256],[.411,.21],[.518,.194],[.613,.204],[.68,.259],[.689,.323],[.652,.418],[.548,.525],[.409,.648],[.296,.742],[.27,.772],[.352,.776],[.508,.765],[.65,.757],[.753,.77] ]],
  [[ [.35,.20],[.308,.32],[.26,.467],[.249,.537],[.337,.554],[.561,.557],[.745,.556] ],[ [.625,.204],[.615,.38],[.598,.558],[.582,.735],[.574,.83] ]],
  [[ [.535,.181],[.522,.246],[.502,.389],[.481,.552],[.46,.73],[.45,.81] ]]
];
export function raster(strokes){
  const points=strokes.flat();
  if(!points.length)return null;
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  for(const [x,y] of points){
    x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
  }
  const span=Math.max(x1-x0,y1-y0);
  if(span<.052)return null;
  const scale=17.4/span,cx=(x0+x1)*.5,cy=(y0+y1)*.5;
  const buf=new Float32Array(784);
  function stamp(x,y){
    const i=Math.floor(x),j=Math.floor(y);
    for(let row=j-2;row<=j+2;row++)for(let col=i-2;col<=i+2;col++){
      const k=row*28+col;
      const v=Math.min(1,1.89-Math.hypot(x-col,y-row));
      if(v>buf[k])buf[k]=v;
    }
  }
  for(const line of strokes){
    let prev;
    for(const [a,b] of line){
      const x=13.5+(a-cx)*scale,y=13.5+(b-cy)*scale;
      if(prev){
        const dx=x-prev[0],dy=y-prev[1],n=Math.ceil(Math.hypot(dx,dy)*3);
        for(let i=1;i<n;i++)stamp(prev[0]+dx*i/n,prev[1]+dy*i/n);
      }
      stamp(x,y);prev=[x,y];
    }
  }
  let sx=0,sy=0,total=0;
  for(let k=0;k<784;k++){sx+=(k%28)*buf[k];sy+=Math.floor(k/28)*buf[k];total+=buf[k]}
  if(!total)return null;
  const ox=Math.round(13.5-sx/total),oy=Math.round(13.5-sy/total);
  const out=new Float32Array(784);
  for(let k=0;k<784;k++){
    const x=k%28+ox,y=Math.floor(k/28)+oy;
    if(x>=0&&x<28&&y>=0&&y<28)out[y*28+x]=buf[k];
  }
  return out;
}
export function digitModel(buffer){
  if(buffer.byteLength!==84324)throw Error('Invalid digit weights');
  let offset=0;
  const view=new DataView(buffer);
  function number(){const v=view.getFloat32(offset,true);offset+=4;return v}
  function layer(inputs,outputs){
    const scale=number(),bias=Float32Array.from({length:outputs},number);
    const q=new Int8Array(buffer,offset,inputs*outputs);
    offset+=q.byteLength;
    const weights=Float32Array.from(q,v=>v*scale);
    return data=>{
      const out=bias.slice();
      for(let i=0;i<inputs;i++)if(data[i]>0){
        for(let j=0;j<outputs;j++)out[j]+=data[i]*weights[i*outputs+j];
      }
      return out;
    };
  }
  const first=layer(784,100),second=layer(100,48),final=layer(48,10);
  return x=>{
    const logits=final(second(first(x))),peak=Math.max(...logits);
    const probs=Array.from(logits,v=>Math.exp(v-peak));
    const sum=probs.reduce((s,v)=>s+v,0);
    return probs.map((value,digit)=>({digit,score:value/sum})).sort((a,b)=>b.score-a.score);
  };
}
