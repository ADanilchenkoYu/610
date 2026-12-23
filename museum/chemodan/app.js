/* Чемодан с наклейками: игра. Данные — data.js (window.CHEM), контуры — map.js (window.KARTA). */
const D=window.CHEM,{C,P,H}=D,V='?v=3',$=s=>document.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)],m=$('#m');
const CK=Object.keys(C),PK=Object.keys(P);
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=(a,n)=>shuffle(a).slice(0,n),one=a=>a[Math.floor(Math.random()*a.length)],uniq=a=>[...new Set(a)];
const img=k=>'img/'+k+'.jpg'+V,pen=k=>'img/'+k+'_p.jpg'+V,th=k=>'img/t_'+k+'.jpg'+V,cap=s=>s[0].toUpperCase()+s.slice(1);
const pid=k=>'ch-'+String(PK.indexOf(k)+1).padStart(2,'0'),byId=id=>PK[+id.slice(3)-1];
const where=k=>{const p=P[k];return p.l||(p.c&&C[p.c]?C[p.c].n+(p.city?', '+p.city:''):p.city)};
const pts=n=>n+' '+(n%10===1&&n%100!==11?'балл':[2,3,4].includes(n%10)&&![12,13,14].includes(n%100)?'балла':'баллов');

/* ---------- память ---------- */
const DAY=864e5,today=()=>new Date().toLocaleDateString('sv'),STEP=[1,3,7,14,30];
let S={best:{},n:{},due:{},miss:{},h:{},talk:{},day:'',mus:0};
try{Object.assign(S,JSON.parse(localStorage.getItem('chemodan')||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem('chemodan',JSON.stringify(S))}catch(e){}};
const MR={got:0,max:0,miss:new Set()};
const has=c=>(S.h[c]||[]).length>=3,stickers=()=>CK.filter(has).length;
let fresh=[];
/* верный ответ отмечает страну залом z; три разных зала — наклейка */
function note(ids,ok,z){ids.forEach(id=>{const n=S.n[id]||0;if(ok){S.n[id]=Math.min(5,n+1);S.due[id]=Date.now()+STEP[Math.min(4,n)]*DAY;delete S.miss[id]}else{S.n[id]=Math.max(0,n-1);S.due[id]=Date.now();S.miss[id]=1;if(id.startsWith('ch-'))MR.miss.add(id)}
 const c=C[id]?id:(P[byId(id)]||{}).c;if(ok&&z&&C[c]){const was=has(c);S.h[c]=uniq([...(S.h[c]||[]),z]);if(!was&&has(c)){fresh.push(c);toast('Новая наклейка: '+C[c].n+'!')}}});save();$('#cnt').textContent=stickers()+' из '+CK.length}
function report(got,max){MR.got+=got;MR.max+=max;const r=MR.max?MR.got/MR.max:1;
 try{localStorage.setItem('museum-result',JSON.stringify({q:'chemodan',rate:r>=.85?'easy':r>=.6?'ok':'hard',missed:[...MR.miss],at:Date.now()}))}catch(e){}}
function toast(t){$$('.toast').forEach(x=>x.remove());const d=document.createElement('div');d.className='toast';d.setAttribute('role','status');d.textContent=t;document.body.append(d);setTimeout(()=>d.remove(),3200)}

/* ---------- звук: пока говорит географ, музыка молчит ---------- */
const pl=new Audio(),mu=new Audio();pl.preload='auto';mu.preload='none';mu.loop=true;mu.src='audio/tema.mp3'+V;let el=null;
const paint=()=>{const on=!pl.paused&&!pl.ended;if(el){el.classList.toggle('on',on);el.textContent=on?'■ Остановить':'▶ '+el.dataset.l}};
const music=()=>{const b=$('#mus');b.classList.toggle('on',!!S.mus);b.setAttribute('aria-pressed',!!S.mus);if(S.mus&&(pl.paused||pl.ended)){if(mu.paused)mu.play().catch(()=>{})}else mu.pause()};
['play','pause','ended'].forEach(e=>pl.addEventListener(e,()=>{paint();music()}));
const stop=()=>{pl.pause();paint();el=null};
function play(u,b){const same=el===b&&!pl.paused;stop();if(same)return;el=b;pl.src=u;pl.play().catch(e=>{if(e.name!=='AbortError'){toast('Звук не загрузился. Проверь интернет и нажми ещё раз.');paint()}})}
const snd=(u,l)=>`<button class="snd" data-u="audio/v_${u}.mp3${V}" data-l="${l}">▶ ${l}</button>`;
m.addEventListener('click',e=>{const b=e.target.closest('.snd');if(b)play(b.dataset.u,b)});
$('#mus').onclick=()=>{S.mus=S.mus?0:1;save();music()};
document.addEventListener('pointerdown',()=>{if(S.mus&&mu.paused)music()},{once:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){mu.pause();pl.pause()}else music()});
const say=k=>`<div class="say"><img src="${th('geograf')}" alt="Рассеянный географ, правнук Паганеля"><div><p>${H[k]}</p>${snd(k,'Послушать')}</div></div>`;

