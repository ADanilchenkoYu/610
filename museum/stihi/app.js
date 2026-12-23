/* Златая цепь: ядро и общий каркас. Остальные механики — в zaly.js, он же и запускает страницу.
   Данные — data/poems.json и data/tasks.json, их проверяет tools/validate.py. */
const V='?v=4',$=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)],m=$('#m');
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const one=a=>a[Math.floor(Math.random()*a.length)],cap=s=>s[0].toUpperCase()+s.slice(1),low=s=>s?s[0].toLowerCase()+s.slice(1):'';
const norm=s=>String(s||'').trim().toLowerCase().replace(/ё/g,'е').replace(/[.,!?«»"]/g,'').replace(/\s+/g,' ');
const plural=(n,a,b,c)=>n%10===1&&n%100!==11?a:[2,3,4].includes(n%10)&&![12,13,14].includes(n%100)?b:c;
let P,T,SRC,ID={},view='home';

/* ---------- память ---------- */
const DAY=864e5,STEP=[1,3,7,14,30];
let S={lv:1,quiet:0,n:{},due:{},best:{},ch:{}};
try{Object.assign(S,JSON.parse(localStorage.getItem('stihi')||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem('stihi',JSON.stringify(S))}catch(e){}};
function note(id,ok){const n=S.n[id]||0;S.n[id]=ok?Math.min(5,n+1):0;S.due[id]=ok?Date.now()+STEP[Math.min(4,n)]*DAY:Date.now();save()}
/* сначала то, что пора повторить, потом новое, потом остальное */
const queue=(a,n)=>{const now=Date.now(),w=x=>S.due[x.id]&&S.due[x.id]<=now?0:S.due[x.id]?2:1;return shuffle(a).sort((x,y)=>w(x)-w(y)).slice(0,n)};
const MR={g:0,x:0};
function report(g,x){MR.g+=g;MR.x+=x;const r=MR.x?MR.g/MR.x:1;try{localStorage.setItem('museum-result',JSON.stringify({q:'stihi',rate:r>=.85?'easy':r>=.6?'ok':'hard',missed:[],at:Date.now()}))}catch(e){}}
function toast(t){$$('.toast').forEach(x=>x.remove());const d=document.createElement('div');d.className='toast';d.setAttribute('role','status');d.textContent=t;document.body.append(d);setTimeout(()=>d.remove(),3000)}

/* ---------- звук: только по нажатию, никогда сам ---------- */
const pl=new Audio();pl.preload='none';let el=null,ac=null;
const paint=()=>{if(el&&el.isConnected){const on=!pl.paused&&!pl.ended;el.textContent=on?'■ Остановить':'▶ '+el.dataset.l}};
['play','pause','ended'].forEach(e=>pl.addEventListener(e,paint));
const stop=()=>{pl.pause();paint();el=null};
m.addEventListener('click',e=>{const b=e.target.closest('[data-u]');if(!b||S.quiet)return;const same=el===b&&!pl.paused;stop();if(same)return;el=b;pl.src=b.dataset.u;pl.play().catch(x=>{if(x.name!=='AbortError'){toast('Звук не загрузился. Можно прочитать глазами.');paint()}})});
const knock=s=>{if(S.quiet||S.lv===3)return;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.frequency.setValueAtTime(s?150:300,t);o.frequency.exponentialRampToValueAtTime(s?70:210,t+.12);g.gain.setValueAtTime(s?.5:.14,t);g.gain.exponentialRampToValueAtTime(.001,t+.16);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.17)}catch(e){}};
/* тема кота: выключена, пока её не включат кнопкой; под голос замолкает */
const mu=new Audio();mu.preload='none';mu.loop=true;let muOn=0;
const music=()=>{const go=muOn&&!S.quiet&&!document.hidden&&view!=='blank'&&S.lv!==3&&(pl.paused||pl.ended);$('#mt').setAttribute('aria-pressed',!!muOn);$('#mt').hidden=S.lv===3||view==='blank';if(!go)return mu.pause();if(!mu.src)mu.src='audio/tema.mp3'+V;if(mu.paused)mu.play().catch(x=>{if(x.name!=='AbortError'){muOn=0;music();toast('Музыка не загрузилась.')}})};
$('#mt').onclick=()=>{muOn=muOn?0:1;music()};['play','pause','ended'].forEach(e=>pl.addEventListener(e,music));
const quiet=()=>{document.body.classList.toggle('quiet',!!S.quiet);$('#qt').setAttribute('aria-pressed',!!S.quiet)};
$('#qt').onclick=()=>{S.quiet=S.quiet?0:1;if(S.quiet){stop();muOn=0}save();quiet();music()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();music()});

