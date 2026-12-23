/* Знаменитые оперы и балеты: игра. Данные — data.js (window.TEATR). */
const D=window.TEATR,T=D.T,V='?v=3',$=s=>document.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)],m=$('#m');
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=(a,n)=>shuffle(a).slice(0,n),one=a=>a[Math.floor(Math.random()*a.length)],uniq=a=>[...new Set(a)];
const X=k=>T.find(x=>x.k===k),q=t=>'«'+t+'»',ttl=x=>q(x.t),kind=x=>x.g==='o'?'опера':'балет';
const img=x=>'img/s_'+x.k+'.jpg'+V,th=x=>'img/t_'+x.k+'.jpg'+V;
const FOLK=['народ','древние греки','античные историки','без автора','народная память','автор неизвестен','разные сказочники'];
const src=x=>FOLK.includes(x.a)?x.w[0].toUpperCase()+x.w.slice(1):x.a+', '+x.w;
const cap=s=>s[0].toUpperCase()+s.slice(1);
const norm=s=>String(s).toLowerCase().replace(/ё/g,'е').replace(/[^а-яa-z]/g,'');

/* ---------- память ---------- */
const DAY=864e5,today=()=>new Date().toLocaleDateString('sv');
let S={best:{},n:{},due:{},miss:{},talk:{},heard:{},eve:'',streak:0,claps:0};
try{Object.assign(S,JSON.parse(localStorage.getItem('opera')||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem('opera',JSON.stringify(S))}catch(e){}};
const STEP=[1,3,7,14,30],lit=x=>(S.n[x.id]||0)>=3;
function note(ids,ok){ids.forEach(id=>{const n=S.n[id]||0;if(ok){S.n[id]=Math.min(5,n+1);S.due[id]=Date.now()+STEP[Math.min(4,n)]*DAY;delete S.miss[id]}else{S.n[id]=Math.max(0,n-1);S.due[id]=Date.now();S.miss[id]=1;MR.miss.add(id)}});save()}
const MR={got:0,max:0,miss:new Set()};
function report(got,max){MR.got+=got;MR.max+=max;const r=MR.max?MR.got/MR.max:1;
 try{localStorage.setItem('museum-result',JSON.stringify({q:'opera',rate:r>=.85?'easy':r>=.6?'ok':'hard',missed:[...MR.miss],at:Date.now()}))}catch(e){}}
function toast(t){$$('.toast').forEach(x=>x.remove());const d=document.createElement('div');d.className='toast';d.setAttribute('role','status');d.textContent=t;document.body.append(d);setTimeout(()=>d.remove(),3200)}

/* ---------- звук ---------- */
const pl=new Audio();pl.preload='auto';let el=null;
const paint=()=>{if(!el)return;const on=!pl.paused&&!pl.ended;el.classList.toggle('on',on);el.textContent=(on?'■ ':'▶ ')+(on?'Остановить':el.dataset.l)};
['play','pause','ended'].forEach(e=>pl.addEventListener(e,paint));
const stop=()=>{pl.pause();paint();el=null};
function play(u,b){const same=el===b&&!pl.paused;stop();if(same)return;el=b;pl.src=u;const p=pl.play();if(p)p.catch(e=>{if(e.name!=='AbortError'){toast('Звук не загрузился. Проверь интернет и нажми ещё раз.');paint()}})}
const snd=(u,l)=>`<button class="snd" data-u="${u}" data-l="${l}">▶ ${l}</button>`;
m.addEventListener('click',e=>{const b=e.target.closest('.snd');if(b){play(b.dataset.u,b);if(b.dataset.h){S.heard[b.dataset.h]=1;save()}}});
const say=(k,t)=>`<div class="say"><img src="img/platon.jpg${V}" alt="Капельдинер Платон Ильич"><div><p>${t}</p>${snd('audio/v_'+k+'.mp3'+V,'Послушать')}</div></div>`;
/* мелодии: открытые файлы и семейные записи из закрытого хранилища */
const FAM={igor:'borodin',romeo:'prokofiev',zhar:'stravinsky',kihot:'minkus',yar:'tishchenko'},MEL={};
Object.keys(D.PM).forEach(k=>FAM[k]='op-'+k);
let VOI=D.V.map(v=>({...v,u:v.f+V})),FAMILY=null;
Object.entries(D.M||{}).forEach(([k,v])=>MEL[k]=v.f+V);
const tunes=()=>T.filter(x=>MEL[x.k]);
async function family(){try{const x=location.hash.match(/k=([A-Za-z0-9_-]{16,})/);FAMILY=(x&&x[1])||localStorage.getItem('museum-family')}catch(e){}if(!FAMILY)return;
 let box=null;try{box=await caches.open('museum-private')}catch(e){}
 const get=async c=>{const key=new URL('../__kapel-mel-'+c,location.href.split('#')[0]).href;let b=null;
  try{const r=box&&await box.match(key);if(r)b=await r.blob()}catch(e){}
  if(!b)try{const r=await fetch('https://akunilczueybkyoaiksa.supabase.co/rest/v1/rpc/museum_get',{method:'POST',headers:{apikey:'sb_publishable_FTw98SWhHvXRiRuIHdfJPg_zZ8DOPsU','Content-Type':'application/json'},body:JSON.stringify({p_id:FAMILY+'-mel-'+c})});
   const j=r.ok&&await r.json();if(!j||!j.mp3)return null;const t=atob(j.mp3),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);b=new Blob([u],{type:'audio/mpeg'});
   if(box)await box.put(key,new Response(b,{headers:{'Content-Type':'audio/mpeg'}})).catch(()=>{})}catch(e){return null}
  return URL.createObjectURL(b)};
 /* три загрузки сразу; голоса подменяют нейросетевые, только когда пришли все шесть */
 const real={},Q=[...D.PV.map(v=>['op-v-'+v.k,u=>{real[v.k]=u;if(D.PV.every(z=>real[z.k]))VOI=D.PV.map(z=>({...z,u:real[z.k]}))}]),
  ...Object.entries(FAM).map(([k,c])=>[c,u=>{MEL[k]=u;const w=document.getElementById('mel-'+k);if(w)w.outerHTML=snd(u,T.find(x=>x.k===k).m)}])];
 const work=async()=>{while(Q.length){const [c,f]=Q.shift(),u=await get(c);if(u)f(u)}};
 await Promise.all([work(),work(),work()])}

