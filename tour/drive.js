// One-tap upload to the filmer's own Google Drive. The app can only see files it made itself.
{
const CLIENT='642199685078-1an2cs7hgk8fot51j39opoiqm3jld62n.apps.googleusercontent.com';  // public sign-in id of this app; empty hides the Upload button
const FOLDER='Station tour clips',SCOPE='https://www.googleapis.com/auth/drive.file',API='https://www.googleapis.com/';
const id=()=>CLIENT||window.TEST_CLIENT||'';
const back=()=>location.origin+location.pathname.replace(/index\.html$/,'');
const mem={get:k=>{try{return JSON.parse(localStorage.getItem('drive-'+k))}catch{return null}},set:(k,v)=>{try{v==null?localStorage.removeItem('drive-'+k):localStorage.setItem('drive-'+k,JSON.stringify(v))}catch{}}};
const token=()=>{const t=mem.get('token');return t&&t.until>Date.now()+6e4?t.value:null};
class Say extends Error{constructor(m,kind){super(m);this.say=m;this.kind=kind}}
const wait=ms=>new Promise(r=>setTimeout(r,ms));

// Google sends the person back here with the pass after the #
let result='';
{const h=new URLSearchParams(location.hash.slice(1));
if(h.has('state')){const ok=h.get('state')===mem.get('state');mem.set('state',null);history.replaceState(null,'',back());
  if(ok&&h.get('access_token')){if((h.get('scope')||'').split(' ').includes(SCOPE)){mem.set('token',{value:h.get('access_token'),until:Date.now()+(+h.get('expires_in')||3600)*1000});result='in'}else result='noscope'}
  else result='no'}}

function signIn(){const s=crypto.randomUUID();mem.set('state',s);
  location.href='https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams({client_id:id(),redirect_uri:back(),response_type:'token',scope:SCOPE,state:s})}

function send(method,url,{body=null,head={},onstep}={}){return new Promise((yes,no)=>{const x=new XMLHttpRequest();x.open(method,url);for(const k in head)x.setRequestHeader(k,head[k]);
  if(onstep)x.upload.onprogress=e=>onstep(e.loaded);x.onload=()=>yes(x);x.onerror=x.onabort=()=>no(new Say('The connection dropped.','net'));x.send(body)})}
async function api(method,path,json,head={}){const t=token();if(!t)throw new Say('Sign in again.','auth');
  const x=await send(method,API+path,{body:json&&JSON.stringify(json),head:{Authorization:'Bearer '+t,...(json?{'Content-Type':'application/json; charset=UTF-8'}:{}),...head}});check(x);return x}
function check(x){if(x.status<400)return;
  if(x.status===401){mem.set('token',null);throw new Say('Sign in again.','auth')}
  if(/storageQuotaExceeded/.test(x.responseText))throw new Say('Your Google Drive is full. Free some space, then tap Upload again.','stop');
  if(x.status===404||x.status===410)throw new Say('Start this clip again.','gone');
  if(x.status===429||x.status>=500||/rateLimitExceeded/i.test(x.responseText))throw new Say('Google Drive is busy.','net');
  throw new Say('Google Drive refused the clip.','stop')}

// Leaves some room, because a full Google account also stops email
const SPARE=200*1048576;
async function room(list){const q=JSON.parse((await api('GET','drive/v3/about?fields=storageQuota')).responseText).storageQuota||{};if(!q.limit)return;
  const free=q.limit-q.usage,need=list.reduce((a,c)=>a+c.blob.size,0);
  if(need+SPARE>free)throw new Say(`Your Google Drive has ${Math.max(0,free/1048576|0)} MB free and these clips need ${Math.ceil(need/1048576)} MB. Free some space first.`,'stop')}

async function folder(){const q=encodeURIComponent(`name='${FOLDER}' and mimeType='application/vnd.google-apps.folder' and trashed=false`);
  const l=JSON.parse((await api('GET',`drive/v3/files?q=${q}&fields=files(id)`)).responseText).files;
  return l[0]?.id||JSON.parse((await api('POST','drive/v3/files?fields=id',{name:FOLDER,mimeType:'application/vnd.google-apps.folder'})).responseText).id}

// Carries on from where a broken upload stopped
async function one(c,dir,step){const open=mem.get('open')||{},size=c.blob.size,keep=u=>{u?open[c.id]=u:delete open[c.id];mem.set('open',open)};
  let url=open[c.id],from=0,x;
  if(url){x=await send('PUT',url,{head:{'Content-Range':`bytes */${size}`}});
    if(x.status===308){const r=x.getResponseHeader('Range');from=r?+r.split('-')[1]+1:0;x=null}
    else if(x.status>=400){if(x.status>=500||x.status===429)check(x);keep(null);url=null;x=null}}
  if(!url){const r=await api('POST','upload/drive/v3/files?uploadType=resumable&fields=id,size',{name:c.name,parents:[dir],description:c.about||''},{'X-Upload-Content-Type':c.type,'X-Upload-Content-Length':size});
    url=r.getResponseHeader('Location');if(!url)throw new Say('Google Drive did not start the upload.','net');keep(url)}
  if(!x){step(from);x=await send('PUT',url,{body:from?c.blob.slice(from):c.blob,head:{'Content-Type':c.type,...(from?{'Content-Range':`bytes ${from}-${size-1}/${size}`}:{})},onstep:n=>step(from+n)});
    if(x.status===308)throw new Say('The connection dropped.','net');
    if(x.status===404||x.status===410)keep(null);check(x)}
  const f=JSON.parse(x.responseText);keep(null);if(+f.size!==size)throw new Say('The clip did not arrive whole.','gone');return f.id}

window.drive={on:()=>!!id(),signedIn:()=>!!token(),signIn,result,
  // list: [{id,name,type,blob,about}]; step(i, bytes) shows progress; done(i, driveId) runs after each whole clip
  async upload(list,step,done){let lock=null;const hold=()=>navigator.wakeLock?.request('screen').then(l=>lock=l).catch(()=>{});hold();
    const again=()=>{if(!document.hidden)hold()};document.addEventListener('visibilitychange',again);
    const steady=async f=>{for(let n=0;;n++)try{return await f()}catch(x){if(!['net','gone'].includes(x.kind)||n>=4)throw x;await wait((window.TEST_CLIENT?50:1500)*2**n)}};
    try{await steady(()=>room(list));const dir=await steady(folder);for(const[i,c]of list.entries())await done(i,await steady(()=>one(c,dir,n=>step(i,n))))}
    finally{document.removeEventListener('visibilitychange',again);lock?.release().catch(()=>{})}}};
}
