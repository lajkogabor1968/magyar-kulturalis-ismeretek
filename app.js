import {writingPractice, matchesAnswer, answerFeedback, translation} from './written.js?v=20261207-hu-ru';
import {controls, stopReading} from './reading-audio.js?v=20261204-culture';
const app = document.querySelector('#app');
const PDF = 'https://kormanyhivatalok.hu/sites/default/files/2026-09/kiv_segedanyag_bfkh_honlapra_aug.pdf';
const INFO = 'https://kormanyhivatalok.hu/sites/default/files/2025-01/magyar-kulturalis-ismereti-vizsga-tajekoztato.pdf';
const storageKey = 'magyar-kulturalis-ismeretek.v1';
const tabs = {read:'Урок', words:'Словарь', cards:'Карточки', test:'Тест по теме', written:'Письменный тест', paper:'Письменная работа на экране'};
let course, cards, save = {}, storageOK = true;
try { save = JSON.parse(localStorage.getItem(storageKey)) || {}; } catch { save = {}; }
if (typeof save !== 'object' || Array.isArray(save)) save = {};
for (const key of ['best', 'sessions']) {
  if (!save[key] || typeof save[key] !== 'object' || Array.isArray(save[key])) save[key] = {};
}
function persist() {
  try { localStorage.setItem(storageKey, JSON.stringify(save)); }
  catch { storageOK = false; }
}
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hu = text => '<span lang="hu">' + escape(text) + '</span>';
const ru = (text, options) => translation(text, escape, options);
const translationQuestion = text => ru(text, {label:'Перевод вопроса'});
const translationAnswer = text => ru(text, {label:'Перевод ответа'});
const link = (url, label, cls='') => '<a class="'+cls+'" href="'+escape(url)+'">'+label+'</a>';
const button = (id,label,cls='') => '<button type="button" id="'+id+'" class="'+cls+'">'+label+'</button>';
const get = id => document.getElementById(id);
const base = c => '#/tema/'+c.slug+'/';
const back = () => link('#/','← Все темы','breadcrumb');
const best = id => typeof save.best?.[id] === 'number' ? save.best[id]+'%' : '—';
function layout(html) {
  stopReading();
  app.innerHTML = html;
  if (!storageOK) app.insertAdjacentHTML('afterbegin','<p role="status">Сохранение на устройстве недоступно. Курс работает до закрытия страницы.</p>');
}
function home() {
  layout(get('home').innerHTML);
  const c = course.chapters.find(x=>x.slug===save.last) || course.chapters[0];
  const start = get('start');
  start.href = base(c)+'read';
  start.textContent = save.last ? 'Продолжить тему →' : 'Начать первую тему →';
  const total = course.chapters.filter(c=>{
    const typed=save.sessions['typed-'+c.slug];
    return Number.isFinite(save.best[c.slug]) || (typed?.at===6 && typed.ids?.length===6);
  }).length;
  app.insertAdjacentHTML('beforeend','<section class="pane"><h2>Свой тест · Saját teszt</h2><p>Выберите темы, уроки и формат. В сложном тесте нужно самостоятельно вспомнить несколько фактов. Каждый ответ можно проверить сразу.</p>'+link('#/custom','Создать свой тест →','button primary')+'</section>');
  app.insertAdjacentHTML('beforeend','<div class="section-head"><h2>Темы курса</h2><span class="muted">Темы с завершённым тестом: '+total+' из 6</span></div><div class="grid">'+course.chapters.map(c=>link(base(c)+'read','<span class="num">0'+c.id+'</span><span><strong>'+hu(c.hu)+'</strong><small>'+escape(c.ru)+'</small></span><span class="next" aria-hidden="true">›</span>','topic')).join('')+'</div><section class="pane final-panel"><h2>Итоговый тест</h2><p>12 вопросов на венгерском: по два из каждой темы.</p>'+link('#/final','Тест с выбором ответа →','button')+formats(null)+link('#/all','Все '+cards.length+' вопросов →','button primary')+'</section>');
}
function topic(c,tab) {
  save.last=c.slug; persist();
  layout(back()+'<p class="eyebrow">Тема '+c.id+' из 6</p><h1 class="page-title">'+hu(c.hu)+'</h1>'+ru(c.ru,{label:'Перевод названия темы'})+'<nav class="tabs" aria-label="Разделы темы">'+Object.entries(tabs).map(([k,title])=>'<a '+(k===tab?'aria-current="page" ':'')+'href="'+base(c)+k+'">'+title+'</a>').join('')+'</nav><div id="panel"></div>');
  const panel=get('panel');
  if(tab==='read') {
    panel.innerHTML='<div class="switches"><label><input id="ru" type="checkbox"> Раскрыть все переводы на русский</label></div>'+c.units.map(u=>'<article class="pane"><h3>'+hu(u.hu)+'</h3>'+ru(u.ru,{label:'Перевод заголовка'})+u.lines.map((l,i)=>'<div class="passage"><p class="hu" lang="hu">'+escape(l.hu)+'</p>'+ru(l.ru,{line:true,name:'Перевод на русский: предложение '+(i+1)})+'</div>').join('')+'</article>').join('')+'<div class="actions">'+link(base(c)+'words','Повторить слова','button')+link(base(c)+'test','Проверить себя →','button primary')+'</div>';
    const toggler=get('ru');
    const lines=[...panel.querySelectorAll('.ru-line')];
    toggler.onchange=()=>lines.forEach(x=>x.open=toggler.checked);
    panel.addEventListener('toggle',event=>{if(!event.target.matches?.('.ru-line'))return;const open=lines.filter(x=>x.open).length;toggler.checked=open===lines.length;toggler.indeterminate=open>0&&open<lines.length;},true);
    const sectionParts = u => [u.hu,...u.lines.map(l=>l.hu)];
    panel.querySelector('.switches').after(controls([c.hu,...c.units.flatMap(sectionParts)],{label:'Слушать всю тему',name:'Слушать всю тему'}));
    lines.forEach(d=>d.after(controls(d.previousElementSibling.textContent,{name:'Слушать предложение'})));
    panel.querySelectorAll('article').forEach((article,i)=>article.querySelector('h3 + details').after(controls(sectionParts(c.units[i]),{label:'Слушать раздел',name:'Слушать раздел: '+c.units[i].ru})));
  } else if(tab==='words'){
    panel.innerHTML='<div class="pane"><h2>Словарь темы</h2>'+c.words.map(([h,r])=>'<div class="passage word-entry"><p class="hu" lang="hu">'+escape(h)+'</p>'+ru(r)+'</div>').join('')+'</div>'+link(base(c)+'cards','К карточкам →','button primary');
    panel.querySelectorAll('.word-entry').forEach(row=>row.append(controls(row.firstElementChild.textContent)));
  } else if(tab==='cards') flash(c);
  else if(tab==='written'||tab==='paper') written(c,tab==='paper');
  else quiz(c);
}
function flash(c) {
  const list=cards.filter(x=>x.chapter===c.id);
  const key='card-'+c.slug;
  let i=Number.isInteger(save[key])&&save[key]>=0&&save[key]<list.length?save[key]:0;
  function draw(){
    const q=list[i];
    get('panel').innerHTML='<div class="pane quizbox"><p class="eyebrow">Письменная практика · '+(i+1)+' / '+list.length+'</p><h2>'+hu(q.hu)+'</h2>'+translationQuestion(q.ru)+'<p><label for="writing">Попробуйте ответить по-венгерски. Затем сравните с образцом.</label></p><textarea lang="hu" id="writing" rows="2"></textarea><div class="actions">'+button('show','Проверить ответ','primary')+'</div><div id="model" hidden class="feedback"><strong>Возможный ответ</strong><p>'+hu(q.answer)+'</p>'+translationAnswer(q.translation)+'<small>Допустимы другие верные формулировки.</small></div><div class="actions">'+button('prev','← Назад')+button('nextcard',i===list.length-1?'С начала ↺':'Дальше →')+'</div></div>'+link(base(c)+'test','К тесту по теме →','button');
    stopReading();
    get('panel').querySelector('h2 + .russian-translation').after(controls(q.hu));
    get('prev').disabled=i===0;
    get('show').onclick=()=>{const v=get('writing').value.trim();if(!v){get('writing').focus();return;}get('model').innerHTML=answerFeedback(q,v,escape,hu);get('model').hidden=false;get('model').append(controls(q.answer));get('show').hidden=true;get('writing').readOnly=true;};
    const go=j=>{i=j;save[key]=i;persist();draw();get('writing').focus();};
    get('prev').onclick=()=>go(i-1);get('nextcard').onclick=()=>go((i+1)%list.length);
  }
  draw();
}
function shuffled(values){
  const out=values.slice(); for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]];} return out;
}
function written(c,paper=false){
  writingPractice({holder:c?get('panel'):app,c,chapters:course.chapters,cards,save,persist,esc:escape,hu,link,shuffle:shuffled,paper});
}
function formats(c){
  const path=c?base(c):'#/final/';
  return '<div class="actions">'+link(path+'written','Написать ответы по-венгерски','button primary')+link(path+'paper','Все вопросы на одном экране','button')+'</div>';
}
function quiz(c){
  const final=!c, id=c?.slug||'final', holder=c?get('panel'):app;
  const pool=cards.filter(q=>q.wrong && (final||q.chapter===c.id));
  const valid=new Map(pool.map(q=>[q.id,q]));
  const n=final?12:Math.min(8,pool.length);
  let state=save.sessions[id];
  function validSession(s) {
    return s && Array.isArray(s.ids) && s.ids.length===n && new Set(s.ids).size===n && s.ids.every(k=>valid.has(k)) &&
      Array.isArray(s.picks) && s.picks.length<=n && s.picks.every((v,i)=>Number.isInteger(v)&&v>=0&&v<3) &&
      Array.isArray(s.orders) && s.orders.length===n && s.orders.every(o=>Array.isArray(o)&&[...o].sort().join(',')==='0,1,2') &&
      Number.isInteger(s.at) && s.at>=0 && s.at<=n && (s.at===s.picks.length || (s.at+1===s.picks.length));
  }
  if(!validSession(state))state=null;
  const question=k=>valid.get(k);
  const choices=q=>[q.answer,...q.wrong];
  function begin(){
    const set=final?shuffled(course.chapters.flatMap(ch=>shuffled(pool.filter(q=>q.chapter===ch.id)).slice(0,2))):shuffled(pool).slice(0,n);
    state={ids:set.map(x=>x.id),orders:set.map(()=>shuffled([0,1,2])),picks:[],at:0};save.sessions[id]=state;persist();draw();
  }
  function intro(){
    holder.innerHTML=(final?back():'')+'<section class="pane quizbox"><h2>'+(final?'Итоговый тест':'Тест по теме')+'</h2><p>'+(final?'12 вопросов на венгерском, по два из каждой темы. Выберите один ответ. Разбор появится сразу после каждого ответа.':'Восемь вопросов. После каждого ответа вы увидите правильный вариант и его перевод.')+'</p><p class="muted">Тренировочная оценка: один балл за ответ. Лучший результат: '+best(id)+'.</p>'+button('begin','Начать тест с выбором ответа →','primary')+formats(c)+'</section>';
    get('begin').onclick=begin;
  }
  function review(){
    const correct=state.picks.filter(p=>p===0).length;
    const percent=Math.round(correct*100/n);save.best[id]=Math.max(save.best[id]||0,percent);persist();
    holder.innerHTML=(final?back():'')+'<section class="pane quizbox"><p class="eyebrow">Тест завершён</p><h2>'+correct+' из '+n+' · '+percent+'%</h2><p>Лучший результат на этом устройстве: '+best(id)+'.</p><div class="actions">'+button('again','Новый вариант','primary')+link(c&&c.id<6?base(course.chapters[c.id])+'read':final?'#/':'#/final',c&&c.id<6?'Следующая тема →':final?'К темам':'К итоговому тесту →','button')+'</div><h3>Разбор ответов</h3>'+state.ids.map((k,i)=>{const q=question(k),p=state.picks[i],ch=course.chapters[q.chapter-1];return '<div class="passage"><strong>'+(p===0?'✓ Верно':'✗ Ошибка')+'</strong><p>'+hu(q.hu)+'</p>'+translationQuestion(q.ru)+(p===0?'':'<p>Ваш ответ: '+hu(choices(q)[p])+'</p>')+'<p>Правильный ответ: <strong>'+hu(q.answer)+'</strong></p>'+translationAnswer(q.translation)+link(base(ch)+'read','Повторить тему '+ch.id,'minor')+'</div>';}).join('')+'</section>';
    holder.querySelectorAll('.passage').forEach((item,i)=>{
      const q=question(state.ids[i]);
      item.querySelector('p + .russian-translation').after(controls(q.hu,{label:'Слушать вопрос',name:'Слушать вопрос '+(i+1)}));
      const answer=item.querySelector('a');
      answer.before(controls(q.answer,{label:'Слушать образец',name:'Слушать образец ответа '+(i+1)}));
    });
    get('again').onclick=()=>{stopReading();begin();};
  }
  function draw(){
    if(!state){intro();return;} if(state.at===n){review();return;}
    const i=state.at,q=question(state.ids[i]),answered=state.picks.length>i;
    holder.innerHTML=(final?back():'')+'<section class="pane quizbox"><p class="eyebrow">'+(final?'Итоговый тест':'Тест по теме')+' · '+(i+1)+' / '+n+'</p><progress max="'+n+'" value="'+i+'" aria-label="Завершённые вопросы"></progress><h2>'+hu(q.hu)+'</h2>'+(!final?translationQuestion(q.ru):'')+'<div class="choices">'+state.orders[i].map(k=>'<button type="button" data-choice="'+k+'" '+(answered?'disabled':'')+' class="'+(answered?(k===0?'correct':k===state.picks[i]?'wrong':''):'')+'">'+hu(choices(q)[k])+'</button>').join('')+'</div><div id="message" aria-live="polite"></div></section>';
    stopReading();
    (holder.querySelector('h2 + .russian-translation')||holder.querySelector('h2')).after(controls(q.hu));
    function next(){state.at++;persist();draw();holder.querySelector('h2')?.scrollIntoView({block:'center'});}
    if(answered){get('message').innerHTML='<div class="feedback '+(state.picks[i]===0?'':'error')+'"><strong>'+(state.picks[i]===0?'Верно.':'Правильный ответ:')+'</strong> '+hu(q.answer)+translationAnswer(q.translation)+'</div>'+button('next',i+1===n?'Показать результат':'Следующий вопрос →','primary');get('message').querySelector('.feedback').append(controls(q.answer));get('next').onclick=next;}
    else holder.querySelectorAll('[data-choice]').forEach(el=>el.onclick=()=>{if(state.picks.length!==i)return;state.picks.push(Number(el.dataset.choice));persist();draw();get('next').focus();});
  }
  draw();
}
function sources(){
  layout(back()+'<h1 class="page-title">Материалы курса</h1><section class="pane"><h2>Как готовиться</h2><p>Сначала прочитайте предложение по-венгерски. Русский перевод можно открыть прямо под предложением. В карточках напишите ответ по-венгерски. В конце каждой темы пройдите тест. В письменном тесте ответ нужно ввести самостоятельно. В письменной работе на экране введите ответы под всеми вопросами и затем проверьте результат.</p><p>По официальной памятке письменный экзамен проходит на венгерском языке: 12 вопросов за 60 минут, по два из каждой темы. Максимум — 30 баллов, проходной результат — 16. Здесь три тренировочных формата: выбор ответа, ввод ответа и ввод ответов на одном экране. В каждом итоговом варианте 12 вопросов без таймера. Электронные работы дают по одному тренировочному баллу за ответ.</p></section><section class="pane"><h2>Первоисточники</h2><p>Сверено 24 ноября 2026 г. Использованы учебные материалы Лайко Габора, его венгерско-русские банки вопросов и экзаменационные материалы Yana (184 учебных вопроса) и официальный учебный материал осени 2026 года. Банк расширен вопросами о министерствах и министрах 1 декабря 2026 года. Добавлены сложные письменные задания. Вопросы курса служат для практики. Точные задания конкретного экзамена заранее неизвестны.</p><ul>'+[[PDF,'Официальное пособие, PDF'],[INFO,'Официальная памятка об экзамене'],['https://kormanyhivatalok.hu/kormanyhivatalok/budapest/megye/szervezet/jogi-es-koordinacios-foosztaly','Актуальные материалы организатора'],['https://njt.hu/jogszabaly/2011-4301-02-00','Основной закон Венгрии'],['https://kormany.hu/kormanyzat','Правительство и министерства (проверено 1 декабря 2026 года)'],['https://njt.jog.gov.hu/jogszabaly/2026-13-00-00.0','Закон о 16 министерствах'],['https://www.sandorpalota.hu/index.php/hu/sandor-palota-kozlemenye-dr-baka-andras-koztarsasagi-elnok-hivatalba-lepeserol','Вступление президента в должность'],['https://www.sandorpalota.hu/hu/baka-andras-magyarorszag-uj-koztarsasagi-elnoke','Сведения о главе государства']].map(([u,l])=>'<li>'+link(u,l)+'</li>').join('')+'</ul><p class="minor">Фото: '+link('https://commons.wikimedia.org/wiki/File:Hungarian_State_Opera_House(PDXdj).jpg','Hungarian State Opera House, PDXdj')+', '+link('https://creativecommons.org/licenses/by-sa/3.0/','CC BY-SA 3.0')+'. Версия из официального пособия, с. 47.</p></section>');
}