/* ---------- стихи и схемы ---------- */
const ACC='\u0301',VOW=/[аеёиоуыэюя]/i,esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const wordRe=w=>new RegExp('(^|[^А-Яа-яЁё])('+esc(w)+')(?![А-Яа-яЁё])','i');
const verse=(L,f)=>`<div class="v">${L.map((l,i)=>l?`<p>${f?f(l,i):l}</p>`:'<p class="sp"></p>').join('')}</div>`;
const lastPut=(l,w,h)=>{let k=-1,mm,r=new RegExp(wordRe(w).source,'gi');while((mm=r.exec(l))){k=mm.index+mm[1].length;r.lastIndex=mm.index+1}return k<0?l:l.slice(0,k)+h+l.slice(k+w.length)};
const GAP='<span class="gap" data-gap><span style="opacity:0">.</span></span>';
const gapVerse=(x,hl)=>verse(x.text,(l,i)=>{if(i===x.line)l=lastPut(l,x.answer,GAP);else if(hl)l=l.replace(wordRe(hl),'$1<mark>$2</mark>');return l});
const fill=(b,w)=>{const g=$('[data-gap]',b);if(g){g.textContent=w;g.classList.add('done')}};
const srcLine=x=>{const s=SRC[x.src];return `<p class="src">${s.author}. «${s.title}», ${s.year}</p>`},tag=x=>x.sheet?`<span class="tag">Строки с листа 610: ${x.sheet}</span>`:'';
/* слоги слова: [{t,s}] s=1 удар, 0 тихий, null односложное */
function sylls(line){const W=line.match(/[А-Яа-яЁё\u0301-]+[^А-Яа-яЁё\s]*/g)||[],out=[];let pre='';for(const w of W){const p=w.replace(/\u0301/g,'');const v=[...p].map((c,i)=>VOW.test(c)?i:-1).filter(i=>i>=0);if(!v.length){pre+=p+' ';continue}
 let a=-1,k=0;[...w].forEach(c=>{if(c===ACC)a=k-1;else k++});const cut=[0];for(let i=1;i<v.length;i++){const c=p.slice(v[i-1]+1,v[i]);let n=0;if(c.length>1){n=/[йрлмнРЛМН]/.test(c[0])?1:0;if(/[ьъ]/.test(c[n]||''))n++}cut.push(v[i-1]+1+n)}
 out.push(v.map((x,i)=>({t:(i?'':pre)+p.slice(cut[i],cut[i+1]),s:v.length===1?(a>=0?1:null):x===a?1:0})));pre=''}return out}
const scheme=(mt,feet,n)=>{const c=T.meters[mt].cell,last=(feet-1)*c.length+c.indexOf('1');return [...Array(n)].map((_,i)=>i<=last?+c[i%c.length]:0)};
const dots=(a,g=[])=>`<div class="dots" role="img" aria-label="${a.map(x=>x?'удар':'тихо').join(', ')}">${a.map((x,i)=>`<i class="${x?'s':''} ${g[0]<=i&&i<g[1]?'g':''}"></i>`).join('')}</div>`;
function gapDots(x){const s=SRC[x.src],W=sylls(x.stress[x.line]),n=W.flat().length,c=s.feet.find(f=>{const l=(f-1)*T.meters[s.meter].cell.length+T.meters[s.meter].cell.indexOf('1');return n>l&&n<=l+3});const ans=norm(x.answer);let i=0,g=[0,0];for(const w of W){const t=norm(w.map(y=>y.t).join(''));if(t===ans)g=[i,i+w.length];i+=w.length}return {h:dots(scheme(s.meter,c,n),g),n:g[1]-g[0],name:T.meters[s.meter].n}}