/* ---------- каркас ---------- */
let view='home';
$('#back').onclick=()=>{stop();view==='home'?location.href='../':view==='show'?poster():home()};
const page=(v,t,h)=>{stop();view=v;$('#tt').textContent=t;$('#cnt').textContent=T.filter(lit).length+' из '+T.length;m.innerHTML=h;scrollTo(0,0)};
/* late: ответ верный, но со второй попытки или с подсказкой; «Почти!» остаётся для частично верных */
const fb=(r,h,late)=>`<div class="fb ${r===1||late?'':r>0?'mid':'no'}" role="status"><b>${late?late:r===1?one(['Браво!','Верно!','Аплодисменты!']):r>0?'Почти!':'Мимо.'}</b> ${h}</div>`;
/* подсказка не должна называть спектакль */
const STEM=/^(из|за|и|о|на|царя|царе|князь|жизнь|сказка|красавица|волшебная|золотой|озеро)$/i;
const hide=(t,x)=>{const W=x.t.split(/[ -]/).filter(w=>!STEM.test(w)).map(w=>w.slice(0,Math.max(4,w.length-2)).toLowerCase());return t.replace(/[А-Яа-яЁё-]+/g,w=>W.some(z=>w.toLowerCase().includes(z))?'…':w)};
const brief=x=>`${ttl(x)} — ${kind(x)}, ${x.c}, ${x.y}. Сюжет: ${FOLK.includes(x.a)?x.w:src(x)}.`;
const near=(x,f,n)=>{/* похожие спектакли труднее отличить */const v=f(x),same=uniq(shuffle(T.filter(y=>y.g===x.g)).map(f)).filter(z=>z!==v),far=uniq(shuffle(T.filter(y=>y.g!==x.g)).map(f)).filter(z=>z!==v&&!same.includes(z));
 return shuffle([v,...uniq([...same.slice(0,2),...far.slice(0,1),...same.slice(2),...far.slice(1)]).slice(0,n-1)])};
function opts(box,list,ans,done,keep){box.innerHTML=`<div class="opts">${list.map(o=>`<button class="opt">${o}</button>`).join('')}</div>`;
 $$('.opt',box).forEach((b,i)=>b.onclick=()=>{const ok=list[i]===ans;if(!ok&&keep&&keep(b))return;$$('.opt',box).forEach((c,j)=>{c.disabled=true;if(list[j]===ans)c.classList.add('ok')});if(!ok)b.classList.add('no');done(ok)})}
/* серия вопросов: у вопроса {ids,max,draw(box,done)}; done(баллы, разбор) */
function run(h,Q,end){let i=0,got=0,max=0;const R=[];
 const step=()=>{if(i===Q.length)return end?end(got,max):finish(h,got,max);const c=Q[i];
  page('hall',h.t,`<div class="prog">${Q.map((_,j)=>`<i class="${j<i?(R[j]===1?'ok':R[j]>0?'mid':'bad'):j===i?'cur':''}"></i>`).join('')}</div>${i===0&&h.k&&h.v?say(h.v,h.s):''}<div id="b"></div><div id="f"></div>`);
  c.draw($('#b'),(g,t,late)=>{got+=g;max+=c.max;R[i]=g/c.max;if(c.ids)note(c.ids,g/c.max>=.6);S.claps+=g;save();
   $('#f').innerHTML=fb(R[i],t,late)+`<div class="row"><button class="btn" id="nx">${i<Q.length-1?'Дальше':'Итог'}</button></div>`;$('#nx').onclick=()=>{i++;step()};
   const y=$('#f').getBoundingClientRect();if(y.bottom>innerHeight)$('#f').scrollIntoView({block:y.height<innerHeight-70?'end':'start',behavior:'smooth'})})};step()}
function finish(h,got,max){report(got,max);const r=Math.round(got/max*100),was=S.best[h.k]||0;S.best[h.k]=Math.max(was,r);save();const all=HALLS.filter(z=>(S.best[z.k]||0)>=70).length,fresh=was<70&&r>=70;
 page('hall',h.t,`<p class="cap">${h.t}</p><div class="score">${got} из ${max}</div>
 <p class="lead">${r>=90?'Зал встаёт. Браво!':r>=70?'Хороший спектакль. Публика довольна.':'Репетиция удалась, до премьеры ещё шаг. Для огней нужно 70 %.'}${fresh?` В театре зажёгся новый ярус: светит ${all} из ${HALLS.length}.`:''}</p>
 ${fresh&&all===HALLS.length?say('fin','Браво! Большая люстра горит. Это аплодисменты вам, директор!'):''}
 <div class="row"><button class="btn" id="ag">Ещё раз</button><button class="btn g" id="hm">В театр</button></div>`);$('#ag').onclick=h.f;$('#hm').onclick=home}

/* ---------- вопросы ---------- */
/* занавес: шесть полотнищ, каждое открытое стоит балл */
const qCurtain=x=>({ids:[x.id],max:6,draw(b,done){let left=shuffle([0,1,2,3,4,5]),pts=5,over=false;
 b.innerHTML=`<p class="q">Какой это спектакль?</p><div class="scene"><img src="${img(x)}" alt="Сцена за занавесом">${[0,1,2,3,4,5].map(i=>`<div class="ct" style="left:${i*16.6}%;--x:${i<3?'#7b1526':'#1b3a70'};--y:${i<3?'#9b2436':'#2a5195'}"></div>`).join('')}</div>
 <div class="stp"><button class="btn g" id="op">Открыть ещё</button><b id="pt"></b></div><div id="o"></div><div id="o2"></div>`;
 const C=$$('.ct',b),lift=()=>{const i=left.pop();if(i!==undefined)C[i].classList.add('up')},cnt=()=>{$('#pt').textContent=over?'':'Сейчас за верный ответ: '+pts+(pts===1?' балл':pts<5?' балла':' баллов');$('#op').disabled=over||pts===1};
 setTimeout(lift,350);cnt();$('#op').onclick=()=>{lift();pts--;cnt()};
 opts($('#o'),near(x,ttl,4),ttl(x),ok=>{over=true;C.forEach(c=>c.classList.add('up'));$('.stp').remove();const g=ok?pts:0;
  $('#o2').innerHTML='<p class="q">Последний балл: кто сочинил музыку?</p><div></div>';opts($('#o2').lastChild,near(x,y=>y.c,4),x.c,k=>done(g+(k?1:0),`${brief(x)} Примета сцены: ${x.d}.`,ok&&k?'Верно!':''))})}});