/* ---------- каркас ---------- */
let view='home';
$('#back').onclick=()=>{view==='home'?location.href='../':home()};
const page=(v,t,h)=>{stop();$$('.toast').forEach(x=>x.remove());view=v;$('#tt').textContent=t;$('#cnt').textContent=stickers()+' из '+CK.length;m.innerHTML=h;scrollTo(0,0)};
const fb=(r,h,late)=>`<div class="fb ${r===1||late?'':r>0?'mid':'no'}" role="status"><b>${late||(r===1?one(['Верно!','Точно!','В яблочко!']):r>0?'Почти!':'Не туда.')}</b> ${h}</div>`;
/* keep(b): вернуть true, если после ошибки можно пробовать ещё */
function opts(box,list,ans,done,keep){box.innerHTML=`<div class="opts ${list.some(o=>o.length>18)?'w':''}">${list.map(o=>`<button class="opt">${o}</button>`).join('')}</div>`;
 const B=$$('.opt',box);B.forEach((b,i)=>b.onclick=()=>{const ok=list[i]===ans;if(!ok&&keep&&keep(b))return;B.forEach((c,j)=>{c.disabled=true;if(list[j]===ans)c.classList.add('ok')});if(!ok)b.classList.add('no');done(ok)})}
const near=(c,n)=>shuffle([c,...uniq([...shuffle(D.NEAR[c].split(' ')),...shuffle(CK)]).filter(x=>x!==c).slice(0,n-1)]);
/* серия: у вопроса {ids,z,max,draw(box,done)}; ошибка возвращается в конце (не больше двух), без баллов */
function run(h,Q,end){let i=0,got=0,max=0,back=0;const R=[];Q=Q.slice();fresh=[];
 const step=()=>{if(i===Q.length)return finish(h,got,max,end);const c=Q[i];
  page('hall',h.t,`<div class="prog">${Q.map((_,j)=>`<i class="${j<i?(R[j]===1?'ok':R[j]>0?'mid':'bad'):j===i?'cur':''}"></i>`).join('')}</div>${i===0&&H[h.k]?say(h.k):''}${c.rep?'<p class="mute">Этот вопрос вернулся. Попробуй ещё раз.</p>':''}<div id="b"></div><div id="f"></div>`);
  c.draw($('#b'),(g,t,late)=>{R[i]=g/c.max;if(!c.rep){got+=g;max+=c.max}if(c.ids)note(c.ids,g/c.max>=.6,c.z);
   if(!c.rep&&g/c.max<.5&&back<2){back++;Q.push({...c,rep:1})}
   $('#f').innerHTML=fb(R[i],t,late)+`<div class="row"><button class="btn" id="nx">${i<Q.length-1?'Дальше':'Итог'}</button></div>`;$('#nx').onclick=()=>{i++;step()};
   const y=$('#f').getBoundingClientRect();if(y.bottom>innerHeight)$('#f').scrollIntoView({block:y.height<innerHeight-70?'end':'start',behavior:'smooth'})})};step()}
function finish(h,got,max,end){report(got,max);const r=Math.round(got/max*100);if(end)end();else S.best[h.k]=Math.max(S.best[h.k]||0,r);save();const all=stickers()===CK.length;
 page('hall',h.t,`<h2 style="margin-top:22px">${h.t}</h2><div class="score">${got} из ${max}</div>
 <p class="lead">${r>=90?'Атлас почти в порядке. Прадедушка гордился бы!':r>=70?'Хорошее путешествие. Осталась пара перепутанных страниц.':'Дорога была трудной. Самые хитрые вопросы я верну завтра.'}</p>
 ${fresh.length?`<p class="lead"><b>Новые наклейки на чемодане:</b></p><div class="case"><div class="stk">${fresh.map(c=>stk(c,1)).join('')}</div></div>`:'<p>Наклейка появится, когда ты узнаешь страну в трёх разных залах.</p>'}
 ${all&&fresh.length?say('fin'):''}<div class="row"><button class="btn" id="ag">Ещё раз</button><button class="btn g" id="hm">К чемодану</button></div>`);$('#ag').onclick=h.f;$('#hm').onclick=home;bindS()}

/* ---------- вопросы ---------- */
const brief=c=>`${C[c].n}, столица — ${C[c].cap}${c==='ZAF'?' (у страны три столицы: ещё Кейптаун и Блумфонтейн)':C[c].trap?', а не '+C[c].trap:''}.`;
const qHat=c=>({ids:[c],z:'hat',max:5,draw(b,done){const U=C[c].u;let k=1,over=false;
 b.innerHTML=`<p class="q">Какая это страна?</p><ol class="clue"></ol><div class="row" style="align-items:center"><button class="btn g" id="mo">Следующая улика</button><b id="pt"></b></div><div id="o"></div>`;
 const p=()=>{$('.clue').innerHTML=U.map((u,i)=>i<k||over?`<li><u>${5-i}</u><span>${u}</span></li>`:`<li class="hid"><u>${5-i}</u><span>…</span></li>`).join('');$('#pt').textContent=over?'':'Сейчас: '+pts(6-k);$('#mo').hidden=over||k===5};p();
 $('#mo').onclick=()=>{k++;p()};
 opts($('#o'),near(c,6).map(x=>C[x].n),C[c].n,ok=>{const g=ok?6-k:0;over=true;p();done(g,`${brief(c)} Самая верная улика: «${U[4]}».`,ok&&k>1?'Верно, с улики № '+k+'!':'')},x=>{if(k>=5)return false;k++;x.disabled=true;x.classList.add('no');p();toast('Не она. Вот ещё одна улика.');return true})}});