/* ---------- каркас ---------- */
const page=(v,t,h)=>{stop();if(rec)rec.stop();view=v;$$('.toast').forEach(x=>x.remove());$('#tt').textContent=t;m.innerHTML=h;music();scrollTo(0,0)};
$('#back').onclick=()=>view==='home'?location.href='../':home();
const REC=new Set(['fix','rare','date','meter','trope','back','telegraf','who','prod','strofa','ritm','zvuk','tri','hokku','kuski','shifr','limerik']);/* реплики кота, у которых есть запись */
const voice=(u,l,c='')=>`<button class="btn snd ${c}" data-u="audio/${u}.mp3${V}" data-l="${l}">▶ ${l}</button>`;
const cat=(t,u)=>S.lv===3?'':`<div class="cat"><i role="img" aria-label="Кот учёный"></i><div><p>${t}</p>${u?voice(u,'Послушать кота','g'):''}</div></div>`;
const LV=[['Котёнок','без спешки'],['Учёный кот','редкие слова'],['Экзамен 610','сам, с клавиатуры']];
const HALLS=[['fix','Починка строки','Верни слово по рифме, размеру и смыслу'],['rare','Редкое слово','Пойми старинное слово без словаря'],['date','Письмо без даты','Узнай год по приметам в стихах'],['meter','Лапой по бочонку','Отстучи ритм и назови размер'],['trope','Зеркала','Шесть приёмов с листа 2026 года'],['sheet','Лист 610','Чёрно-белый бланк, без подсказок']];
const thumb=p=>`<img src="img/t_${p.img}.jpg${V}" alt="" loading="lazy">`;
const sideOf=p=>p.side||(/перевод/.test(SRC[p.src].author)?'l':'r');
const hallGrid=H=>`<div class="halls">${H.map(h=>`<button class="hall" data-h="${h[0]}"><b>${h[1]}</b><span>${h[2]}</span>${S.best[h[0]+S.lv]!=null?`<em>Лучший результат: ${S.best[h[0]+S.lv]} %</em>`:''}</button>`).join('')}</div>`;
function home(){const due=P.filter(p=>S.due['n-'+p.id]&&S.due['n-'+p.id]<=Date.now()).slice(0,2);page('home','Златая цепь',`<div class="hero"><img src="img/kot.jpg${V}" alt="Чёрный кот в очках идёт по золотой цепи на дубе у моря"><div><h1>Златая цепь</h1><p>Цепь у лукоморья рассыпалась. Каждое стихотворение, которое ты услышал и разгадал, возвращает одно звено.</p><div class="row" style="margin:0"><button class="btn" id="go">Вечерний заход</button><button class="btn g" id="zl">Все залы</button></div></div></div>
<section><h2>Уровень</h2><div class="seg">${LV.map((l,i)=>`<button data-lv="${i+1}" aria-pressed="${S.lv===i+1}">${l[0]}<small>${l[1]}</small></button>`).join('')}</div></section>
<section><h2>Звенья цепи</h2>${due.length?`<div class="row">${due.map(p=>`<button class="btn g" data-nz="${p.id}">Вспомнить наизусть: ${SRC[p.src].title}</button>`).join('')}</div>`:''}${[['r','Направо: русские поэты'],['l','Налево: стихи издалека, в переводах']].map(([k,t])=>`<h3 class="gh">${t}</h3><div class="chain">${P.filter(p=>sideOf(p)===k).map(p=>`<button class="lk ${S.ch[p.id]?'on':''}" data-p="${p.id}"><i>${thumb(p)}</i><b>${SRC[p.src].title}</b>${SRC[p.src].author}</button>`).join('')}</div>`).join('')}</section>
<section id="zal"><h2>Залы</h2><h3 class="gh">Как на листе 610</h3>${hallGrid(HALLS)}<h3 class="gh">Игры со строками</h3>${hallGrid(HALLS2)}<h3 class="gh">Без оценок</h3>${hallGrid(HALLS3)}</section>
<section class="mute"><p>Тексты сверены с Викитекой, схемы ударений проверены программой. Ответы хранятся только на этом устройстве.</p></section>`);
$$('[data-lv]').forEach(b=>b.onclick=()=>{S.lv=+b.dataset.lv;save();const y=scrollY;home();scrollTo(0,y)});$$('[data-h]').forEach(b=>b.onclick=()=>hall(b.dataset.h));$$('[data-p]').forEach(b=>b.onclick=()=>poem(b.dataset.p));$$('[data-nz]').forEach(b=>b.onclick=()=>naizust(b.dataset.nz));$('#zl').onclick=()=>$('#zal').scrollIntoView({behavior:'smooth'});$('#go').onclick=evening}

/* ---------- вопрос с выбором: после двух ошибок ответ не «дощёлкать» ----------
   c:{q,html,opts:[{t,h,ans,why}],wide,steps:[разметка],hear,after()}; done(балл 0…1, ошибся) */
function choose(b,c,done){let miss=0;b.insertAdjacentHTML('beforeend',`<p class="q">${c.q}</p><div class="opts ${c.wide?'w':''}">${c.opts.map((o,i)=>`<button class="opt" data-i="${i}">${o.h||o.t}</button>`).join('')}</div><div class="say" aria-live="polite"></div>`);
 const box=$$('.opts',b).pop(),say=$$('.say',b).pop(),B=$$('.opt',box);
 const lock=()=>{box.classList.add('lock');B.forEach(x=>x.disabled=true)};
 B.forEach((x,i)=>x.onclick=()=>{const o=c.opts[i];if(o.ans){lock();x.classList.add('ok');c.good&&c.good();say.innerHTML=`<div class="fb"><p><b>${miss?'Теперь верно.':one(['Верно!','Точно!','Да!'])}</b> ${c.hear}</p></div>`;return done(miss?.5:1,false)}
  miss++;x.classList.add('no');x.disabled=true;if(S.lv<3&&miss<2){say.innerHTML=`<div class="fb no"><p>${o.why||'Не подходит.'} Попробуй ещё раз.</p></div>`;c.first&&c.first();return}
  lock();let k=S.lv===3?c.steps.length:0;const show=()=>{const last=k===c.steps.length;say.innerHTML=`<div class="fb st"><p><b>${last?'Как это услышать':'Подсказка '+(k+1)+' из '+c.steps.length}</b></p><p>${last?c.hear:c.steps[k]}</p></div>${last?'<p class="mute">Эта строка вернётся в конце захода.</p>':'<div class="row"><button class="btn g" data-n>'+(k<c.steps.length-1?'Ещё подсказка':'Разбор')+'</button></div>'}`;if(last){B.forEach((y,j)=>{if(c.opts[j].ans)y.classList.add('ok')});c.good&&c.good();done(0,true)}else{$('[data-n]',say).onclick=()=>{k++;show()}}};
  show()})}