const WHY={o:['История рассказана пением: герой поёт','Герой не танцует, а поёт во весь голос'],b:['История рассказана танцем, без слов','Герои танцуют, и никто не поёт']};
const BADWHY=['Здесь красивые костюмы','Сюжет взят из книги','Играет большой оркестр','На сцене много артистов','Действие идёт в старину'];
const qGenre=x=>({ids:[x.id],max:2,draw(b,done){b.innerHTML=`<p class="q">Это опера или балет?</p><div class="scene"><img src="${img(x)}" alt="Сцена из спектакля"></div><div id="o"></div><div id="o2"></div>`;
 opts($('#o'),['Опера','Балет'],cap(kind(x)),ok=>{const w=one(WHY[x.g]);$('#o2').innerHTML='<p class="q">Что это доказывает?</p><div></div>';
  opts($('#o2').lastChild,shuffle([w,...pick(BADWHY,2)]),w,k=>done((ok?1:0)+(k?1:0),`${brief(x)} Костюмы, оркестр и книга бывают и в опере, и в балете.`))})}});
const qTune=x=>({ids:[x.id],max:2,draw(b,done){let tr=0;const M=D.M[x.k]||D.PM[x.k];b.innerHTML=`<p class="q">Из какого спектакля эта музыка?</p><div class="row">${snd(MEL[x.k],'Включить музыку')}</div><div id="h"></div><div id="o"></div>`;
 opts($('#o'),near(x,ttl,4),ttl(x),ok=>{stop();done(ok?2-tr:0,`${brief(x)} Звучало: ${x.m}.${M&&M.e?' '+M.e:''}`,ok&&tr?'Верно, со второй попытки!':'')},c=>{if(tr)return false;tr=1;c.disabled=true;c.classList.add('no');$('#h').innerHTML=`<p class="rule">Послушай ещё раз. Подсказка: это ${kind(x)}, а на сцене ${hide(x.d,x)}.</p>`;return true})}});
const qBook=x=>({ids:[x.id],max:2,draw(b,done){const two=T.filter(y=>y.w===x.w),L=near(x,src,4);b.innerHTML=`<p class="q">Откуда пришёл сюжет: ${kind(x)} ${ttl(x)}?</p><div class="scene"><img src="${img(x)}" alt="${x.t}"></div><div id="o"></div><div id="o2"></div>`;
 opts($('#o'),L,src(x),ok=>{$('#o2').innerHTML='<p class="q">Что это за сочинение?</p><div></div>';const P=['сказка','поэма','легенда','роман','трагедия','былина','комедия','событие истории','миф'].filter(z=>z!==x.kind&&!x.kind.includes(z)&&!(x.kind==='миф'&&z==='легенда')&&!(x.kind==='легенда'&&/миф|сказка/.test(z))&&!(x.k==='kihot'&&z==='комедия'));
  opts($('#o2').lastChild,shuffle([x.kind,...pick(P,3)]).map(cap),cap(x.kind),k=>done((ok?1:0)+(k?1:0),`${brief(x)} ${x.ln}`))})}});
const qShelf=()=>{const P=['ruslan','saltan','boris','onegin','petush','vsad'],o=['sneg','igor','konek','sadko','susan','yar','spyash','karmen'];return{ids:null,max:4,draw(b,done){const L=shuffle([...pick(P,4),...pick(o,4)]).map(X);
 b.innerHTML=`<p class="q">Полка Пушкина. Отметь четыре спектакля по его книгам.</p><div class="multi">${L.map(x=>`<button aria-pressed="false"><img src="${th(x)}" alt=""><b>${x.t}</b></button>`).join('')}</div><button class="btn" id="ck" disabled>Проверить</button>`;
 const B=$$('.multi button',b),on=()=>B.filter(z=>z.classList.contains('pick'));B.forEach(z=>z.onclick=()=>{if(!z.classList.contains('pick')&&on().length===4)return toast('Отмечено уже четыре. Сними лишнее.');z.setAttribute('aria-pressed',z.classList.toggle('pick'));$('#ck').disabled=on().length!==4});
 $('#ck').onclick=()=>{let g=0;B.forEach((z,i)=>{const w=P.includes(L[i].k),p=z.classList.contains('pick');z.disabled=true;if(w)z.classList.add('ok');else if(p)z.classList.add('no');if(w&&p)g++;if(p||w)note([L[i].id],w&&p)});$('#ck').remove();
  done(g,'По Пушкину: '+L.filter(x=>P.includes(x.k)).map(ttl).join(', ')+'. '+L.filter(x=>!P.includes(x.k)).slice(0,2).map(x=>ttl(x)+' — '+src(x)).join('; ')+'.')}}}};
const VO=['Сопрано','Меццо-сопрано','Контральто','Тенор','Баритон','Бас'];
const VD={'Сопрано':'самый высокий женский','Меццо-сопрано':'средний женский','Контральто':'самый низкий женский','Тенор':'высокий мужской','Баритон':'средний мужской','Бас':'самый низкий мужской'};
const HERO=T.filter(x=>x.g==='o').flatMap(x=>x.r.filter(r=>VO.includes(cap(r[1]))).map(r=>({x,n:r[0],v:cap(r[1])})));
const qHero=h=>({ids:[h.x.id],max:2,draw(b,done){let tr=0;b.innerHTML=`<p class="q">${ttl(h.x)}. ${cap(h.n)}. Какой это голос?</p><div class="scene"><img src="${img(h.x)}" alt="${h.x.t}"></div><div id="h"></div><div id="o"></div>`;
 opts($('#o'),VO,h.v,ok=>done(ok?2-tr:0,`${cap(h.n)} — ${h.v.toLowerCase()}, ${VD[h.v]} голос.${h.n==='Лель'||h.n==='Ваня'||h.n==='Ратмир'?' Мужскую роль поёт женщина: так композитор показал, что герой совсем юный.':''}`,ok&&tr?'Верно, со второй попытки!':''),c=>{if(tr)return false;tr=1;c.disabled=true;c.classList.add('no');$('#h').innerHTML=`<p class="rule">Подсказка: это ${VD[h.v]} голос.</p>`;return true})}});
