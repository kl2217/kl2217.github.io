// Stories written by the person's own AI: a template to copy, and the pasted answer turned into a trip
{
// The named place decides. The position only tells places with the same name apart, and with no name it stands in for one.
const template=(lat,lon,m,wish='',place='')=>{const at=Number.isFinite(lat)&&Number.isFinite(lon)?`${lat}, ${lon} (within ${m} m)`:'';return`I want to film a short video on my phone about one place.
${place?`The place: ${place}`:'The place: the one I am standing at.'}${at?`
My position: ${at}`:''}${wish?`
I am interested in: ${wish}`:''}

First search the web and pinpoint that exact place.
${place?`- The name decides. It was typed or spoken quickly, so allow for small spelling mistakes.${at?' If several places have this name, take the one closest to my position. If the closest one is far away, I am planning ahead, so still use it.':''}
- If you can't find it, or can't tell which one I mean, stop and ask me one short question. Do not pick another place.`
:`- If I added a photo, use it with my position to tell which place it is.
- If my position is not clearly at a park, museum, landmark or other place worth a video, stop and ask me what the place is. Do not pick another place nearby.`}
Then make the whole story about that place. Pick 2 to 4 spots inside it or right at its entrance. Use only facts you found on real pages, and leave out anything you are not sure of. Give exact coordinates for each spot. Warn me about danger, closed areas, opening hours or rules against filming.

Answer with one code block of JSON and nothing else, in exactly this shape:
{"story":1,
"name":"the real name of the place",
"town":"town or neighborhood",
"note":"one sentence about why it is worth it",
"rule":"one safety or filming rule, or an empty string",
"intro":"welcome, 50 to 80 spoken words",
"back":"one sentence of advice before leaving",
"places":[{
 "name":"name of the spot",
 "lat":0.0,"lon":0.0,
 "hint":"5 to 8 words",
 "go":"how to walk there",
 "face":"where to stand and look",
 "say":"the story, 100 to 140 spoken words",
 "line":"one sentence I can say to the camera",
 "shots":[["shot name","how to film it, one sentence"],["shot name","how to film it"]]}]}

Write for the ear: plain words, short sentences, no lists, no links and no source marks inside the text.`};

const bad=say=>Object.assign(new Error(say),{say});
const far=(a,b)=>Math.hypot((a[0]-b[0])*111.2,(a[1]-b[1])*111.32*Math.cos(a[0]*Math.PI/180));
// Phones like to curl the quotes, and some AIs add words or source marks around the answer
function read(text){const i=text.indexOf('{'),j=text.lastIndexOf('}');if(i<0||j<i)throw bad('That is not the story yet. If your AI asked you a question, answer it there first. Then copy its whole answer and paste again.');
  const raw=text.slice(i,j+1);for(const t of[raw,raw.replace(/[\u201c\u201d]/g,'"'),raw.replace(/,\s*([}\]])/g,'$1')])try{return JSON.parse(t)}catch{}
  throw bad('The answer is incomplete. Ask your AI to send the whole code block again, then paste it.')}
const say=(v,max)=>typeof v==='string'?v.replace(/\[[^\]]*\]\([^)]*\)|\u3010[^\u3011]*\u3011|\[\d+\]|https?:\/\/\S+/g,'').replace(/\s+/g,' ').trim().slice(0,max):'';
// near: how many km a place may be from the person. With a named place it may be anywhere, because the person can plan ahead.
function build(text,here,near=30){const a=read(text),need=(v,max,what)=>{const s=say(v,max);if(!s)throw bad(`The answer has no ${what}. Ask your AI to fill in every part and send it again.`);return s};
  const list=(Array.isArray(a.places)?a.places:[]).slice(0,5);if(!list.length)throw bad('The answer has no places in it. Ask your AI to send it again.');
  const id='my'+Date.now().toString(36),places=list.map((p,n)=>{const lat=+p?.lat,lon=+p?.lon,name=need(p?.name,60,'name for a place');
    if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>85||Math.abs(lon)>180||!lat&&!lon)throw bad(`There is no position for ${name}. Ask your AI for exact coordinates and send it again.`);
    if(here&&far(here,[lat,lon])>near)throw bad(`${name} is ${(far(here,[lat,lon])/1.609).toFixed(1)} miles from you, so it is not the place you are at. Type the name of the place above and make the story again.`);
    return{name,lat,lon,no:n+1,hint:say(p.hint,90),go:say(p.go,400),face:say(p.face,300),say:need(p.say,2500,'story for '+name),line:say(p.line,300),
      shots:(Array.isArray(p.shots)?p.shots:[]).slice(0,6).map((s,k)=>({id:`${id}-${n+1}-${k}`,t:say(s?.[0],60)||'Shot',d:say(s?.[1],300),len:'10 to 15 seconds',cam:'iPhone',must:0}))}});
  if(places.some(p=>far([places[0].lat,places[0].lon],[p.lat,p.lon])>10))throw bad('The places are too far apart, so a position is probably wrong. Ask your AI to check the coordinates.');
  const rule=say(a.rule,300),intro=need(a.intro,1500,'welcome');
  return{stop:{id,name:need(a.name,40,'name'),line:say(a.town,50)||'Your story',note:say(a.note,200),mins:'',loose:1,here:1,own:1,drive:[],dest:'',rule,intro,back:say(a.back,400)||'Check that you have at least one clip of every place.',places,extra:{},audio:[`${id}-0`,...places.map((_,n)=>`${id}-${n+1}`)],bytes:0},
    dot:[Math.round((places[0].lon+73.5)*752.41),Math.round((41.2-places[0].lat)*1000)]}}