const O=(right,wrong)=>shuffle([{...right,ans:1},...wrong]);

/* ---------- шесть механик: каждая возвращает {id,max,draw(b,done)} ---------- */
const BRK={rhyme:'рифма пропала',metre:'рифма есть, но сбился размер',sense:'рифма и размер на месте, но смысл потерялся'};
const G={
fix(x){return {id:x.id,max:S.lv===2?2:1,draw(b,done){const D=x.break,k=S.lv===1?['rhyme','sense']:['rhyme','metre','sense'],g=gapDots(x);
 b.innerHTML=tag(x)+gapVerse(x,S.lv===1?x.partner:'')+srcLine(x);
 choose(b,{q:'Какое слово потерялось?',opts:O({t:x.answer},k.map(r=>({t:D[r].w,why:`«${cap(D[r].w)}»: ${BRK[r]}.`}))),good:()=>fill(b,x.answer),hear:x.hear,
  steps:[`Прочитай вслух и остановись перед пропуском. Рифма спрятана в слове <b>«${x.partner}»</b>.`,`Вот шаг этой строки, большие точки — удары. В пропуске ${g.n} ${plural(g.n,'слог','слога','слогов')}, они обведены.${g.h}`]},
 (p,bad)=>{if(S.lv<2||bad)return done(p,bad);const r=one(['rhyme','metre','sense']),w=D[r].w,q=document.createElement('div');q.className='card';b.append(q);
  choose(q,{q:`А что сломало бы слово «${w}»?`,opts:[['rhyme','Только рифму'],['metre','Только размер'],['sense','Только смысл']].map(([a,t])=>({t,ans:a===r,why:'Подставь слово и прочитай обе строки.'})),hear:`«${cap(w)}»: ${BRK[r]}.`,steps:[`Сравни концы: «${x.partner}» и «${w}». Звучат похоже?`,`Посчитай слоги: в верном слове «${x.answer}» и в слове «${w}».`]},(p2)=>done(p+p2,false))})}}},
rare(x){const mean=(b,done)=>choose(b,{wide:1,q:`Что значит «${x.lemma}»?`,opts:O({t:x.d},x.w.map(t=>({t,why:'Вернись к строке и посмотри на соседние слова.'}))),hear:`${cap(x.lemma)} — ${x.d}. ${x.clue}`,steps:['Закрой слово пальцем. Что могло бы стоять на его месте?',x.clue]},done);
 return {id:x.id,max:S.lv===2?2:1,draw(b,done){if(S.lv===1){b.innerHTML=tag(x)+verse(x.text,(l,i)=>i===x.line?l.replace(wordRe(x.answer),'$1<mark>$2</mark>'):l)+srcLine(x);return mean(b,done)}
 const g=gapDots(x);b.innerHTML=tag(x)+gapVerse(x)+srcLine(x);choose(b,{q:'Какое редкое слово здесь стояло?',opts:O({t:low(x.answer)},x.ins.map(o=>({t:low(o.w),why:o.why?cap(o.why)+'.':'Прочитай вслух: строка спотыкается.'}))),good:()=>fill(b,x.answer),hear:`Здесь стоит «${low(x.answer)}».`,steps:[x.clue,`Послушай шаг строки. В пропуске ${g.n} ${plural(g.n,'слог','слога','слогов')}.${g.h}`]},(p,bad)=>{if(bad)return done(p,bad);const q=document.createElement('div');q.className='card';b.append(q);mean(q,p2=>done(p+p2,false))})}}},
date(x){if(S.lv===1){const y=one(T.date.filter(d=>Math.abs(d.year-x.year)>=30)),A=shuffle([x,y]),r=x.year<y.year?x:y;return {id:x.id,max:1,draw(b,done){b.innerHTML=A.map((d,i)=>`<h3>Письмо ${i+1}</h3>${verse(d.text)}<div style="height:16px"></div>`).join('');
  choose(b,{q:'Какое письмо написано раньше?',opts:A.map((d,i)=>({t:'Письмо '+(i+1),ans:d===r,why:'Найди в стихах вещь, которой раньше не было.'})),hear:A.map((d,i)=>`Письмо ${i+1}: ${SRC[d.src].author}, ${d.year}. ${d.clue}`).join('</p><p>'),steps:['Найди в каждом письме предмет или имя. Когда это появилось?',x.clue]},done)}}}
 return {id:x.id,max:2,draw(b,done){b.innerHTML=tag(x)+gapVerse(x);choose(b,{q:'Какое слово пропало?',opts:O({t:low(x.answer)==='наполеон'?x.answer:low(x.answer)},x.ws.map(t=>({t:SRC[x.src].title==='Бородино'?low(t):t,why:'Проверь рифму, шаг и время.'}))),good:()=>fill(b,x.answer),hear:`Здесь стоит «${x.answer}».`,steps:['О каком времени эти стихи? Найди другие приметы.','Прочитай строку с каждым словом вслух. Какое встаёт ровно?']},(p,bad)=>{if(bad)return done(p,bad);const q=document.createElement('div');q.className='card';b.append(q);
  choose(q,{q:'Когда это написано?',opts:[x.year,...x.years].sort((a,c)=>a-c).map(n=>({t:n,ans:n===x.year,why:n<x.year?'Рано: этого ещё не было.':'Поздно: тогда писали уже о другом.'})),hear:`${SRC[x.src].author}, ${x.year} год. ${x.clue}`,steps:['Что должно было случиться раньше, чем поэт взял перо?',x.clue]},p2=>done(p+p2,false))})}}},
meter(x){const W=sylls(x.stress[0]),F=W.flat(),sc=scheme(x.meter,x.feet,F.length),M=T.meters;return {id:x.id,max:2,draw(b,done){let n=0;b.innerHTML=`<p class="q">Прочитай строку и нажми на слоги, где голос ударяет</p><div class="brl">${W.map(w=>`<div class="wd">${w.map(s=>`<button class="br" aria-pressed="false" data-i="${n++}">${s.t}</button>`).join('')}</div>`).join('')}</div><div class="row"><button class="btn" id="ck">Проверить</button></div><div id="mf"></div><div id="mq"></div>`;
 const B=$$('.br',b);let tries=0;B.forEach(z=>z.onclick=()=>{const on=z.getAttribute('aria-pressed')!=='true';z.setAttribute('aria-pressed',on);z.classList.remove('miss');knock(on)});
 const next=p=>{B.forEach((z,i)=>{z.disabled=true;z.classList.remove('miss');z.setAttribute('aria-pressed',!!sc[i]);if(sc[i])z.classList.add('hit')});$('#ck').parentNode.remove();$('#mf').innerHTML=`<div class="fb ${p?'':'st'}"><p>${p?'<b>Слышишь!</b> ':'<b>Как это услышать.</b> Скажи громче то слово, которое на бочонках тёмное. '}Вот шаг всей строки: ${dots(sc)}</p></div><div class="row"><button class="btn g" id="bt">Показать ритм</button></div>`;
  $('#bt').onclick=()=>{B.forEach((z,i)=>setTimeout(()=>{if(!z.isConnected)return;z.classList.add('beat');knock(sc[i]);setTimeout(()=>z.classList.remove('beat'),190)},i*340))};
  const q=$('#mq');q.className='card';const K=S.lv===1?shuffle([x.meter,one(Object.keys(M).filter(k=>M[k].cell.length===M[x.meter].cell.length&&k!==x.meter))]):Object.keys(M);
  choose(q,{q:S.lv===1?'Каким шагом идёт строка?':'Как зовут этот размер?',wide:1,opts:K.map(k=>({t:M[k].n,h:S.lv===1?`<b>${M[k].talk}</b>`:`<b>${cap(M[k].n)}</b> <small>${M[k].talk}</small>`,ans:k===x.meter,why:`Это было бы «${M[k].talk}».`})),hear:`Это ${M[x.meter].n}. ${M[x.meter].say}`,steps:['Посмотри на первый удар. Сколько тихих слогов перед ним?','А теперь сколько тихих слогов между ударами: один или два?']},(p2,bad)=>done(p+p2,bad||!p))};
 $('#ck').onclick=()=>{const bad=B.filter((z,i)=>{const on=z.getAttribute('aria-pressed')==='true',s=F[i].s;return s===1&&sc[i]?!on:s===0?on:s===null&&!sc[i]?on:false});
  if(!bad.length)return next(tries?.5:1);tries++;if(tries<2){bad.forEach(z=>z.classList.add('miss'));$('#mf').innerHTML=`<div class="fb no"><p>Обведённые бочонки проверь ещё раз. Скажи слово так, будто зовёшь его издалека.</p></div>`}else next(0)}}}},
trope(x){const M=T.tropes,k=S.lv===1?shuffle([x.trope,...shuffle(Object.keys(M).filter(z=>z!==x.trope)).slice(0,2)]):Object.keys(M);return {id:x.id,max:1,draw(b,done){b.innerHTML=tag(x)+verse(x.text,(l,i)=>S.lv===1&&i===x.line?l.replace(wordRe(x.answer),'$1<mark>$2</mark>'):l)+srcLine(x);
 choose(b,{wide:1,q:'Какой приём спрятан в этих строках?',opts:k.map(z=>({t:M[z].n,h:`<b>${cap(M[z].n)}</b><small>${S.lv===1?cap(M[z].d)+': «'+M[z].e+'»':cap(M[z].d)}</small>`,ans:z===x.trope,why:`${cap(M[z].n)} — это ${M[z].d}.`})),hear:`Это ${M[x.trope].n}. ${x.why}`,steps:[`Посмотри на слово «${x.answer}». Что с ним необычного?`,`Ищи приём, где ${M[x.trope].d}.`]},done)}}}};