const qEar=v=>({ids:null,max:2,draw(b,done){let tr=0;b.innerHTML=`<p class="q">Послушай. Какой это голос?</p><div class="row">${snd(v.u,'Включить голос')}</div><div id="h"></div><div id="o"></div>`;
 opts($('#o'),v.o||VO,v.v,ok=>{stop();done(ok?2-tr:0,`${v.v}, ${VD[v.v]} голос. ${v.t}`,ok&&tr?'Верно, со второй попытки!':'')},c=>{if(tr)return false;tr=1;c.disabled=true;c.classList.add('no');$('#h').innerHTML=`<p class="rule">Послушай ещё раз. Подсказка: это ${VD[v.v]} голос.</p>`;return true})}});
const qOrderV=()=>order('Расставь голоса от самого высокого к самому низкому.',VO,null,'Сопрано, меццо-сопрано, контральто, тенор, баритон, бас. Сначала три женских, потом три мужских.',3);
const qProp=x=>({ids:[x.id],max:3,draw(b,done){let p=3;const z=3.6,px=(x.pr[1]*z-.5)/(z-1)*100,H=1.5,py=(x.pr[2]*z-.5*H)/(z-H)*100;const c=v=>Math.max(0,Math.min(100,v));
 b.innerHTML=`<p class="q">Из какого спектакля эта вещь?</p><div class="lens" role="img" aria-label="${x.pr[0]}" style="background-image:url('${img(x)}');background-size:${z*100}% auto;background-position:${c(px)}% ${c(py)}%"></div><p style="text-align:center"><b>${cap(x.pr[0])}</b></p><div class="stp"><button class="btn g" id="hi">Подсказка</button></div><div id="h"></div><div id="o"></div>`;
 $('#hi').onclick=()=>{p--;$('#h').insertAdjacentHTML('beforeend',`<p class="rule">${p===2?'Это '+kind(x)+'. '+hide(x.p[0],x):'Музыку написал '+x.c+'.'}</p>`);if(p===1)$('#hi').remove()};
 opts($('#o'),near(x,ttl,4),ttl(x),ok=>{const s=$('.stp');if(s)s.remove();done(ok?p:0,`${brief(x)} ${x.p[2]}`,ok&&p<3?'Верно, с подсказкой!':'')})}});
/* расставить по порядку */
function order(t,right,ids,why,max){return{ids,max,draw(b,done){let L=shuffle(right),o=[];if(L.join()===right.join())L.push(L.shift());
 b.innerHTML=`<p class="q">${t}</p><p class="mute">Нажимай по порядку. Нажмёшь ещё раз, номер исчезнет.</p><div class="ord">${L.map(s=>`<button><u></u><span>${s}</span></button>`).join('')}</div><button class="btn" id="ck" disabled>Проверить</button>`;
 const B=$$('.ord button',b),p=()=>{B.forEach((z,i)=>{const n=o.indexOf(i);z.classList.toggle('pick',n>=0);z.firstChild.textContent=n>=0?n+1:''});$('#ck').disabled=o.length<L.length};
 B.forEach((z,i)=>z.onclick=()=>{const n=o.indexOf(i);n>=0?o.splice(n,1):o.push(i);p()});
 $('#ck').onclick=()=>{let g=0,c=0;o.forEach((i,n)=>{const ok=L[i]===right[n];if(ok)g++;B[i].classList.add(ok?'ok':'no');if(n&&right.indexOf(L[o[n]])>right.indexOf(L[o[n-1]]))c++});B.forEach(z=>z.disabled=true);$('#ck').remove();
  const r=g===right.length?max:Math.min(max-1,Math.floor(max*c/(right.length-1)));done(r,why)}}}}
const qPlot=x=>order(`${cap(kind(x))} ${ttl(x)}. Собери историю.`,x.p,[x.id],`${x.p.join(' ')}${x.k==='lebed'?' Концовок у балета несколько: где-то герои побеждают, где-то погибают.':''}`,3);
const qErr=x=>{const [s,w,r,o]=D.E[x.k];return{ids:[x.id],max:2,draw(b,done){const W=s.split(' '),clean=z=>z.replace(/[«».,!?]/g,''),bad=W.findIndex(z=>clean(z)===clean(w));
 b.innerHTML=`<p class="q">В подсказке суфлёра одно неверное слово. Нажми на него.</p><div class="words">${W.map(z=>`<button>${z}</button>`).join('')}</div><div id="o"></div>`;
 $$('.words button',b).forEach((z,i)=>z.onclick=()=>{const ok=i===bad;$$('.words button',b).forEach(y=>y.disabled=true);if(!ok)z.classList.add('no');$$('.words button',b)[bad].classList.add('ok');
  $('#o').innerHTML=`<p class="q">Вместо «${w}» должно быть…</p><div></div>`;opts($('#o').lastChild,shuffle([r,...o]),r,k=>done((ok?1:0)+(k?1:0),`Правильно: ${s.replace(w,'<b>'+r+'</b>')} ${brief(x)}`))})}}};
const idsOf=l=>T.filter(x=>l.includes(ttl(x))).map(x=>x.id);
const qOdd=([L,n,y,bad])=>({ids:idsOf([L[n]]),max:3,draw(b,done){const s=shuffle(L);b.innerHTML='<p class="q">Кто на афише лишний?</p><div id="o"></div><div id="o2"></div>';
 opts($('#o'),s,L[n],ok=>{$('#o2').innerHTML='<p class="q">Почему?</p><div></div>';opts($('#o2').lastChild,shuffle([y,...bad]),y,k=>done((ok?1:0)+(k?2:0),`${L[n]}. ${y}. В 610 за причину дают больше, чем за само слово.`))})}});