const parse=t=>t.split(/(\[[^\]]+\])/).map(s=>s[0]==='['?{t:s.slice(1,-1).split('|')[0],y:s.slice(1,-1).split('|')[1]}:s);
const qAtlas=([c,t])=>({ids:[c],z:'atlas',max:5,draw(b,done){const W=parse(t),bad=W.filter(w=>w.y).length;
 b.innerHTML=`<p class="q">${bad===2?'Две приметы попали':'Одна примета попала'} сюда из других стран. Нажми на ${bad===2?'них':'неё'}.</p><div class="tale">${W.map((w,i)=>w.t?`<span role="button" tabindex="0" data-i="${i}" aria-pressed="false">${w.t}</span>`:w).join('')}</div><button class="btn" id="ck" disabled>Проверить</button><div id="o"></div>`;
 const B=$$('.tale [role=button]',b),on=()=>B.filter(x=>x.classList.contains('pick'));
 B.forEach(x=>x.onclick=()=>{if(!x.classList.contains('pick')&&on().length===bad)return toast('Отмечено уже '+bad+'. Сними лишнее.');x.setAttribute('aria-pressed',x.classList.toggle('pick'));$('#ck').disabled=on().length!==bad});
 B.forEach(x=>x.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();x.click()}});
 $('#ck').onclick=()=>{let g=0;B.forEach(x=>{const w=W[x.dataset.i],p=x.classList.contains('pick');x.onclick=null;x.classList.remove('pick');if(w.y){x.classList.add('ok');if(p)g++}else if(p)x.classList.add('no')});g=g===bad?3:g?1:0;
  $('#ck').outerHTML=W.filter(w=>w.y).map(w=>`<p><b>${cap(w.t)}.</b> ${cap(w.y)}.</p>`).join('');$('#o').innerHTML='<p class="q">Где же он был на самом деле?</p><div></div>';
  opts($('#o').lastChild,near(c,4).map(x=>C[x].n),C[c].n,ok=>done(g+(ok?2:0),brief(c)))}}});
const qDiary=L=>({ids:null,max:L.length,draw(b,done){const R=L.map(g=>shuffle([g[1],g[2]])),A=[];
 b.innerHTML=`<p class="q">Что похоже на правду?</p>${L.map((g,i)=>`<div class="gap"><p>${g[0]}…</p><div class="opts">${R[i].map(o=>`<button class="opt" aria-pressed="false">${o}</button>`).join('')}</div></div>`).join('')}<div class="row"><button class="btn" id="ck" disabled>Проверить</button></div>`;
 $$('.gap',b).forEach((d,i)=>$$('.opt',d).forEach((x,j)=>x.onclick=()=>{A[i]=R[i][j];$$('.opt',d).forEach(y=>{y.classList.toggle('pick',y===x);y.setAttribute('aria-pressed',y===x)});$('#ck').disabled=A.filter(Boolean).length<L.length}));
 $('#ck').onclick=()=>{let s=0;$$('.gap',b).forEach((d,i)=>{const g=L[i],ok=A[i]===g[1];if(ok)s++;$$('.opt',d).forEach((x,j)=>{x.disabled=true;x.classList.remove('pick');if(R[i][j]===g[1])x.classList.add('ok');else if(A[i]===R[i][j])x.classList.add('no')});d.insertAdjacentHTML('beforeend',`<p class="why">${g[3]}</p>`);if(g[4])note([g[4]],ok,'diary')});$('#ck').remove();
  done(s,s===L.length?'Дневник высох, и всё сошлось.':'Прочти объяснения под строчками.')}}});
const pics=(box,L,ans,done)=>{box.innerHTML=`<div class="multi">${L.map(([k,n])=>`<button><img src="${img(k)}" alt=""><b>${n}</b></button>`).join('')}</div>`;const B=$$('button',box);B.forEach((x,i)=>x.onclick=()=>{B.forEach((y,j)=>{y.disabled=true;if(L[j][0]===ans)y.classList.add('ok')});const ok=L[i][0]===ans;if(!ok)x.classList.add('no');done(ok)})};
const qTwin=d=>({ids:null,max:3,draw(b,done){b.innerHTML=`<p class="q">${d.q}</p><img class="pic sq" src="${img(d.i)}" alt=""><div id="o"></div><div id="o2"></div>`;
 pics($('#o'),shuffle([[d.a,d.an],...d.b.map((k,i)=>[k,d.bn[i]])]),d.a,ok=>{$('#o2').innerHTML='<p class="q">Что их выдаёт?</p><div></div>';opts($('#o2').lastChild,shuffle(d.ch),d.ch[0],k=>done((ok?2:0)+(k?1:0),d.y))})}});