/* ---------- заход: ошибка возвращается в конце ---------- */
function run(h,Q,end){let i=0,got=0,max=0;const R=[];Q=Q.slice();const back={};
 const step=()=>{if(i===Q.length)return fin();const c=Q[i],q=c.k?G[c.k](c.x):c;page('run',h.t,`<div class="prog" aria-label="Вопрос ${i+1} из ${Q.length}">${Q.map((_,j)=>`<i class="${j<i?R[j]:j===i?'cur':''}"></i>`).join('')}</div>${c.rep?cat('Эта строка вернулась. Теперь ты знаешь, как её слушать.','k_back'):i===0&&h.say?cat(h.say,REC.has(h.k)&&'k_'+h.k):''}<div class="card" id="b"></div><div id="f"></div>`);
  q.draw($('#b'),(g,bad)=>{const r=g/q.max;R[i]=r>=.99?'ok':r>=.5?'mid':'bad';if(!c.rep){got+=g;max+=q.max}note(q.id,r>=.7&&!bad);
   if((bad||r<.5)&&!back[q.id]){back[q.id]=1;Q.push({...c,rep:1})}
   $('#f').innerHTML=`<div class="row"><button class="btn" id="nx">${i<Q.length-1?'Дальше':'Итог'}</button></div>`;$('#nx').onclick=()=>{i++;step()};const y=$('#nx').getBoundingClientRect();if(y.bottom>innerHeight)$('#f').scrollIntoView({block:'end',behavior:'smooth'})})};
 const fin=()=>{report(got,max);const p=Math.round(got/max*100);if(h.k)S.best[h.k+S.lv]=Math.max(S.best[h.k+S.lv]||0,p);save();const w=Object.keys(back).length;page('end',h.t,`<section><h2>${h.t}</h2><p class="score">${p} %</p><p>${p>=85?'Строки звучат как надо.':p>=60?'Хороший слух. Трудные строки вернутся завтра.':'Трудный вечер. Трудные строки вернутся завтра, и они уже знакомые.'}${w?` Сегодня возвращалось строк: ${w}.`:''}</p>${h.ask?`<div class="card"><p class="q">Без оценки, для разговора</p><p style="margin:0">${h.ask}</p></div>`:''}<div class="row"><button class="btn" id="ag">Ещё заход</button><button class="btn g" id="hm">К цепи</button></div></section>`);$('#ag').onclick=h.again;$('#hm').onclick=home;end&&end()};
 step()}
