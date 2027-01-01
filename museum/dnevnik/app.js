/* Дневник великих: ядро и залы. Данные — data.js (открытые) и семейная полка из кэша Музея (рисунки Виктора Чижикова, только по семейной ссылке). */
(async () => {
'use strict';
const D = window.DNEVNIK, V = 30, DAY = 864e5, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], m = $('#m');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }, one = a => a[Math.random() * a.length | 0];
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const plural = (n, a, b, c) => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c);

/* ---------- память ---------- */
let S = { h: {}, due: {}, five: 0, solved: 0, jokes: 0, gift: 0, day: '', best: {}, quiet: 0, w: {}, md: '' };
try { Object.assign(S, JSON.parse(localStorage.getItem('dnevnik') || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem('dnevnik', JSON.stringify(S)); } catch (e) {} $('#fv').textContent = S.five ? '5 × ' + S.five : ''; };
const met = id => !!S.h[id];
/* мастерство героя: ступень растёт от верного ответа, ошибка возвращается через 1, 3, 7 и 14 дней уже в другом задании */
const STEP = [1, 3, 7, 14];
let missed = new Set(), run = null;
function note(id, ok, kind) {
  const r = S.h[id] = S.h[id] || { ok: 0, bad: 0 }; r[ok ? 'ok' : 'bad']++; r.k = kind;
  if (!ok) { S.due[id] = { s: 0, at: Date.now() + DAY, k: kind }; missed.add(id); }
  else if (S.due[id] && S.due[id].at <= Date.now()) { const d = S.due[id]; if (++d.s >= STEP.length) delete S.due[id]; else { d.at = Date.now() + STEP[d.s] * DAY; d.k = kind; } }
  save();
}

/* ---------- семейная полка ---------- */
let F = null; const url = {}, PC = 'museum-private', KEY = n => new URL('../__dnevnik-' + n, location.href.split('#')[0]).href;
try {
  if (localStorage.getItem('museum-family') && 'caches' in window) {
    const c = await caches.open(PC), r = await c.match(KEY('polka'));
    if (r) { const j = await r.json(); if (j.kind === 'dnevnik') { const have = new Set((await c.keys()).map(x => x.url)); if (j.draw.every(d => have.has(KEY('m-i_' + d.id)))) F = j; } }
  }
} catch (e) {}
async function media(n) { if (!F || !F.media[n]) return ''; if (!url[n]) { const r = await (await caches.open(PC)).match(KEY('m-' + n)); if (!r) return ''; url[n] = URL.createObjectURL(await r.blob()); } return url[n]; }
const dot = t => t.endsWith('.') ? t : t + '.';
const putImgs = root => $$('img[data-i]', root).forEach(async i => { i.src = await media('i_' + i.dataset.i); });
const C = D.C.slice(), ALL = C.concat(F ? F.heroes : []), B = Object.fromEntries(ALL.map(c => [c.id, c])), PUB = new Set(C.map(c => c.id));
const drawOf = id => F ? F.draw.filter(d => d.h.includes(id)) : [];
/* за партами сидят те, с кем уже познакомились (S.s); S.w — кого на перекличке не узнали и в какой день. Кого угадывали до появления знакомства, те уже знакомы */
if (!S.s) { S.s = {}; for (const i in S.h) if (S.h[i].ok > 0) S.s[i] = 1; if (F) F.draw.forEach(d => { if ((S.f || {})[d.id]) d.h.forEach(h => S.s[h] = 1); }); }
const known = id => !!S.s[id], K = () => C.filter(c => known(c.id)), FK = () => F ? F.draw.filter(d => d.h.every(known)) : [];

/* ---------- звук ---------- */
const mus = new Audio('audio/tema.mp3'); mus.loop = true; mus.preload = 'none'; const vo = new Audio(); let musOn = false, voBtn = null;
const music = () => { musOn && !S.quiet && vo.paused && !document.hidden ? mus.play().catch(() => {}) : mus.pause(); $('#mt').setAttribute('aria-pressed', musOn); };
const hush = () => { vo.pause(); if (voBtn) { voBtn.textContent = voBtn.dataset.t; voBtn = null; } };
vo.onended = vo.onerror = () => { hush(); music(); };
async function speak(n, btn) {
  if (S.quiet) return; const was = voBtn; hush(); if (btn && was === btn) return music();
  const src = n[0] === 'z' ? await media(n) : `audio/${n}.mp3?v=${V}`; if (!src) return;
  mus.pause(); vo.src = src; if (btn) { voBtn = btn; btn.dataset.t = btn.dataset.t || btn.textContent; btn.textContent = 'Остановить'; } vo.play().catch(() => { hush(); music(); });
}
const sfx = n => { if (!S.quiet && musOn) { const a = new Audio(`audio/${n}.mp3?v=${V}`); a.volume = .5; a.play().catch(() => {}); } };
const say = (n, t) => `<button class="btn g snd" data-say="${n}">${t}</button>`;
const quiet = () => { document.body.classList.toggle('quiet', !!S.quiet); $('#qt').setAttribute('aria-pressed', !!S.quiet); $('#qt').textContent = S.quiet ? 'Звук' : 'Тихо'; };
$('#mt').onclick = () => { musOn = !musOn; music(); }; $('#qt').onclick = () => { S.quiet = S.quiet ? 0 : 1; if (S.quiet) hush(); save(); quiet(); music(); };
document.addEventListener('visibilitychange', music);
addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) speak(b.dataset.say, b); const p = e.target.closest('[data-p]'); if (p) passport(p.dataset.p); });