const qPairs=n=>{const P=pick(D.P,n);return{ids:null,max:n,draw(b,done){const R=shuffle(P.map(p=>p[1]));let a=null,left=n,bad=new Set();b.innerHTML=`<p class="q">Соедини героев одного спектакля.</p><div class="pairs"></div>`;const G=$('.pairs');
 P.forEach((p,i)=>G.insertAdjacentHTML('beforeend',`<button class="opt" data-a="${i}">${p[0]}</button><button class="opt" data-b="${i}">${R[i]}</button>`));
 $$('[data-a]',G).forEach(z=>z.onclick=()=>{if(a)a.classList.remove('pick');a=z;z.classList.add('pick')});
 $$('[data-b]',G).forEach(z=>z.onclick=()=>{if(!a)return toast('Сначала выбери героя слева.');const p=P[a.dataset.a];if(p[1]===z.textContent){a.classList.remove('pick');[a,z].forEach(y=>{y.classList.add('ok');y.disabled=true});note([X(p[2]).id],!bad.has(p[0]));a=null;if(!--left)done(n-bad.size,P.map(p=>p[0]+' и '+p[1]+' — '+ttl(X(p[2]))).join('. ')+'.')}
  else{bad.add(p[0]);z.classList.add('no');setTimeout(()=>z.classList.remove('no'),600)}})}}};
const qNew=([k,h,t,keys])=>{const x=X(k);return{ids:[x.id],max:3,draw(b,done){let p=3;b.innerHTML=`<p class="q">Новое название старого спектакля. Кто главный герой?</p><div class="eq">${q(t)}</div><input class="txt" id="i" aria-label="Имя героя" placeholder="Напиши имя" autocomplete="off"><div class="row"><button class="btn" id="ok">Ответить</button><button class="btn g" id="hi">Подсказка</button></div><div id="h"></div><div id="o"></div>`;
 const end=g=>{$('#i').disabled=true;$$('.row,.opts',b).forEach(z=>z.remove());done(g,`${h} ${t.replace('… ','')}. ${brief(x)}`,g&&g<3?'Верно, с подсказкой!':'')};
 const go=()=>{const v=norm($('#i').value);if(v.length<3)return toast('Напиши имя героя.');if(keys.some(z=>v.includes(norm(z))))end(p);else hint('Не этот герой. ')};
 const hint=t=>{p--;if(p===2)$('#h').innerHTML=`<p class="rule">${t||''}Это ${kind(x)}, композитор ${x.c}.</p>`;else{$('.row',b).remove();$('#i').disabled=true;$('#h').innerHTML=`<p class="rule">${t||''}Выбери героя.</p>`;opts($('#o'),shuffle([h,...pick(D.N.filter(z=>z[1]!==h&&z[1]!=='Иван').map(z=>z[1]),3)]),h,ok=>end(ok?1:0))}};
 $('#ok').onclick=go;$('#i').onkeydown=e=>{if(e.key==='Enter')go()};$('#hi').onclick=()=>hint()}}};
const qTwin=([k,t,y,o,w])=>({ids:k.map(z=>X(z).id),max:2,draw(b,done){b.innerHTML=`<p class="q">${t}</p><div id="o"></div>`;opts($('#o'),shuffle([y,...o]),y,ok=>done(ok?2:0,`${y}. ${w}`))}});
const qForm=([f,y,o,w])=>({ids:idsOf([y]),max:2,draw(b,done){b.innerHTML=`<p class="q">Что получится?</p><div class="eq">${f} = ?</div><div id="o"></div>`;opts($('#o'),shuffle([y,...o]),y,ok=>done(ok?2:0,`${y}. ${w}`))}});
const GR=w=>D.WG.o.includes(w)?'o':D.WG.b.includes(w)?'b':'x';
const qWord=([w,d],rev)=>({ids:null,max:1,draw(b,done){const o=pick(D.W.filter(z=>z[0]!==w),3);b.innerHTML=rev?`<p class="q">Как это называется?</p><div class="eq" style="font-size:28px">${d}</div><div id="o"></div>`:`<p class="q">Что значит это слово?</p><div class="eq">${w}</div><div id="o"></div>`;
 const f=z=>rev?z[0]:z[1];opts($('#o'),shuffle([[w,d],...o]).map(f),f([w,d]),ok=>done(ok?1:0,`${w}: ${d[0].toLowerCase()+d.slice(1)}.`))}});
const GN={o:'Опера',b:'Балет',x:'Опера и балет'};
const sel=(id,L,l)=>`<label>${l}<select id="${id}"><option value="">выбери</option>${L.map(z=>`<option>${z}</option>`).join('')}</select></label>`;
const chk=(id,a)=>{const e=$('#'+id),ok=e.value===a;e.disabled=true;e.classList.add(ok?'ok':'no');if(!ok)e.insertAdjacentHTML('afterend',`<b>${a}</b>`);return ok};
const wordSet=()=>shuffle([...pick(D.WG.o,3),...pick(D.WG.b,3),...pick(D.WG.x,2)]);
const qWords=()=>{const L=wordSet();return{ids:null,max:8,draw(b,done){b.innerHTML=`<p class="q">Откуда эти слова?</p><div class="g2">${L.map((w,i)=>sel('w'+i,Object.values(GN),`<b>${w}</b>`)).join('')}</div><div class="row"><button class="btn" id="ck">Проверить</button></div>`;
 $('#ck').onclick=()=>{const g=L.filter((w,i)=>chk('w'+i,GN[GR(w)])).length;$('#ck').remove();done(g,'Увертюра, либретто, антракт, дирижёр и премьера бывают и в опере, и в балете.')}}}};
const qEarly=()=>{const a=one(T),b2=one(T.filter(y=>Math.abs(y.y-a.y)>=25));return{ids:[a.id,b2.id],max:1,draw(b,done){const L=shuffle([a,b2]);b.innerHTML=`<p class="q">Какая премьера была раньше?</p><div class="two">${L.map(x=>`<button><img src="${th(x)}" alt=""><b>${x.t}<br>${x.c}</b></button>`).join('')}</div>`;
 $$('.two button',b).forEach((z,i)=>z.onclick=()=>{const e=a.y<b2.y?a:b2,ok=L[i]===e;$$('.two button',b).forEach((y,j)=>{y.disabled=true;y.classList.add(L[j]===e?'ok':'no')});done(ok?1:0,`${ttl(a)} — ${a.y} год, ${ttl(b2)} — ${b2.y} год.`)})}}};