// Map tiles, read just enough to draw streets, water, parks and buildings
function tile(buf){const b=new Uint8Array(buf),td=new TextDecoder();let p=0;
  const num=()=>{let r=0,m=1,c;do{c=b[p++];r+=(c&127)*m;m*=128}while(c>127);return r};
  const each=(end,f)=>{while(p<end){const k=num(),n=k>>3,w=k&7;if(w===2){const len=num(),e=p+len;f(n,e,len);p=e}else if(w===0)f(n,null,num());else p+=w===1?8:4}};
  const nums=end=>{const a=[];while(p<end)a.push(num());return a},out={};
  each(b.length,(n,end)=>{if(n!==3||end==null)return;const L={keys:[],vals:[],fs:[],ext:4096};let name='';
    each(end,(n,e,v)=>{if(n===1)name=td.decode(b.subarray(p,e));else if(n===3)L.keys.push(td.decode(b.subarray(p,e)));else if(n===5)L.ext=v;
      else if(n===4){let x=null;each(e,(n,e2)=>{if(n===1&&e2!=null)x=td.decode(b.subarray(p,e2))});L.vals.push(x)}
      else if(n===2){const f={tags:[],type:0,g:[]};each(e,(n,e2,v)=>{if(n===2)f.tags=nums(e2);else if(n===3)f.type=v;else if(n===4)f.g=nums(e2)});L.fs.push(f)}});
    out[name]=L.fs.map(f=>{const o={};for(let i=0;i<f.tags.length;i+=2)o[L.keys[f.tags[i]]]=L.vals[f.tags[i+1]];
      const lines=[];let x=0,y=0,i=0,l;const z=v=>v%2?-(v+1)/2:v/2;
      while(i<f.g.length){const c=f.g[i]&7,n=f.g[i++]>>3;if(c===7){l?.push(l[0]);continue}for(let k=0;k<n;k++){x+=z(f.g[i++]);y+=z(f.g[i++]);if(c===1)lines.push(l=[]);l.push([x/L.ext,y/L.ext])}}
      return{o,type:f.type,lines}})});
  return out}
