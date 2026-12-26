// Full-screen camera inside the page: film(shot, save) records one clip and hands it to save(file)
{
const $=s=>document.querySelector(s);
const TYPES=['video/mp4;codecs="avc1.640028,mp4a.40.2"','video/mp4;codecs="avc1.4d0028,mp4a.40.2"','video/mp4','video/webm'];
let stream=null,rec=null,file=null,url=null,face=false,shot=null,save=null,t0=0,timer=0,lock=null,run=0;
const hint=t=>$('#ch').textContent=t||'';
const off=()=>{stream?.getTracks().forEach(t=>{t.onended=null;t.stop()});stream=null};
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const upright=()=>innerHeight>innerWidth;
function turn(){if(!stream||rec)return;const want=/upright/.test(shot.cam);
  hint(want===upright()?'':want?'Hold the phone upright for this shot.':'Turn the phone sideways. If the screen does not turn, switch off the rotation lock in Control Center.')}
async function live(){
  off();const my=++run;const v=$('#cv');$('#cam').classList.remove('review','rec');v.srcObject=null;v.removeAttribute('src');v.controls=false;v.muted=true;v.classList.toggle('me',face);$('#clk').textContent='';hint('Starting the camera');
  try{
    // Landscape numbers in both directions: iPhone turns the picture itself
    const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:face?'user':'environment'},width:{ideal:1920},height:{ideal:1080},frameRate:{ideal:30}},audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:true}});
    if(my!==run){s.getTracks().forEach(t=>t.stop());return}
    stream=s;v.srcObject=s;await v.play().catch(()=>{});turn();
    s.getTracks().forEach(t=>t.onended=()=>{if(rec)stop();else hint('The camera stopped. Close this and tap Film again.')});
  }catch(x){hint(x.name==='NotAllowedError'?'The camera is not allowed. In Settings open Apps, Safari, then Camera and Microphone, and choose Allow.':'The camera did not start. Close other apps that use it and try again.')}
}
function start(){
  if(!stream)return;const mimeType=TYPES.find(t=>MediaRecorder.isTypeSupported(t)),parts=[];
  try{rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:14e6,audioBitsPerSecond:128e3})}catch{hint('This phone cannot record inside the app.');return}
  const type=(rec.mimeType||mimeType||'video/mp4').split(';')[0];
  rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
  rec.onstop=()=>{clearInterval(timer);rec=null;off();lock?.release?.().catch(()=>{});lock=null;
    if(!parts.length){hint('Nothing was recorded. Try again.');live();return}
    const d=new Date(),p=n=>String(n).padStart(2,'0');
    file=new File(parts,`${shot.id}_${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.${type==='video/webm'?'webm':'mp4'}`,{type,lastModified:Date.now()});
    review()};
  rec.start(1000);t0=performance.now();hint('');$('#cam').classList.add('rec');$('#rec').setAttribute('aria-label','Stop filming');
  $('#clk').textContent='0:00';timer=setInterval(()=>$('#clk').textContent=clock((performance.now()-t0)/1000),250);
  navigator.wakeLock?.request('screen').then(l=>{if(rec)lock=l;else l.release()}).catch(()=>{})}
const stop=()=>{if(rec?.state==='recording')rec.stop()};
function review(){const v=$('#cv'),c=$('#cam');c.classList.remove('rec');c.classList.add('review');$('#rec').setAttribute('aria-label','Start filming');
  v.srcObject=null;v.classList.remove('me');if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(file);v.src=url;v.muted=false;v.controls=true;v.play().catch(()=>{});
  v.onloadedmetadata=()=>{if(c.classList.contains('review')){$('#clk').textContent='';hint(Math.min(v.videoWidth,v.videoHeight)<700?`This came out at ${v.videoWidth} by ${v.videoHeight}, which is blurry. Use your Camera app for this shot.`:'')}}}
function close(){run++;if(rec){rec.onstop=null;stop();rec=null;clearInterval(timer)}off();const v=$('#cv');v.pause();v.srcObject=null;v.removeAttribute('src');v.load();if(url)URL.revokeObjectURL(url);url=null;file=null;$('#cam').className='';document.body.style.overflow=''}
window.film=(h,cb)=>{shot=h;save=cb;face=/your face/.test(h.cam);$('#ct').innerHTML='';const b=document.createElement('b');b.textContent=h.t+'. ';$('#ct').append(b,h.d+' '+(h.len||''));document.body.style.overflow='hidden';$('#cam').className='on';live()};
// Watch a kept clip, with its real size on screen
window.playClip=(blob,title)=>{run++;off();const v=$('#cv'),c=$('#cam');file=null;$('#ct').textContent=title;$('#clk').textContent='';hint('');document.body.style.overflow='hidden';c.className='on review play';
  if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(blob);v.classList.remove('me');v.srcObject=null;v.src=url;v.muted=false;v.controls=true;
  v.onloadedmetadata=()=>{$('#ct').textContent=`${title}. ${v.videoWidth} by ${v.videoHeight}`};v.onerror=()=>{if(c.classList.contains('play'))hint('This clip does not play.')};v.play().catch(()=>{})};
addEventListener('DOMContentLoaded',()=>{
  $('#rec').onclick=()=>rec?stop():start();$('#cx').onclick=$('#done').onclick=close;$('#cf').onclick=()=>{face=!face;live()};
  $('#again').onclick=()=>{file=null;live()};
  $('#keep').onclick=async()=>{const b=$('#keep');b.disabled=true;b.textContent='Saving';let ok=false;try{ok=await save(file)}catch{}b.disabled=false;b.textContent='Keep this clip';if(ok)close();else hint('The phone could not store this clip, probably because it is low on space.')};
  addEventListener('resize',turn);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else if($('#cam').classList.contains('on')&&!$('#cam').classList.contains('review')&&!rec)live()})});
}
