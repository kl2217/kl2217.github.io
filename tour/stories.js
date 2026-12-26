// Stories made on the spot: fetched on request, unlocked with this person's code, then kept on this phone
{
const get=k=>localStorage.getItem('story-'+k),set=(k,v)=>localStorage.setItem('story-'+k,v);
const te=new TextEncoder(),td=new TextDecoder(),sound=new Map();
const clean=c=>c.toUpperCase().replace(/[^A-Z0-9]/g,'');
const fail=say=>Object.assign(new Error(say),{say});
async function keyFor(code,salt){const k=await crypto.subtle.importKey('raw',te.encode(clean(code)),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:Uint8Array.from(atob(salt),c=>c.charCodeAt(0)),iterations:600000},k,{name:'AES-GCM',length:256},false,['decrypt'])}
// File: 4-byte length, the story as JSON, then its mp3 files one after another
function open(buf){const n=new DataView(buf).getUint32(0),s=JSON.parse(td.decode(new Uint8Array(buf,4,n)));let p=4+n;
  for(const[id,len]of s.sounds){sound.set(id,new Blob([buf.slice(p,p+len)],{type:'audio/mpeg'}));p+=len}return s}
async function fetchOk(u){let r;try{r=await fetch(u,{cache:'no-store'})}catch{throw fail('There is no connection right now. Try again when you have signal.')}
  if(!r.ok)throw fail(r.status===404?'There are no new stories yet.':'The story could not be downloaded. Try again in a moment.');return r}
window.stories={
  hasCode:()=>!!get('code'),
  sound:id=>sound.get(id),
  // Everything already on this phone
  async saved(box){const keys=(await box('audio','readonly',o=>o.getAllKeys())).filter(k=>String(k).startsWith('story:')),out=[];
    for(const k of keys)try{out.push(open(await box('audio','readonly',o=>o.get(k))))}catch{}return out},
  // Returns the stories that were not on this phone before
  async fresh(box,typed,say){const code=typed||get('code')||'',have=new Set(await box('audio','readonly',o=>o.getAllKeys())),out=[];
    if(clean(code).length<8)throw fail('Type your story code first.');
    const ix=await(await fetchOk('stories/index.json?'+Date.now())).json(),todo=ix.files.filter(f=>!have.has('story:'+f));
    const key=await keyFor(code,ix.salt),unlock=async b=>{try{return await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},key,b.slice(12))}catch{throw fail('That code does not open your stories. Check it and try again.')}};
    await unlock(Uint8Array.from(atob(ix.check),c=>c.charCodeAt(0)).buffer);set('code',clean(code));
    for(const[i,f]of todo.entries()){say(todo.length>1?`Getting ${i+1} of ${todo.length}`:'Getting your story');
      const plain=await unlock(await(await fetchOk('stories/'+f)).arrayBuffer());await box('audio','readwrite',o=>o.put(plain,'story:'+f));out.push(open(plain))}
    return out}};
}
