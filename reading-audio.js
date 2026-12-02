// Shared Hungarian reading controls. No API key or paid request in the browser.
const origin='https://lajkogabor1968.github.io/magyar-orosz/';
let active=null, generation=0;
const clean=t=>String(t).normalize('NFC').replace(/\s+/gu,' ').trim();
export function stopReading(){generation++;if(active){active.pause();active=null;}window.speechSynthesis?.cancel();}
export function readHungarian(text,rate,status){stopReading();const token=generation;const phrase=clean(text);if(!phrase)return;
const show=s=>{if(token===generation&&status.isConnected)status.textContent=s;};
function fallback(){if(token!==generation)return;const engine=window.speechSynthesis;const voice=engine?.getVoices().find(v=>/^hu(?:[-_]|$)/i.test(v.lang));if(!engine||!window.SpeechSynthesisUtterance||!voice){show('Венгерский голос недоступен. Проверьте настройки устройства.');return;}
const u=new SpeechSynthesisUtterance(phrase);u.lang='hu-HU';u.voice=voice;u.rate=rate;u.onend=()=>show('Готово.');u.onerror=()=>show('Не удалось воспроизвести.');show('Голос устройства…');try{engine.speak(u);}catch{show('Не удалось воспроизвести.');}}
const clips=window.TanuloElevenLabsPilot?.clips;
const src=clips?.[JSON.stringify(['male',phrase])]||clips?.[JSON.stringify(['female',phrase])];
if(typeof src!=='string'||!/^audio\/elevenlabs\/[a-f0-9]{32}\.mp3$/.test(src)){fallback();return;}
const a=new Audio(origin+src);active=a;a.playbackRate=rate;show('ElevenLabs · Воспроизведение…');
const fail=()=>{if(token!==generation||active!==a)return;active=null;a.pause();fallback();};a.onended=()=>{if(token===generation){active=null;show('Готово.');}};a.onerror=fail;a.play().catch(fail);}
export function controls(text){const box=document.createElement('span');box.className='reading-controls';box.style.cssText='display:flex;flex-wrap:wrap;gap:.35rem;align-items:center;margin:.3rem 0 .6rem';const status=document.createElement('small');status.setAttribute('role','status');for(const [label,rate] of [['🔊 Слушать',1],['🐢 Медленно',.75],['■ Стоп',0]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='font-size:.85rem;padding:.3rem .6rem';b.onclick=()=>{if(rate)readHungarian(text,rate,status);else{stopReading();status.textContent='Остановлено.';}};box.append(b);}box.append(status);return box;}
window.addEventListener('pagehide',stopReading);
window.speechSynthesis?.getVoices();