const qAsk=([q,a,w,y,c])=>({ids:c?[c]:null,z:'twins',max:1,draw(b,done){b.innerHTML=`<p class="q">${q}</p><div></div>`;opts(b.lastChild,shuffle([a,...w]),a,ok=>done(ok?1:0,y))}});
const coin=(i,s='')=>`<div class="coin ${s}" role="img" aria-label="Монета без надписей" style="background-position:${i%4*100/3}% ${(i>>2)*100/3}%"></div>`;
const caps=c=>shuffle(uniq([C[c].cap,C[c].trap,...near(c,5).filter(x=>x!==c).map(x=>C[x].cap)].filter(Boolean)).slice(0,4));
const qCoin=i=>{const [c,y]=D.M[i];return{ids:[c],z:'coins',max:3,draw(b,done){b.innerHTML=`<p class="q">Из какой страны эта монета?</p>${coin(i)}<div id="o"></div><div id="o2"></div>`;
 opts($('#o'),near(c,4).map(x=>C[x].n),C[c].n,ok=>{$('#o2').innerHTML=`<p class="q">${c==='ZAF'?'Какой город — одна из трёх столиц ЮАР?':'Столица '+C[c].r+'?'}</p><div></div>`;opts($('#o2').lastChild,c==='ZAF'?shuffle(['Претория','Йоханнесбург','Каир','Канберра']):caps(c),C[c].cap,k=>done((ok?2:0)+(k?1:0),`${y} ${brief(c)}`))})}}};
const picOf=n=>PK.find(k=>P[k].n===n)||({'Пирамида Хеопса':'giza'})[n];
const qOdd=([L,n,y,bad])=>({ids:null,max:3,draw(b,done){const s=shuffle(L),pic=L.every(picOf);b.innerHTML='<p class="q">Какая открытка лишняя?</p><div id="o"></div><div id="o2"></div>';
 const next=ok=>{$('#o2').innerHTML='<p class="q">Почему?</p><div></div>';opts($('#o2').lastChild,shuffle([y,...bad]),y,k=>done((ok?1:0)+(k?2:0),`${L[n]}: ${y[0].toLowerCase()+y.slice(1)}. В 610 за причину дают больше, чем за само слово.`))};
 if(pic){pics($('#o'),s.map(x=>[picOf(x),x]),picOf(L[n]),next);$('#o .multi').classList.add('f')}else opts($('#o'),s,L[n],next)}});
const qForm=([E,a,w,y])=>({ids:null,max:2,draw(b,done){let tr=0;b.innerHTML=`<p class="q">Реши равенство.</p><div class="eq">${E[0]} − ${E[1]} + ${E[2]} = ?</div><div id="h"></div><div id="o"></div>`;
 const c=CK.find(x=>C[x].n===E[2]);opts($('#o'),shuffle([a,...w]),a,ok=>{if(c)note([c],ok&&!tr,'formula');done(ok?2-tr:0,`${a}. ${y}`,ok&&tr?'Верно, со второй попытки!':'')},x=>{if(tr)return false;tr=1;x.disabled=true;x.classList.add('no');$('#h').innerHTML=`<p class="lead">Подумай: что такое «${E[0].replace(/[«»]/g,'')}»? Ищи то же самое, но ${c?C[c].p:'в другой стране'}.</p>`;return true})}});