/* ---------- страница ---------- */
let where = 'home';
function page(w, t, html) { hush(); music(); where = w; $('#tt').textContent = t; m.innerHTML = html; putImgs(m); scrollTo(0, 0); $('#back').style.visibility = 'visible'; }
$('#back').onclick = () => { if (where === 'home') location.href = '../'; else home(); };
const toast = t => { $$('.toast').forEach(x => x.remove()); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 3200); };
const pic = (id, cls = 'pic', alt = '') => PUB.has(id) ? `<img class="${cls}" src="img/${id}.jpg?v=${V}" alt="${alt}">` : `<img class="${cls}" data-i="${(drawOf(id)[0] || {}).id}" alt="${alt}">`;
const mini = id => PUB.has(id) ? `<img src="img/m_${id}.jpg?v=${V}" alt="" loading="lazy">` : `<img data-i="${(drawOf(id)[0] || {}).id}" alt="" loading="lazy">`;
const lab = l => `<span class="lab ${l[0] === 'л' ? 'l' : l[0] === 'ш' ? 's' : ''}">${l}</span>`;
const host = u => { try { const h = new URL(u); return h.hostname.replace(/^www\./, '') + ': ' + decodeURIComponent(h.pathname.split('/').filter(Boolean).pop() || '').replace(/_/g, ' '); } catch (e) { return u; } };
const LIB = { 'plato.stanford.edu': 'Стэнфордская энциклопедия философии', 'iep.utm.edu': 'Интернет-энциклопедия философии', 'mathshistory.st-andrews.ac.uk': 'Университет Сент-Эндрюс, история математики', 'perseus.tufts.edu': 'Библиотека Персей, Университет Тафтса', 'penelope.uchicago.edu': 'Чикагский университет, античные тексты', 'livius.org': 'Livius, античные тексты', 'feb-web.ru': 'Фундаментальная электронная библиотека', 'nlr.ru': 'Российская национальная библиотека', 'prlib.ru': 'Президентская библиотека', 'histrf.ru': 'Российское военно-историческое общество', 'kunstkamera.ru': 'Кунсткамера', 'hermitagemuseum.org': 'Эрмитаж', 'bigenc.ru': 'Большая российская энциклопедия', 'bioslovhist.spbu.ru': 'Санкт-Петербургский университет', 'tolstoymuseum.ru': 'Музей Л. Н. Толстого', 'culture.ru': 'Культура.РФ', 'kpfu.ru': 'Казанский университет', 'cambridge.org': 'Издательство Кембриджского университета', 'assets.cambridge.org': 'Издательство Кембриджского университета', 'airandspace.si.edu': 'Смитсоновский музей авиации', 'si.edu': 'Смитсоновский институт', 'ssec.si.edu': 'Смитсоновский институт', 'eclipse.gsfc.nasa.gov': 'НАСА, каталог затмений', 'dme.mozarteum.at': 'Моцартеум, Зальцбург', 'academy.allaboutbirds.org': 'Корнеллская лаборатория орнитологии', 'grimmwelt.de': 'Музей «Гриммвельт», Кассель', 'napoleon.org': 'Фонд Наполеона', 'thejns.org': 'Журнал Neurosurgical Focus', 'pubmed.ncbi.nlm.nih.gov': 'PubMed, база медицинских статей', 'arxiv.org': 'arXiv, архив научных статей', 'dumaspere.com': 'Общество друзей Дюма', 'gallica.bnf.fr': 'Национальная библиотека Франции', 'gutenberg.org': 'Проект «Гутенберг»', 'afe.easia.columbia.edu': 'Колумбийский университет', 'folger.edu': 'Шекспировская библиотека Фолджера', 'pubsapp.acs.org': 'Американское химическое общество', 'sciencehistory.org': 'Институт истории науки', 'history.aip.org': 'Американский институт физики', 'amnh.org': 'Американский музей естественной истории', 'rijksmuseum.nl': 'Рейксмузеум, Амстердам', 'archaeology.org': 'Журнал Archaeology', 'senate.gov': 'Сенат США, исторический отдел', 'rmg.co.uk': 'Морской музей, Гринвич', 'royalsociety.org': 'Лондонское королевское общество', 'nature.com': 'Журнал Nature', 'astro.uu.se': 'Уппсальский университет', 'paper.gatech.edu': 'Музей бумаги, Технологический институт Джорджии', 'nm.cz': 'Национальный музей, Прага', 'publikace.nm.cz': 'Национальный музей, Прага', 'museidigenova.it': 'Музеи Генуи', 'premiopaganini.it': 'Конкурс имени Паганини, Генуя', 'charliechaplin.com': 'Архив Чаплина', 'library.harvard.edu': 'Библиотека Гарвардского университета', 'mpc.chs.harvard.edu': 'Собрание Милмэна Пэрри, Гарвард', 'uspto.gov': 'Патентное ведомство США', 'smithsonianmag.com': 'Журнал Smithsonian', 'ed.ac.uk': 'Эдинбургский университет', 'archiveandlibrary.rcsed.ac.uk': 'Королевская коллегия хирургов Эдинбурга', 'uu.se': 'Уппсальский университет', 'barnboksinstitutet.se': 'Шведский институт детской книги', 'nasa.gov': 'НАСА', 'museumodense.dk': 'Музей Оденсе, дом Андерсена', 'kb.dk': 'Королевская библиотека Дании', 'darwin-online.org.uk': 'Darwin Online, собрание трудов Дарвина', 'darwin200.christs.cam.ac.uk': 'Колледж Христа, Кембридж', 'nobelprize.org': 'Нобелевский комитет', 'kiplingsociety.co.uk': 'Общество Киплинга', 'nypl.org': 'Нью-Йоркская публичная библиотека', 'nlb.org.uk': 'Северное управление маяков, Шотландия', 'robert-louis-stevenson.org': 'Музей Стивенсона', 'litteraturbanken.se': 'Шведский литературный банк', 'skbl.se': 'Шведский биографический словарь женщин', 'cervantes.bne.es': 'Национальная библиотека Испании', 'cervantesvirtual.com': 'Виртуальная библиотека Сервантеса', 'gosh.nhs.uk': 'Детская больница Грейт-Ормонд-стрит', 'gosh.org': 'Детская больница Грейт-Ормонд-стрит', 'kostromka.ru': 'Костромские краеведы', 'rvb.ru': 'Русская виртуальная библиотека', 'goslitmuz.ru': 'Государственный литературный музей', 'en.tchaikovsky-research.net': 'Tchaikovsky Research, письма Чайковского', 'toureiffel.paris': 'Эйфелева башня, официальный сайт', 'moomin.com': 'Moomin Characters, сайт о муми-троллях', 'oed.com': 'Оксфордский словарь английского языка', 'themorgan.org': 'Библиотека и музей Моргана, Нью-Йорк', 'essentiels.bnf.fr': 'Национальная библиотека Франции', 'catalogue.bnf.fr': 'Национальная библиотека Франции, каталог', 'old.bigenc.ru': 'Большая российская энциклопедия', 'gaudicoloniaguell.org': 'Колония Гуэль, крипта Гауди', 'whc.unesco.org': 'ЮНЕСКО, Всемирное наследие', 'museupicassobcn.cat': 'Музей Пикассо, Барселона', 'ar.culture.ru': 'Культура.РФ, проект «Артефакт»', 'tspu.edu.ru': 'Томский педагогический университет', 'rgdb.ru': 'Российская государственная детская библиотека', 'mai.ru': 'Московский авиационный институт', 'encspb.ru': 'Энциклопедия Санкт-Петербурга', 's-marshak.ru': 'Сайт о Самуиле Маршаке', 'memorials.rmg.co.uk': 'Королевские музеи Гринвича, морские памятники', 'adb.anu.edu.au': 'Австралийский биографический словарь', 'cslewis.com': 'Официальный сайт К. С. Льюиса', 'jkrowling.com': 'Официальный сайт Дж. К. Роулинг', 'treccani.it': 'Итальянская энциклопедия Треккани', 'pinocchio.it': 'Фонд Карло Коллоди', 'durrell.org': 'Фонд охраны дикой природы имени Даррелла', 'georgiaencyclopedia.org': 'Энциклопедия штата Джорджия', 'wrensnest.org': 'Дом-музей Харриса, Атланта', 'comedie-francaise.fr': 'Театр «Комеди Франсез»', 'internet.beethoven.de': 'Дом Бетховена, Бонн', 'mariinsky.ru': 'Мариинский театр', 'bolshoi.ru': 'Большой театр', 'ivran.ru': 'Институт востоковедения РАН', 'bibliogid.ru': 'Библиогид, Российская государственная детская библиотека', 'library.turgenev.ru': 'Тургеневская электронная библиотека', 'rusmuseumvrm.ru': 'Виртуальный Русский музей', 'rusmuseum.ru': 'Русский музей', 'my.tretyakov.ru': 'Третьяковская галерея', 'skd-online-collection.skd.museum': 'Государственные художественные собрания Дрездена', 'centrepompidou.fr': 'Центр Помпиду, Париж', 'americanscientist.org': 'Журнал American Scientist', 'guides.loc.gov': 'Библиотека Конгресса США', 'loc.gov': 'Библиотека Конгресса США', 'edison.rutgers.edu': 'Архив Эдисона, Ратгерский университет', 'nps.gov': 'Служба национальных парков США', 'britishmuseum.org': 'Британский музей', 'frammuseum.no': 'Музей «Фрам», Осло', 'roscosmos.ru': 'Роскосмос', 'rgo.ru': 'Русское географическое общество', 'quoteinvestigator.com': 'Quote Investigator, проверка цитат', 'lensonleeuwenhoek.net': 'Lens on Leeuwenhoek, научный сайт о Левенгуке', 'www2.sl.nsw.gov.au': 'Государственная библиотека Нового Южного Уэльса', 'vaganovaacademy.ru': 'Академия русского балета имени Вагановой', 'genome.gov': 'Национальный институт исследований генома человека, США', 'lindahall.org': 'Библиотека Линды Холл, Канзас-Сити', 'blackbird.vcu.edu': 'Журнал Blackbird, Университет Содружества Виргинии', 'nlm.nih.gov': 'Национальная медицинская библиотека США', 'pmc.ncbi.nlm.nih.gov': 'PubMed Central, архив научных статей по медицине', 'tolstoy.ru': 'Сайт музея Льва Толстого', 'cathedral.ru': 'Музей «Исаакиевский собор»', 'kon-tiki.no': 'Музей «Кон-Тики», Осло', 'ru.wikisource.org': 'Викитека, свободная библиотека', 'academie-francaise.fr': 'Французская академия', 'henle.de': 'Нотное издательство Henle, предисловие к «Картинкам с выставки»', 'citywalls.ru': 'Citywalls, архитектура Петербурга', 'alfred.com': 'Нотное издательство Alfred Music', 'griffith.ox.ac.uk': 'Институт Гриффита, Оксфордский университет', 'nationalgeographic.com': 'National Geographic', 'mountvernon.org': 'Маунт-Вернон, музей-усадьба Вашингтона', 'trin.cam.ac.uk': 'Тринити-колледж, Кембридж', 'cam.ac.uk': 'Кембриджский университет', 'newsteadabbey.org.uk': 'Ньюстедское аббатство, дом-музей Байрона', 'nga.gov': 'Национальная галерея искусства, Вашингтон', 'getty.edu': 'Музей Гетти', 'ancientrome.ru': 'Античные авторы в русских переводах, сайт «История Древнего Рима»', 'en.scientificrussia.ru': 'Портал «Научная Россия»', 'royalsocietypublishing.org': 'Журнал Лондонского королевского общества', 'media.gmgs.ru': 'Музей городской скульптуры, Петербург', 'olympedia.org': 'Olympedia, энциклопедия олимпийской истории', 'olympics.com': 'Международный олимпийский комитет', 'arzamas.academy': 'Arzamas, просветительский проект', 'un.org': 'Организация Объединённых Наций', 'worldhistory.org': 'World History Encyclopedia', 'iphras.ru': 'Институт философии Российской академии наук', 'vedomosti.ru': 'Газета «Ведомости»', 'enc.piano.or.jp': 'Фортепианная энциклопедия PTNA', 'halleonard.com': 'Нотное издательство Hal Leonard', 'novgorodmuseum.ru': 'Новгородский музей-заповедник', 'peterhofmuseum.ru': 'Музей-заповедник «Петергоф»', 'gmgs.ru': 'Музей городской скульптуры', 'virtualrm.spb.ru': 'Виртуальный Русский музей', 'expositions.nlr.ru': 'Российская национальная библиотека, выставки', 'www1.somerset.gov.uk': 'Архив графства Сомерсет', 'historic-uk.com': 'Historic UK, журнал об истории Британии', 'discovery.nationalarchives.gov.uk': 'Национальный архив Великобритании', 'exploration.marinersmuseum.org': 'Музей мореплавателей, Ньюпорт-Ньюс', 'fifa.com': 'ФИФА', 'inside.fifa.com': 'ФИФА', 'nationalfootballmuseum.com': 'Национальный музей футбола, Манчестер', 'dev.historyofparliamentonline.org': 'История парламента Великобритании (History of Parliament)', 'nationalgallery.org.uk': 'Национальная галерея, Лондон', 'museodelprado.es': 'Музей Прадо, Мадрид', 'artsandculture.google.com': 'Google Arts & Culture, страницы музеев', 'imwerden.de': 'Васнецов. Письма, дневники, воспоминания (издание 1987 года)', 'tretyakovgallery.ru': 'Третьяковская галерея', 'pravenc.ru': 'Православная энциклопедия', 'nlb.by': 'Национальная библиотека Беларуси', 'mxat.ru': 'МХТ имени Чехова', 'krugosvet.ru': 'Энциклопедия «Кругосвет»', 'aif.ru': '«Аргументы и факты»', 'permopera.ru': 'Пермский театр оперы и балета', 'belcanto.ru': 'Belcanto.ru, энциклопедия классической музыки', 'khachaturian.am': 'Виртуальный музей Арама Хачатуряна', 'starchild.gsfc.nasa.gov': 'НАСА, сайт для школьников StarChild', 'space.com': 'Space.com, журнал о космосе', 'worldathletics.org': 'Всемирная легкоатлетическая ассоциация', 'aims-worldrunning.org': 'Ассоциация международных марафонов', 'louvre.fr': 'Лувр', 'theacropolismuseum.gr': 'Музей Акрополя, Афины', 'storyoftheweek.loa.org': 'Library of America, «Рассказ недели»', 'loa.org': 'Library of America, издательство американской классики', 'saturdayeveningpost.com': 'Журнал The Saturday Evening Post', 'austinlibrary.com': 'Центр истории Остина при городской библиотеке', 'penguin.co.uk': 'Издательство Penguin', 'prodetlit.ru': 'ПроДетЛит, энциклопедия детской литературы', 'tass.ru': 'ТАСС', 'csdfmuseum.ru': 'Музей ЦСДФ, студии документальных фильмов', 'ria.ru': 'РИА Новости' };
const factOf = c => c.f || (F && F.f && F.f[c.id]);
const lib = u => { const h = new URL(u).hostname.replace(/^www\./, ''); return LIB[h] || h; };
const fact = c => { const f = factOf(c); return f ? `<div class="ask"><b>Знаешь ли ты?</b>${esc(f[0])}<p class="src">${f[1].map(u => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(lib(u))}</a>`).join('<br>')}</p></div>` : ''; };
const src = c => `<details><summary>Откуда это известно</summary><p class="src">${c.s.map(u => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(host(u))}</a>`).join('<br>')}</p></details>`;
const link = c => c.l ? `<p>Продолжение в Музее: <a href="../${c.l[0]}/">«${c.l[1]}»</a></p>` : '';
/* экскурс завуча после ответа */
const about1 = c => `${dot(c.yrs)} ${dot(c.land)} ${c.who[0].toUpperCase() + c.who.slice(1)}, ${c.deed}.`;
const excursion = (c, o = {}) => `${o.short ? '' : `<h2>${c.full}<small>${about1(c)}</small></h2>`}
 ${c.key && !o.nokey ? `<p><b>В чём шутка.</b> ${c.key}.</p><p>${lab(c.lab)} ${c.ln}.</p>` : ''}<p class="big">${c.x || F.e[c.id]}</p>
 <div class="row">${c.x ? say('e_' + c.id, 'Послушать завуча') : F.media['z_' + c.id] ? say('z_' + c.id, 'Послушать завуча') : ''}</div>${fact(c)}${o.short ? '' : `<div class="ask"><b>Вопрос на перемену</b>${c.q}</div>${src(c)}${link(c)}`}`;

/* ---------- вопросы ----------
   Каждый вопрос: {id, kind, draw(box, done)}; done(ok, pts) вызывается один раз, когда вопрос закрыт. */
const near = (c, pool, n) => { const s = shuffle(pool.filter(x => x.id !== c.id)); s.sort((a, b) => ((b.grp === c.grp) + (Math.abs(b.e1 - c.e1) < 150)) - ((a.grp === c.grp) + (Math.abs(a.e1 - c.e1) < 150))); return shuffle([...s.slice(0, n - 1), one(s.slice(n - 1, n + 6))]); };
/* реплика учителя: в вопросе имя пропущено, в ответе стоит */
const remark = (c, hide) => `<p class="rem ink">${esc(hide ? c.m : c.r)}</p>`;
/* общий ход: первая ошибка — мягкая подсказка, вторая — ответ и экскурс */
function choose(box, opts, right, hint, end, each) {
  let bad = 0; const ops = $('.ops', box), msg = $('.say', box);
  ops.innerHTML = opts.map((o, i) => `<button class="op" data-i="${i}">${esc(o)}</button>`).join('');
  $$('.op', ops).forEach(b => b.onclick = () => {
    const ok = opts[b.dataset.i] === right;
    if (!ok) { b.classList.add('no'); b.disabled = true; bad++; if (bad < 2) { msg.textContent = hint(opts[b.dataset.i]); if (each) msg.scrollIntoView({ block: 'nearest' }); return; } }
    $$('.op', ops).forEach(x => { x.disabled = true; if (opts[x.dataset.i] === right) x.classList.add('ok'); });
    msg.textContent = ok ? one(['Верно.', 'Так и запишем.', 'Правильно.']) : (each ? hint(opts[b.dataset.i]) + ' ' : '') + 'Запишем верный ответ и пойдём дальше.'; if (ok) sfx('pero'); end(bad === 0, ok, bad);
  });
}
const answer = (box, html) => { const a = document.createElement('div'); a.className = 'ans'; a.innerHTML = html; box.append(a); putImgs(a); return a; };

const qWho = c => ({ id: c.id, kind: 'who', draw(box, done) {
  let cl = 0; const opts = shuffle([c.n, ...near(c, K().length > 3 ? K() : C, 3).map(x => x.n)]);
  box.innerHTML = `<div class="q">${pic(c.id, 'pic', 'Рисунок к реплике')}<div><h2>${c.pl ? 'Кто эти ученики? Их двое' : c.fem ? 'Кто эта ученица?' : 'Кто этот ученик?'}</h2>${remark(c, 1)}<ul class="cl"></ul><button class="btn g" id="ul">Взять улику</button><div class="ops two"></div><p class="say" role="status"></p></div></div>`;
  const more = () => { if (cl < c.c.length) { $('.cl', box).insertAdjacentHTML('beforeend', `<li>${c.c[cl++]}</li>`); } if (cl >= c.c.length) $('#ul', box).disabled = true; };
  $('#ul', box).onclick = more;
  choose(box, opts, c.n, () => { more(); return 'Не он. Вот ещё улика.'; }, (first, ok) => {
    const pts = ok ? Math.max(1, 3 - cl) : 0; $('#ul', box).remove(); S.solved++; note(c.id, first, 'who');
    answer(box, (pts ? `<p class="five b">${'5 '.repeat(pts)}</p>` : '') + remark(c) + excursion(c)); done(first, pts); });
} });
const qWhy = c => ({ id: c.id, kind: 'why', draw(box, done) {
  box.innerHTML = `<div class="q">${pic(c.id, 'pic', c.n)}<div><h2>Почему это смешно?</h2><p class="kind">${c.full}</p>${remark(c)}<div class="ops"></div><p class="say" role="status"></p></div></div>`;
  choose(box, shuffle([c.key, ...c.w]), c.key, () => 'Это тоже объяснение, но выдуманное. Вспомни, чем ' + (c.pl ? 'они прославились' : c.fem ? 'она прославилась' : 'он прославился') + ': ' + c.deed + '.', (first, ok) => {
    if (ok) { S.jokes++; if (S.jokes === 10) setTimeout(() => { toast('Десять объяснённых шуток. Завуч улыбнулась.'); if (musOn) speak('k_smile'); }, 400); }
    note(c.id, first, 'why'); answer(box, excursion(c, { nokey: 1 })); done(first, ok ? (first ? 2 : 1) : 0); });
} });
const TALES = () => [...ALL.map(c => [c.id, ...c.t]), ...D.T].filter(t => known(t[0]));
const qLab = t => ({ id: t[0], kind: 'lab', draw(box, done) { const c = B[t[0]];
  box.innerHTML = `<div class="q">${pic(c.id, 'pic', c.n)}<div><h2>Правда, легенда или шутка?</h2><p class="kind">${c.full}</p><p class="big"><b>${t[1]}.</b></p><div class="ops fold"></div><p class="say" role="status"></p><p class="kind">Правда подтверждена. Легенду рассказывают, но доказать её нельзя или она уже опровергнута. Шутку выдумали, чтобы посмеяться.</p></div></div>`;
  choose(box, ['правда', 'легенда', 'шутка'], t[2], () => 'Красиво, но ещё не значит, что было. Подумай, кто мог это видеть и записать.', (first, ok) => {
    note(c.id, first, 'lab'); answer(box, `<p>${lab(t[2])} ${t[3][0].toUpperCase() + t[3].slice(1)}.</p><p><b>Красиво — ещё не значит было.</b></p>${src(c)}<div class="row"><button class="btn g" data-p="${c.id}">Личное дело: ${c.n}</button></div>`); done(first, ok ? (first ? 2 : 1) : 0); });
} });
const ERA = [['До нашей эры', -9999, 0], ['XIII–XVI века', 1200, 1600], ['XVII и XVIII века до 1760 года', 1600, 1760], ['После 1760 года', 1760, 2100]];
const eraOf = c => ERA.findIndex(e => c.e1 >= e[1] && c.e1 < e[2]);
const qEra = () => { const L = shuffle([0, 1, 2, 3].flatMap(k => shuffle(K().filter(c => eraOf(c) === k)).slice(0, 1)).concat(shuffle(K()).slice(0, 8))).filter((c, i, a) => a.indexOf(c) === i); const four = [0, 1, 2, 3].map(k => L.find(c => eraOf(c) === k)); const T = shuffle([...four, ...L.filter(c => !four.includes(c)).slice(0, 2)]);
  return { id: T[0].id, kind: 'era', draw(box, done) {
    box.innerHTML = `<h2>Рассади класс: кто когда родился?</h2><p>Выбери каждому свой ряд.</p>${T.map(c => `<div class="er" data-c="${c.id}">${mini(c.id)}<span><b>${c.n}</b></span><select aria-label="${c.pl ? 'Когда родились' : c.fem ? 'Когда родилась' : 'Когда родился'} ${c.n}"><option value="">Ряд…</option>${ERA.map((e, i) => `<option value="${i}">${e[0]}</option>`).join('')}</select></div>`).join('')}<div class="row"><button class="btn" id="ck">Проверить</button></div><p class="say" role="status"></p>`;
    let tries = 0; $('#ck', box).onclick = () => { const R = $$('.er', box); if (R.some(r => !$('select', r).value)) return $('.say', box).textContent = 'Кто-то ещё стоит в коридоре.';
      const bad = R.filter(r => +$('select', r).value !== eraOf(B[r.dataset.c])); tries++;
      if (bad.length && tries < 2) return $('.say', box).textContent = `На чужом месте: ${bad.length}. Подсказка: ${B[bad[0].dataset.c].n} — ${B[bad[0].dataset.c].c[0]}.`;
      R.forEach(r => { const c = B[r.dataset.c], ok = !bad.includes(r); $('select', r).disabled = true; r.classList.toggle('y', ok); r.insertAdjacentHTML('beforeend', `<em>${c.yrs}</em>`); note(c.id, ok && tries === 1, 'era'); });
      $('#ck', box).remove(); $('.say', box).textContent = bad.length ? 'Годы подписаны красным.' : 'Все на местах.'; done(!bad.length && tries === 1, bad.length ? 1 : 3); }; } }; };
const PAIRS = () => D.P.concat(F ? F.pairs : []).filter(p => known(p[0]) && known(p[1]));
const qPair = p => ({ id: p[0], kind: 'pair', draw(box, done) { const a = B[p[0]], b = B[p[1]];
  box.innerHTML = `<h2>Могли бы они сидеть за одной партой?</h2><p>Да, если они жили в одно время.</p><div class="pr"><div>${pic(a.id, '', '')}<b>${a.full}</b></div><div>${pic(b.id, '', '')}<b>${b.full}</b></div></div><div class="ops two"></div><p class="say" role="status"></p>`;
  let end = 0; $('.ops', box).innerHTML = '<button class="op" data-v="1">Да</button><button class="op" data-v="0">Нет</button>';
  $$('.op', box).forEach(x => x.onclick = () => { if (end++) return; const ok = +x.dataset.v === p[2]; $$('.op', box).forEach(y => { y.disabled = true; if (+y.dataset.v === p[2]) y.classList.add('ok'); else if (y === x) y.classList.add('no'); });
    $('.say', box).textContent = ok ? 'Верно.' : 'Проверим по годам.'; note(a.id, ok, 'pair'); answer(box, `<p>${a.n}: ${a.yrs}.<br>${b.n}: ${b.yrs}.</p><p class="big">${p[3]}</p>`); done(ok, ok ? 2 : 0); }); } });
/* запись фамилии от руки */
const norm = s => String(s).toLowerCase().replace(/ё/g, 'е').replace(/[-–—.,]/g, ' ').replace(/[^а-яa-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
const lev = (a, b) => { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[b.length]; };
const same = (v, c) => { const a = norm(v); if (a.length < 2 && a !== '') return false; if (!a) return false; return [c.n, c.full, ...c.acc].some(x => { x = norm(x); return a === x || (x.length >= 6 && a.length >= 5 && lev(a, x) <= 1); }); };
const qType = c => ({ id: c.id, kind: 'type', draw(box, done) {
  box.innerHTML = `<div class="q">${pic(c.id, 'pic', 'Рисунок')}<div><h2>Кто это? Напиши фамилию</h2><ul class="cl"><li>${c.c[1]}</li></ul><form class="row"><input class="tx" style="min-height:50px;border:2px solid;border-radius:6px;padding:6px 12px;flex:1 1 200px;min-width:0" aria-label="Фамилия" autocomplete="off" autocapitalize="words" spellcheck="false"><button class="btn">Ответить</button></form><p class="say" role="status"></p></div></div>`;
  let bad = 0; $('form', box).onsubmit = e => { e.preventDefault(); const v = $('.tx', box).value; if (norm(v).length < 2) return $('.say', box).textContent = 'Напиши хотя бы, что помнишь.'; const ok = same(v, c);
    if (!ok && ++bad < 2) { $('.cl', box).insertAdjacentHTML('beforeend', `<li>${c.c[2]}</li>`); return $('.say', box).textContent = 'Не он. Вот ещё улика.'; }
    $('.tx', box).disabled = true; $('form .btn', box).remove(); $('.say', box).textContent = ok ? 'Верно.' + (c.sn ? ' ' + c.sn : '') : 'Это ' + c.n + '.'; note(c.id, ok && !bad, 'type'); answer(box, excursion(c)); done(ok && !bad, ok ? (bad ? 1 : 3) : 0); }; } });

/* ---------- знакомство: «Суфлёр» и «Перекличка» ----------
   Новенький молчит у доски. Имя и дело известны, а его фразу надо выбрать и подсказать. Потом перекличка: фразы без имён.
   Неверные подсказки и ответы завуча лежат в suflyor.js: { id: [ответ героя, [подсказка, ответ завуча], [подсказка, ответ завуча]] } */
const SF = window.DNEVNIK_SF || {}, soft = t => t.replace(/«/g, '„').replace(/»/g, '“');
const gen = (c, he, she, they) => c.pl ? they : c.fem ? she : he;
const reply = c => SF[c.id] ? SF[c.id][0] : c.r.split(/(?<=[!?.…»“]) — /).pop();
const lines = c => SF[c.id] ? SF[c.id].slice(1) : shuffle(C.filter(x => x.id !== c.id)).slice(0, 2).map(x => [reply(x), 'Это чужая фраза. Её скажет другой ученик.']);
/* герои с семейной полки: рисунок и подпись вместо диалога; двое на одном рисунке знакомятся вместе */
const own = c => PUB.has(c.id) ? null : drawOf(c.id)[0], unit = c => own(c) ? own(c).h.filter(h => !PUB.has(h)) : [c.id], called = c => own(c) ? who(own(c)) : c.n, lost = c => own(c) ? own(c).m : c.m;
const LINEUP = C.slice(); if (F) F.heroes.filter(h => unit(h)[0] === h.id).forEach((h, i) => LINEUP.splice(3 + i * 4, 0, h));
const strangers = () => LINEUP.filter(c => !known(c.id));
/* класс новеньких: сначала позванные, потом не узнанные в прошлый раз, потом по порядку, но вперемешку по кабинетам и эпохам */
function bench(n, first = []) {
  const t = today(), all = strangers(), pick = []; const add = c => { if (c && !known(c.id) && !pick.includes(c) && pick.length < n) pick.push(c); };
  first.forEach(i => add(B[unit(B[i])[0]])); all.filter(c => S.w[c.id] && S.w[c.id] !== t).forEach(add);
  const fresh = all.filter(c => !S.w[c.id] && !pick.includes(c)).slice(0, 24), eras = new Set([...K(), ...pick].map(eraOf));
  while (pick.length < n && fresh.length) { const cost = fresh.map((c, i) => i * .2 + 3 * pick.filter(x => x.grp === c.grp).length - (eras.has(eraOf(c)) ? 0 : 6)), i = cost.indexOf(Math.min(...cost)), c = fresh.splice(i, 1)[0]; eras.add(eraOf(c)); add(c); }
  all.forEach(add); return pick;
}
const qMeet = c => ({ id: c.id, kind: 'meet', rep: 1, draw(box, done) {
  const d = own(c), L = d ? shuffle(F.draw.filter(x => !x.h.some(h => d.h.includes(h)))).sort((a, b) => Math.abs(a.m.length - d.m.length) - Math.abs(b.m.length - d.m.length)).slice(0, 2).map(x => [x.m, 'Это сказали другому. Посмотрите на рисунок.']) : lines(c), right = d ? d.m : reply(c);
  const on = d ? d.h : [c.id], title = on.map(h => B[h].full).join(' и '), bio = on.map(h => about1(B[h])).join('<br>');
  box.innerHTML = `<div class="q meet">${d ? dpic(d) : pic(c.id, 'pic', c.n)}<div><h2>${title}<small>${bio}</small></h2>${d ? '' : `<p class="rem ink">${esc(c.r.slice(0, c.r.indexOf(right)))}▁▁▁▁</p>`}<p class="big"><b>${d ? 'Учитель что-то сказал, а имя в замечании стёрлось. Какое замечание отсюда?' : gen(c, 'Он молчит у доски. Что ему шепнуть?', 'Она молчит у доски. Что ей шепнуть?', 'Они молчат у доски. Что им шепнуть?')}</b></p><div class="ops"></div><p class="say" role="status"></p></div></div>`;
  choose(box, shuffle([right, ...L.map(x => x[0])]), right, o => { const w = (L.find(x => x[0] === o) || [])[1] || ''; return d ? w : `${gen(c, 'Он повторил это вслух.', 'Она повторила это вслух.', 'Они повторили это вслух.')} Завуч: «${soft(w)}»`; }, (first, ok) => {
    unit(c).forEach(h => { S.h[h] = S.h[h] || { ok: 0, bad: 0 }; }); save();
    answer(box, d ? cap(d) + unit(c).map(h => `<p class="big">${E(h)}</p>`).join('') + `<div class="row">${unit(c).map(zz).join('')}</div>` : remark(c) + excursion(c, { short: 1 })); done(first, ok ? (first ? 2 : 1) : 0); }, 1);
} });
const qRoll = (c, L) => ({ id: c.id, kind: 'roll', rep: 1, draw(box, done) {
  const d = own(c); let pool = L.filter(x => x === c || !d || !d.h.includes(x.id)); if (pool.length < 4) pool = [...pool, ...shuffle([...K(), ...C.filter(x => !known(x.id)).slice(0, 12)].filter(x => !pool.includes(x) && !(d && d.h.includes(x.id)))).slice(0, 4 - pool.length)];
  box.innerHTML = `<h2>Перекличка</h2><p>Имя в журнале стёрлось. Кому это сказали?</p><p class="rem ink">${esc(lost(c))}</p><div class="seat">${shuffle(pool).map(x => `<button class="ph" data-c="${x.id}">${PUB.has(x.id) ? `<i style="background-image:url(img/m_${x.id}.jpg?v=${V})"></i>` : `<i data-bg="${own(x).id}"></i>`}${called(x)}</button>`).join('')}</div><p class="say" role="status"></p>`; bg();
  let bad = 0; const msg = $('.say', box), all = $$('.seat .ph', box);
  all.forEach(b => b.onclick = () => { const ok = b.dataset.c === c.id;
    if (!ok) { b.classList.add('no'); b.disabled = true; if (++bad < 2) { msg.textContent = 'Нет, это сказали другому. Подсказка: ' + dot(c.c[1]); return; } }
    all.forEach(x => { x.disabled = true; if (x.dataset.c === c.id) x.classList.add('ok'); }); const first = !bad;
    unit(c).forEach(h => { note(h, first, 'roll'); if (first) { S.s[h] = 1; delete S.w[h]; } else S.w[h] = today(); }); save(); if (ok) sfx('pero');
    const many = c.pl || unit(c).length > 1, n = own(c) ? unit(c).map(h => B[h].n).join(' и ') : c.n;
    msg.textContent = first ? `Верно. ${n} ${many ? 'садятся' : 'садится'} за парту.` : `${n} ${many ? 'пока постоят' : 'пока постоит'} в коридоре. Завтра спросим ещё раз.`;
    answer(box, d ? cap(d) : remark(c)); done(first, first ? 3 : ok ? 1 : 0); }); } });
function meet(first = []) {
  const L = bench(6, first); if (!L.length) return daily();
  start('Новенькие', [...L.map(qMeet), ...shuffle(L).map(c => qRoll(c, L))], null, () => meet(), () => {
    const sat = L.filter(c => known(c.id)), out = L.filter(c => !known(c.id)), r = sat.length / L.length, all = ALL.filter(c => known(c.id)).length; sfx('zvonok'); S.md = today(); save();
    try { localStorage.setItem('museum-result', JSON.stringify({ q: 'dnevnik', rate: r >= .85 ? 'easy' : r >= .55 ? 'ok' : 'hard', missed: out.filter(c => PUB.has(c.id)).map(c => 'dn-' + c.id), at: Date.now() })); } catch (e) {}
    page('end', 'Новенькие', `<p class="score">${sat.length} из ${L.length}</p><h2>${!out.length ? 'Все новенькие сели за парты' : sat.length ? 'Сели за парты' : 'Пока все в коридоре. Так тоже бывает'}</h2>${sat.length ? `<div class="album">${sat.map(face).join('')}</div>` : ''}
     ${out.length ? `<p>Завтра спросим ещё раз: ${out.map(called).join(', ')}.</p>` : ''}<p>Всего за партами: ${all} из ${ALL.length}. ${K().length > 3 ? 'Теперь их можно встретить на уроке и в кабинетах.' : 'Когда их станет четверо, начнутся уроки.'}</p>
     <div class="row">${K().length > 3 ? '<button class="btn" id="ls">Начать урок</button>' : ''}${strangers().length ? `<button class="btn ${K().length > 3 ? 'g' : ''}" id="ag">Ещё новенькие</button>` : ''}<button class="btn g" id="hm">В учительскую</button></div>`);
    bg(); if (!out.length && musOn) speak('k_fin'); if ($('#ls')) $('#ls').onclick = daily; if ($('#ag')) $('#ag').onclick = () => meet(); $('#hm').onclick = home; });
}

/* ---------- ход занятия ---------- */
function start(title, Q, after, again, fin) {
  missed = new Set(); let i = 0, pts = 0; const marks = [], back = []; run = {};
  const step = () => {
    if (i >= Q.length) return fin ? fin() : finish(title, pts, marks, after, again);
    const q = Q[i]; page('run', title, `<div class="dots" aria-hidden="true">${Q.map((_, k) => `<i class="${k < i ? (marks[k] ? 'y' : 'n') : k === i ? 'c' : ''}"></i>`).join('')}</div><div id="bx" style="margin-top:16px"></div>`);
    const bx = $('#bx'); q.draw(bx, (ok, p) => { marks[i] = ok; pts += p; S.five += p; save();
      /* ошибка возвращается в конце занятия другим заданием */
      if (!ok && !q.rep && B[q.id] && back.length < 2 && !back.includes(q.id) && (q.d || PUB.has(q.id))) { back.push(q.id); const c = B[q.id], r = q.d ? qCap(q.d) : q.kind === 'why' ? qWho(c) : q.kind === 'who' ? qWhy(c) : qType(c); r.rep = 1; Q.push(r); }
      bx.insertAdjacentHTML('beforeend', `<div class="row"><button class="btn" id="nx">${i + 1 < Q.length ? 'Дальше' : 'Звонок'}</button></div>`); $('#nx').onclick = () => { i++; step(); }; putImgs(bx); }); putImgs(bx); };
  step();
}
function finish(title, pts, marks, after, again) {
  sfx('zvonok'); const good = marks.filter(Boolean).length, r = good / marks.length; if (after) after(r);
  let gift = null; if (S.solved >= (S.gift + 1) * 5) { gift = strangers().find(c => PUB.has(c.id) && !S.w[c.id]); S.gift = Math.floor(S.solved / 5); } save();
  page('end', title, `<p class="score">${r === 1 ? '5' : r >= .75 ? '5 −' : r >= .5 ? '4' : '3 +'}</p><h2>${r === 1 ? 'Замечаний нет' : r >= .5 ? 'Хороший урок' : 'Трудный урок. Так тоже учатся'}</h2>
   <p>С первого раза: ${good} из ${marks.length}. Красных пятёрок за урок: ${pts}.</p>${missed.size ? `<p>Вернутся в другом задании: ${[...missed].map(i => B[i].n).join(', ')}.</p>` : ''}
   ${gift ? `<h3>${gift.pl ? 'К нам новенькие' : gift.fem ? 'К нам новенькая' : 'К нам новенький'}</h3><div class="q">${pic(gift.id, 'pic', gift.n)}<div><p class="big"><b>${gift.full}</b>, ${gift.who}. ${gen(gift, 'Он уже стоит у доски и молчит. Подскажешь ему?', 'Она уже стоит у доски и молчит. Подскажешь ей?', 'Они уже стоят у доски и молчат. Подскажешь им?')}</p><button class="btn g" id="gf">Подсказать</button></div></div>` : ''}
   <div class="row"><button class="btn" id="ag">Ещё урок</button><button class="btn g" id="hm">В учительскую</button></div>`);
  if (r === 1 && musOn) speak('k_fin'); $('#ag').onclick = again; $('#hm').onclick = home; if (gift) $('#gf').onclick = () => meet([gift.id]);
}
/* порядок: сначала то, что пора повторить, потом те, кого спрашивали реже всех */
const due = () => Object.keys(S.due).filter(i => PUB.has(i) && known(i) && S.due[i].at <= Date.now());
function line(n) { const d = shuffle(due()).slice(0, 2).map(i => B[i]), times = c => { const r = S.h[c.id]; return r ? r.ok + r.bad : 0; }; return [...d, ...shuffle(K().filter(c => !d.includes(c))).sort((a, b) => times(a) - times(b))].slice(0, n); }
function daily() {
  if (K().length < 4) return meet();
  const L = line(8), six = L.slice(0, 6), Q = six.map(c => { const k = S.due[c.id] && S.due[c.id].k; return k === 'who' ? qWhy(c) : qWho(c); });
  if (!Q.some(q => q.kind === 'who')) Q[0] = qWho(six[0]);
  const T = TALES().filter(x => PUB.has(x[0])), t = one(T.filter(x => !six.some(c => c.id === x[0]))) || one(T), y = L[6] || one(K()), z = one(K().filter(c => !L.includes(c))) || six[0];
  Q.splice(3, 0, qWhy(y)); Q.splice(6, 0, qLab(t)); Q.push(qType(z));
  /* дома половина «кто это?» — рисунки Чижикова, вперемешку с нашими; порядок каждый раз новый, письменный вопрос всегда последний */
  if (F) {
    const f = faces(3, [...L.map(c => c.id), t[0], z.id]).map(qFace), w = shuffle(Q.filter(q => q.kind === 'who')).slice(0, 3), last = Q.pop();
    f.forEach((q, i) => { if (w[i]) Q[Q.indexOf(w[i])] = q; else Q.push(q); });
    const g = shuffle(Q), i = g.findIndex(q => q.kind === 'who' || q.kind === 'face'); [g[0], g[i]] = [g[i], g[0]];
    Q.splice(0, Q.length, ...g, last);
  }
  start('Урок', Q, r => { S.day = today(); try { localStorage.setItem('museum-result', JSON.stringify({ q: 'dnevnik', rate: r >= .85 ? 'easy' : r >= .55 ? 'ok' : 'hard', missed: [...missed].filter(i => PUB.has(i)).map(i => 'dn-' + i), at: Date.now() })); } catch (e) {} }, daily);
}
const best = (k, r) => { S.best[k] = Math.max(S.best[k] || 0, Math.round(r * 100)); };
const four = () => K().length > 3, eras4 = () => ERA.every((_, i) => K().some(c => eraOf(c) === i)) && PAIRS().length > 2;
const HALLS = [
  { k: 'who', t: 'Кто этот ученик?', s: 'Узнай по рисунку и реплике учителя. Без улик пятёрок больше', on: four, no: 'Откроется, когда за партами будет четверо', q: () => line(6).map(qWho) },
  { k: 'why', t: 'Почему это смешно?', s: 'Найди, на чём держится шутка', on: four, no: 'Откроется, когда за партами будет четверо', q: () => line(6).map(qWhy) },
  { k: 'lab', t: 'Правда, легенда или шутка?', s: 'Красиво — ещё не значит было', on: four, no: 'Откроется, когда за партами будет четверо', q: () => { const T = shuffle(TALES()), g = l => T.filter(x => x[2] === l); return shuffle([...g('правда').slice(0, 3), ...g('легенда').slice(0, 3), ...g('шутка').slice(0, 2)]).map(qLab); } },
  { k: 'era', t: 'Рассади класс', s: 'Сначала по векам, потом по партам: кто с кем мог дружить', on: eras4, no: 'Откроется, когда за партами будут ученики из всех четырёх эпох', q: () => [qEra(), ...shuffle(PAIRS()).slice(0, 5).map(qPair)] },
  { k: 'sheet', t: 'Лист 610. Знаменитости', s: 'Чёрно-белый бланк: без голоса, без подсказок, ответы от руки', on: () => K().length > 15, no: 'Откроется, когда за партами будет шестнадцать учеников' }
];
HALLS.forEach(h => { h.go = h.k === 'sheet' ? sheet : () => start(h.t, h.q(), r => best(h.k, r), h.go); });

/* ---------- лист 610 ---------- */
function sheet() {
  const L = shuffle(K()), P = L.slice(0, 4), U = L.slice(4, 8), T = shuffle(TALES().filter(t => PUB.has(t[0]))).slice(0, 4), O = [...L.slice(8), ...L.slice(0, 8)].reduce((a, c) => a.length < 4 && a.every(x => Math.abs(x.e1 - c.e1) > 25) ? [...a, c] : a, []), J = L.slice(12, 14), jo = J.map(c => shuffle([c.key, ...c.w])), so = O.slice().sort((a, b) => a.e1 - b.e1);
  const inp = (i, l) => `<input id="${i}" aria-label="${l}" autocomplete="off" autocapitalize="words" spellcheck="false">`, sel = (i, l, A) => `<select id="${i}" aria-label="${l}"><option value=""></option>${A.map(x => `<option>${esc(x)}</option>`).join('')}</select>`;
  page('sheet', 'Лист 610', `<div class="blank"><div class="hd"><span>Знаменитости</span><span>Всего 32 балла</span></div>
   <div class="tk"><p>1. Кого художник нарисовал школьником? Напиши фамилию. 8 баллов</p><div class="gr">${P.map((c, i) => `<div><img src="img/${c.id}.jpg?v=${V}" alt="Рисунок ${i + 1}">${inp('a' + i, 'Рисунок ' + (i + 1))}</div>`).join('')}</div></div>
   <div class="tk"><p>2. О ком это? Напиши фамилию. 8 баллов</p>${U.map((c, i) => `<div class="l1"><span>${dot(c.c[1])} ${dot(c.c[0])}</span>${inp('b' + i, 'Имя ' + (i + 1))}</div>`).join('')}</div>
   <div class="tk"><p>3. Правда, легенда или шутка? 4 балла</p>${T.map((t, i) => `<div class="l1"><span>${B[t[0]].n}. ${t[1]}.</span>${sel('c' + i, 'Ответ ' + (i + 1), ['правда', 'легенда', 'шутка'])}</div>`).join('')}</div>
   <div class="tk"><p>4. Расставь от самого древнего к самому новому: 1, 2, 3, 4. 4 балла</p>${O.map((c, i) => `<div class="l1"><span>${c.full}</span>${sel('d' + i, c.n, ['1', '2', '3', '4'])}</div>`).join('')}</div>
   <div class="tk"><p>5. Объясни шутку. 8 баллов</p>${J.map((c, i) => `<div style="margin:14px 0"><span>${c.r}</span>${sel('e' + i, 'Объяснение ' + (i + 1), jo[i])}</div>`).join('')}</div>
   <div class="row" style="margin-top:26px"><button class="btn" id="ck">Сдать лист</button></div></div><div id="f"></div>`);
  missed = new Set(); $('#ck').onclick = () => { const E = $$('.blank input,.blank select').filter(x => !x.value).length; if (E && !$('#ck').dataset.w) { $('#ck').dataset.w = 1; $('#ck').textContent = 'Всё равно сдать'; return toast('Пустых мест: ' + E + '. За попытку баллы не снимают.'); }
    let got = 0; const ck = (i, ok, right, p, id) => { const e = $('#' + i); e.disabled = true; if (ok) { got += p; e.classList.add('ok'); } e.insertAdjacentHTML('afterend', `<span class="rt${ok ? ' y' : ''}">${ok ? '✓' : esc(right)}</span>`); if (id) note(id, ok, 'type'); };
    P.forEach((c, i) => ck('a' + i, same($('#a' + i).value, c), c.n, 2, c.id)); U.forEach((c, i) => ck('b' + i, same($('#b' + i).value, c), c.n, 2, c.id)); T.forEach((t, i) => ck('c' + i, $('#c' + i).value === t[2], t[2] + ': ' + t[3], 1));
    O.forEach((c, i) => ck('d' + i, +$('#d' + i).value === so.indexOf(c) + 1, (so.indexOf(c) + 1) + ' (' + c.yrs + ')', 1)); J.forEach((c, i) => ck('e' + i, $('#e' + i).value === c.key, c.key, 4, c.id));
    best('sheet', got / 32); S.five += Math.round(got / 8); save(); $('#ck').remove(); $('#f').innerHTML = `<p class="score">${got} из 32</p><p>${got >= 26 ? 'Отличный лист.' : got >= 16 ? 'Крепкий лист. Прочти красные подписи.' : 'Лист трудный, так и задумано. Прочти красные подписи и загляни в личные дела.'}</p><div class="row"><button class="btn" id="ag">Новый лист</button><button class="btn g" id="hm">В учительскую</button></div>`; $('#ag').onclick = sheet; $('#hm').onclick = home; $('#f').scrollIntoView({ block: 'center' }); };
}

/* ---------- личные дела ---------- */
function passport(id) { const c = B[id], dr = drawOf(id); if (!S.h[id]) { S.h[id] = { ok: 0, bad: 0, g: 1 }; save(); }
  page('pass', c.n, `<div class="q">${pic(id, 'pic', c.n)}<div>${c.r ? remark(c) : ''}<p>${lab(c.t[1])} ${c.t[0]}: ${c.t[2]}.</p>${dr.length ? `<div class="row">${dr.map(d => `<button class="btn g" data-d="${d.id}">Рисунок Виктора Чижикова</button>`).join('')}</div>` : ''}</div></div><div class="ans">${excursion(c)}</div><div class="row"><button class="btn g" id="hm">В учительскую</button></div>`);
  $$('[data-d]').forEach(b => b.onclick = () => drawing(b.dataset.d)); $('#hm').onclick = home; }
const face = c => known(c.id) || met(c.id) ? `<button class="ph${known(c.id) ? '' : ' wait'}" data-p="${c.id}"><i ${PUB.has(c.id) ? `style="background-image:url(img/m_${c.id}.jpg?v=${V})"` : `data-bg="${drawOf(c.id)[0].id}"`}></i>${c.n}${known(c.id) ? ' <b>5</b>' : '<br><small>в коридоре</small>'}</button>` : `<button class="ph no" data-n="${c.id}" aria-label="Позвать новенького к доске"><i>?</i>ещё в коридоре</button>`;
const bg = () => $$('[data-bg]').forEach(async e => { e.style.backgroundImage = `url(${await media('i_' + e.dataset.bg)})`; });

/* ---------- Зал Чижикова: только по семейной ссылке ---------- */
const E = id => F.e[id] || B[id].x, zz = id => F.media['z_' + id] ? say('z_' + id, 'Послушать про: ' + B[id].n) : '';
const about = d => d.h.map(id => `<p class="big"><b>${B[id].n}.</b> ${E(id)}</p>`).join('') + `<div class="row">${d.h.map(zz).join('')}</div>` + d.h.map(id => fact(B[id])).join('');
const cap = d => `<p class="rem ink">${esc(d.cap)}</p>`;
const dpic = (d, c = 'pic') => `<img class="${c}" data-i="${d.id}" alt="Рисунок Виктора Чижикова">`;
const who = d => d.h.map(h => B[h].n).join(' и ');
/* угадать, кого нарисовал художник: рисунок и подпись без имени видны сразу, улики по кнопке; если герой уже угадан, имя пишут сами */
const DUO = () => F.draw.filter(d => d.h.length > 1 || d.id === 'grimm');
const qFace = d => ({ id: d.h[0], d, kind: 'face', draw(box, done) { const c = B[d.h[0]], duo = DUO().includes(d), wr = (S.f || {})[d.id] && !duo, H = c.c; let hn = 0, bad = 0;
  box.innerHTML = `<div class="q">${dpic(d)}<div><h2>${duo ? 'Кто эти ученики? Их двое' : 'Кто этот ученик?'}</h2><p class="rem ink">${esc(d.m)}</p><ul class="cl"></ul><button class="btn g" id="ul">Взять улику</button>${wr ? '<form class="row"><input class="tx" style="min-height:50px;border:2px solid;border-radius:6px;padding:6px 12px;flex:1 1 200px;min-width:0" aria-label="Имя героя" placeholder="Напиши, кто это" autocomplete="off" autocapitalize="words" spellcheck="false"><button class="btn">Ответить</button></form>' : '<div class="ops two"></div>'}<p class="say" role="status"></p></div></div>`;
  const ul = $('#ul', box), more = () => { if (hn >= H.length) return; $('.cl', box).insertAdjacentHTML('beforeend', `<li>${H[hn++]}</li>`); if (hn >= H.length) ul.disabled = true; }; ul.onclick = more;
  const hint = () => { more(); return duo ? 'Не они. Вот улика.' : 'Не он. Вот улика.'; };
  const end = (first, ok) => { const pts = ok ? Math.max(1, 3 - hn) : 0; ul.remove(); d.h.forEach(h => note(h, first, 'face')); if (ok) (S.f = S.f || {})[d.id] = 1; S.solved++; save();
    answer(box, `${pts ? `<p class="five b">${'5 '.repeat(pts)}</p>` : ''}<h2>${who(d)}</h2>${cap(d)}${about(d)}${src(c)}`); done(first, pts); };
  if (!wr) return choose(box, shuffle([who(d), ...(duo ? shuffle(DUO().filter(x => x !== d)).slice(0, 3).map(who) : near(c, (a => a.length > 4 ? a : ALL)(ALL.filter(x => known(x.id))).filter(x => x.id !== 'grimm'), 3).map(x => x.n))]), who(d), hint, end);
  $('form', box).onsubmit = e => { e.preventDefault(); const t = $('.tx', box), v = t.value, m = $('.say', box); if (norm(v).length < 2) return m.textContent = 'Напиши хотя бы, что помнишь.'; const ok = same(v, c); if (!ok && ++bad < 2) return m.textContent = hint(); t.disabled = true; $('form .btn', box).remove(); m.textContent = ok ? 'Верно.' : 'Запомним этого ученика.'; end(ok && !bad, ok); }; } });
/* сначала ошибки, которым пора вернуться, потом неугаданные, потом старые */
const faces = (n, skip = []) => { const f = S.f || {}, k = d => d.h.some(h => S.due[h] && S.due[h].at <= Date.now()) ? 0 : f[d.id] ? 2 : 1; return shuffle(FK().filter(d => !d.h.some(h => skip.includes(h)))).sort((a, b) => k(a) - k(b)).slice(0, n); };
const guess = () => FK().length < 4 ? meet(shuffle(F.draw.flatMap(d => d.h).filter(h => !known(h))).slice(0, 6)) : start('Кто на рисунке?', faces(8).map(qFace), r => best('face', r), guess);
const guessed = () => Object.keys(S.f || {}).length;
const open1 = id => (S.f || {})[id] ? drawing(id) : !F.draw.find(x => x.id === id).h.every(known) ? meet(F.draw.find(x => x.id === id).h) : start('Кто на рисунке?', [qFace(F.draw.find(x => x.id === id))], null, guess);
const qCap = d => ({ id: d.h[0], kind: 'cap', draw(box, done) { const o = shuffle(F.draw.filter(x => x.id !== d.id && !x.h.some(h => d.h.includes(h)))).sort((a, b) => Math.abs(a.m.length - d.m.length) - Math.abs(b.m.length - d.m.length)).slice(0, 3);
  box.innerHTML = `<div class="q">${dpic(d)}<div><h2>Подпись потерялась</h2><p>Какая из них от этого рисунка? Имена закрыты.</p><div class="ops"></div><p class="say" role="status"></p></div></div>`;
  choose(box, shuffle([d.m, ...o.map(x => x.m)]), d.m, () => 'Не та. Посмотри, что у героя в руках и что вокруг.', (first, ok) => { d.h.forEach(h => note(h, first, 'cap')); answer(box, cap(d) + about(d)); done(first, ok ? (first ? 3 : 1) : 0); }); } });
function tapper(box, d, boxes, end) { const w = $('.eye', box); let bad = 0, fin = 0; const close = ok => { if (fin++) return; const b = boxes; w.insertAdjacentHTML('beforeend', `<u style="left:${b[0] * 100}%;top:${b[1] * 100}%;width:${(b[2] - b[0]) * 100}%;height:${(b[3] - b[1]) * 100}%"></u>`); $('#sh', box).remove(); end(ok, ok && !bad); };
  w.onclick = e => { if (fin) return; const r = w.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, p = .03; if (x > boxes[0] - p && x < boxes[2] + p && y > boxes[1] - p && y < boxes[3] + p) close(true); else if (++bad < 2) $('.say', box).textContent = 'Не здесь. Посмотри ещё раз на весь рисунок.'; else close(false); };
  $('#sh', box).onclick = () => close(false); }
const qEye = d => ({ id: d.h[0], kind: 'eye', draw(box, done) { box.innerHTML = `<h2>Глаз художника</h2><p><b>${d.q}</b> Нажми на это место.</p><div class="eye">${dpic(d, '')}</div><p class="say" role="status"></p><div class="row"><button class="btn g" id="sh">Показать</button></div>`;
  tapper(box, d, d.box, (ok, first) => { $('.say', box).textContent = ok ? 'Верно, глаз хороший.' : 'Вот это место.'; d.h.forEach(h => note(h, first, 'eye')); answer(box, cap(d) + about(d)); done(first, ok ? (first ? 3 : 1) : 0); }); } });
const NO = ['pushkin', 'shekspir', 'boyl-mariott', 'krylov'];
const qAn = d => ({ id: d.h[0], kind: 'an', draw(box, done) { box.innerHTML = `<h2>Художник пошутил дважды?</h2><p>Есть ли на рисунке вещь, которой в то время быть не могло?</p><div class="eye">${dpic(d, '')}</div><div class="ops two"><button class="op" data-v="1">Да, есть</button><button class="op" data-v="0">Нет</button></div><p class="say" role="status"></p><div class="row"><button class="btn g" id="sh" hidden>Показать</button></div>`;
  const fin = (ok, first) => { d.h.forEach(h => note(h, first, 'an')); answer(box, cap(d) + (d.an ? `<p class="big">${d.at}. Художник это знал и сделал нарочно: это его игра, а не ошибка.</p>` : '<p class="big">Здесь ничего явно чужого нет: вторую шутку художник приберёг для других рисунков.</p>') + about(d)); done(first, ok ? (first ? 3 : 1) : 0); };
  $$('.op', box).forEach(b => b.onclick = () => { const ok = +b.dataset.v === d.an; $$('.op', box).forEach(x => { x.disabled = true; if (+x.dataset.v === d.an) x.classList.add('ok'); }); if (!d.an) { $('#sh', box).remove(); $('.say', box).textContent = ok ? 'Верно.' : 'Проверили: ничего лишнего.'; return fin(ok, ok); }
    $('.say', box).textContent = (ok ? 'Верно. ' : 'Всё-таки есть. ') + 'А где? Нажми на это место.'; $('#sh', box).hidden = false; tapper(box, d, d.ab, (hit, first) => { $('.say', box).textContent = hit ? 'Нашёл.' : 'Вот оно.'; fin(ok && hit, ok && first); }); }); } });
const FH = [
  ['Подпись потерялась', 'Верни рисунку его подпись', () => shuffle(FK()).slice(0, 6).map(qCap)],
  ['Глаз художника', 'Найди деталь, на которой держится шутка', () => shuffle(FK()).slice(0, 6).map(qEye)],
  ['Художник пошутил дважды', 'Поймай вещь из чужого времени', () => shuffle([...shuffle(FK().filter(d => d.an)).slice(0, 4), ...shuffle(FK().filter(d => NO.includes(d.id))).slice(0, 2)]).map(qAn)]];
function zal() { page('zal', 'Зал Чижикова', `<h2 style="margin-top:18px">Зал Чижикова</h2><p class="big">Рисунки Виктора Чижикова из серии «Великие за партами». С них начался весь «Дневник великих». Этот зал видит только семья.</p>
  <div class="row"><button class="btn" id="gs">${FK().length < 4 ? 'Познакомиться с героями рисунков' : 'Угадать, кто на рисунке'}</button></div><p>Угадано: ${guessed()} из ${F.draw.length}.</p>
  <div class="halls">${FH.map((h, i) => { const on = FK().length > 5 && h[2]().length > 1; return `<button class="hall" data-f="${i}" ${on ? '' : 'disabled'}><b>${h[0]}</b><span>${on ? h[1] : 'Откроется, когда познакомишься с героями хотя бы шести рисунков'}</span></button>`; }).join('')}<button class="hall" id="tt2"><b>Два Толстых</b><span>Один герой, две шутки. В чём разница?</span></button></div>
  <h3>Все рисунки</h3><p>Под знаком вопроса прячется имя. Нажми на рисунок: незнакомый герой выйдет к доске знакомиться, а знакомого надо угадать. Угаданный можно открыть и обсудить с папой.</p><div class="album">${F.draw.map(d => `<button class="ph" data-d="${d.id}"><i data-bg="${d.id}"></i>${(S.f || {})[d.id] ? who(d) : '?'}</button>`).join('')}</div>`); bg(); $('#gs').onclick = guess;
  const go = i => start(FH[i][0], FH[i][2](), r => best('f' + i, r), () => go(i)); $$('[data-f]').forEach(b => b.onclick = () => go(+b.dataset.f)); $$('[data-d]').forEach(b => b.onclick = () => open1(b.dataset.d)); $('#tt2').onclick = two; }
function drawing(id) { const d = F.draw.find(x => x.id === id), n = F.draw[(F.draw.indexOf(d) + 1) % F.draw.length]; d.h.forEach(h => { if (!S.h[h]) S.h[h] = { ok: 0, bad: 0, g: 1 }; }); save();
  page('draw', d.h.map(h => B[h].n).join(' и '), `<div class="q">${dpic(d)}<div>${cap(d)}<div class="ask"><b>Спроси рисунок</b>${d.h.map(h => B[h].q).join('<br>')}</div></div></div><div class="ans">${about(d)}${src(B[d.h[0]])}</div><div class="row"><button class="btn" id="nx">Следующий рисунок</button><button class="btn g" id="zl">В зал</button></div>`); $('#nx').onclick = () => open1(n.id); $('#zl').onclick = zal; }
function two() { const [a, b] = drawOf('tolstoy'); page('two', 'Два Толстых', `<h2 style="margin-top:18px">Два Толстых</h2><div class="pr" style="margin-top:14px"><div>${dpic(a, '')}${cap(a)}</div><div>${dpic(b, '')}${cap(b)}</div></div><p class="big"><b>Один и тот же писатель, а шутки разные. Что надо знать, чтобы засмеяться над каждой?</b></p><details><summary>Ответ</summary><p class="big">Для первой надо знать название книги: «Война и мир». Для второй надо знать самого человека: поздний Толстой жил по-крестьянски и ходил босиком. Первая шутка о книге, вторая о жизни.</p><div class="row">${zz('tolstoy')}</div></details><div class="row"><button class="btn g" id="zl">В зал</button></div>`); $('#zl').onclick = zal; }

/* ---------- учительская ---------- */
function home() {
  const n = ALL.filter(c => known(c.id)).length, tot = D.total[F ? 1 : 0], dn = S.day === today(), dy = new Date(), P = K(), day = P[(Math.floor((dy - dy.getTimezoneOffset() * 6e4) / DAY)) % (P.length || 1)], st = strangers().length, go = P.length > 3, nw = st && (!go || S.md !== today());
  const bM = st ? `<button class="btn ${nw ? '' : 'g'}" id="mt1">${S.md === today() ? 'Ещё новенькие' : 'Познакомиться с новенькими'}</button>` : '', bG = go ? `<button class="btn ${nw ? 'g' : ''}" id="go">${dn ? 'Ещё урок' : 'Начать урок'}</button>` : '';
  page('home', 'Дневник великих', `<img class="cover" src="img/oblozhka.jpg?v=${V}" alt="Школьный коридор: мимо завуча бегут ученики из разных эпох">
  <div class="hero"><div><h1>Дневник великих</h1><p class="big">${!go ? 'Все они тоже учились. И всем доставалось от учителей. Сначала познакомься: новенький молчит у доски, а ты подскажи ему ответ с первой парты.' : nw ? 'Сегодня у доски новенькие. Подскажи им, а потом начнём урок.' : dn ? 'Сегодняшний урок уже был. Можно остаться на второй.' : 'Угадай, кто на рисунке и что тут смешного.'}</p></div><div class="row">${nw ? bM + bG : bG + bM}${say('k_privet', 'Знакомство с завучем')}</div></div>
  ${day ? `<h3>Реплика дня</h3>${remark(day, 1)}<details><summary>К кому обращаются?</summary><p><b>${day.full}.</b> ${day.key}.</p><button class="btn g" data-p="${day.id}">Открыть личное дело</button></details>` : ''}
  <h3>Кабинеты</h3><div class="halls">${F ? `<button class="hall" id="zl"><b>Зал Чижикова</b><span>Угадай, кто на рисунке. Угадано ${guessed()} из 31. Только для семьи</span></button>` : ''}${HALLS.map((h, i) => `<button class="hall" data-h="${i}" ${h.on() ? '' : 'disabled'}><b>${h.t}</b><span>${h.on() ? h.s : h.no}${S.best[h.k] ? `. Лучший результат: ${S.best[h.k]} %` : ''}</span></button>`).join('')}</div>
  <h3>Личные дела</h3><p>За партами: ${n} из ${ALL.length}.${st ? ' Остальные ждут в коридоре. Нажми на знак вопроса, и новенький выйдет к доске.' : ''}</p><p>Всего в списке школы ${tot} великих, это все, кого вспоминали листы гимназии${F ? ', и герои рисунков Виктора Чижикова' : ''}. Сейчас в школе учатся ${ALL.length}, остальные придут позже.</p>
  ${S.jokes >= 10 ? '<p class="five">Завуч улыбнулась</p>' : `<p>Завуч улыбнётся после десяти объяснённых шуток. Пока их ${S.jokes}.</p>`}
  ${D.G.map(([g, t]) => { const L = ALL.filter(c => c.grp === g); return `<p class="ge">${t} <span>${L.length ? L.filter(c => known(c.id)).length + ' из ' + L.length : 'фотографируются в следующем выпуске'}</span></p>${L.length ? `<div class="album">${L.map(face).join('')}</div>` : ''}`; }).join('')}
  <h3>О квизе</h3><details><summary>Кто это придумал и нарисовал</summary>${F ? '<p>31 рисунок и подписи к ним — Виктор Чижиков, «Великие за партами». Остальные рисунки созданы специально для квиза в близкой графической манере, это не работы художника.</p>' : '<p>Придумано под впечатлением от серии Виктора Чижикова <a href="https://old-crocodile.livejournal.com/12787.html" target="_blank" rel="noopener">«Великие за партами»</a>. Рисунки созданы специально для квиза, это не работы художника.</p>'}
  <p>Рисунки и голос завуча Клио Зевсовны сделаны в ElevenLabs, музыка в Suno. Все школьные реплики выдуманы. Что в них правда, а что нет, подписано после каждого ответа, там же источники.</p></details>
  <details><summary>Для взрослого</summary><p>Сначала знакомство, минут восемь: шесть новеньких, каждому надо выбрать его фразу из трёх, потом перекличка. Узнанный с первого раза садится за парту, остальные вернутся на другой день. Уроки и кабинеты берут только тех, кто уже за партой.</p><p>Один урок в день, минут шесть. Ошибки возвращаются в конце урока, а потом через 1, 3, 7 и 14 дней и каждый раз в другом задании. «Вопрос на перемену» лучше обсудить вслух.</p><p>На что это похоже на листах гимназии: узнать человека по приметам, объяснить смысл выражения или шутки, отличить факт от вымысла, найти на рисунке лишнее для той эпохи, расставить по времени. Задания свои, баллы на «Листе 610» учебные.</p></details>`);
  bg(); if ($('#go')) $('#go').onclick = daily; if ($('#mt1')) $('#mt1').onclick = () => meet(); $$('[data-n]').forEach(b => b.onclick = () => meet([b.dataset.n])); if ($('#zl')) $('#zl').onclick = zal; $$('[data-h]').forEach(b => b.onclick = () => HALLS[b.dataset.h].go());
}
save(); quiet(); home();
})();
