import {controls, stopReading} from './reading-audio.js?v=20261204-culture';
// The Russian study aid is a native, keyboard-operable disclosure.
export const translation = (text, esc, {label='Перевод на русский', line=false, name=''}={}) =>
  '<details class="russian-translation'+(line?' ru-line':'')+'"><summary'+(name?' aria-label="'+esc(name)+'"':'')+'>'+label+'</summary><p lang="ru">'+esc(text)+'</p></details>';
// A typed answer may be correct even when it uses phrasing outside the alias list.
const normal = s => s.normalize('NFC').toLocaleLowerCase('hu').replace(/[.,!?;:()„”"]/g,' ').replace(/[‐‑–—-]/g,' ').trim().replace(/\s+/g,' ');
export function matchesAnswer(q,v){
  if(!String(v??'').trim())return false;
  const n=normal(String(v));
  return [q.answer,...(q.writtenAliases||[])].some(a=>normal(String(a))===n);
}
export function answerFeedback(q,v,esc,hu){
  const ok=matchesAnswer(q,v);
  return '<strong>'+(ok?'✓ Верно · Helyes':'Сравните по смыслу · Ellenőrizd a jelentést')+'</strong><p>Образец: '+hu(q.answer)+'</p>'+translation(q.translation,esc,{label:'Перевод ответа'})+(!ok?'<small>Другие верные формулировки тоже возможны. Автоматическая проверка не оценивает смысл всех свободных ответов.</small>':'');
}
export function writingPractice({holder, c, chapters, cards, save, persist, esc, hu, link, shuffle, paper}) {
  const final=!c, n=final?12:6, key=(paper?'paper-':'typed-')+(c?.slug||'final');
  const pool=cards.filter(q=>(!c||q.chapter===c.id)&&true);
  const byId=new Map(pool.map(q=>[q.id,q]));
  const back=final?link('#/','← Все темы','breadcrumb'):'';
  const title=paper?'Письменная работа на экране':final?'Итоговая письменная работа':'Письменный тест по теме';
  let state=save.sessions[key];
  const valid=s=>s && Array.isArray(s.ids) && s.ids.length===n && new Set(s.ids).size===n && s.ids.every(id=>byId.has(id)) && Array.isArray(s.entries) && s.entries.length===n && s.entries.every(x=>typeof x==='string') && Number.isInteger(s.at) && s.at>=0 && s.at<=n && s.overrides && typeof s.overrides==='object';
  const remember=()=>{save.sessions[key]=state;persist();};
  const btn=(id,label,primary=false)=>'<button type="button" id="'+id+'" class="'+(primary?'primary':'')+'">'+label+'</button>';
  const el=id=>holder.querySelector('#'+id);
  const accents='<details class="accent-help"><summary>Ввести венгерскую букву</summary><div class="actions">'+[...'áéíóöőúüű'].map(ch=>'<button type="button" data-letter="'+ch+'">'+hu(ch)+'</button>').join('')+'</div></details>';
  const bind=(id,fn)=>{const target=el(id);if(target)target.onclick=fn;};
  function begin(){
    const qs=final?shuffle(chapters.flatMap(ch=>shuffle(pool.filter(q=>q.chapter===ch.id)).slice(0,2))):shuffle(pool).slice(0,n);
    state={ids:qs.map(q=>q.id),entries:qs.map(()=>''),at:0,locked:false,overrides:{},showKey:false};
    remember();draw();
  }
  function question(i){return byId.get(state.ids[i]);}
  function auto(i){const q=question(i);return matchesAnswer(q,state.entries[i]);}
  function reviewItem(i){
    const q=question(i),recognized=auto(i);
    return '<div class="passage"><h3>'+hu(q.hu)+'</h3>'+translation(q.ru,esc,{label:'Перевод вопроса'})+'<p>Ваш ответ: '+hu(state.entries[i])+'</p><p>Образец: <strong>'+hu(q.answer)+'</strong></p>'+translation(q.translation,esc,{label:'Перевод ответа'})+'<p>'+(recognized?'✓ Ответ совпал с образцом.':state.overrides[i]?'✓ Вы засчитали свой вариант.':'Проверьте смысл: формулировка отличается от образца.')+'</p>'+(!recognized&&state.entries[i].trim()?btn('override-'+i,state.overrides[i]?'Отменить самозачёт':'Мой ответ верен по смыслу'):'')+'</div>';
  }
  function wireOverride(i){bind('override-'+i,()=>{state.overrides[i]=!state.overrides[i];remember();draw();});}
  function results(){
    const matched=state.ids.filter((_,i)=>auto(i)).length;
    const checked=state.ids.filter((_,i)=>!auto(i)&&state.overrides[i]).length;
    holder.innerHTML=back+'<section class="pane quizbox"><p class="eyebrow">'+title+'</p><h2>Результат: '+(matched+checked)+' из '+n+'</h2><p>Автоматически засчитано: '+matched+'. По вашей самопроверке: '+checked+'.</p>'+state.ids.map((_,i)=>reviewItem(i)).join('')+'<div class="actions">'+btn('again-written','Новый вариант',true)+link('#/','К темам','button')+'</div></section>';
    holder.querySelectorAll('.passage').forEach((p,i)=>{p.querySelector('h3 + .russian-translation').after(controls(question(i).hu));p.append(controls(question(i).answer));});
    state.ids.forEach((_,i)=>wireOverride(i));bind('again-written',begin);
  }
  function sheet(){
    if(state.at===n){results();return;}
    holder.innerHTML=back+'<section class="pane"><h2>Письменная работа</h2><p>Введите ответы по-венгерски прямо под вопросами. Печатать бланк не нужно. Каждый ответ можно проверить сразу.</p><form id="screen-sheet"><div class="paper-sheet"><h2 lang="hu">Magyar kulturális ismeretek</h2>'+state.ids.map((_,i)=>'<section class="paper-q"><h3><label for="entry-'+i+'">'+hu((i+1)+'. '+question(i).hu)+'</label></h3><textarea id="entry-'+i+'" data-entry="'+i+'" lang="hu" rows="2" maxlength="1000" placeholder="Írd ide a válaszodat!">'+esc(state.entries[i])+'</textarea><button type="button" data-paper-check="'+i+'">Проверить ответ</button><div id="paper-feedback-'+i+'" aria-live="polite" hidden></div></section>').join('')+'</div><div class="actions"><button type="submit" class="primary">Проверить ответы</button>'+btn('new-sheet','Новый вариант')+'</div></form></section>';
    state.ids.forEach((_,i)=>el('entry-'+i).before(controls(question(i).hu)));
    holder.querySelectorAll('[data-entry]').forEach(input=>input.oninput=()=>{state.entries[Number(input.dataset.entry)]=input.value;remember();el('paper-feedback-'+input.dataset.entry).hidden=true;});
    holder.querySelectorAll('[data-paper-check]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.paperCheck);if(!state.entries[i].trim()){el('entry-'+i).focus();return;}const f=el('paper-feedback-'+i);f.hidden=false;f.className='feedback';f.innerHTML=answerFeedback(question(i),state.entries[i],esc,hu);f.append(controls(question(i).answer));});
    el('screen-sheet').onsubmit=e=>{e.preventDefault();state.at=n;remember();draw();holder.querySelector('h2')?.scrollIntoView({block:'start'});};
    bind('new-sheet',()=>{if(state.entries.some(x=>x.trim())&&!window.confirm('Начать новый вариант? Введённые ответы будут удалены.'))return;begin();});
  }
  function draw(){
    stopReading();
    if(paper){sheet();return;} if(state.at===n){results();return;}
    const i=state.at,q=question(i);
    holder.innerHTML=back+'<section class="pane quizbox"><p class="eyebrow">'+title+' · '+(i+1)+' / '+n+'</p><progress max="'+n+'" value="'+i+'" aria-label="Отвечено"></progress><h2>'+hu(q.hu)+'</h2>'+(!final?translation(q.ru,esc,{label:'Перевод вопроса'}):'')+(state.locked?'<div aria-live="polite">'+reviewItem(i)+'</div>'+btn('typed-next',i+1===n?'Показать результат':'Следующий вопрос →',true):'<form id="typed-form"><p><label for="typed-input">Напишите ответ по-венгерски.</label></p><textarea required maxlength="1000" lang="hu" autocapitalize="sentences" autocomplete="off" spellcheck="false" rows="2" id="typed-input">'+esc(state.entries[i])+'</textarea>'+accents+'<div class="actions"><button class="primary" type="submit" id="typed-send">'+'Проверить ответ'+'</button></div></form>')+'</section>';
    (holder.querySelector('h2 + .russian-translation')||holder.querySelector('h2')).after(controls(q.hu));
    if(state.locked)holder.querySelector('.passage').append(controls(q.answer));
    function advance(){state.at++;state.locked=false;remember();draw();const focus=el('typed-input')||holder.querySelector('h2');if(focus){focus.tabIndex=focus.tagName==='TEXTAREA'?0:-1;focus.focus();}}
    if(state.locked){wireOverride(i);bind('typed-next',advance);return;}
    const input=el('typed-input'),send=el('typed-send');
    send.disabled=!input.value.trim();input.oninput=()=>{state.entries[i]=input.value;send.disabled=!input.value.trim();remember();};
    holder.querySelectorAll('[data-letter]').forEach(key=>key.onclick=()=>{
      if(input.value.length-input.selectionEnd+input.selectionStart>=input.maxLength)return;
      input.setRangeText(key.dataset.letter,input.selectionStart,input.selectionEnd,'end');
      input.focus();input.oninput();
    });
    el('typed-form').onsubmit=e=>{e.preventDefault();if(!input.value.trim())return;state.entries[i]=input.value.trim();state.locked=true;remember();draw();el('typed-next').focus();};
  }
  if(valid(state))draw();else begin();
}