const qHist=([a,y,c,z,w])=>({ids:null,max:1,draw(b,done){b.innerHTML='<p class="q">Что появилось раньше?</p><div id="o"></div>';opts($('#o'),shuffle([a,c]),y<z?a:c,ok=>done(ok?1:0,w))}});
const qLine=()=>{const L=[];shuffle(T).forEach(x=>{if(L.length<4&&L.every(y=>Math.abs(x.y-y.y)>=18))L.push(x)});L.sort((a,b)=>a.y-b.y);return order('Развесь афиши: от самой старой к самой новой.',L.map(x=>`${ttl(x)}, ${x.c}`),null,L.map(x=>x.t+': '+x.y).join(', ')+'.',3)};

/* ---------- залы ---------- */
/* сначала то, где была ошибка или пришёл срок повторить, потом новое */
const order1=L=>shuffle(L).sort((a,b)=>rank(a)-rank(b));const rank=x=>S.miss[x.id]?0:(S.due[x.id]||0)&&S.due[x.id]<Date.now()?1:!S.n[x.id]?2:3;
const mix=n=>{const o=order1(T.filter(x=>x.g==='o')),b=order1(T.filter(x=>x.g==='b')),k=Math.floor(n/2);return shuffle([...o.slice(0,n-k),...b.slice(0,k)])};
const H=(k,t,s,i,Q,v)=>{const h={k,t,s,i,v:v===undefined?k:v};h.f=()=>run(h,Q());return h};
const HALLS=[
H('zanaves','Занавес','Узнай спектакль по кусочку сцены. Чем раньше, тем больше баллов.','shch',()=>mix(5).map(qCurtain)),
H('zhanr','Опера или балет?','Поют или танцуют? И чем это доказать.','zhar',()=>mix(6).map(qGenre)),
H('takty','Угадай с первых тактов','Закрой глаза и послушай.','saltan',()=>order1(tunes()).slice(0,6).map(qTune)),
H('kniga','Из книги на сцену','Сказка, роман, миф: откуда пришёл сюжет. И полка Пушкина.','ruslan',()=>[...mix(4).map(qBook),qShelf()]),
H('golosa','Кто как поёт','Сопрано звенит, бас гудит. Чей это голос?','fleita',()=>[...pick(VOI,3).map(qEar),...pick(HERO,2).map(qHero),qOrderV()]),
H('kostyum','Костюмерная','Вещи перепутались. Верни каждую на свою сцену.','zolush',()=>mix(6).map(qProp)),
H('libretto','Перепутанное либретто','Собери историю по порядку.','petush',()=>mix(4).map(qPlot)),
H('sufler','Суфлёр ошибся','Найди неверное слово и исправь.','boris',()=>mix(6).map(qErr)),
H('lishniy','Лишний на афише','Мало найти. Докажи!','karmen',()=>pick(D.O,5).map(qOdd)),
H('pary','Герои и пары','Кто кому пара, новые названия и один сюжет на двух сценах.','romeo',()=>[qPairs(5),...pick(D.N,3).map(qNew),...pick(D.D2,2).map(qTwin)]),
H('formula','Формула 610','Опера − пение + танец = ?','lebed',()=>pick(D.F,6).map(qForm)),
H('slova','Слова театра','Увертюра, либретто, па-де-де и ещё двадцать одно слово.','kihot',()=>[...pick(D.W,5).map((w,i)=>qWord(w,i%2)),qWords()]),
H('vremya','Кто раньше?','Развесь афиши по времени.','orf',()=>[qEarly(),qHist(one(D.H)),qEarly(),qLine(),qHist(one(D.H.slice(1)))],''),
{k:'list',v:'list',t:'Лист 610',s:'Шесть заданий, как на экзамене, и пересчёт баллов.',i:'onegin',f:sheet}];

/* вечерняя афиша: восемь номеров, каждый день новые */
function evening(){const L=order1(T).slice(0,8),A=[qCurtain,qGenre,qProp,qErr,qBook,qPlot,qGenre,qErr];const Q=L.map((x,i)=>i===6&&MEL[x.k]?qTune(x):A[i](x));Q[3]=qForm(one(D.F));
 run({t:'Вечерняя афиша'},Q,(g,mx)=>{report(g,mx);const y=new Date(Date.now()-DAY).toLocaleDateString('sv');if(S.eve!==today()){S.streak=S.eve===y?S.streak+1:1;S.eve=today()}save();const x=one(L);
 page('hall','Вечерняя афиша',`<div class="score">${g} из ${mx}</div><p class="lead">Представление окончено. ${S.streak>1?'Театр открыт '+S.streak+' вечера подряд.'.replace('вечера',S.streak%10>1&&S.streak%10<5&&(S.streak<10||S.streak>20)?'вечера':S.streak%10===1&&S.streak!==11?'вечер':'вечеров'):'Завтра будет новая афиша.'}</p>
 <div class="talk"><b>Вопрос на дорогу домой</b><p>${x.q}</p></div><div class="row"><button class="btn" id="st">Послушать рассказ</button><button class="btn g" id="hm">В театр</button></div>`);$('#st').onclick=()=>show(x);$('#hm').onclick=home})}