const SAY={fix:'Проверяй слово трижды: рифмуется? не сбивает шаг? есть ли смысл?',rare:'Незнакомое слово не страшно. Соседние слова его выдадут.',date:'Поэт забыл поставить год. Ищи вещи и имена.',meter:'Каждый слог — бочонок. Громкие слоги бей лапой.',trope:'Зеркало показывает вещь чуть иначе. Найди, что изменилось.'};
const bankFor=k=>k==='meter'&&S.lv===1?T.meter.filter(x=>{const F=sylls(x.stress[0]).flat(),s=scheme(x.meter,x.feet,F.length);return F.every((y,i)=>!(s[i]&&y.s===0))}):S.lv===1?T[k].filter(x=>!x.sheet):T[k];
/* пара «знаменитое → с листа 610» стоит рядом */
function pickRound(k,n){let q=queue(bankFor(k),n);if(S.lv===2){const sh=q.find(x=>x.sheet)||one(T[k].filter(x=>x.sheet)||[]);if(sh){q=q.filter(x=>x!==sh&&x.id!==sh.pair).slice(0,n-(sh.pair&&!ID[sh.pair].sheet?2:1));if(sh.pair&&!ID[sh.pair].sheet)q.push(ID[sh.pair]);q.push(sh)}}return q}
function hall(k){const t=[...HALLS,...HALLS2,...HALLS3].find(h=>h[0]===k)[1];if(OWN[k])return OWN[k]();if(k==='sheet')return sheetMenu();if(S.lv===3&&TH[k])return exam(k,t);run({k,t,say:SAY[k],again:()=>hall(k)},(TH[k]?pickRound(k,6):queue(T[k],k==='prod'||k==='shifr'?4:6)).map(x=>({k,x})))}
function evening(){const p=queue(P.map(p=>({...p,id:'p-'+p.id})),1)[0],pid=p.id.slice(2);poem(pid,()=>{if(S.lv===3)return exam('fix','Починка строки');const src=P.find(z=>z.id===pid).src,own=T.fix.filter(x=>x.src===src),used=[];const get=(k,a)=>{const x=queue((a&&a.length?a:bankFor(k)).filter(z=>!used.includes(z.id)),1)[0];used.push(x.id);return {k,x}};run({t:'Вечерний заход',ask:P.find(z=>z.id===pid).ask,again:evening},[get('fix',own),get('rare'),get(one(['date','trope'])),get('meter'),get(one(['telegraf','who','prod','strofa','zvuk','hokku','kuski','limerik']))])})}