function allQuestions(){
  const list=course.chapters.flatMap(ch=>cards.filter(q=>q.chapter===ch.id));
  if(!save.allAnswers||typeof save.allAnswers!=='object'||Array.isArray(save.allAnswers))save.allAnswers={};
  const answers=save.allAnswers;
  const norm=v=>String(v).normalize('NFC').toLocaleLowerCase('hu').replace(/[.,!?;:()„”"]/g,' ').replace(/[‐‑–—-]/g,' ').trim().replace(/\s+/g,' ');
  const count=()=>list.filter(q=>String(answers[q.id]||'').trim()).length;
  layout(back()+'<h1 class="page-title">Все вопросы · '+list.length+'</h1><p>Введите ответы по-венгерски. Можно возвращаться к заданию: ответы сохраняются на этом устройстве.</p><div class="pane"><p id="all-count" role="status"></p><div class="actions">'+button('all-check','Проверить ответы','primary')+button('all-reset','Очистить ответы')+'</div><p id="all-result" aria-live="polite"></p><nav aria-label="Темы">'+course.chapters.map(ch=>'<button type="button" data-jump="'+ch.id+'">'+escape(ch.ru)+'</button>').join(' ')+'</nav></div>'+course.chapters.map(ch=>'<section class="pane" id="all-ch-'+ch.id+'"><h2>'+hu(ch.hu)+'</h2><p>'+escape(ch.ru)+'</p>'+list.filter(q=>q.chapter===ch.id).map(q=>'<div class="passage"><h3><label for="all-entry-'+q.id+'">'+hu((list.indexOf(q)+1)+'. '+q.hu)+'</label></h3>'+translationQuestion(q.ru)+'<textarea id="all-entry-'+q.id+'" data-all-entry="'+q.id+'" lang="hu" rows="2" maxlength="1000" placeholder="Írd ide a válaszodat!">'+escape(answers[q.id]||'')+'</textarea><button type="button" data-all-check="'+q.id+'">Проверить ответ</button><div id="all-feedback-'+q.id+'" aria-live="polite" hidden></div></div>').join('')+'</section>').join('')+'<div class="actions">'+button('all-check-bottom','Проверить ответы','primary')+'</div>');
  function progress(){get('all-count').textContent='Заполнено: '+count()+' / '+list.length;}
  progress();
  list.forEach(q=>get('all-entry-'+q.id).before(controls(q.hu)));
  app.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>get('all-ch-'+b.dataset.jump).scrollIntoView({block:'start'}));
  app.querySelectorAll('[data-all-entry]').forEach(input=>input.oninput=()=>{answers[input.dataset.allEntry]=input.value;persist();progress();get('all-feedback-'+input.dataset.allEntry).hidden=true;get('all-result').textContent='';});
  function checkOne(q){const v=String(answers[q.id]||'');if(!v.trim()){get('all-entry-'+q.id).focus();return false;}const f=get('all-feedback-'+q.id);f.hidden=false;f.className='feedback';f.innerHTML=answerFeedback(q,v,escape,hu);f.append(controls(q.answer));return matchesAnswer(q,v);}
  app.querySelectorAll('[data-all-check]').forEach(b=>b.onclick=()=>checkOne(list.find(q=>q.id===Number(b.dataset.allCheck))));
  function check(){let matched=0;for(const q of list)if(String(answers[q.id]||'').trim()&&checkOne(q))matched++;get('all-result').textContent='Совпало с образцом: '+matched+' / '+count()+' заполненных. Другие правильные формулировки сравните по смыслу.';get('all-result').scrollIntoView({block:'center'});}
  get('all-check').onclick=check;get('all-check-bottom').onclick=check;
  get('all-reset').onclick=()=>{if(window.confirm('Удалить все введённые ответы?')){save.allAnswers={};persist();allQuestions();}};
}


/* Learner-selected topic/lesson practice. The chapter-wide option retains the full bank. */
const customUnitIds = {"1":[[1,2,3,4,5,6,109,275,306],[7,8,131,274,305],[30,31,32,33,34,97,108,220,276,277],[9,17,18,19,139,221,304],[130,140],[234,235,236]],"2":[[10,11,12,13,14,89,115,278,279,307],[15,20,27,28,141,142,143,144,145,146,147,148,222,284],[29,112,133,149,151,152,153,154,156,280,285,314],[21,22,23,24,113,223,281,282,283,286,308],[110,114,161,165,287,288,309,310,311,312],[25,26,111,168,169,170,289,290,313],[132],[237,238,239,240,241],[242,243,244,245,246,247,248,249,250],[251,252,253]],"3":[[40,41,42,43,44,116,225,315],[35,37,88,118,291,292],[39,171,172],[38,45,96,98,117,134,293],[35,88],[40,116,118,37,224],[254,255,256,257,258,259]],"4":[[46,47,48,107,174],[49,50,51,119,120,173,316],[52,92,94,95,121,175,226,317],[53,54,55,56,57,103,122,218,219,227],[94,58,185,186,188,190,192,194,196,198,200,202,204,206,208,210,212,214,216,228],[187,189,191,193,195,197,199,201,203,205,207,209,211,213,215,217,229],[260,261]],"5":[[59,67,101,104,125,298,320],[60,61,62,63,106,126,177,230,294,295,296,297],[64,65,66,90,102,123,124,176,231,319],[64,66,90,126,318],[262,263]],"6":[[68,69,70,71,72,73,74,129,179,182,321,322,323,324],[75,76,86,87,127,180,232],[81,82,83,85,128,302,325,326,327,328,329,330,333],[77,78,79,80,93,233,303],[72,129],[78,93],[264,265,266,267,331,332],[268,269,270,271,299,300,301],[272,273]]};
function customQuiz(){
  const norm=s=>String(s??'').normalize('NFC').toLocaleLowerCase('hu').replace(/[.,!?;:()„”"]/g,' ').replace(/[‐‑–—-]/g,' ').trim().replace(/\s+/g,' ');
  const choiceOK=q=>Array.isArray(q.wrong)&&q.wrong.length===2&&new Set([q.answer,...q.wrong].map(norm)).size===3;
  const byId=new Map(cards.map(q=>[q.id,q]));
  const keys=course.chapters.flatMap(ch=>[String(ch.id),...ch.units.map((_,i)=>ch.id+'-'+i)]);
  const config=save.customConfig&&typeof save.customConfig==='object'?save.customConfig:{};
  let selected=new Set(Array.isArray(config.selected)?config.selected.filter(x=>keys.includes(x)):course.chapters.map(ch=>String(ch.id)));
  let mode=['choice','written','mixed','hard'].includes(config.mode)?config.mode:'mixed';
  let count=['5','10','12','20','30','all'].includes(config.count)?config.count:'12';
  let hints=config.hints===true;
  let state=save.customTest;
  const remember=()=>{save.customConfig={selected:[...selected],mode,count,hints};save.customTest=state;persist();};
  const pool=()=>cards.filter(q=>{
    const whole=selected.has(String(q.chapter));
    const units=(customUnitIds[q.chapter]||[]).some((ids,i)=>selected.has(q.chapter+'-'+i)&&ids.includes(q.id));
    return (whole||units)&&(mode!=='choice'||choiceOK(q))&&(mode!=='hard'||q.hard===true);
  });
  const valid=s=>s&&Array.isArray(s.items)&&s.items.length>0&&s.items.length<=cards.length&&new Set(s.items.map(x=>x.id)).size===s.items.length&&s.items.every(x=>byId.has(x.id)&&['choice','written'].includes(x.kind)&&(x.kind==='written'||(choiceOK(byId.get(x.id))&&Array.isArray(x.order)&&x.order.slice().sort().join(',')==='0,1,2')))&&Array.isArray(s.answers)&&s.answers.length===s.items.length&&s.answers.every(x=>typeof x==='string')&&Array.isArray(s.self)&&typeof s.done==='boolean';
  if(!valid(state))state=null;
  function balanced(list,n){
    const groups=course.chapters.map(ch=>shuffled(list.filter(q=>q.chapter===ch.id)));
    const out=[];while(out.length<n&&groups.some(g=>g.length)){for(const group of shuffled(groups)){if(group.length&&out.length<n)out.push(group.pop());}}
    return shuffled(out);
  }
  function begin(list=null, retry=false){
    const p=pool(),n=count==='all'?p.length:Math.min(Number(count),p.length);
    if(!list&&!n)return;
    const qs=list?shuffled(list.map(x=>byId.get(x.id))):balanced(p,n);
    if(!retry&&mode==='mixed'&&qs.length>1&&!qs.some(choiceOK)){
      const substitute=p.find(q=>choiceOK(q)&&!qs.includes(q));if(substitute)qs[0]=substitute;
    }
    const items=qs.map(q=>({id:q.id,kind:retry?list.find(x=>x.id===q.id).kind:mode==='choice'?'choice':'written',order:shuffled([0,1,2])}));
    if(!retry&&mode==='mixed'){
      const eligible=shuffled(items.filter(x=>choiceOK(byId.get(x.id))));
      eligible.slice(0,Math.min(eligible.length,Math.floor(items.length/2))).forEach(x=>x.kind='choice');
    }
    state={items,answers:items.map(()=>''),self:[],checked:[],done:false,hints:retry?state.hints:(mode==='hard'?false:hints)};
    remember();draw();
  }
  function setup(){
    layout(back()+'<section class="pane"><p class="eyebrow">Magyar kulturális ismeretek</p><h1>Свой тест · Saját teszt</h1><p>Выберите одну или несколько тем или отдельные уроки. Вопросы будут на венгерском языке.</p><div class="actions">'+button('custom-all','Все темы')+button('custom-none','Снять выбор')+'</div><div id="custom-topics">'+course.chapters.map(ch=>'<section class="passage"><label><input type="checkbox" data-topic="'+ch.id+'" '+(selected.has(String(ch.id))?'checked':'')+'> <strong>'+hu(ch.hu)+'</strong> · '+escape(ch.ru)+'</label><details '+(ch.units.some((_,i)=>selected.has(ch.id+'-'+i))?'open':'')+'><summary>Отдельные уроки</summary>'+ch.units.map((u,i)=>'<label style="display:block;margin:.5rem 0;padding-left:.7rem"><input type="checkbox" data-unit="'+ch.id+'-'+i+'" '+(selected.has(ch.id+'-'+i)?'checked':'')+'> '+hu(u.hu)+' · '+escape(u.ru)+'</label>').join('')+'</details></section>').join('')+'</div><fieldset><legend>Формат теста</legend>'+[['mixed','Смешанный: выбор и письменные ответы'],['written','Письменный: введите ответ сами'],['choice','Выбор ответа'],['hard','Сложный тест: несколько фактов в одном ответе']].map(([v,t])=>'<label style="display:block;margin:.5rem 0"><input type="radio" name="custom-mode" value="'+v+'" '+(mode===v?'checked':'')+'> '+t+'</label>').join('')+'</fieldset><p><label>Количество вопросов: <select id="custom-count">'+['5','10','12','20','30','all'].map(v=>'<option value="'+v+'" '+(count===v?'selected':'')+'>'+(v==='all'?'Все доступные':v)+'</option>').join('')+'</select></label></p><label><input type="checkbox" id="custom-hints" '+(hints?'checked':'')+'> Разрешить перевод вопросов (режим обучения)</label><p id="custom-count-info" role="status"></p><div class="actions">'+button('custom-start','Начать тест →','primary')+(state?button('custom-resume',state.done?'Последний результат':'Продолжить сохранённый тест'):'')+'</div><small>В отдельных уроках используются только связанные вопросы из банка; выбор всей темы включает все её вопросы.</small></section>');
    function refresh(){
      const p=pool(),n=count==='all'?p.length:Math.min(Number(count),p.length);
      get('custom-count-info').textContent='Доступно: '+p.length+' вопросов. В тесте: '+n+'.'+(mode==='mixed'&&p.filter(choiceOK).length===0?' Для этого выбора доступны только письменные вопросы.':'');
      get('custom-start').disabled=!n;remember();
    }
    get('custom-all').onclick=()=>{selected=new Set(course.chapters.map(ch=>String(ch.id)));setup();};
    get('custom-none').onclick=()=>{selected.clear();setup();};
    app.querySelectorAll('[data-topic]').forEach(x=>x.onchange=()=>{const id=x.dataset.topic;if(x.checked){selected.add(id);for(const k of [...selected])if(k.startsWith(id+'-'))selected.delete(k);}else selected.delete(id);setup();});
    app.querySelectorAll('[data-unit]').forEach(x=>x.onchange=()=>{const k=x.dataset.unit,id=k.split('-')[0];if(x.checked){selected.delete(id);selected.add(k);}else selected.delete(k);setup();});
    app.querySelectorAll('[name="custom-mode"]').forEach(x=>x.onchange=()=>{mode=x.value;refresh();});
    get('custom-count').onchange=e=>{count=e.target.value;refresh();};
    get('custom-hints').onchange=e=>{hints=e.target.checked;refresh();};
    get('custom-start').onclick=()=>{if(state&&!state.done&&state.answers.some(x=>x.trim())&&!confirm('Начать новый тест вместо сохранённого?'))return;begin();};
    if(state)get('custom-resume').onclick=draw;
    refresh();
  }
  function recognized(i){
    const item=state.items[i],q=byId.get(item.id),val=state.answers[i];
    return !!val.trim()&&(item.kind==='choice'?val==='0':matchesAnswer(q,val));
  }
  function passed(i){return recognized(i)||(state.items[i].kind==='written'&&state.answers[i].trim()&&state.self.includes(i));}
  function draw(){
    if(!state){setup();return;}
    if(state.done){review();return;}
    layout(back()+'<section class="pane"><h1>Тренировочный тест</h1><p id="custom-progress" role="status"></p><progress id="custom-bar" max="'+state.items.length+'" value="0"></progress><p>В письменных заданиях отвечайте по-венгерски. Проверяйте каждый ответ сразу. После проверки ответ фиксируется.</p><details><summary>Венгерские буквы</summary><p>Нажмите на букву после выбора поля ответа.</p><div class="actions">'+[...'áéíóöőúüű'].map(ch=>'<button type="button" data-accent="'+ch+'">'+ch+'</button>').join('')+'</div></details><form id="custom-form">'+state.items.map((item,i)=>{const q=byId.get(item.id);return '<section class="passage"><h3>'+hu((i+1)+'. '+q.hu)+'</h3>'+(state.hints?translationQuestion(q.ru):'')+(item.kind==='choice'?'<fieldset><legend>Выберите ответ</legend>'+item.order.map(k=>'<label style="display:block;padding:.4rem"><input type="radio" name="q'+i+'" data-i="'+i+'" value="'+k+'" '+(state.answers[i]===String(k)?'checked':'')+'> '+hu([q.answer,...q.wrong][k])+'</label>').join('')+'</fieldset>':'<label for="custom-answer-'+i+'">Ваш ответ:</label><textarea id="custom-answer-'+i+'" data-i="'+i+'" lang="hu" rows="2" maxlength="1000" spellcheck="false" placeholder="Írd ide a válaszodat!">'+escape(state.answers[i])+'</textarea>')+'<button type="button" data-custom-check="'+i+'">Проверить ответ</button><div id="custom-feedback-'+i+'" aria-live="polite" hidden></div></section>';}).join('')+'<div class="actions"><button type="submit" class="primary">Сдать и проверить тест</button>'+button('custom-config','Изменить темы')+'</div></form></section>');
    app.querySelectorAll('#custom-form > section > h3').forEach((h,i)=>{const next=h.nextElementSibling;(next?.matches('.russian-translation')?next:h).after(controls(byId.get(state.items[i].id).hu));});
    if(!Array.isArray(state.checked))state.checked=[];
    function checkOne(i){
      const v=state.answers[i],item=state.items[i],q=byId.get(item.id);
      if(!v.trim())return;
      if(!state.checked.includes(i))state.checked.push(i);
      app.querySelectorAll('[data-i="'+i+'"]').forEach(x=>x.disabled=true);
      const b=app.querySelector('[data-custom-check="'+i+'"]');b.disabled=true;
      const f=get('custom-feedback-'+i);f.hidden=false;f.className='feedback';
      f.innerHTML=item.kind==='written'?answerFeedback(q,v,escape,hu):'<strong>'+(v==='0'?'✓ Верно':'✗ Неверно')+'</strong><p>'+hu(q.answer)+'</p>'+translationAnswer(q.translation);
      f.append(controls(q.answer));
      remember();
    }
    app.querySelectorAll('[data-custom-check]').forEach(b=>b.onclick=()=>checkOne(Number(b.dataset.customCheck)));
    for(const i of state.checked.slice())if(Number.isInteger(i)&&i>=0&&i<state.items.length)checkOne(i);
    let target=null;
    const progress=()=>{const n=state.answers.filter(x=>x.trim()).length;get('custom-progress').textContent='Заполнено: '+n+' / '+state.items.length;get('custom-bar').value=n;};
    app.querySelectorAll('textarea[data-i],input[data-i]').forEach(x=>{x.oninput=()=>{state.answers[Number(x.dataset.i)]=x.value;remember();progress();if(x.type==='radio')checkOne(Number(x.dataset.i));};if(x.tagName==='TEXTAREA')x.onfocus=()=>target=x;});
    app.querySelectorAll('[data-accent]').forEach(x=>x.onclick=()=>{if(!target||target.disabled)return;const start=target.selectionStart,end=target.selectionEnd;if(target.value.length-(end-start)>=1000)return;target.setRangeText(x.dataset.accent,start,end,'end');target.focus();target.oninput();});
    get('custom-form').onsubmit=e=>{e.preventDefault();if(state.answers.some(x=>!x.trim())&&!confirm('Некоторые вопросы без ответа. Сдать тест?'))return;state.done=true;remember();review();window.scrollTo(0,0);};
    get('custom-config').onclick=setup;progress();window.scrollTo(0,0);
  }
  function review(){
    const automatic=state.items.filter((_,i)=>recognized(i)).length,self=state.items.filter((_,i)=>!recognized(i)&&passed(i)).length;
    const errors=state.items.filter((_,i)=>!passed(i));
    layout(back()+'<section class="pane"><h1>Результат: '+(automatic+self)+' / '+state.items.length+' · '+Math.round((automatic+self)*100/state.items.length)+'%</h1><p>Автоматически: '+automatic+'; по вашей самопроверке: '+self+'. Это тренировочный результат, не официальная оценка экзамена.</p><h2>По темам</h2>'+course.chapters.map(ch=>{const inds=state.items.map((x,i)=>byId.get(x.id).chapter===ch.id?i:-1).filter(i=>i>=0);return inds.length?'<p>'+hu(ch.hu)+': '+inds.filter(passed).length+' / '+inds.length+' · '+link(base(ch)+'read','Повторить уроки')+'</p>':'';}).join('')+'<div class="actions">'+button('custom-retry','Повторить незачтённые ('+errors.length+')','primary')+button('custom-config','Новый тест')+'</div><h2>Разбор ответов</h2>'+state.items.map((item,i)=>{const q=byId.get(item.id),val=state.answers[i],ok=recognized(i),checked=passed(i);return '<section class="passage"><h3>'+hu((i+1)+'. '+q.hu)+'</h3>'+translationQuestion(q.ru)+'<p><strong>'+(ok?'✓ Совпало с ответом':checked?'✓ Самопроверка':!val.trim()?'Нет ответа':item.kind==='choice'?'✗ Неверно':'Сравните по смыслу')+'</strong></p><p>Ваш ответ: '+hu(item.kind==='choice'&&val!==''?[q.answer,...q.wrong][Number(val)]??'':val)+'</p><p>Образец: <strong>'+hu(q.answer)+'</strong></p>'+translationAnswer(q.translation)+(!ok&&item.kind==='written'&&val.trim()?'<label><input type="checkbox" data-self="'+i+'" '+(checked?'checked':'')+'> Мой вариант верен по смыслу</label>':'')+'</section>';}).join('')+'</section>');
    get('custom-retry').disabled=!errors.length;get('custom-retry').onclick=()=>begin(errors,true);
    get('custom-config').onclick=()=>{setup();window.scrollTo(0,0);};
    app.querySelectorAll('[data-self]').forEach(x=>x.onchange=()=>{const i=Number(x.dataset.self);state.self=state.self.filter(v=>v!==i);if(x.checked)state.self.push(i);remember();const y=window.scrollY;review();window.scrollTo(0,y);});
  }
  setup();
}

function render(){
  const [,route,slug,tab]=location.hash.replace(/^#/,'').split('/');
  const c=course.chapters.find(x=>x.slug===slug);
  if(route==='tema'&&c)topic(c,Object.hasOwn(tabs,tab)?tab:'read');
  else if(route==='final'){layout('');if(slug==='written'||slug==='paper')written(null,slug==='paper');else quiz(null);}
  else if(route==='custom')customQuiz();
  else if(route==='all')allQuestions();
  else if(route==='sources')sources();
  else home();
  window.scrollTo(0,0);app.focus({preventScroll:true});
}
try {
  [course,cards]=await Promise.all(['course.json','cards.json'].map(async name=>{
    const url=new URL(name,import.meta.url);
    url.search=new URL(import.meta.url).search;
    const res=await fetch(url); if(!res.ok)throw Error(name); return res.json();
  }));
  window.addEventListener('hashchange',render);render();
} catch {
  layout('<p>Не удалось загрузить курс. Проверьте подключение и обновите страницу.</p>');
}