/* ---------- Лист 610 ---------- */
function sheet(){const TB=pick(T.filter(x=>x.g==='o'),2).concat(pick(T.filter(x=>x.g==='b'&&x.k!=='yar'),2)),rows=shuffle(TB),W=wordSet(),Fm=one(D.F),Od=one(D.O),Nw=one(D.N),Er=one(T.filter(x=>!TB.includes(x)));
 const cs=uniq([...rows.map(x=>x.c),...pick(uniq(T.map(x=>x.c)),3)]).sort(),ss=uniq([...rows.map(src),...pick(uniq(T.map(src)),2)]).sort(),fo=shuffle([Fm[1],...Fm[2]]),ow=shuffle([Od[2],...Od[3]]),eo=shuffle(D.E[Er.k][0].split(' ').map(z=>z.replace(/[«».,!?:]/g,'')).filter(z=>z.length>3)),er=shuffle([D.E[Er.k][2],...D.E[Er.k][3]]);
 page('hall','Лист 610',`${say('list','Не спешите. Читайте каждое задание до конца.')}<div class="rule">Самая дорогая таблица. Начни с неё, но не застревай: пустая клетка не отнимает баллов.</div>
 <div class="task"><h3>1. Заполни таблицу</h3><p class="pts">12 первичных баллов</p><div class="tb">${rows.map((x,i)=>`<div class="tr"><b>${x.t}</b>${sel('c'+i,cs,'Композитор')}${sel('g'+i,['опера','балет'],'Жанр')}${sel('s'+i,ss,'Откуда сюжет')}</div>`).join('')}</div></div>
 <div class="task"><h3>2. Распредели слова</h3><p class="pts">8 баллов</p><div class="g2">${W.map((w,i)=>sel('w'+i,Object.values(GN),`<b>${w}</b>`)).join('')}</div></div>
 <div class="task"><h3>3. Реши пример</h3><p class="pts">2 балла</p><div class="eq">${Fm[0]} = ?</div>${sel('f',fo,'Ответ')}</div>
 <div class="task"><h3>4. Найди лишнее и объясни</h3><p class="pts">4 балла: слово 1, причина 3</p><p class="q">${Od[0].join(', ')}</p><div class="g2">${sel('o1',Od[0],'Лишнее')}${sel('o2',ow,'Потому что')}</div></div>
 <div class="task"><h3>5. Назови героя</h3><p class="pts">3 балла</p><p class="q">Спектакль переименовали: ${q(Nw[2])}. Напиши имя героя.</p><input class="txt" id="n" aria-label="Имя героя" autocomplete="off"></div>
 <div class="task"><h3>6. Исправь ошибку</h3><p class="pts">4 балла</p><p class="q">${D.E[Er.k][0]}</p><div class="g2">${sel('e1',eo,'Неверное слово')}${sel('e2',er,'Верное слово')}</div></div>
 <div class="row"><button class="btn" id="ck">Сдать работу</button></div><div id="r"></div>`);
 $('#ck').onclick=()=>{const em=$$('select,#n').filter(z=>!z.value).length;if(em&&!$('#ck').dataset.s){$('#ck').dataset.s=1;$('#ck').textContent='Всё равно сдать';return toast('Пустых ответов: '+em+'. Догадка лучше, чем пустая клетка.')}
  let a=0;rows.forEach((x,i)=>{const n=chk('c'+i,x.c)+chk('g'+i,kind(x))+chk('s'+i,src(x));a+=n;note([x.id],n===3)});const b=W.filter((w,i)=>chk('w'+i,GN[GR(w)])).length,c=chk('f',Fm[1])?2:0,d=(chk('o1',Od[0][Od[1]])?1:0)+(chk('o2',Od[2])?3:0);
  const v=norm($('#n').value),nk=v.length>2&&Nw[3].some(z=>v.includes(norm(z)));$('#n').disabled=true;$('#n').classList.add(nk?'ok':'no');if(!nk)$('#n').insertAdjacentHTML('afterend',`<b>${Nw[1]}</b>`);note([X(Nw[0]).id],nk);
  const ew=D.E[Er.k],f=(chk('e1',ew[1].replace(/[«»]/g,''))?2:0)+(chk('e2',ew[2])?2:0);note([Er.id],f===4);
  const got=a+b+c+d+(nk?3:0)+f,max=33,sc=Math.round(a/12*110+b/8*60+c/2*20+d/4*35+(nk?35:0)+f/4*30);
  report(got,max);S.best.list=Math.max(S.best.list||0,Math.round(got/max*100));save();$('#ck').remove();
  $('#r').innerHTML=`<div class="score">${sc} из 290</div><p class="lead">Первичных баллов ${got} из ${max}. Пересчёт учебный: в 2018 году похожая таблица стоила до 110 баллов, больше почти всех заданий. Она дала ${Math.round(a/12*110)}.</p><p>${a<9?'Главный запас сейчас в таблице. Открой программку и повтори «откуда сюжет».':b<6?'Повтори «Слова театра»: там лежат лёгкие баллы.':'Крепкая работа. Попробуй ещё один вариант, задания будут другие.'}</p><div class="row"><button class="btn" id="ag">Другой вариант</button><button class="btn g" id="hm">В театр</button></div>`;
  $('#ag').onclick=sheet;$('#hm').onclick=home;$('#r').scrollIntoView({behavior:'smooth',block:'center'})}}