const EU=new Set('GBR FRA ITA ESP DEU GRC NLD DNK SWE NOR ISL CHE AUT CZE TUR GEO'.split(' '));
const qMap=c=>({ids:[c],z:'map',max:3,draw(b,done){const k=EU.has(c)?'evropa':'mir',K=KARTA[k],T=k==='mir'?[16,75,190]:[14,85,220];let pt=null,over=false;
 b.innerHTML=`<p class="q">Поставь булавку: ${C[c].n}</p><div class="mapw"><svg viewBox="0 0 ${K.w} ${K.h}" role="img" aria-label="Немая карта"><image href="img/k_${k}.jpg${V}" width="${K.w}" height="${K.h}"/><path id="tg" fill="transparent" d="${K.c[c][1]}"/><g id="pn"></g></svg></div><div class="row"><button class="btn" id="ck" disabled>Ставлю здесь</button><button class="btn g" id="zm">Крупнее</button></div>`;
 const w=$('.mapw'),sv=$('svg',b),tg=$('#tg'),sc=()=>w.classList.contains('big')?1:1.7;
 requestAnimationFrame(()=>{w.scrollLeft=(w.scrollWidth-w.clientWidth)*(k==='mir'?.5:.7)});
 const pin=()=>{if(pt)$('#pn').innerHTML=`<g transform="translate(${pt.x} ${pt.y}) scale(${sc()})"><path d="M0 0L-9-22A12 12 0 1 1 9-22Z" fill="#b23a22" stroke="#fff5dc" stroke-width="2.5"/><circle cy="-28" r="4" fill="#fff5dc"/></g>`};
 sv.onclick=e=>{if(over)return;const q=sv.createSVGPoint();q.x=e.clientX;q.y=e.clientY;pt=q.matrixTransform(sv.getScreenCTM().inverse());pin();$('#ck').disabled=false};
 $('#zm').onclick=()=>{const fx=(w.scrollLeft+w.clientWidth/2)/w.scrollWidth,fy=(w.scrollTop+w.clientHeight/2)/w.scrollHeight;const px=pt?pt.x/K.w:fx,py=pt?pt.y/K.h:fy;$('#zm').textContent=w.classList.toggle('big')?'Мельче':'Крупнее';w.scrollLeft=px*w.scrollWidth-w.clientWidth/2;w.scrollTop=py*w.scrollHeight-w.clientHeight/2;pin()};
 $('#ck').onclick=()=>{over=true;const q=sv.createSVGPoint();q.x=pt.x;q.y=pt.y;let d=1e9;if(tg.isPointInFill(q))d=0;else{const n=tg.getTotalLength(),N=Math.min(900,Math.max(60,n/4));for(let i=0;i<N;i++){const p=tg.getPointAtLength(n*i/N);d=Math.min(d,Math.hypot(p.x-pt.x,p.y-pt.y))}}
  const g=d<=T[0]?3:d<=T[1]?2:d<=T[2]?1:0;tg.setAttribute('fill',g===3?'#3f8f5c':'#e0a13a');tg.setAttribute('fill-opacity','.85');$('#ck').remove();const bb=tg.getBBox();w.scrollTo({left:(bb.x+bb.width/2)/K.w*w.scrollWidth-w.clientWidth/2,top:(bb.y+bb.height/2)/K.h*w.scrollHeight-w.clientHeight/2,behavior:'smooth'});
  const hit=CK.find(x=>x!==c&&K.c[x]&&(()=>{const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',K.c[x][1]);sv.append(p);const r=p.isPointInFill(q);p.remove();return r})());
  done(g,`${hit&&g<3?'Булавка попала в другую страну: '+C[hit].n+'. ':''}${brief(c)} На карте она закрашена.`,g===2?'Совсем рядом!':g===1?'Тёплое место.':'')}}});
const ANS={kizhi:'Россия'},land=k=>P[k].nl?P[k].l:P[k].van&&P[k].c!=='GRC'&&P[k].c!=='EGY'?P[k].l:P[k].c==='RUS'?'Россия':C[P[k].c].n;
const lands=k=>P[k].nl?shuffle([P[k].l,...P[k].nl]):P[k].c==='RUS'?shuffle(['Россия','Норвегия','Чехия','Грузия']):near(P[k].c,4).map(x=>C[x].n);
const qAlbum=k=>{const p=P[k];return{ids:[pid(k)],z:'album',max:3,draw(b,done){const mix=P[p.mix]?[p.mix]:[],L=shuffle([k,...uniq([...mix,...shuffle(PK.filter(x=>P[x].mix===k)),...shuffle(PK.filter(x=>!!P[x].van===!!p.van))]).filter(x=>x!==k).slice(0,3)]);
 b.innerHTML=`<p class="q">Что здесь нарисовано?</p><img class="pic" src="${pen(k)}" alt="Рисунок пером">${p.van?'<p class="mute" style="text-align:center">Это чудо света исчезло. Так его представляют художники.</p>':''}<div id="o"></div><div id="o2"></div>`;
 opts($('#o'),L.map(x=>P[x].n),p.n,ok=>{$('#o2').innerHTML=`<p class="q">${p.n}. Где это${p.van?' было':''}?</p><div></div>`;opts($('#o2').lastChild,lands(k),land(k),z=>{$('.pic',b).src=img(k);done((ok?2:0)+(z?1:0),`${p.n}: ${where(k)}. Как узнать: ${p.by[0].toLowerCase()+p.by.slice(1)}.${p.note?' Но это легенда: так его рисовали на старинных гравюрах, а как он стоял на самом деле, неизвестно.':''}`)})})}}};

/* ---------- залы ---------- */
/* сначала то, что пора повторить, потом новое */
const order=(a,id)=>shuffle(a).sort((x,y)=>{const f=z=>{const i=id(z);return S.miss[i]?0:(S.due[i]&&S.due[i]<Date.now())?1:!S.n[i]?2:3};return f(x)-f(y)});
const HALLS=[
{k:'hat',t:'Шляпа',s:'Угадай страну по улике. Чем раньше, тем дороже',i:'most',q:()=>order(CK,c=>c).slice(0,6).map(qHat)},
{k:'atlas',t:'Атлас перепутан',s:'Найди, что попало в рассказ из чужой страны',i:'zolotye',q:()=>order(D.A,a=>a[0]).slice(0,4).map(qAtlas)},
{k:'diary',t:'Дневник рассеянного географа',s:'Выбери то, что похоже на правду',i:'stolovaya',q:()=>{const L=shuffle(D.G);return[L.slice(0,4),L.slice(4,8),L.slice(8,12)].map(qDiary)}},
{k:'twins',t:'Двойники',s:'Найди старших родственников петербургских зданий',i:'kazan',q:()=>[...shuffle(D.D).map(qTwin),...D.DX.map(qAsk)]},
{k:'coins',t:'Коллекция монет',s:'Надписи стёрлись, остался рисунок',i:'parfenon',q:()=>order(D.M.map((_,i)=>i),i=>D.M[i][0]).slice(0,6).map(qCoin)},
{k:'odd',t:'Лишний',s:'Убери одну открытку и объясни почему',i:'fudzi',q:()=>pick(D.O,6).map(qOdd)},
{k:'formula',t:'Формула 610',s:'Эйфелева башня − Франция + Италия = ?',i:'eyfel',q:()=>pick(D.F,7).map(qForm)},
{k:'map',t:'Точка на карте',s:'Поставь булавку на немую карту',i:'geyzer',q:()=>order(CK,c=>c).slice(0,6).map(qMap)},
{k:'album',t:'Чёрно-белый альбом',s:'Узнай место по рисунку пером, как на экзамене',i:'tadzh',p:1,q:()=>order(PK,pid).slice(0,8).map(qAlbum)},
{k:'sheet',t:'Лист 610. География',s:'Шесть заданий на бланке, ответы нужно написать',i:'bigben',p:1}];
HALLS.forEach(h=>h.f=h.k==='sheet'?()=>sheet():()=>run(h,h.q()));
/* ежедневный набор: 8 вопросов из разных залов */
function daily(){const c=order(CK,x=>x),p=order(PK,pid),coins=order(D.M.map((_,i)=>i),i=>D.M[i][0]);
 const Q=[qHat(c[0]),qAlbum(p[0]),qMap(c[1]),qForm(one(D.F)),qCoin(coins[0]),qAlbum(p[1]),one([()=>qAtlas(order(D.A,a=>a[0])[0]),()=>qDiary(pick(D.G,3))])(),one([()=>qHat(c[2]),()=>qOdd(one(D.O))])()];
 run({k:'day',t:'Чемоданчик на сегодня',f:daily},Q,()=>{S.day=today()})}

/* ---------- лист 610 ---------- */
const norm=s=>String(s).toLowerCase().replace(/ё/g,'е').replace(/[-–—]/g,' ').replace(/[^а-яa-z ]/g,'').replace(/\s+/g,' ').trim();
const lev=(a,b)=>{let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=q}return p[b.length]};
const same=(v,L)=>{const a=norm(v);return!!a&&L.some(x=>{x=norm(x);return a===x||(x.length>=5&&lev(a,x)<=1)})};
const root=(v,L)=>{const a=norm(v);return!!a&&L.some(x=>a.includes(x))};
const okC=(v,c)=>same(v,[C[c].n,...(C[c].ok||[])]);
const SK={kolizey:['колиз'],piza:['пизан'],parfenon:['парфен'],eyfel:['эйф','ейф'],bigben:['биг','бен'],stounhendzh:['стоун','хендж'],most:['карлов'],keln:['кельн'],tadzh:['тадж'],giza:['пирамид'],svoboda:['свобод'],sofiya:['софи'],rusalochka:['русал'],sagrada:['саграда']};
function sheet(){const h=HALLS.find(x=>x.k==='sheet'),A=pick(CK.filter(c=>c!=='ZAF'),4).map(c=>[c,one([1,2,3])]),B=pick(Object.keys(SK),3),M=pick([...D.M.keys()],4),O=one(D.O),F=pick(D.F,3),G=pick(D.G,4);
 const os=shuffle(O[0]),oy=shuffle([O[2],...O[3]]),gs=G.map(g=>shuffle([g[1],g[2]])),t=(id,l)=>`<label>${l}<input class="txt" id="${id}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>`,sel=(id,l,L)=>`<label>${l}<select id="${id}"><option value="">выбери</option>${L.map(x=>`<option>${x}</option>`).join('')}</select></label>`;
 page('hall',h.t,`${say('sheet')}
 <div class="task"><b>1.</b> По факту назови страну и её столицу. <span class="pts">8 баллов</span></div>${A.map(([c,i],j)=>`<div class="ln"><b>${C[c].u[i]}</b>${t('a'+j,'Страна')}${t('b'+j,'Столица')}</div>`).join('')}
 <div class="task"><b>2.</b> Подпиши рисунки: что это и в какой стране. <span class="pts">6 баллов</span></div>${B.map((k,j)=>`<div class="ln i"><img src="${pen(k)}" alt="Рисунок ${j+1}">${t('c'+j,'Что это')}${t('d'+j,'Страна')}</div>`).join('')}
 <div class="task"><b>3.</b> Из каких стран эти монеты? <span class="pts">4 балла</span></div>${M.map((i,j)=>`<div class="ln c">${coin(i,'s')}${t('e'+j,'Страна')}</div>`).join('')}
 <div class="task"><b>4.</b> Найди лишнее и объясни почему: ${os.join(', ')}. <span class="pts">3 балла</span></div>${sel('f0','Лишнее',os)}<br>${sel('f1','Почему',oy)}
 <div class="task"><b>5.</b> Реши равенства. <span class="pts">6 баллов</span></div>${F.map((f,j)=>`<div class="ln e"><b>${f[0][0]} − ${f[0][1]} + ${f[0][2]} =</b>${t('g'+j,'Ответ')}</div>`).join('')}
 <div class="task"><b>6.</b> Географ пишет дневник. Выбери разумное. <span class="pts">4 балла</span></div>${G.map((g,j)=>`<div class="ln e"><b>${g[0]}</b>${sel('i'+j,'Выбор',gs[j])}</div>`).join('')}
 <div class="row" style="margin-top:26px"><button class="btn" id="ck">Сдать лист</button></div><div id="f"></div>`);
 $('#ck').onclick=()=>{const empty=$$('input.txt,select',m).filter(x=>!x.value).length;if(empty&&!$('#ck').dataset.w){$('#ck').dataset.w=1;$('#ck').textContent='Всё равно сдать';return toast('Пустых мест: '+empty+'. Попробуй догадаться, за попытку баллы не снимают.')}
  let got=0;const chk=(id,ok,right,p=1)=>{const e=$('#'+id);e.disabled=true;e.classList.add(ok?'ok':'no');if(ok)got+=p;else e.insertAdjacentHTML('afterend',`<span class="rt">${right}</span>`);return ok};
  fresh=[];A.forEach(([c],j)=>{const x=chk('a'+j,okC($('#a'+j).value,c),C[c].n);chk('b'+j,same($('#b'+j).value,[C[c].cap,...(c==='IND'?['Дели']:[])]),C[c].cap);note([c],x,'sheet')});
  B.forEach((k,j)=>{const x=chk('c'+j,root($('#c'+j).value,SK[k]),P[k].n);chk('d'+j,okC($('#d'+j).value,P[k].c),C[P[k].c].n);note([pid(k)],x,'sheet')});
  M.forEach((i,j)=>{const c=D.M[i][0];note([c],chk('e'+j,okC($('#e'+j).value,c),C[c].n),'sheet')});
  chk('f0',$('#f0').value===O[0][O[1]],O[0][O[1]]);chk('f1',$('#f1').value===O[2],O[2],2);
  F.forEach((f,j)=>chk('g'+j,root($('#g'+j).value,f[4]),f[1],2));G.forEach((g,j)=>chk('i'+j,$('#i'+j).value===g[1],g[1]));
  report(got,31);const r=Math.round(got/31*100);S.best.sheet=Math.max(S.best.sheet||0,r);save();$('#ck').remove();
  $('#f').innerHTML=`<div class="score">${got} из 31</div><p class="lead">${r>=80?'Отличный лист!':r>=50?'Крепкий лист. Зелёным подписаны верные ответы, прочти их.':'Лист трудный, так и задумано. Прочти зелёные подписи и загляни в залы.'}</p><div class="row"><button class="btn" id="ag">Новый лист</button><button class="btn g" id="hm">К чемодану</button></div>`;$('#ag').onclick=sheet;$('#hm').onclick=home;$('#f').scrollIntoView({behavior:'smooth',block:'center'})}}

/* ---------- чемодан, карточки ---------- */
const stk=(c,nw)=>{const n=(S.h[c]||[]).length,on=has(c);return`<button class="st ${on?'':'no'}" data-c="${c}" style="--a:${(CK.indexOf(c)*37%15)-7}deg"><i class="${nw?'new':''}" ${on?`style="background-image:url('${th(C[c].i)}')"`:''}>${on?'':n+' из 3'}</i>${C[c].n}</button>`};
const bindS=()=>{$$('.st').forEach(b=>b.onclick=()=>country(b.dataset.c));$$('.pos').forEach(b=>b.onclick=()=>place(b.dataset.k))};
const tile=k=>`<button class="pos" data-k="${k}"><img loading="lazy" src="${th(k)}" alt=""><b>${P[k].n}</b><small>${S.talk[k]?'✓ обсудили':where(k)}</small></button>`;
function country(c){const x=C[c],L=PK.filter(k=>P[k].c===c),i=D.M.findIndex(z=>z[0]===c);
 page('card',x.n,`<div class="duo"><img class="pic" src="${img(x.i)}" alt=""><div><h2>${x.n}</h2><p class="lead">${brief(c)}</p><ol class="clue">${x.u.map((u,j)=>`<li><u>${j+1}</u><span>${u}</span></li>`).join('')}</ol>${i>=0?`<div class="ln c">${coin(i,'s')}<span>${D.M[i][1]}</span></div>`:''}</div></div>${L.length?`<h3>Что посмотреть</h3><div class="rep">${L.map(tile).join('')}</div>`:''}<div class="row"><button class="btn g" id="hm">К чемодану</button></div>`);$('#hm').onclick=home;bindS()}
function place(k){const p=P[k],x=P[p.mix],L=PK.filter(z=>P[z].s),nx=L[(L.indexOf(k)+1)%L.length];let bw=0;
 page('card',p.n,`<div class="duo"><div><img class="pic" id="pc" src="${img(k)}" alt="${p.n}"><div class="row"><button class="btn g" id="bw">Как на экзамене</button></div></div><div><h2>${p.n}</h2><p class="lead">${where(k)}${p.van?'. Не сохранилось, так это представляют художники':''}</p><p><b>Как узнать.</b> ${p.by}.</p>${p.note?`<p><b>Легенда и правда.</b> ${p.note}</p>`:''}${x?`<p><b>Не спутай.</b> ${x.n}: ${x.by[0].toLowerCase()+x.by.slice(1)}.</p>`:''}
 ${p.s?`<div class="row">${snd(k,'Послушать историю')}</div><p>${p.s}</p><div class="talk"><b>Вопрос для разговора</b><p>${p.w}</p><label><input type="checkbox" id="tk" ${S.talk[k]?'checked':''}> Мы это обсудили</label></div>`:''}</div></div><div class="row">${p.s?`<button class="btn" id="nx">Следующая история: ${P[nx].n}</button>`:''}<button class="btn g" id="hm">К чемодану</button></div>`);
 $('#bw').onclick=()=>{bw=!bw;$('#pc').src=bw?pen(k):img(k);$('#bw').textContent=bw?'В цвете':'Как на экзамене'};if(p.s){$('#tk').onchange=e=>{S.talk[k]=e.target.checked?1:0;save()};$('#nx').onclick=()=>place(nx)}$('#hm').onclick=home}
function home(){const n=stickers(),due=Object.keys(S.due).filter(i=>S.miss[i]||S.due[i]<Date.now()).length;
 page('home','Чемодан с наклейками',`<div class="hero"><img src="${img('chemodan')}" alt="Открытый чемодан на причале, из него вылетают открытки"><div><h1>Чемодан с&nbsp;наклейками</h1><p>${n===CK.length?'Чемодан оклеен весь!':S.day===today()?'Сегодняшний чемоданчик собран. Можно взять добавку или заглянуть в залы.':'Восемь вопросов из разных залов, минут семь.'}${due?' Пора повторить: '+due+'.':''}</p><button class="btn" id="dy">${S.day===today()?'Собрать ещё один':'Собрать чемоданчик'}</button></div></div>
 ${say(n===CK.length?'fin':'intro')}
 <div class="case"><div class="stk">${CK.map(c=>stk(c)).join('')}</div></div><p class="mute">Наклейка появляется, когда страна узнана в трёх разных залах. Нажми на любую, чтобы прочесть о стране.</p>
 <h3>Залы</h3><div class="halls">${HALLS.map((h,i)=>`<button class="hall ${(S.best[h.k]||0)>=70?'done':''}" data-i="${i}"><i style="background-image:url('${h.p?pen(h.i):th(h.i)}')"></i><span><b>${h.t}</b><small>${h.s}</small>${S.best[h.k]?`<em>лучший результат ${S.best[h.k]} %</em>`:''}</span></button>`).join('')}</div>
 <h3>Альбом мест</h3><p>В нём 36 мест, и про каждое географ рассказывает историю с вопросом для разговора.</p><div class="rep">${PK.map(tile).join('')}</div>
 <details><summary>Для взрослого</summary>${ADULT}</details>`);
 $('#dy').onclick=daily;$$('.hall').forEach(b=>b.onclick=()=>HALLS[b.dataset.i].f());bindS()}
const ADULT=`<p>Лучший режим: один «Чемоданчик» в день и одна история с вопросом. Ошибки возвращаются в конце захода, а потом через 1, 3, 7, 14 и 30 дней.</p>
<p><b>Форматы 610.</b> Страна по уликам (2015, часть 2, № 1), перепутанный рассказ о путешествии (2003 и 2019, часть 2, № 8), выбор разумного варианта (2025, часть 2, № 4), памятник и его образец (2018, часть 2, № 7), монеты (2024, часть 2, № 8), лишний с причиной (2014, часть 2, № 3), «Дунай − Будапешт + Казань» (2026, № 2), узнать памятник (2006, 2016). Тексты заданий свои, баллы в «Листе 610» учебные.</p>
<p><b>Рисунки</b> сделаны нейросетью ElevenLabs и сверены с фотографиями мест, но это плакаты, а не чертежи. Шесть исчезнувших чудес света нарисованы по описаниям: как они выглядели, точно не знает никто. Колосс нарисован по гравюрам Мартена ван Хемскерка (1572) и Фишера фон Эрлаха (1721); поза с расставленными ногами — легенда, записанная Николо де Мартони в 1395 году. Монеты нарисованы по мотивам настоящих, без надписей.</p>
<p><b>Карты</b> построены по открытым данным Natural Earth, масштаб 1:50 млн. Границы там проведены по фактическому контролю. Спорные территории в вопросы не входят.</p>
<p><b>Что стоит оговорить вслух.</b> Дата Карлова моста и слова Гауди о заказчике — предания. Имя мастера Нестора в Кижах — легенда. Сиртаки придумали в 1964 году для фильма «Грек Зорба», это не старинный танец. Храм Геры в Пестуме построен греками на земле нынешней Италии. Эверест стоит на границе Непала и Китая. У ЮАР три столицы. Кошка и колыбель в Киндердейке, пират на Столовой горе, царица, тосковавшая в Вавилоне, — легенды. Имена на обороте камешков в Рио известны по рассказам. Надпись на кружке Фидия некоторые учёные считают подделкой. Под мостом «Золотые Ворота» сеть спасла девятнадцать человек, но при строительстве были и погибшие.</p>
<p><b>Звук.</b> Голос географа — ElevenLabs, музыка написана в Suno для этого квиза. Кнопка с нотой включает музыку; пока географ говорит, она молчит.</p>`;
music();home();