/* ---------- стихотворение: услышать, увидеть, открыть секрет, поиграть ---------- */
function poem(id,then){const p=P.find(x=>x.id===id),s=SRC[p.src],st=[[]];p.text.forEach(l=>l?st[st.length-1].push(l):st.push([]));if(p.parts){const f=p.text.filter(Boolean);st.length=0;let i=0;for(const n of p.parts)st.push(f.slice(i,i+=n))}else if(id==='tsar'||id==='vsadnik'){const f=p.text.filter(Boolean);st.length=0;for(let i=0;i<f.length;i+=4)st.push(f.slice(i,i+4))}
 let k=0;page('poem',s.title,`<div class="dark"><h2>${s.title}</h2><p class="mute">${s.author}${p.excerpt?'. '+p.excerpt:''}</p>${p.note?`<p class="mute">${p.note}</p>`:''}${p.audio?`<div class="row snd">${voice(p.audio[0],p.alab?'Один чтец':'Первый чтец')}${voice(p.audio[1],p.alab||'Второй чтец')}</div>`:''}<div id="ln" style="margin-top:22px"></div><div class="row"><button class="btn" id="mo">Открыть строки</button></div></div>`);
 $('#mo').onclick=()=>{if(k===st.length)return see();$('#ln').insertAdjacentHTML('beforeend',`<div class="fade" style="margin-bottom:20px">${verse(st[k])}</div>`);k++;$('#mo').textContent=k===st.length?'Что ты увидел?':'Дальше';$('#mo').scrollIntoView({block:'end',behavior:'smooth'})};
 const see=()=>{page('poem',s.title,`<section class="two"><div class="pic"><img src="img/${p.img}.jpg${V}" alt="Силуэтный рисунок к стихотворению «${s.title}»" style="width:100%;display:block"></div><div><p class="q">${p.see.q}</p><div class="opts w">${p.see.o.map((o,i)=>`<button class="opt" data-i="${i}">${o[0]}</button>`).join('')}</div><div id="r"></div></div></section>`);
  $$('.opt').forEach(b=>b.onclick=()=>{stop();$$('.opt').forEach(x=>x.classList.toggle('ok',x===b));const t=p.see.o[b.dataset.i][1];$('#r').innerHTML=(cat(t,p.audio&&`k_${id}_${b.dataset.i}`)||`<p>${t}</p>`)+`<div class="card"><h3>Секрет</h3><p>${p.sec}</p>${S.lv===3||!p.audio?'':voice(`k_${id}_3`,'Послушать секрет','g')}<p class="mute" style="margin:0">${p.bio}</p>${p.free?`<p class="mute" style="margin:8px 0 0">${p.free}</p>`:''}</div>${p.orig?`<div class="card"><h3>${p.orig.l}</h3><div style="height:8px"></div>${verse(p.orig.t)}</div>`:''}<div class="row"><button class="btn" id="pl">Поиграть</button><button class="btn g" id="nz">Выучить наизусть</button></div>`;$('#nz').onclick=()=>naizust(id);$('#pl').scrollIntoView({block:'end',behavior:'smooth'});
   $('#pl').onclick=()=>{S.ch[id]=1;S.due['p-'+id]=Date.now()+3*DAY;save();if(then)return then();if(S.lv===3)return exam('fix','Починка строки');run({t:s.title,ask:p.ask,again:()=>poem(id)},ownRound(p))}})};}

/* ---------- уровень 3 и «Лист 610»: без звука, кота и подсказок; ответы пишутся руками ---------- */
const TH={fix:{t:'Заполните пропуски, выбрав слова из списка (в списке есть лишние слова!). Помните, что в стихах есть рифма, размер и смысл.'},rare:{t:'Заполните пропуски словами из списка (есть лишние). Рядом выберите значение слова.'},date:{t:'Вставьте слово из списка (есть лишние) и впишите дату написания стихотворения.'},trope:{t:'Заполните пропуски, пользуясь списком слов (есть лишние). Укажите номер тропа, использованного в каждом отрывке.'},meter:{t:'Напишите, каким размером написана каждая строка.'}};
function block(k,I,extra,n){const A=I.map(x=>low(x.answer)==='наполеон'?x.answer:low(x.answer)),bank=k==='meter'?[]:[...A,...extra].sort((a,b)=>a.localeCompare(b,'ru'));const defs=k==='rare'?shuffle([...I.map(x=>x.d),I[0].w[0]]):[];const yrs=k==='date'?[...new Set([...I.map(x=>x.year),1703,1784,1958])].sort():[];
 const inp=(x,f,l,ex='')=>`<input type="text" data-id="${x.id}" data-f="${f}" aria-label="${l}" autocomplete="off" autocapitalize="off" spellcheck="false" ${ex}>`;
 const h=`<div class="tk"><em><b>${n}.</b> ${TH[k].t}</em>${k==='trope'?`<table>${Object.values(T.tropes).sort((a,b)=>a.no-b.no).map(t=>`<tr><td>${t.no}</td><td><b>${cap(t.n)}</b></td><td>${t.d} («${t.e}»)</td></tr>`).join('')}</table>`:''}${bank.length?`<p class="bank">Слова: ${bank.join(', ')}.</p>`:''}${yrs.length?`<p class="bank">Даты: ${yrs.join(', ')}.</p>`:''}
 <div class="tb">${I.map(x=>`<div data-c="${x.id}">${k==='meter'?verse(x.text)+`<label class="fld">Размер ${inp(x,'meter','Размер')}</label>`:verse(x.text,(l,i)=>i===x.line?lastPut(l,x.answer,inp(x,'word','Пропущенное слово')):l)}
 ${k==='rare'?`<label class="fld">Значение <select data-id="${x.id}" data-f="def"><option value="">—</option>${defs.map(d=>`<option>${d}</option>`).join('')}</select></label>`:k==='date'?`<label class="fld">Дата ${inp(x,'year','Дата','inputmode="numeric" maxlength="4"')}</label>`:k==='trope'?`<label class="fld">Троп номер ${inp(x,'trope','Троп номер','inputmode="numeric" maxlength="1"')}</label>`:''}</div>`).join('')}</div></div>`;return h}
