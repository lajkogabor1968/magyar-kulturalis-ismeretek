// Public, pre-generated Hungarian recordings. Nothing is sent to TTS from the browser.
const origin='https://lajkogabor1968.github.io/magyar-orosz/';
const pathPattern=/^audio\/elevenlabs\/[a-f0-9]{32}\.mp3$/;
const clean=t=>String(t).normalize('NFC').replace(/\s+/gu,' ').trim();
const key=text=>JSON.stringify(['female',text]);
let media=null, generation=0, statusNode=null, manifestRequest=null, cachedClips=null;
function manifest(){
 if(!manifestRequest)manifestRequest=fetch(origin+'audio/elevenlabs-pilot.js?culture='+Math.floor(Date.now()/60000),{cache:'no-store',credentials:'omit'})
  .then(r=>{if(!r.ok)throw Error('audio index');return r.text();})
  .then(data=>JSON.parse(data.replace(/^window\.TanuloElevenLabsPilot\s*=\s*/,'').trim().replace(/;$/,'')).clips)
  .then(clips=>cachedClips=clips||{})
  .catch(()=>{manifestRequest=null;return {};});
 return manifestRequest;
}
export function stopReading(){
 generation++;
 if(media){media.onended=null;media.onerror=null;media.onplaying=null;media.pause();media=null;}
 window.speechSynthesis?.cancel();
 if(statusNode?.isConnected)statusNode.textContent='Остановлено.';
 statusNode=null;
}
export async function readHungarian(text,rate,status){
 stopReading();
 const parts=(Array.isArray(text)?text:[text]).map(clean).filter(Boolean);
 if(!parts.length)return;
 const token=generation;
 statusNode=status;
 const alive=()=>token===generation&&status.isConnected;
 const show=s=>{if(alive())status.textContent=s;};
 show('Подготовка аудио…');
 const clips=cachedClips||await manifest();
 if(!alive())return;
 let at=0, usedFallback=false;
 const a=new Audio();
 a.preload='auto';
 media=a;
 const part=()=>parts.length>1?' · '+(at+1)+' / '+parts.length:'';
 function next(){if(!alive())return;at++;
  if(at<parts.length){play();return;}
  media=null;statusNode=null;
  show(usedFallback?'Готово. Для некоторых фрагментов использован голос устройства.':'Готово · ElevenLabs.');
 }
 function fallback(){
  if(!alive())return;
  a.onended=null;a.onerror=null;a.onplaying=null;a.pause();
  const engine=window.speechSynthesis;
  const voice=engine?.getVoices().find(v=>/^hu(?:[-_]|$)/i.test(v.lang));
  if(!engine||!window.SpeechSynthesisUtterance||!voice){
   media=null;statusNode=null;show('Аудио недоступно для этого фрагмента. Можно читать текст на экране.');return;
  }
  usedFallback=true;
  const u=new SpeechSynthesisUtterance(parts[at]);u.lang='hu-HU';u.voice=voice;u.rate=rate;
  u.onend=next;u.onerror=()=>{if(!alive())return;media=null;statusNode=null;show('Не удалось воспроизвести этот фрагмент.');};
  show('Голос устройства'+part()+'…');
  try{engine.speak(u);}catch{media=null;statusNode=null;show('Не удалось воспроизвести этот фрагмент.');}
 }
 function play(){
  if(!alive())return;
  let settled=false;
  const fail=()=>{if(settled||!alive())return;settled=true;fallback();};
  const source=clips?.[key(parts[at])];
  if(typeof source!=='string'||!pathPattern.test(source)){fail();return;}
  a.onended=()=>{if(settled||!alive())return;settled=true;next();};
  a.onerror=fail;
  a.onplaying=()=>{if(!settled)show('ElevenLabs'+part()+' · Воспроизведение…');};
  a.src=origin+source;
  a.defaultPlaybackRate=rate/.94;
  a.playbackRate=rate/.94;
  try{a.play().catch(error=>{if(error?.name==='NotAllowedError'){if(!alive()||settled)return;settled=true;media=null;statusNode=null;show('Браузер заблокировал запуск. Нажмите «Слушать» ещё раз.');return;}fail();});}catch{fail();}
 }
 play();
}
export function controls(text,{label='Слушать',name=label}={}){
 const box=document.createElement('span');box.className='reading-controls';
 const status=document.createElement('small');status.setAttribute('role','status');
 for(const [caption,aria,rate] of [['🔊 '+label,name,1],['🐢 Медленно',name+' медленно',.75],['■ Стоп','Остановить чтение',0]]){
  const b=document.createElement('button');b.type='button';b.textContent=caption;b.setAttribute('aria-label',aria);
  b.onclick=()=>{if(rate)void readHungarian(text,rate,status);else{stopReading();status.textContent='Остановлено.';}};
  box.append(b);
 }
 box.append(status);return box;
}
window.addEventListener('pagehide',stopReading);
window.speechSynthesis?.getVoices();
void manifest();
