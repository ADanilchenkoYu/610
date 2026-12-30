'use strict';
/* Кунсткамера слов. Каждый выпуск — запись в data.js и папка с картинками и звуком. Счёта и таймера нет: ошибку ведущий закрывает отрывком из книги. */
{
const V = '?v=4', $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ISS = window.KUNST, app = $('#app'), dlg = $('#dlg');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let S = {}; try { S = JSON.parse(localStorage.getItem('kunstkamera') || '{}'); } catch (e) {}
const save = () => { try { localStorage.setItem('kunstkamera', JSON.stringify(S)); } catch (e) {} };
let I = null, W = {}, odd = 0;
const st = () => S[I.id] || (S[I.id] = { f: [], miss: [], sled: [0, 0, 0], slovo: '' });
const img = n => `${I.id}/img/${n}${V}`, has = k => st().f.includes(k), word = k => W[k];

/* ---------- голос ---------- */
let au = null, ab = null, kino = null;
function hush() { if (au) au.pause(); if (ab) { ab.classList.remove('on'); ab.textContent = ab.dataset.t; } au = ab = null; }
function play(b) {
  if (ab === b) { if (au.paused) { au.play(); b.classList.add('on'); b.textContent = 'Пауза'; } else { au.pause(); b.classList.remove('on'); b.textContent = 'Дальше'; } return; }
  hush(); if (kino) kino.pause(); ab = b; const a = au = new Audio(`${I.id}/audio/${b.dataset.au}.mp3${V}`);
  b.classList.add('on'); b.textContent = 'Пауза'; a.onended = () => { if (au === a) hush(); };
  a.play().catch(() => { if (au === a) { hush(); b.textContent = 'Не получилось, нажми ещё раз'; } });
}
const snd = (id, t) => `<button class="btn" data-au="${id}" data-t="${t}">${t}</button>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-au]'); if (b) play(b); });

/* ---------- окно ---------- */
function open(html) { hush(); if (kino) kino.pause(); dlg.innerHTML = '<button class="x" aria-label="Закрыть">×</button><div class="d">' + html + '</div>'; $('.x', dlg).onclick = () => dlg.close(); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
dlg.addEventListener('close', () => { hush(); if (dlg.classList.contains('cine')) { dlg.classList.remove('cine'); dlg.innerHTML = ''; } });
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

/* ---------- шкаф ---------- */
function cabinet(fresh) {
  const L = 13.5, R = 196.5; let h = '';
  I.shelves.forEach((_, s) => { const ws = I.words.filter(w => w.s === s), y = I.floors[s], gap = (R - L - ws.reduce((a, w) => a + w.g[0], 0)) / (ws.length - 1); let x = L;
    ws.forEach(w => { const [a, b] = w.g, on = has(w.k), top = Math.max(52, b);
      h += `<button class="sl${fresh === w.k ? ' new' : ''}" data-w="${w.k}" aria-label="${w.n}: ${on ? 'на полке' : 'ещё в книге'}" style="left:${x / 2.1}%;top:${(y - top) / 2.97}%;width:${a / 2.1}%;height:${top / 2.97}%"><img src="${img((on ? 'st_' : 'sil_') + w.k + '.webp')}" alt="" style="left:0;bottom:0;width:100%;height:${b / top * 100}%"><b>${w.n}</b></button>`; x += a + gap; }); });
  $('.cab').innerHTML = h; const n = I.words.length, f = st().f.length;
  $('.cabn').textContent = f === n ? 'Все слова дома!' : f ? `На полках ${f} из ${n}` : 'Пока на полках одни тени';
  $$('.cab [data-w]').forEach(b => b.onclick = () => show(b.dataset.w));
  $$('.pc').forEach(b => { $('em', b).textContent = has(b.dataset.w) ? 'на полке' : ''; });
  $('#end').hidden = f < n;
}

/* ---------- слово ---------- */
const cite = w => w.c ? `<div class="cite"><q>${esc(w.c)}</q><small>${esc(w.p)}</small></div>` : `<div class="cite">${esc(w.h)}</div>`;
function show(k) {
  const w = word(k), on = has(k);
  open((w.m ? `<img class="pic" src="${img(w.m.i + '.jpg')}" alt="" style="object-position:${w.m.o || '50% 50%'}">` : '') +
    `<div class="wd"><img src="${img(k + '.webp')}" alt=""><div><h2 id="dt">${w.n}</h2><p>${esc(w.d)}</p></div></div>` +
    (w.m ? `<div class="let"><p>${esc(w.m.t)}</p>${snd(w.m.au, 'Послушать открытку')}</div>` : '') +
    `<div class="ask"><h3>${on ? 'След найден' : 'След'}</h3><p>${esc(w.q)}</p><div class="op"></div><div class="res" aria-live="polite"></div></div>`);
  const op = $('.op', dlg), res = $('.res', dlg);
  if (on) { op.innerHTML = `<button class="y" disabled>${esc(w.a)}</button>`; res.innerHTML = cite(w) + `<p class="yes">${esc(w.r)}</p>`; return; }
  op.innerHTML = shuffle([w.a, ...w.w]).map(t => `<button>${esc(t)}</button>`).join('');
  const later = '<div class="row"><button class="btn q" id="later">Поищу в книге и вернусь</button></div>'; res.innerHTML = later;
  const bind = () => { const l = $('#later', dlg); if (l) l.onclick = () => dlg.close(); }; bind();
  $$('button', op).forEach(b => b.onclick = () => {
    if (b.textContent === w.a) {
      $$('button', op).forEach(x => x.disabled = true); b.className = 'y';
      if (!has(k)) { st().f.push(k); save(); }
      res.innerHTML = cite(w) + `<p class="yes"><b>След найден!</b> ${esc(w.r)}</p><div class="row"><button class="btn" id="shelf">На полку!</button></div>`;
      $('#shelf', dlg).onclick = () => { fresh = k; dlg.close(); }; $('#shelf', dlg).focus(); res.scrollIntoView({ block: 'nearest' }); fresh = k;
    } else {
      b.disabled = true; b.className = 'n'; if (!st().miss.includes(k)) { st().miss.push(k); save(); }
      res.innerHTML = `<p class="yes">Не тот след. ${w.c ? 'Я открыл книгу на нужном месте, почитай:' : 'Присмотрись ещё раз:'}</p>` + cite(w) + later; bind(); res.scrollIntoView({ block: 'nearest' });
    }
  });
}
let fresh = null;
dlg.addEventListener('close', () => {
  if (!fresh) return; const k = fresh; fresh = null; cabinet(k);
  $('.cab').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  if (st().f.length === I.words.length) { result(); setTimeout(finale, 1500); }
});
function result() {
  const m = st().miss, r = 1 - m.length / I.words.length;
  try { localStorage.setItem('museum-result', JSON.stringify({ q: 'kunst-' + I.id, rate: r >= .85 ? 'easy' : r >= .55 ? 'ok' : 'hard', missed: m.map(k => 'ks-' + k), at: Date.now() })); } catch (e) {}
}
function finale() {
  open(`<h2 id="dt" style="text-align:center">Шкаф полон!</h2><p class="ph">${I.shelves.map((_, s) => I.words.filter(w => w.s === s).map(w => w.l).join(' ')).join('<br>')}</p><div class="let"><p>${esc(I.end.t)}</p>${snd(I.end.au, 'Послушать деда Матвея')}</div><div class="row"><button class="btn q" id="read">Прочитать письмо</button><a class="btn q" href="../">В Музей</a></div>`);
  $('#read', dlg).onclick = () => { $('.ph', dlg).textContent = I.phrase.join(' '); $('#read', dlg).remove(); };
}

/* ---------- четвёртый лишний: верных ответов бывает два ---------- */
function oddDraw() {
  const o = I.odd[odd], box = $('.odd'), got = new Set();
  box.innerHTML = `<h2>Четвёртый лишний</h2><p>Три слова дружат, одно забрело случайно. Кто лишний и почему? Скажи вслух, потом нажми.</p><div class="four">${shuffle(o.k).map(k => `<button data-k="${k}"><img src="${img(k + '.webp')}" alt="">${word(k).n}</button>`).join('')}</div><div class="res" aria-live="polite"></div><div class="row"><button class="btn" id="nx">Другая четвёрка</button></div>`;
  $$('[data-k]', box).forEach(b => b.onclick = () => { const k = b.dataset.k, all = Object.keys(o.a), res = $('.res', box);
    if (!o.a[k]) { b.className = 'n'; res.innerHTML = `<p class="yes">Объяснишь почему? Может, и твоя мысль хороша. А у меня другая. ${esc(o.h)}</p>`; return; }
    b.className = 'y'; got.add(k); const left = all.length - got.size;
    res.innerHTML = [...got].map(g => `<p class="yes"><b>${word(g).n}.</b> ${esc(o.a[g])}</p>`).join('') + (left ? '<p class="yes">Но здесь есть ещё один верный ответ. Найдёшь?</p>' : ''); });
  $('#nx').onclick = () => { odd = (odd + 1) % I.odd.length; oddDraw(); };
}

/* ---------- фильм и мультфильм: плеер YouTube грузится только по нажатию ---------- */
function cinema(f) {
  const src = { y: `https://www.youtube.com/embed/${f.y}?autoplay=1&rel=0&playsinline=1&hl=ru`, r: f.r.replace('/video/', '/play/embed/') };
  open(`<h2 id="dt">${f.t}</h2><div class="scr"></div><div class="row"><button class="btn q" data-s="y">YouTube</button><button class="btn q" data-s="r">Rutube</button></div><p class="yes">Один не включается? Нажми другой. Или открой отдельно: <a href="https://www.youtube.com/watch?v=${f.y}" target="_blank" rel="noopener">YouTube</a>, <a href="${f.r}" target="_blank" rel="noopener">Rutube</a>. Лучшая картинка: шестерёнка, «Качество», самое большое число.</p>`);
  dlg.classList.add('cine');
  const put = k => {
    dlg.querySelector('.scr').innerHTML = `<iframe src="${src[k]}" title="${f.t}" allow="autoplay; fullscreen; encrypted-media; picture-in-picture; clipboard-write" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    dlg.querySelectorAll('[data-s]').forEach(b => { b.classList.toggle('q', b.dataset.s !== k); b.setAttribute('aria-pressed', b.dataset.s === k); });
  };
  dlg.querySelectorAll('[data-s]').forEach(b => b.onclick = () => put(b.dataset.s));
  put('y');
}

/* ---------- страница выпуска ---------- */
function issue(id) {
  I = ISS.find(x => x.id === id); W = Object.fromEntries(I.words.map(w => [w.k, w])); odd = 0; const today = new Date().toLocaleDateString('sv');
  const mail = I.words.filter(w => w.m), T = [-1, .8, -.5, 1, -.9, .6];
  document.title = 'Кунсткамера слов: ' + I.t;
  app.innerHTML = `<header class="hero"><img src="${img('ded.jpg')}" alt="Старый столяр дед Матвей с книгой у печки, рядом пустой шкаф и открытая в зимнюю ночь дверь"><div><h1>Кунсткамера слов</h1><p class="is">Выпуск ${I.n}. «${I.t}»</p><p>Слова сбежали из шкафа прямо в книгу. Найди их следы и верни беглецов на полки.</p>${snd(I.start.au, 'Послушать деда Матвея')}<details><summary>Прочитать самому</summary><p>${esc(I.start.t)}</p></details></div></header>
  <main>
  <section><h2>Шкаф деда Матвея</h2><p class="sub">Нажми на тень: слово расскажет о себе и даст след. Спешить не надо, шкаф подождёт.</p><div class="cab" style="background-image:url('${img('shkaf.jpg')}')"></div><p class="cabn" aria-live="polite"></p><div id="end" class="row" style="justify-content:center"><button class="btn" id="fin">Что написали слова?</button><button class="btn q" id="again">Выпустить слова ещё раз</button></div></section>
  <section><h2>Почта от беглецов</h2><p class="sub">Шестеро прислали открытки. Дед Матвей прочитает их вслух.</p><div class="mail">${mail.map((w, i) => `<button class="pc" data-w="${w.k}" style="--a:${T[i % 6]}deg"><img src="${img(w.m.i + '.jpg')}" alt="" loading="lazy" style="object-position:${w.m.o || '50% 50%'}"><span>${w.n}<em></em></span></button>`).join('')}</div></section>
  <section><h2>Сама книга</h2><p class="sub">${I.by}. «${I.t}». Лучше всего читать вслух, вечером и вдвоём. Если бумажной книги нет под рукой, <a href="${I.book}" target="_blank" rel="noopener">вот повесть целиком</a>.</p></section>
  <section class="ksec" hidden></section>
  ${I.film ? `<section class="afi"><h2>А теперь в кино</h2><p class="sub">Сначала книга, потом экран: так видно, что придумал Гоголь, а что режиссёр. Смотрите вместе со взрослыми.</p><div class="bil">${I.film.map(f => `<article><button class="pos" data-film="${f.k}" aria-label="Смотреть: ${f.t}"><img src="${img(f.i)}" alt="" loading="lazy"><span class="pt"><b>${f.t}</b></span><i class="pp" aria-hidden="true"></i></button><div class="pi"><h3>${f.s}</h3><p class="pm">${f.m}</p><p>${f.d}</p><p class="pq">${f.q}</p><div class="row"><button class="btn" data-film="${f.k}">Смотреть</button><a class="btn q" href="${f.r}" target="_blank" rel="noopener">Открыть на Rutube</a></div><details><summary>Чем отличаются копии</summary><p>${f.n}</p></details></div></article>`).join('')}</div></section>` : ''}
  <section class="odd"></section>
  <section class="gog"><img src="${img('c7.jpg')}" alt="Кузнец летит на чёрте над ночной Диканькой" loading="lazy"><div><h2>Куда пойдём?</h2><p class="sub">Выбирай сам. Можно и никуда.</p>${snd(I.go.au, 'Послушать деда Матвея')}</div><div class="go" style="grid-column:1/-1">${I.go.l.map(g => { const d = (g.when || []).filter(x => x[0] >= today).map(x => x[1]);
    return g.when && !d.length ? '' : `<div><h3>${g.t}</h3><p>${g.d}${d.length ? ' ' + d.join(' или ') + '.' : ''}</p>${g.u ? `<a href="${g.u}" target="_blank" rel="noopener">Сайт с расписанием</a>` : ''}</div>`; }).join('')}</div></section>
  <section class="sled"><h2>Мой след</h2><p>Был там на самом деле? Нажми на кружок.</p><div class="med">${['Прочитал книгу', 'Был в театре', 'Был в музее'].map((t, i) => `<button aria-pressed="${!!st().sled[i]}"><i><img src="${img('m' + i + '.jpg')}" alt=""></i>${t}</button>`).join('')}</div><label>Слово, которое я теперь буду говорить<input id="slovo" maxlength="60" autocomplete="off"></label></section>
  </main>`;
  $('#slovo').value = st().slovo; $('#slovo').onchange = e => { st().slovo = e.target.value; save(); };
  $$('.med button').forEach((b, i) => b.onclick = () => { st().sled[i] = st().sled[i] ? 0 : 1; b.setAttribute('aria-pressed', !!st().sled[i]); save(); });
  $$('.pc').forEach(b => b.onclick = () => show(b.dataset.w));
  $$('[data-film]').forEach(b => b.onclick = () => cinema(I.film.find(f => f.k === b.dataset.film)));
  $('#fin').onclick = finale; $('#again').onclick = () => { st().f = []; st().miss = []; save(); cabinet(); };
  cabinet(); oddDraw();
  if (I.kino && window.KINO) kino = KINO($('.ksec'), I.id, I.kino, st, save, hush);
}
function list() {
  I = null; document.title = 'Кунсткамера слов';
  app.innerHTML = `<main><section class="isl" style="grid-template-columns:none;margin-bottom:24px"><h1 style="font-size:clamp(38px,6vw,62px)">Кунсткамера слов</h1></section><section class="isl" style="padding:0">${ISS.map(x => `<a href="#${x.id}"><img src="${x.id}/img/ded.jpg${V}" alt=""><h2>${x.t}</h2><p>Выпуск ${x.n}</p></a>`).join('')}</section></main>`;
}
function route() { hush(); if (kino) { kino.stop(); kino = null; } fresh = null; if (dlg.open) dlg.close(); const id = location.hash.slice(1).split('&')[0]; ISS.some(x => x.id === id) ? issue(id) : ISS.length === 1 ? issue(ISS[0].id) : list(); scrollTo(0, 0); }
$('#back').onclick = () => { if (I && ISS.length > 1) location.hash = ''; else location.href = '../'; };
addEventListener('hashchange', route); route();
}