/* ---------- программка и страница спектакля ---------- */
const tile=x=>`<button class="pos ${x.g} ${lit(x)?'on':''}" data-k="${x.k}"><img src="${th(x)}" alt="" loading="lazy"><b>${x.t}</b><small>${lit(x)?'в репертуаре':Math.min(3,S.n[x.id]||0)+' из 3 огней'}</small></button>`;
function poster(){page('poster','Программка',`<h2 style="margin-top:18px">Программка</h2><p class="lead">Рассказ, сюжет, герои и музыка каждого спектакля. Афиша загорится, когда ответишь про спектакль верно три раза.</p><div class="key"><span style="--c:var(--op)">опера</span><span style="--c:var(--ba)">балет</span></div><h3>Оперы</h3><div class="rep">${T.filter(x=>x.g==='o').map(tile).join('')}</div><h3>Балеты</h3><div class="rep">${T.filter(x=>x.g==='b').map(tile).join('')}</div>`);bindTiles()}
const bindTiles=()=>$$('.pos').forEach(b=>b.onclick=()=>show(X(b.dataset.k)));
function show(x){const i=T.indexOf(x),pr=T[(i+T.length-1)%T.length],nx=T[(i+1)%T.length],M=(D.M||{})[x.k];
 page('show',x.t,`<div class="scene"><img src="${img(x)}" alt="${x.s}"></div><p class="cap" style="color:var(--${x.g==='o'?'op':'ba'})">${cap(kind(x))}</p><h2>${x.t}</h2>${x.alt?`<p class="lead">Второе название: ${q(x.alt)}</p>`:''}
 <div class="row">${snd('audio/v_'+x.k+'.mp3'+V,'Рассказ капельдинера').replace('data-u','data-h="'+x.id+'" data-u')}${MEL[x.k]?snd(MEL[x.k],x.m.replace(/"/g,'&quot;')):''}</div>${MEL[x.k]?'':`<p class="mute" id="mel-${x.k}">${FAMILY?'Музыка загружается или нет связи. Скоро здесь появится кнопка: '+x.m+'.':'Музыка этого спектакля откроется по семейной ссылке Музея. Самое известное место: '+x.m+'.'}</p>`}
 <div class="duo"><div><dl class="fact"><dt>Композитор</dt><dd>${x.cn} ${x.c}</dd><dt>Премьера</dt><dd>${x.y}, ${x.city}${x.yn?' ('+x.yn+')':''}</dd><dt>${x.g==='o'?'Либретто':'Балетмейстер'}</dt><dd>${x.by}</dd><dt>Откуда сюжет</dt><dd>${src(x)} (${x.kind})</dd></dl>
 <h3>Герои</h3>${x.g==='o'?`<dl class="fact">${x.r.map(r=>`<dt>${cap(r[0])}</dt><dd>${r[1]}</dd>`).join('')}</dl>`:`<p>${x.r.map(cap).join(', ')}</p>`}</div>
 <div><h3 style="margin-top:14px">Что происходит</h3><ol>${x.p.map(p=>`<li>${p}</li>`).join('')}</ol><p><b>На сцене:</b> ${x.s}</p><p><b>Узнать легко:</b> ${x.d}.</p><p><b>Связь:</b> ${x.ln}</p></div></div>
 <div class="talk"><b>Поговорим?</b><p>${x.q}</p><label><input type="checkbox" id="tk" ${S.talk[x.id]?'checked':''}> Обсудили с папой</label></div>
 <div class="row"><button class="btn g" id="p">← ${pr.t}</button><button class="btn g" id="n">${nx.t} →</button></div>`);
 $('#tk').onchange=e=>{e.target.checked?S.talk[x.id]=1:delete S.talk[x.id];save()};$('#p').onclick=()=>show(pr);$('#n').onclick=()=>show(nx)}

/* ---------- театр ---------- */
function home(){const L=HALLS.filter(h=>h.k!=='takty'||tunes().length>4),n=L.filter(h=>(S.best[h.k]||0)>=70).length,on=T.filter(lit).length,due=T.filter(x=>S.miss[x.id]||(S.due[x.id]&&S.due[x.id]<Date.now())).length,r=n/L.length;
 page('home','Оперы и балеты',`<div class="hero"><img src="img/zal.jpg${V}" alt="Зрительный зал: половина занавеса вишнёвая, половина синяя"><div class="dark" style="background:rgba(18,9,8,${(.55*(1-r)).toFixed(2)})"></div><div class="ov"><h1>Знаменитые оперы и балеты</h1><p>${n===L.length?'Большая люстра горит. Театр твой!':`Огни театра: ${n} из ${L.length}. В репертуаре: ${on} из ${T.length}`}</p></div></div>
 ${say(n===L.length?'fin':'intro','Добрый вечер! Сегодня директор театра — ты. Пройди зал, и в театре станет светлее.')}
 <div class="row">${snd('audio/m_uver.mp3'+V,'Увертюра театра')}</div>
 <div class="eve"><div><h3>${S.eve===today()?'Афиша на бис':'Вечерняя афиша'}</h3><p>Восемь номеров, минут семь. ${due?'Вернутся спектакли, которые пора повторить: '+due+'.':'Сегодня в программе и новое, и знакомое.'}</p></div><button class="btn" id="ev">Поднять занавес</button></div>
 <h3>Залы театра</h3><div class="halls">${L.map((h,i)=>`<button class="hall ${(S.best[h.k]||0)>=70?'done':''}" data-i="${i}"><i style="background-image:url('${th(X(h.i))}')"></i><span><b>${h.t}</b><small>${h.s}</small><em>${S.best[h.k]?'лучший результат '+S.best[h.k]+' %':''}</em></span></button>`).join('')}</div>
 <h3 style="margin-top:26px">Программка</h3><div class="key"><span style="--c:var(--op)">опера</span><span style="--c:var(--ba)">балет</span></div><div class="rep">${T.map(tile).join('')}</div>
 <details><summary>Для взрослого</summary><div>${ADULT()}</div></details>`);
 $('#ev').onclick=evening;$$('.hall').forEach(b=>b.onclick=()=>L[b.dataset.i].f());bindTiles()}
const ADULT=()=>`<p>Лучший режим: одна «Вечерняя афиша» в день и один рассказ с вопросом для разговора. Спектакль попадает в репертуар после трёх верных ответов и возвращается через 1, 3, 7, 14 и 30 дней.</p>
 <p>Форматы 610: таблица «автор, жанр, источник» (2007, 2018), слова по областям (2018), «опера − пение + танец» (2026), что раньше (2021), новые названия (2022), лишний с причиной (2014). Тексты заданий свои. Пересчёт баллов в «Листе 610» учебный.</p>
 <p>Взрослые сюжеты пересказаны мягко. Концовки у постановок бывают разные, поэтому рядом с театром сверьтесь с программкой.</p>
 <p>Картинки нарисованы нейросетью в духе театральных эскизов 1910-х годов. Рассказывает голос ElevenLabs.</p><p><b>Музыка.</b> ${T.filter(x=>D.M&&D.M[x.k]).map(x=>ttl(x)+': '+D.M[x.k].by).join('; ')}. Голоса в зале «Кто как поёт» без семейной ссылки: ${D.VBY}. Увертюра театра тоже новая, написана там же.</p><p><b>По семейной ссылке</b> звучат отрывки из записей семьи, в открытом доступе их нет. ${T.filter(x=>D.PM[x.k]).map(x=>ttl(x)+': '+x.m+', '+D.PM[x.k].by).join('; ')}. Ещё пять мелодий общие с «Капельмейстером». Голоса: ${D.PV.map(v=>v.v.toLowerCase()+' — '+v.by).join('; ')}.</p>`;
home();family();