const right=(x,f)=>f==='word'?x.answer:f==='def'?x.d:f==='year'?x.year:f==='trope'?T.tropes[x.trope].no:T.meters[x.meter].n;
const why=x=>x.hear||x.why||(x.meter?`Это ${T.meters[x.meter].n}: ${T.meters[x.meter].talk}. ${T.meters[x.meter].say}`:x.clue);
function paper(t,list,k,again){const it=list.flatMap(l=>l[1]);page('blank',t,`<div class="blank"><div class="hd"><span>Фамилия ____________</span><span>Имя ____________</span><span>Отчество ____________</span><span>Тренировочный лист</span></div>${list.map((l,i)=>block(l[0],l[1],l[2],i+1)).join('')}<div class="row" style="margin-top:26px"><button class="btn" id="ok">Сдать работу</button></div><div id="tot" role="status"></div></div>`);
 $('#ok').onclick=()=>{const F=$$('[data-f]'),bad={};let g=0;F.forEach(e=>{const x=ID[e.dataset.id],ok=norm(e.value)===norm(right(x,e.dataset.f));e.disabled=true;if(ok)g++;else{e.classList.add('bad');(bad[x.id]=bad[x.id]||[]).push(right(x,e.dataset.f))}});it.forEach(x=>{note(x.id,!bad[x.id]);const c=$(`[data-c="${x.id}"]`),s=SRC[x.src];c.insertAdjacentHTML('beforeend',`<div class="fix">${bad[x.id]?`<b>Верно: ${bad[x.id].join('; ')}.</b> ${why(x)}<br>`:'<b>Верно.</b> '}${s.author}. «${s.title}», ${s.year}.${x.sheet?` Это строки с листа 610, ${x.sheet}.`:''}</div>`)});
  const p=Math.round(g/F.length*100);report(g,F.length);S.best[k]=Math.max(S.best[k]||0,p);save();$('#ok').hidden=true;$('#tot').innerHTML=`<h2>${g} ${plural(g,'балл','балла','баллов')} из ${F.length}</h2><p>Разбор стоит под каждым отрывком. Ошибки вернутся завтра на уровне «Учёный кот».</p><div class="row"><button class="btn" id="ag">Новый лист</button><button class="btn" id="hm">К цепи</button></div>`;$('#ag').onclick=again;$('#hm').onclick=home;$('#tot').scrollIntoView({behavior:'smooth',block:'end'})}}
function exam(k,t){const s=one(T.sheet);let I=queue(T[k],k==='rare'||k==='date'||k==='meter'?4:6);/* размеры и слова в листе не повторяются */if(k==='meter'){const u={};I=shuffle(T.meter).filter(x=>!u[x.meter]&&(u[x.meter]=1))}if(k==='trope'){const u={};I=shuffle(T.trope).filter(x=>!u[x.trope]&&(u[x.trope]=1))}
 const A=new Set(I.map(x=>norm(x.answer||''))),pool=k==='fix'?I.flatMap(x=>[x.break.rhyme.w,x.break.metre.w]):k==='rare'?I.flatMap(x=>x.ins.filter(o=>!o.why).map(o=>low(o.w))):k==='date'?I.flatMap(x=>x.ws.slice(0,1)):k==='trope'?s.tropex:[];const ex=[...new Set(shuffle(pool))].filter(w=>!A.has(norm(w))).slice(0,5);paper(t,[[k,I,ex]],k+3,()=>exam(k,t))}
function sheetMenu(){page('sheets','Лист 610',`<section><h2>Лист 610</h2><p>Пять заданий, как на бланке гимназии. Слова пишутся с клавиатуры, в списках есть лишние. Звука, кота и подсказок нет. Разбор появится, когда сдашь работу.</p><div class="row">${T.sheet.map((s,i)=>`<button class="btn" data-s="${i}">Вариант ${i+1}</button>`).join('')}</div><p class="mute">Это тренировочные листы по образцу заданий 2008, 2016, 2021, 2024, 2025 и 2026 годов. Строки с настоящих листов подписаны в разборе.</p></section>`);$$('[data-s]').forEach(b=>b.onclick=()=>sheet(+b.dataset.s))}
function sheet(i){const s=T.sheet[i];paper('Лист 610, вариант '+(i+1),['fix','rare','date','trope','meter'].map(k=>[k,s[k].map(id=>ID[id]),s[k+'x']||[]]),'sheet'+S.lv,sheetMenu)}