const Z=14,tx=lon=>(lon+180)/360*2**Z,ty=lat=>{const s=Math.sin(lat*Math.PI/180);return(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*2**Z};
async function map(places,origin='https://tiles.openfreemap.org/planet'){
  const a=places[0],size=40075017*Math.cos(a.lat*Math.PI/180)/2**Z,X=q=>[(tx(q.lon)-tx(a.lon))*size,(ty(q.lat)-ty(a.lat))*size],at=places.map(X),m=260;
  const bb=[Math.min(...at.map(p=>p[0]))-m,Math.min(...at.map(p=>p[1]))-m,Math.max(...at.map(p=>p[0]))+m,Math.max(...at.map(p=>p[1]))+m].map(Math.round);
  const pts=places.map((q,i)=>({n:q.name,x:Math.round(at[i][0]),y:Math.round(at[i][1]),lat:q.lat,lon:q.lon})),M={bb,water:'',park:'',bld:'',big:'',mid:'',foot:'',rail:'',labels:[],pts:[{...pts[0]},...pts],legs:[]};
  const x0=Math.floor(tx(a.lon)+bb[0]/size),x1=Math.floor(tx(a.lon)+bb[2]/size),y0=Math.floor(ty(a.lat)+bb[1]/size),y1=Math.floor(ty(a.lat)+bb[3]/size);
  if((x1-x0+1)*(y1-y0+1)>9)return M;
  const url=(await(await fetch(origin)).json()).tiles[0],jobs=[],seen={};
  for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)jobs.push([x,y]);
  const got=[];while(jobs.length)got.push(...await Promise.all(jobs.splice(0,4).map(([x,y])=>fetch(url.replace('{z}',Z).replace('{x}',x).replace('{y}',y)).then(async r=>r.ok?[x,y,tile(await r.arrayBuffer())]:null))));
  for(const t of got.filter(Boolean)){const[x,y,L]=t,ox=(x-tx(a.lon))*size,oy=(y-ty(a.lat))*size;
    const put=(k,f)=>{for(const l of f.lines){const q=l.map(([u,v])=>[Math.round(ox+u*size),Math.round(oy+v*size)]);if(q.length<2||q.every(c=>c[0]<bb[0]-60)||q.every(c=>c[0]>bb[2]+60)||q.every(c=>c[1]<bb[1]-60)||q.every(c=>c[1]>bb[3]+60))continue;M[k]+='M'+q.map(c=>c.join(' ')).join('L')+(f.type===3?'Z':'')}};
    for(const f of L.water||[])put('water',f);for(const f of L.park||[])put('park',f);
    for(const f of L.landcover||[])if(/^(wood|grass)$/.test(f.o.class))put('park',f);
    for(const f of L.landuse||[])if(/^(cemetery|playground|pitch)$/.test(f.o.class))put('park',f);
    for(const f of L.building||[])put('bld',f);
    for(const f of L.transportation||[]){const c=f.o.class||'';if(f.type!==2)continue;put(/^(rail|transit)$/.test(c)?'rail':/^(motorway|trunk|primary|secondary|tertiary)$/.test(c)?'big':/^(path|track)$/.test(c)?'foot':'mid',f)}
    for(const f of L.transportation_name||[]){const n=f.o['name:en']||f.o.name;if(!n||f.type!==2)continue;for(const l of f.lines){const q=l.map(([u,v])=>[ox+u*size,oy+v*size]);let len=0;for(let i=1;i<q.length;i++)len+=Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]);
      if(len<110||len<(seen[n]?.len||0))continue;let i=1,g=0;for(let s=0;i<q.length-1;i++){g=Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]);if(s+g>len/2)break;s+=g}
      const[a,b]=[q[i-1],q[i]],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;if(mx<bb[0]||mx>bb[2]||my<bb[1]||my>bb[3])continue;let r=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;r=r>90?r-180:r<-90?r+180:r;seen[n]={len,l:[n.slice(0,40),Math.round(mx),Math.round(my),Math.round(r)]}}}}
  M.labels=Object.values(seen).sort((a,b)=>b.len-a.len).slice(0,14).map(s=>s.l);return M}

// The phone reads the words aloud, sentence by sentence, because long texts get cut off
const voice={on:false,list:[],i:0,run:0,supported:'speechSynthesis'in window,
  best(){const l=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang)&&v.localService!==false);return l.find(v=>/premium|enhanced/i.test(v.name+v.voiceURI))||l.find(v=>/^en.US/i.test(v.lang)&&/samantha|ava|evan|nathan|joelle|zoe/i.test(v.name))||l.find(v=>v.default)||l[0]},
  set(id,text){if(this.id===id)return;this.stop();this.id=id;this.i=0;this.list=text.match(/[^.!?]+[.!?]+["')]*\s*|[^.!?]+$/g)||[text]},
  play(change){const run=++this.run;this.on=true;if(this.i>=this.list.length)this.i=0;
    const next=()=>{if(run!==this.run)return;if(this.i>=this.list.length){this.on=false;this.i=0;change();return}
      const u=new SpeechSynthesisUtterance(this.list[this.i]);u.lang='en-US';const v=this.best();if(v)u.voice=v;u.rate=.97;u.onend=()=>{if(run!==this.run)return;this.i++;change();next()};u.onerror=()=>{if(run!==this.run)return;this.on=false;change('This phone could not read it aloud. The words are below.')};this.u=u;speechSynthesis.speak(u)};
    next();change()},
  stop(){this.run++;this.on=false;if(this.supported)speechSynthesis.cancel()}};
window.makeStory={template,build,far,map,tile,voice};
}
