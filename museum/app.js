'use strict';
/* ===== Музей Саши: интервальное повторение экспонатов + учёт квизов ===== */
const C = window.CATALOG;
const EXM = Object.fromEntries(C.ex.map(e => [e.id, e]));
const QZM = Object.fromEntries(C.quizzes.map(q => [q.id, q]));
const HALLM = Object.fromEntries(C.halls.map(h => [h.id, h]));

/* ---------- даты ---------- */
const dn = d => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const dOf = s => { const [y, m, d] = s.split('-').map(Number); return dn(new Date(y, m - 1, d)); };
const TODAY = () => dn(new Date());
const ds = n => { const d = new Date(n * 864e5); return d.toISOString().slice(0, 10); };
const EXAM = dOf('2028-05-24');
const REV_START = dOf('2028-01-10'), REV_END = dOf('2028-03-20');
const SUMMER = [dOf('2027-06-01'), dOf('2027-08-31')];
const DAILY_CAP = 10;

/* ---------- ступени ---------- */
const BOX = [null,
  { n: 'Запасник', c: '#c9b48a', i: 1 },
  { n: 'Реставрация', c: '#c98a5a', i: 7 },
  { n: 'Выставка', c: '#8fae7a', i: 21 },
  { n: 'Постоянная экспозиция', c: '#5f8f9e', i: 60 },
  { n: 'Золотой зал', c: '#d9a93a', i: 120 }];
function hash(s) { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; }
function plan(id, days, today) {
  let d = today + days;
  if (d > REV_START && days >= 21) d = Math.min(d, REV_START + (hash(id) % (REV_END - REV_START)));
  if (d > EXAM - 10) d = EXAM - 10 - (hash(id) % 20);
  return Math.max(d, today + 1);
}

/* ---------- состояние ---------- */
const EMPTY = () => ({ v: 1, ex: {}, qz: {}, books: {}, flags: {}, pending: null, settings: { freeze: true }, created: TODAY() });
let S = EMPTY(), LOG = { days: {} };
let mode = 'local';
const SB_URL = 'https://akunilczueybkyoaiksa.supabase.co';
const SB_KEY = 'sb_publishable_FTw98SWhHvXRiRuIHdfJPg_zZ8DOPsU';
const LS = 'museum-sasha-v1';
/* семейный код: приходит в ссылке #k=… и запоминается на устройстве */
let FAMILY = null;
(function () { try { const m = location.hash.match(/k=([A-Za-z0-9_-]{16,})/); if (m) localStorage.setItem('museum-family', m[1]); FAMILY = (m && m[1]) || localStorage.getItem('museum-family');
  // код остаётся в адресе: так иконка «На экран Домой» сохраняется уже с ним (на iPhone у неё своя память, отдельная от Safari)
  if (FAMILY && !m) history.replaceState(null, '', location.pathname + '#k=' + FAMILY); } catch (e) {} })();
function connectFamily(text) {
  const m = String(text || '').match(/([A-Za-z0-9_-]{20,})/); if (!m) { toast('Не похоже на семейную ссылку'); return; }
  FAMILY = m[1]; try { localStorage.setItem('museum-family', FAMILY); localStorage.removeItem('museum-img'); localStorage.removeItem('museum-fen'); FENP = {}; VAZP = {}; caches.delete('museum-private').catch(() => {}); } catch (e) {}
  history.replaceState(null, '', location.pathname + '#k=' + FAMILY); setSync('подключаю…');
  loadPack().then(() => { loadPolka(); loadDnev(); return sync(); }).then(() => { toast('Семья подключена!'); render(); });
}
let dirty = false;
/* режим проверки для взрослого: снимок всей памяти Музея и квизов на этом устройстве, в семейную базу ничего не уходит; в конце снимок возвращается */
const TK = 'museum-test', KEEP = ['museum-family', 'museum-img', 'museum-fen', 'museum-kopiya', 'museum-sbros', TK];
let TEST = false; try { TEST = !!localStorage.getItem(TK); } catch (e) {}
async function testStart() {
  await sync(); clearTimeout(saveTimer);
  try { const snap = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!KEEP.includes(k)) snap[k] = localStorage.getItem(k); }
    localStorage.setItem(TK, JSON.stringify(snap)); TEST = true; } catch (e) { toast('Не получилось: на устройстве мало места'); return; }
  testBar(); setSync('режим проверки: прогресс не записывается'); go('home');
}
function testEnd() {
  let snap; try { snap = JSON.parse(localStorage.getItem(TK)); } catch (e) {} if (!snap) { TEST = false; return location.reload(); }
  clearTimeout(saveTimer); for (const k of Object.keys(localStorage)) if (!KEEP.includes(k)) localStorage.removeItem(k);
  for (const k in snap) localStorage.setItem(k, snap[k]); localStorage.removeItem(TK); localStorage.setItem('museum-sbros', Date.now()); location.reload();
}
function testBar() {
  let b = document.getElementById('tbar'); if (!TEST || b) return;
  b = document.createElement('div'); b.id = 'tbar'; b.innerHTML = '<span><b>Режим проверки.</b> Прогресс Саши не меняется.</span><button class="btn small">Закончить и сбросить</button>';
  b.querySelector('button').onclick = testEnd; document.body.prepend(b);
}
/* сброс с копией: последнюю операцию можно вернуть на этом же устройстве */
const QLS = { chemodan: 'chemodan', chtenie: 'chtenie', deshifr: 'deshifr', det: 'lit-detektiv', dnevnik: 'dnevnik', ekspress: 'ekspress', kamen: 'kamen', kapel: 'kapel', klassiki: 'klassiki-deti-v1', logika: 'logic-hod', more: 'more', nevsky: 'spb-nevsky', nit: 'nit', opera: 'opera', pamyatniki: 'spb-bronze', puti: 'geo-puti', reka: 'reka', skulptura: 'hellas-night', stihi: 'stihi', stil: 'spb-stil', stroika: 'spb-stroika', voda: 'spb-voda', zony: 'geo-zony' };
const QLS_ALL = [...Object.values(QLS), 'raek-slov', 'palekh-poslovicy', 'nabornaya-kassa', 'kunstkamera'];
/* одна память на несколько выпусков: стирается, только если другие выпуски не пройдены */
const QGR = [['raek-slov', /^fr\d/], ['palekh-poslovicy', /^fed\d/], ['nabornaya-kassa', /^sl\d/], ['kunstkamera', /^kunst-/]];
function qKey(qid) {
  if (QLS[qid]) return QLS[qid]; const g = QGR.find(x => x[1].test(qid));
  return g && !C.quizzes.some(q => q.id !== qid && g[1].test(q.id) && S.qz[q.id]) ? g[0] : null;
}
/* квиз начат, но до конца не пройден: в журнале его нет, а внутри уже есть отметки */
function begun(qid) { try { const k = qKey(qid); return !!k && localStorage.getItem(k) !== null; } catch (e) { return false; } }
function forget(qid) {
  const keys = qid ? [qKey(qid)].filter(Boolean) : QLS_ALL, now = Date.now(), ls = {};
  keys.forEach(k => { const v = localStorage.getItem(k); if (v !== null) ls[k] = v; });
  try { localStorage.setItem('museum-kopiya', JSON.stringify({ S, LOG, ls, t: qid ? QZM[qid].title : 'весь прогресс' })); } catch (e) { toast('Не получилось сохранить копию, поэтому ничего не сброшено'); return; }
  const g = S.gone = Object.assign({}, S.gone);
  if (qid) { const keep = new Set(C.quizzes.filter(q => q.id !== qid && S.qz[q.id]).flatMap(q => q.ex));
    delete S.qz[qid]; g['q:' + qid] = now; QZM[qid].ex.filter(i => !keep.has(i)).forEach(i => { delete S.ex[i]; g[i] = now; }); }
  else { const b = S.books, st = S.settings; S = Object.assign(EMPTY(), { books: b, settings: st, gone: { '*': now } }); LOG = { days: {} }; }
  S.pending = null; keys.forEach(k => localStorage.removeItem(k)); localStorage.removeItem('museum-result'); localStorage.setItem('museum-sbros', now); save(); render(); toast('Сброшено: ' + (qid ? QZM[qid].title : 'весь прогресс'));
}
function unforget() {
  let k; try { k = JSON.parse(localStorage.getItem('museum-kopiya')); } catch (e) {} if (!k) return;
  const now = Date.now(), g = S.gone; Object.values(k.S.ex).forEach(r => r.at = now); Object.values(k.S.qz).forEach(r => r.at = now); Object.values(k.LOG.days).forEach(d => d.at = now);
  S = Object.assign(k.S, { gone: g }); LOG = k.LOG; for (const i in k.ls) localStorage.setItem(i, k.ls[i]); localStorage.removeItem('museum-kopiya'); localStorage.setItem('museum-sbros', now); save(); render(); toast('Прогресс возвращён');
}
function askReset(qid) {
  const ov = document.createElement('div'); ov.className = 'ov';
  ov.innerHTML = `<div class="panel" role="dialog" aria-modal="true"><h2>${qid ? 'Сбросить квиз?' : 'Сбросить весь прогресс?'}</h2><p>${qid ? `<b>${esc(QZM[qid].title)}</b> станет непройденным на всех устройствах. Его экспонаты уйдут из экскурсий, если их не открыл другой пройденный квиз. Сбросится всё, что здесь прошёл и Саша.` : 'Все квизы станут непройденными, экспонаты незнакомыми, журнал пустым. На всех устройствах, и у Саши тоже. Отметки о книгах останутся.'}</p><p class="muted">Последний сброс можно вернуть в «Куратору» на этом же устройстве.${qid && !qKey(qid) ? ' Очки внутри самого квиза останутся.' : ' Очки внутри квизов на других устройствах останутся.'}</p><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" id="ry">Сбросить</button><button class="btn ghost" id="rn">Оставить</button></div></div>`;
  document.body.appendChild(ov); ov.querySelector('#rn').onclick = () => ov.remove(); ov.querySelector('#ry').onclick = () => { ov.remove(); forget(qid); }; ov.querySelector('#rn').focus();
}
function lsLoad() { try { const j = JSON.parse(localStorage.getItem(LS) || 'null'); if (j && j.S) { S = Object.assign(EMPTY(), j.S); LOG = j.LOG || LOG; dirty = !!j.dirty; } } catch (e) {} }
function lsSave() { try { localStorage.setItem(LS, JSON.stringify({ S, LOG, dirty })); } catch (e) {} }
async function cloudGet() {
  const r = await fetch(SB_URL + '/rest/v1/rpc/museum_get', { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_id: FAMILY }) });
  if (!r.ok) throw new Error('get ' + r.status); return await r.json();
}
async function cloudPut(data) {
  const r = await fetch(SB_URL + '/rest/v1/rpc/museum_put', { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_id: FAMILY, p_data: data }) });
  if (!r.ok) throw new Error('put ' + r.status);
}
/* слияние двух устройств: по каждому экспонату берём более свежую запись */
function newer(a, b, f) { if (!a) return b; if (!b) return a; return f(a) >= f(b) ? a : b; }
/* сброс: gone[id] — момент, раньше которого запись забыта ('q:' + id — квиз, id — экспонат, '*' — всё). Без метки другое устройство вернуло бы старые записи */
function dropGone(s, g) {
  const f = (o, p) => Object.fromEntries(Object.entries(o || {}).filter(([k, r]) => (r.at || 0) > Math.max(g['*'] || 0, g[p + k] || 0) || !(g['*'] || g[p + k])));
  return Object.assign({}, s, { ex: f(s.ex, ''), qz: f(s.qz, 'q:'), flags: (s.gone || {})['*'] === g['*'] ? s.flags : {} });
}
function mergeState(a, b) {
  if (!b) return a; if (!a) return b;
  const gone = {}; [a, b].forEach(s => Object.entries(s.gone || {}).forEach(([k, v]) => gone[k] = Math.max(gone[k] || 0, v)));
  a = dropGone(a, gone); b = dropGone(b, gone);
  const o = Object.assign(EMPTY(), b, a);
  o.ex = {}; new Set([...Object.keys(a.ex || {}), ...Object.keys(b.ex || {})]).forEach(k => o.ex[k] = newer((a.ex || {})[k], (b.ex || {})[k], r => (r.l || 0) * 1e4 + (r.ok || 0) + (r.bad || 0)));
  o.qz = {}; new Set([...Object.keys(a.qz || {}), ...Object.keys(b.qz || {})]).forEach(k => o.qz[k] = newer((a.qz || {})[k], (b.qz || {})[k], r => (r.n || 0) * 1e5 + (r.last || 0)));
  o.books = Object.assign({}, b.books, a.books); o.flags = Object.assign({}, b.flags, a.flags);
  o.settings = Object.assign({}, b.settings, a.settings); o.gone = gone; o.pending = a.pending || null; o.created = Math.min(a.created || 1e9, b.created || 1e9);
  return o;
}
function mergeLog(a, b, t0 = 0) {
  const live = l => Object.fromEntries(Object.entries((l && l.days) || {}).filter(([, d]) => !t0 || (d.at || 0) > t0));
  const o = { days: {} }; const A = live(a), B = live(b);
  new Set([...Object.keys(A), ...Object.keys(B)]).forEach(k => { const x = A[k] || { m: 0, n: 0, ok: 0, q: [] }, y = B[k] || { m: 0, n: 0, ok: 0, q: [] };
    o.days[k] = { m: Math.max(x.m, y.m), n: Math.max(x.n, y.n), ok: Math.max(x.ok, y.ok), q: (x.q.length >= y.q.length ? x.q : y.q), at: Math.max(x.at || 0, y.at || 0) }; });
  return o;
}
let saveChain = Promise.resolve(), saveTimer = null;
function save() { dirty = true; lsSave(); clearTimeout(saveTimer); saveTimer = setTimeout(sync, 1200); }
function sync() {
  if (TEST) { setSync('режим проверки: прогресс не записывается'); return Promise.resolve(); }
  if (!FAMILY) return Promise.resolve();
  saveChain = saveChain.then(async () => {
    if (TEST) return;
    if (!navigator.onLine) { setSync(dirty ? 'нет связи — сохраню позже' : 'нет связи'); return; }
    try {
      const cloud = await cloudGet();
      if (cloud && cloud.S) { S = mergeState(S, cloud.S); LOG = mergeLog(LOG, cloud.LOG, (S.gone || {})['*']); }
      if (dirty || !cloud) { await cloudPut({ S, LOG, at: new Date().toISOString() }); }
      dirty = false; lsSave(); mode = 'cloud'; setSync('☁ общий прогресс');
    } catch (e) { setSync('нет связи — сохраню позже'); }
  });
  return saveChain;
}
function setSync(t) { const el = document.getElementById('sync'); if (el) el.textContent = t; }
let PACK = {};
let FENP = {}; try { FENP = JSON.parse(localStorage.getItem('museum-fen') || '{}'); } catch (e) {}
function imgSrc(v) { if (!v) return ''; if (v.startsWith('pack:')) return PACK[v.slice(5)] || ''; if (v.startsWith('fenai:')) return 'fenestra/img/' + v.slice(6) + '.jpg'; if (v.startsWith('fen:')) return FENP[v.slice(4)] || ''; if (v.startsWith('vaz:')) return VAZP[v.slice(4)] || ''; return v; }
/* сканы карточек «Илиада и Одиссея» — закрытая строка базы «код-vaz»; хранится в Cache Storage (в localStorage не помещается).
   В пакете карточки целиком (k01…); для заданий подпись обрезается здесь же (c01…: верхние 645/744 высоты) */
let VAZP = {};
const VAZ_KEY = () => new URL('__vaz-pack', location.href.split('#')[0]).href;
async function vazCrop(k) { const out = {}; for (const [id, src] of Object.entries(k)) { out[id] = src; if (!/^k\d\d$/.test(id)) continue;
  try { const im = new Image(); im.src = src; await im.decode(); const h = Math.round(im.naturalHeight * 645 / 744); const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = h;
    cv.getContext('2d').drawImage(im, 0, 0); out['c' + id.slice(1)] = cv.toDataURL('image/jpeg', .88); } catch (e) {} } return out; }
async function loadVaz() {
  if (Object.keys(VAZP).length) return;
  let pack = null;
  try { const c = await caches.open('museum-private'); const r = await c.match(VAZ_KEY()); if (r) pack = (await r.json()).imgs; } catch (e) {}
  if (!pack && FAMILY && navigator.onLine) try { const r = await fetch(SB_URL + '/rest/v1/rpc/museum_get', { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_id: FAMILY + '-vaz' }) });
    const j = await r.json(); if (j && j.imgs) { pack = j.imgs; try { const c = await caches.open('museum-private'); await c.put(VAZ_KEY(), new Response(JSON.stringify({ imgs: pack }), { headers: { 'Content-Type': 'application/json' } })); } catch (e) {} } } catch (e) {}
  if (pack) VAZP = await vazCrop(pack);
}
/* сканы карточек Fenestra — отдельная закрытая строка базы «код-fen» */
async function loadFen() {
  if (Object.keys(FENP).length || !FAMILY || !navigator.onLine) return;
  try { const r = await fetch(SB_URL + '/rest/v1/rpc/museum_get', { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_id: FAMILY + '-fen' }) });
    const j = await r.json(); if (j && j.imgs) { FENP = j.imgs; try { localStorage.setItem('museum-fen', JSON.stringify(FENP)); } catch (e) {} } } catch (e) {}
}
/* «Семейная полка» квиза «Златая цепь»: стихи под охраной лежат в закрытой строке базы «код-stihi», в репозитории их нет.
   Квиз сам в сеть не ходит, он читает копию из Cache Storage, которую кладёт сюда Музей. */
const POLKA_KEY = () => new URL('__stihi-polka', location.href.split('#')[0]).href;
const polkaOk = j => !!(j && (j.v === 1 || j.v === 2) && Array.isArray(j.poems) && j.poems.every(p => p.id && Array.isArray(p.text) && j.sources && j.sources[p.src]) && j.tasks);
async function polkaKeep(j) { const c = await caches.open('museum-private'); await c.put(POLKA_KEY(), new Response(JSON.stringify(j), { headers: { 'Content-Type': 'application/json' } })); }
async function polkaCall(fn, body) { const r = await fetch(SB_URL + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); if (!r.ok) throw new Error(fn + ' ' + r.status); return r; }
async function loadPolka() {
  if (!FAMILY || !navigator.onLine) return;
  try { const j = await (await polkaCall('museum_get', { p_id: FAMILY + '-stihi' })).json(); if (polkaOk(j)) { await polkaKeep(j); await loadZvuk(j); } } catch (e) {}
}
/* Чтение стихов с полки: каждая запись — своя строка базы «код-stihi-z-имя». Музей понемногу докачивает их в кэш, квиз берёт оттуда. */
const ZVUK_KEY = n => new URL('__stihi-zvuk-' + n, location.href.split('#')[0]).href;
const zvukNames = j => j.poems.flatMap(p => (p.zv || []).flatMap(z => z[1]));
const zvukBlob = b => { const t = atob(b), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return new Blob([u], { type: 'audio/mpeg' }); };
const polkaSay = t => { const el = document.getElementById('polkas'); if (el) el.textContent = t; };
async function pool(list, n, job) { const q = list.slice(); await Promise.all([...Array(n)].map(async () => { while (q.length) await job(q.shift()); })); }
let zvukBusy = false;
async function loadZvuk(j) {
  if (zvukBusy) return; zvukBusy = true;
  try { const c = await caches.open('museum-private'), need = new Set(zvukNames(j).map(ZVUK_KEY));
    const have = new Set((await c.keys()).map(r => r.url).filter(u => u.includes('__stihi-zvuk-')));
    for (const u of have) if (!need.has(u)) await c.delete(u);
    const todo = zvukNames(j).filter(n => !have.has(ZVUK_KEY(n))); let bad = 0;
    await pool(todo, 3, async n => { if (bad > 5) return;
      try { const r = await (await polkaCall('museum_get', { p_id: FAMILY + '-stihi-z-' + n })).json(); if (!r || !r.mp3) throw 0; await c.put(ZVUK_KEY(n), new Response(zvukBlob(r.mp3), { headers: { 'Content-Type': 'audio/mpeg' } })); } catch (e) { bad++; } });
  } catch (e) {} finally { zvukBusy = false; }
}
async function putPolka(file) {
  const say = polkaSay;
  let j; try { j = JSON.parse(await file.text()); } catch (e) {}
  if (!polkaOk(j)) return say('Это не файл полки. Нужен файл semeynaya-polka.json.');
  say('Сохраняю…');
  const snd = j.snd || {}, names = zvukNames(j); delete j.snd; j.v = 1;
  if (names.some(n => !snd[n])) return say('В файле не хватает записей. Скачайте файл полки ещё раз.');
  try { const c = await caches.open('museum-private'); let done = 0;
    await pool(names, 4, async n => { const k = ZVUK_KEY(n);
      if (!(await c.match(k))) { for (let t = 0; ; t++) try { await polkaCall('museum_put', { p_id: FAMILY + '-stihi-z-' + n, p_data: { mp3: snd[n] } }); break; } catch (e) { if (t > 1) throw e; }
        await c.put(k, new Response(zvukBlob(snd[n]), { headers: { 'Content-Type': 'audio/mpeg' } })); }
      say('Сохраняю чтение: ' + (++done) + ' из ' + names.length + '. Не закрывайте страницу.'); });
    await polkaCall('museum_put', { p_id: FAMILY + '-stihi', p_data: j });
    const back = await (await polkaCall('museum_get', { p_id: FAMILY + '-stihi' })).json();
    if (!polkaOk(back)) throw new Error('not saved');
    await polkaKeep(back); say('Готово. На полке стихотворений: ' + back.poems.length + (names.length ? ', записей чтения: ' + names.length : '') + '. Они появятся в «Златой цепи» на всех устройствах семьи.');
  } catch (e) { say('Не сохранилось. Проверьте интернет и выберите файл ещё раз: уже сохранённое не пропадёт.'); }
}
/* «Семейная полка» квиза «Дневник великих»: рисунки Виктора Чижикова и рассказы к ним. Строка «код-dnevnik» — описание, «код-dnevnik-m-имя» — рисунок или запись. В репозитории их нет. */
const DN_KEY = n => new URL('__dnevnik-' + n, location.href.split('#')[0]).href;
const dnOk = j => !!(j && j.kind === 'dnevnik' && j.v === 1 && Array.isArray(j.draw) && j.draw.length && Array.isArray(j.heroes) && j.e && j.media && j.rev);
const dnBlob = (b, t) => new Blob([zvukBlob(b)], { type: t });
const dnPut = (c, n, body, t) => c.put(DN_KEY(n), new Response(body, { headers: { 'Content-Type': t } }));
let dnBusy = false;
async function loadDnev() {
  if (dnBusy || !FAMILY || !navigator.onLine) return; dnBusy = true;
  try { const j = await (await polkaCall('museum_get', { p_id: FAMILY + '-dnevnik' })).json(); if (!dnOk(j)) return;
    const c = await caches.open('museum-private'), old = await c.match(DN_KEY('polka')), was = old ? await old.json() : null;
    if (!was || was.rev !== j.rev) for (const k of await c.keys()) if (k.url.includes('__dnevnik-m-')) await c.delete(k);
    await dnPut(c, 'polka', JSON.stringify(j), 'application/json');
    const have = new Set((await c.keys()).map(k => k.url)); let bad = 0;
    await pool(Object.keys(j.media).filter(n => !have.has(DN_KEY('m-' + n))), 3, async n => { if (bad > 5) return;
      try { const r = await (await polkaCall('museum_get', { p_id: FAMILY + '-dnevnik-m-' + n })).json(); if (!r || !r.b) throw 0; await dnPut(c, 'm-' + n, dnBlob(r.b, j.media[n]), j.media[n]); } catch (e) { bad++; } });
  } catch (e) {} finally { dnBusy = false; }
}
/* Фильм «Кунсткамеры слов»: строка «код-kino-выпуск» — описание, «код-kino-выпуск-m-имя» — рисунок, надпись или кусок звука. Показывает kunstkamera/kino.js. */
async function putKino(file) {
  const say = t => { const el = document.getElementById('kinos'); if (el) el.textContent = t; };
  let j; say('Читаю файл…'); try { j = JSON.parse(await file.text()); } catch (e) {}
  if (!(j && j.kind === 'kino' && j.v === 1 && j.id && j.media && j.m)) return say('Это не тот файл. Нужен semeynyy-film-dikanka.json.');
  const M = j.m, names = Object.keys(j.media), id = FAMILY + '-kino-' + j.id; delete j.m; if (names.some(n => !M[n])) return say('Файл неполный. Скачайте его ещё раз.');
  try { let done = 0;
    await pool(names, 3, async n => { for (let t = 0; ; t++) try { await polkaCall('museum_put', { p_id: id + '-m-' + n, p_data: { b: M[n] } }); break; } catch (e) { if (t > 1) throw e; }
      say('Сохраняю: ' + (++done) + ' из ' + names.length + '. Не закрывайте страницу.'); });
    await polkaCall('museum_put', { p_id: id, p_data: j });
    const back = await (await polkaCall('museum_get', { p_id: id })).json(); if (!back || back.rev !== j.rev) throw new Error('not saved');
    say('Готово. «Кино у деда Матвея» открыто в «Кунсткамере слов» на всех устройствах семьи.');
  } catch (e) { say('Не сохранилось. Проверьте интернет и выберите файл ещё раз.'); }
}
async function putDnev(file) {
  const say = t => { const el = document.getElementById('dnevs'); if (el) el.textContent = t; };
  let j; try { j = JSON.parse(await file.text()); } catch (e) {}
  if (!dnOk(j)) return say('Это не тот файл. Нужен semeynaya-polka-dnevnik.json.');
  if (!j.m) { /* дополнение без рисунков: новые тексты к уже загруженной полке */
    say('Сохраняю…');
    try { const id = FAMILY + '-dnevnik', cur = await (await polkaCall('museum_get', { p_id: id })).json();
      if (!dnOk(cur) || cur.rev !== j.rev) return say('Сначала загрузите основной файл: semeynaya-polka-dnevnik.json. Дополнение тогда не нужно, оно уже внутри.');
      await polkaCall('museum_put', { p_id: id, p_data: j }); const back = await (await polkaCall('museum_get', { p_id: id })).json(); if (!dnOk(back) || !back.f) throw 0;
      await dnPut(await caches.open('museum-private'), 'polka', JSON.stringify(back), 'application/json'); say('Готово. Новые факты добавлены, рисунки на месте.');
    } catch (e) { say('Не сохранилось. Проверьте интернет и выберите файл ещё раз.'); } return; }
  const M = j.m, names = Object.keys(j.media); delete j.m; if (names.some(n => !M[n])) return say('Файл неполный. Скачайте его ещё раз.');
  say('Сохраняю…');
  try { const c = await caches.open('museum-private'); let done = 0;
    await pool(names, 3, async n => { for (let t = 0; ; t++) try { await polkaCall('museum_put', { p_id: FAMILY + '-dnevnik-m-' + n, p_data: { b: M[n] } }); break; } catch (e) { if (t > 1) throw e; }
      await dnPut(c, 'm-' + n, dnBlob(M[n], j.media[n]), j.media[n]); say('Сохраняю: ' + (++done) + ' из ' + names.length + '. Не закрывайте страницу.'); });
    await polkaCall('museum_put', { p_id: FAMILY + '-dnevnik', p_data: j });
    const back = await (await polkaCall('museum_get', { p_id: FAMILY + '-dnevnik' })).json(); if (!dnOk(back) || back.rev !== j.rev) throw new Error('not saved');
    await dnPut(c, 'polka', JSON.stringify(back), 'application/json');
    say('Готово. Рисунков: ' + j.draw.length + '. «Зал Чижикова» открыт в «Дневнике великих» на всех устройствах семьи.');
  } catch (e) { say('Не сохранилось. Проверьте интернет и выберите файл ещё раз.'); }
}
async function loadPack() {
  try { const c = localStorage.getItem('museum-img'); if (c) { PACK = JSON.parse(c); return; } } catch (e) {}
  if (!FAMILY || !navigator.onLine) return;
  try { const r = await fetch(SB_URL + '/rest/v1/rpc/museum_get', { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_id: FAMILY + '-img' }) });
    const j = await r.json(); if (j && j.imgs) { PACK = j.imgs; try { localStorage.setItem('museum-img', JSON.stringify(PACK)); } catch (e) {} } } catch (e) {}
}
function consumeResult() {
  try { const r = JSON.parse(localStorage.getItem('museum-result') || 'null'); if (!r || !QZM[r.q]) return; localStorage.removeItem('museum-result');
    if (Date.now() - r.at < 6 * 3600e3) { rateQuiz(r.q, r.rate, r.missed || []); setTimeout(() => toast('«' + QZM[r.q].title + '» записан в журнал: ' + { easy: 'легко', ok: 'с ошибками', hard: 'трудно' }[r.rate]), 300); } } catch (e) {}
}
async function initStore() {
  lsLoad(); consumeResult(); render(); loadPack(); loadFen(); loadVaz(); loadPolka(); loadDnev();
  if (!FAMILY) { setSync('нет семейной ссылки'); return; }
  await sync(); if (!inSession && !document.querySelector('.ov')) render();
}
addEventListener('online', () => { sync().then(() => { if (!inSession) render(); }); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !inSession) sync().then(() => { if (!inSession && !document.querySelector('.ov')) render(); }); });

/* ---------- журнал ---------- */
function logDay(add) {
  const k = ds(TODAY()); const d = LOG.days[k] || (LOG.days[k] = { m: 0, n: 0, ok: 0, q: [] });
  if (add.m) d.m = Math.round((d.m + add.m) * 10) / 10;
  if (add.n) d.n += add.n; if (add.ok) d.ok += add.ok;
  if (add.q) d.q.push(add.q); d.at = Date.now();
}

/* ---------- выбор на сегодня ---------- */
const summerNow = () => S.settings.freeze && TODAY() >= SUMMER[0] && TODAY() <= SUMMER[1];
function dueExhibits() {
  const t = TODAY();
  const due = Object.entries(S.ex).filter(([id, r]) => EXM[id] && r.d <= t).map(([id, r]) => ({ id, r }));
  due.sort((a, b) => (b.r.rep || 0) - (a.r.rep || 0) || a.r.d - b.r.d);
  // перемешиваем по залам (чередование)
  const byHall = {}; due.forEach(x => (byHall[EXM[x.id].h] = byHall[EXM[x.id].h] || []).push(x));
  const out = []; const lists = Object.values(byHall);
  while (out.length < due.length) for (const l of lists) if (l.length) out.push(l.shift());
  return { all: due.length, list: out.slice(0, DAILY_CAP).map(x => x.id) };
}
function quizStatus(q) {
  const r = S.qz[q.id]; const t = TODAY();
  if (!r) {
    if (q.after) { const p = S.qz[q.after]; if (!p) return { st: 'locked' }; return { st: 'new', ready: p.last < t }; }
    return { st: 'new', ready: true };
  }
  return { st: r.d <= t ? 'due' : 'done', r };
}
function nextQuizzes() {
  const t = TODAY(); const out = [];
  const branch = C.quizzes.filter(q => q.after && !S.qz[q.id] && S.qz[q.after] && S.qz[q.after].last < t);
  const rerun = C.quizzes.filter(q => S.qz[q.id] && S.qz[q.id].d <= t).sort((a, b) => S.qz[a.id].d - S.qz[b.id].d);
  const fresh = C.quizzes.filter(q => !S.qz[q.id] && !q.after).sort((a, b) => a.order - b.order);
  branch.forEach(q => out.push({ q, why: 'Ветка: на следующий день после «' + QZM[q.after].title.split('—')[0].trim() + '»' }));
  rerun.forEach(q => out.push({ q, why: S.qz[q.id].rp ? 'Ремонт: в этом зале накопились ошибки' : 'Пора пройти снова (повтор № ' + (S.qz[q.id].n + 1) + ')' }));
  fresh.forEach(q => out.push({ q, why: 'Новая экспозиция' }));
  return out;
}

/* ---------- генерация вопросов ---------- */
const norm = s => (s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9 \-]/g, ' ').replace(/\s+/g, ' ').trim();
function lev(a, b) { const m = a.length, n = b.length; if (!m) return n; if (!n) return m; let p = Array.from({ length: n + 1 }, (_, i) => i); for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; }
function typedOk(input, keys) {
  const x = norm(input); if (!x) return false;
  const words = x.split(' ');
  return keys.some(k0 => { const k = norm(k0); if (x.includes(k)) return true;
    return words.some(w => { if (lev(w, k) <= (k.length > 5 ? 2 : 1)) return true;
      const st = Math.max(3, k.length - 2); return w.length >= 3 && Math.abs(w.length - k.length) <= 2 && w.slice(0, st) === k.slice(0, st); }); });
}
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function pickDistr(correct, pools, n = 3) {
  const out = []; const seen = new Set([correct]);
  for (const pool of pools) for (const v of shuffle(pool)) { if (out.length >= n) break; if (v && !seen.has(v)) { seen.add(v); out.push(v); } }
  return shuffle([correct, ...out]);
}
const sameType = e => C.ex.filter(x => x.t === e.t && x.id !== e.id);
const wa = e => e.auth && e.auth !== '—' ? e.work + ' — ' + e.auth : e.work;
function question(id, box) {
  const e = EXM[id]; const F = box <= 1 ? 1 : box === 2 ? 2 : box === 3 ? 3 : box === 4 ? 4 : (Math.random() < .5 ? 3 : 4);
  const Q = { id, e, F, typed: F >= 3 };
  const others = sameType(e);
  if (e.t === 'hero') {
    Q.reveal = e.name + ' — ' + wa(e); Q.fact = e.fact || e.clue;
    if (F === 1) { Q.kind = 'Узнай книгу'; Q.prompt = 'Из какой книги этот герой?'; Q.big = e.name; Q.img = e.img;
      Q.options = pickDistr(wa(e), [others.filter(x => x.auth === e.auth && x.work !== e.work).map(wa), others.map(wa)]); Q.answer = wa(e); }
    else if (F === 2) { Q.kind = 'Различи героев'; Q.prompt = 'Кто это? ' + cap(e.clue) + (e.img ? '' : ' (' + e.work + ')'); Q.img = e.img;
      Q.options = pickDistr(e.name, [others.filter(x => x.work === e.work).map(x => x.name), others.filter(x => x.auth === e.auth).map(x => x.name), others.map(x => x.name)]); Q.answer = e.name; }
    else if (F === 4 && e.clue3) { Q.kind = 'Формат 610: три улики'; Q.prompt = 'Улики: ' + e.clue3 + '. Кто это? Напиши имя.'; Q.keys = e.key; }
    else { Q.kind = 'Вспомни сам'; Q.prompt = cap(e.clue) + (F === 3 ? ' (' + e.work + ').' : '.') + ' Кто это? Напиши имя.'; Q.img = e.img; Q.keys = e.key; }
  } else if (e.t === 'work') {
    Q.reveal = e.work + ' — ' + e.auth; Q.fact = e.plot;
    if (F === 1) { Q.kind = 'Узнай автора'; Q.prompt = 'Кто написал эту книгу?'; Q.big = e.work; Q.options = pickDistr(e.auth, [others.map(x => x.auth)]); Q.answer = e.auth; }
    else if (F === 2) { Q.kind = 'Узнай книгу'; Q.prompt = e.plot + ' Что это за книга?'; Q.options = pickDistr(e.work, [others.map(x => x.work)]); Q.answer = e.work; }
    else { Q.kind = 'Вспомни сам'; Q.prompt = e.plot + (F === 3 ? ' (' + e.work + ')' : '') + ' Кто автор? Напиши фамилию.'; Q.keys = e.key; }
  } else if (e.t === 'poem') {
    Q.reveal = e.auth + ', ' + e.title; Q.fact = e.fact; Q.lines = e.lines;
    if (F <= 2) { Q.kind = 'Узнай поэта'; Q.prompt = F === 1 ? 'Чьи это строчки? (' + e.title + ')' : 'Чьи это строчки?'; Q.options = pickDistr(e.auth, [others.map(x => x.auth)]); Q.answer = e.auth; }
    else { Q.kind = 'Вспомни сам'; Q.prompt = 'Чьи это строчки? Напиши фамилию поэта.'; Q.keys = e.key; }
  } else if (e.t === 'writer') {
    Q.reveal = e.name + ' (ключ — «' + e.mkey + '»)'; Q.fact = e.hero;
    if (F <= 2) { Q.kind = 'Узнай писателя'; Q.prompt = 'Кто написал? ' + cap(e.hero) + (F === 2 ? ' Подсказка-ключ: «' + e.mkey + '».' : ''); Q.options = pickDistr(e.name, [others.map(x => x.name)]); Q.answer = e.name; }
    else { Q.kind = 'Слово-ключ'; Q.prompt = (F === 3 ? 'Ключ — «' + e.mkey + '». ' : '') + cap(e.hero) + '. Кто автор? Напиши фамилию.'; Q.keys = e.key; }
  } else if (e.t === 'event') {
    const R = n => ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII'][n];
    const c = Math.floor((e.year - 1) / 100) + 1; const evs = others.filter(x => x.t === 'event');
    Q.reveal = e.date + ' — ' + e.name; Q.fact = e.fact;
    if (F === 1) { Q.kind = 'Какой век?'; Q.typed = false; Q.prompt = 'В каком веке было это событие?'; Q.big = e.name;
      Q.options = pickDistr(R(c) + ' век', [[c - 1, c + 1, c + 2, c - 2].filter(x => x > 0 && x < 22).map(x => R(x) + ' век')]); Q.answer = R(c) + ' век'; }
    else if (F === 2 || F === 4) { const o = F === 2 ? evs[Math.floor(Math.random() * evs.length)] : evs.slice().sort((x, y) => Math.abs(x.year - e.year) - Math.abs(y.year - e.year))[0];
      Q.kind = F === 2 ? 'Что раньше?' : 'Что раньше? Соседи по ленте'; Q.typed = false; Q.prompt = 'Что было раньше?';
      Q.options = shuffle([e.name, o.name]); Q.answer = e.year < o.year ? e.name : o.name; Q.reveal = e.date + ' — ' + e.name + '; ' + o.date + ' — ' + o.name; }
    else { Q.kind = 'Вспомни год'; Q.typed = true; Q.exact = String(e.year); Q.prompt = 'В каком году? Напиши год цифрами.'; Q.big = e.name; Q.keys = [String(e.year)]; }
  } else if (e.t === 'order') {
    Q.kind = F >= 3 ? 'Что раньше? Без подсказок' : 'Что раньше?'; Q.typed = false; Q.prompt = 'Что появилось или случилось раньше?';
    Q.options = shuffle([e.a, e.b]); Q.answer = e.ans === 0 ? e.a : e.b; Q.reveal = 'Раньше: ' + Q.answer; Q.fact = e.fact;
  } else if (e.t === 'myth') {
    const ms = others.filter(x => x.t === 'myth');
    Q.reveal = e.em + ' ' + e.name + ' — ' + e.myth + (e.mkey ? ' (ключ: «' + e.mkey + '»)' : ''); Q.fact = e.fact + (e.mimg ? ' Ключ: ' + e.mimg : '');
    if (F === 1) { Q.kind = 'Кто из героев?'; Q.typed = false; Q.prompt = 'Кто это? ' + e.clue; Q.options = pickDistr(e.name, [ms.filter(x => x.myth === e.myth).map(x => x.name), ms.map(x => x.name)]); Q.answer = e.name; }
    else if (F === 2 && !e.mkey) { Q.kind = 'Три улики'; Q.typed = false; Q.prompt = 'Улики: ' + e.clue3 + '. Кто это?'; Q.options = pickDistr(e.name, [ms.filter(x => x.myth === e.myth).map(x => x.name), ms.map(x => x.name)]); Q.answer = e.name; }
    else if (F === 3 && !e.mkey) { Q.kind = 'Вспомни сам'; Q.prompt = e.clue + ' Из поэмы ' + e.myth + '. Кто это? Напиши имя.'; Q.keys = e.key; }
    else if (F === 2) { Q.kind = 'Слово-ключ'; Q.typed = false; Q.prompt = 'Чей это ключ?'; Q.big = '«' + e.mkey + '»'; Q.options = pickDistr(e.name, [ms.map(x => x.name)]); Q.answer = e.name; }
    else if (F === 4) { Q.kind = 'Формат 610: три улики'; Q.prompt = 'Улики: ' + e.clue3 + '. Кто это? Напиши имя.'; Q.keys = e.key; }
    else { Q.kind = 'Вспомни по ключу'; Q.prompt = 'Ключ — «' + e.mkey + '». ' + e.clue + ' Кто это? Напиши имя.'; Q.keys = e.key; }
  } else if (e.t === 'art' && e.g === 'vase') {
    const vs = others.filter(x => x.g === 'vase'), hasImg = !!imgSrc(e.img), cities = [...new Set(C.ex.filter(x => x.g === 'vase' && x.city).map(x => x.city))];
    Q.reveal = e.name + ' («' + e.poem + '»)'; Q.fact = e.fact;
    if (F === 1) { Q.kind = 'Что на вазе?'; Q.typed = false; Q.img = hasImg ? e.img : ''; Q.prompt = hasImg ? 'Какая это сцена?' : e.story + ' Какая это сцена?';
      Q.options = pickDistr(e.name, [vs.filter(x => x.poem === e.poem).map(x => x.name), vs.map(x => x.name)]); Q.answer = e.name; }
    else if (F === 2 && e.city && hasImg && Math.random() < .4) { Q.kind = 'Где подлинник?'; Q.typed = false; Q.img = e.img; Q.prompt = 'Настоящая ваза с этой сценой хранится в музее. В каком городе?';
      Q.options = pickDistr(e.city, [cities]); Q.answer = e.city; Q.reveal = e.name + ' — подлинник: ' + e.city; }
    else if (F === 2) { Q.kind = 'Узнай сцену'; Q.typed = false; Q.prompt = e.story + ' Какая это сцена?'; Q.options = pickDistr(e.name, [vs.filter(x => x.poem === e.poem).map(x => x.name), vs.map(x => x.name)]); Q.answer = e.name; }
    else if (F === 3 || !hasImg) { Q.kind = 'Вспомни сам'; Q.prompt = e.story + ' ' + e.tq; Q.keys = e.ta; }
    else { Q.kind = 'Формат 610: по картинке'; Q.img = e.img; Q.prompt = 'Сцена из поэмы «' + e.poem + '». ' + e.tq; Q.keys = e.ta; }
  } else if (e.t === 'art' && e.g === 'mon') {
    const ms = others.filter(x => x.g === 'mon'), same = ms.filter(x => x.grp === e.grp), places = ms.map(x => x.place).filter(p => p !== e.place && !(/Казанск/.test(p) && /Казанск/.test(e.place)));
    Q.reveal = e.who + ' — ' + e.place; Q.fact = e.fact;
    if (F === 1) { Q.kind = 'Чей памятник?'; Q.typed = false; Q.img = e.img; Q.prompt = 'Кому этот памятник в Петербурге?'; Q.options = pickDistr(e.who, [same.map(x => x.who), ms.map(x => x.who)]); Q.answer = e.who; }
    else if (F === 2) { Q.kind = 'Где стоит?'; Q.typed = false; Q.img = e.img; Q.prompt = 'Это памятник: ' + e.who + '. Где он стоит?'; Q.options = pickDistr(e.place, [places]); Q.answer = e.place; }
    else if (F === 3) { Q.kind = 'Вспомни сам'; Q.img = e.img; Q.prompt = e.story + ' Кому этот памятник? Напиши фамилию.'; Q.keys = e.key; }
    else { Q.kind = 'Формат 610: три улики'; Q.prompt = 'Три улики: ' + e.clue3 + '. Чей памятник? Напиши фамилию.'; Q.keys = e.key; }
  } else if (e.t === 'art' && e.g === 'walk') {
    const ws = others.filter(x => x.g === 'walk'), SD = { L: 'Слева', R: 'Справа', A: 'Впереди', X: 'Не по пути' }, OPP = { L: 'справа', R: 'слева' };
    Q.reveal = e.name + (SD[e.side] ? ' — ' + SD[e.side].toLowerCase() + ' по пути к Эрмитажу' : ''); Q.fact = e.fact;
    if (F === 1) { Q.kind = 'Узнай место'; Q.typed = false; Q.img = e.img; Q.prompt = 'Что это за место в Петербурге?'; Q.options = pickDistr(e.name, [ws.map(x => x.name)]); Q.answer = e.name; }
    else if (F === 2 && e.side === 'B') { Q.kind = 'Какая река?'; Q.typed = false; Q.img = e.img; Q.prompt = 'Идём по Невскому к Эрмитажу. Через какую реку этот мост?'; Q.options = shuffle(['Мойка', 'Фонтанка', 'канал Грибоедова', 'Нева']); Q.answer = 'Мойка'; }
    else if (F === 2) { Q.kind = 'Прогулка: где это?'; Q.typed = false; Q.img = e.img; Q.prompt = 'Идёшь по Невскому от Гостиного двора к Эрмитажу. Где будет ' + e.name + '?'; Q.options = ['Слева', 'Справа', 'Впереди', 'Не по пути']; Q.answer = SD[e.side]; }
    else if (F === 4 && OPP[e.side] && e.id !== 'n-12') { Q.kind = 'Обратный путь'; Q.prompt = 'Идёшь обратно: от Эрмитажа к Гостиному двору. С какой стороны будет ' + e.name + '? Напиши: слева или справа.'; Q.keys = [OPP[e.side]]; Q.reveal = e.name + ' — на обратном пути ' + OPP[e.side]; }
    else { Q.kind = 'Вспомни сам'; Q.img = F === 3 ? '' : e.img; Q.prompt = 'Улики: ' + e.clue + '. Что это? Напиши.'; Q.keys = e.key; }
  } else if (e.t === 'art' && e.g === 'style') {
    const ss = others.filter(x => x.g === 'style'), STL = ['Барокко', 'Классицизм', 'Эклектика', 'Модерн'];
    Q.reveal = e.name + ' — ' + e.st.toLowerCase() + ' (' + e.auth + ', ' + e.years + ')'; Q.fact = 'Примета: ' + e.proof + '. ' + e.fact;
    if (F === 1) { Q.kind = 'Какой стиль?'; Q.typed = false; Q.img = e.img; Q.prompt = 'В каком стиле построено это здание?'; Q.options = STL.slice(); Q.answer = e.st; }
    else if (F === 2) { Q.kind = 'Докажи стиль'; Q.typed = false; Q.img = e.img; Q.prompt = e.name + ' — это ' + e.st.toLowerCase() + '. Какая примета это доказывает?';
      Q.options = pickDistr(e.proof, [ss.filter(x => x.st !== e.st).map(x => x.proof)], 2); Q.answer = e.proof; }
    else if (F === 3) { Q.kind = 'Узнай здание'; Q.img = e.img; Q.prompt = 'Стиль — ' + e.st.toLowerCase() + ', построено: ' + e.years + '. Как называется это здание? Напиши.'; Q.keys = e.key; }
    else { Q.kind = 'Формат 610: кто построил?'; Q.prompt = 'Кто архитектор: ' + e.name + ' (' + e.st.toLowerCase() + ')? Напиши фамилию.'; Q.keys = e.akey; }
  } else if (e.t === 'art' && e.g === 'trav') {
    const ts = others.filter(x => x.g === 'trav');
    Q.reveal = e.name + ' (' + e.when + ')'; Q.fact = e.deed + '. ' + e.fact;
    if (F === 1) { Q.kind = 'Кто это?'; Q.typed = false; Q.img = e.img; Q.prompt = 'Какой путешественник на этой картине?'; Q.options = pickDistr(e.name, [ts.map(x => x.name)]); Q.answer = e.name; }
    else if (F === 2) { Q.kind = 'Что открыл?'; Q.typed = false; Q.prompt = (/ и /.test(e.name) ? 'Чем знамениты ' : 'Чем знаменит ') + e.name + '?'; Q.options = pickDistr(e.deed, [ts.map(x => x.deed)]); Q.answer = e.deed; }
    else if (F === 3) { Q.kind = 'Вспомни сам'; Q.prompt = e.deed + '. Кто это? Напиши фамилию.'; Q.keys = e.key; }
    else { Q.kind = 'Формат 610: три улики'; Q.prompt = 'Три улики: ' + e.clue3 + '. Кто это? Напиши фамилию.'; Q.keys = e.key; }
  } else if (e.t === 'art' && e.g === 'zone') {
    const zs = others.filter(x => x.g === 'zone');
    Q.reveal = e.name + ' — «' + e.sea + '»'; Q.fact = e.sign + '. ' + e.fact;
    if (F === 1) { Q.kind = 'Какая зона?'; Q.typed = false; Q.img = e.img; Q.prompt = 'Какая природная зона на картине?'; Q.options = pickDistr(e.name, [zs.map(x => x.name)]); Q.answer = e.name; }
    else if (F === 2) { Q.kind = 'Кто где живёт?'; Q.typed = false; Q.prompt = 'Где живут ' + e.animals.join(', ') + ' и растут ' + e.plants.join(', ') + '?'; Q.options = pickDistr(e.name, [zs.map(x => x.name)]); Q.answer = e.name; }
    else if (F === 3) { Q.kind = 'Вспомни сам'; Q.prompt = 'Её называют «' + e.sea + '». Что это за природная зона? Напиши.'; Q.keys = e.key; }
    else { Q.kind = 'Формат 610: три улики'; Q.prompt = 'Три улики: ' + e.clue3 + '. Какая это природная зона? Напиши.'; Q.keys = e.key; }
  } else if (e.t === 'art' && e.g === 'slov') {
    const ls = others.filter(x => x.g === 'slov'); const D = e.def[0].toUpperCase() + e.def.slice(1);
    Q.reveal = e.name + ' — ' + e.def + ' (' + e.fn.toLowerCase() + ')'; Q.fact = e.fact; Q.typed = false;
    if (F === 1) { Q.kind = 'Разложи по кассам'; Q.prompt = 'К какой области знания относится слово?'; Q.big = e.name; Q.options = pickDistr(e.fn, [ls.map(x => x.fn)]); Q.answer = e.fn; }
    else if (F === 2) { Q.kind = 'Толковый словарь'; Q.prompt = 'Что значит:'; Q.big = e.name; Q.options = pickDistr(e.def, [ls.filter(x => x.f === e.f).map(x => x.def), ls.map(x => x.def)]); Q.answer = e.def; }
    else { Q.typed = true; Q.kind = F === 4 ? 'Формат 610: назови слово' : 'Вспомни сам'; Q.prompt = D + (F === 3 ? ' (' + e.fn.toLowerCase() + ')' : '') + '. Какое это слово? Напиши.'; Q.keys = e.key; }
  } else if (e.t === 'art' && e.g === 'voda') {
    const vs = others.filter(x => x.g === 'voda'), WS = ['Нева', 'Фонтанка', 'Мойка', 'канал Грибоедова', 'Крюков канал', 'Лебяжья канавка', 'Зимняя канавка', 'Обводный канал'];
    Q.reveal = e.name + ' — ' + e.ws.join(', '); Q.fact = e.fact;
    if (F === 1) { Q.kind = 'У какой воды?'; Q.typed = false; Q.img = e.img; Q.prompt = 'Это ' + e.name + '. У какой реки или канала стоит?'; Q.options = pickDistr(e.w, [WS.filter(w => !e.ws.includes(w))]); Q.answer = e.w; }
    else if (F === 2) { Q.kind = 'Узнай место'; Q.typed = false; Q.img = e.img; Q.prompt = 'Что это за место в Петербурге?'; Q.options = pickDistr(e.name, [vs.filter(x => x.w === e.w).map(x => x.name), vs.map(x => x.name)]); Q.answer = e.name; }
    else if (F === 3) { Q.kind = 'Вспомни сам'; Q.prompt = 'Улики: ' + e.clue3 + '. Что это? Напиши.'; Q.keys = e.key; }
    else { Q.kind = 'Формат 610: какая вода?'; Q.img = e.img; Q.prompt = e.name + ' — у какой реки или канала? Напиши.'; Q.keys = e.wkey; }
  } else if (e.t === 'art' && e.g === 'dsh') {
    const ls = others.filter(x => x.g === 'dsh' && x.k === e.k); Q.fact = e.fact; Q.typed = false; Q.reveal = e.name;
    if (e.k === 'lang') {
      if (F === 1) { Q.kind = 'Чей алфавит?'; Q.prompt = 'На каком языке это написано?'; Q.big = e.s; Q.options = pickDistr(e.name, [ls.map(x => x.name)]); Q.answer = e.name; }
      else if (F === 2) { Q.kind = 'Буква-улика'; Q.prompt = 'Какой язык выдают буквы ' + e.hl.split('').join(' ') + '?'; Q.options = pickDistr(e.name, [ls.map(x => x.name)]); Q.answer = e.name; }
      else { Q.typed = true; Q.kind = F === 4 ? 'Формат 610: определи язык' : 'Вспомни сам'; Q.prompt = 'На каком языке это написано? Напиши название языка.'; Q.big = e.s; Q.keys = e.key; } }
    else if (e.k === 'han') { Q.reveal = e.ch + ' — ' + e.name + ' (' + e.how + ')';
      if (F === 1) { Q.kind = 'Что значит иероглиф?'; Q.prompt = 'Что значит этот знак?'; Q.big = e.ch; Q.options = pickDistr(e.name, [ls.map(x => x.name)]); Q.answer = e.name; }
      else if (F === 2) { Q.kind = 'Найди иероглиф'; Q.prompt = 'Какой знак значит «' + e.name + '»?'; Q.options = pickDistr(e.ch, [ls.map(x => x.ch)]); Q.answer = e.ch; }
      else if (F === 3) { Q.kind = 'Из чего сложен?'; Q.prompt = 'Из каких частей сложен этот знак?'; Q.big = e.ch; Q.options = pickDistr(e.how, [ls.map(x => x.how)]); Q.answer = e.how; }
      else { Q.typed = true; Q.kind = 'Формат 610: смысл знака'; Q.prompt = 'Что значит этот знак? Напиши.'; Q.big = e.ch; Q.keys = e.key; } }
    else if (e.k === 'cu') { Q.img = e.img;
      if (F <= 2) { Q.kind = 'Глиняная табличка'; Q.prompt = 'Какое число записано клинописью?'; Q.options = pickDistr(e.name, [ls.map(x => x.name)]); Q.answer = e.name; }
      else { Q.typed = true; Q.kind = 'Формат 610: прочитай число'; Q.prompt = 'Какое число записано? Напиши цифрами.'; Q.exact = e.name; Q.keys = [e.name]; } }
    else if (e.k === 'is') { Q.img = e.img; Q.kind = 'Письмо острова'; Q.prompt = 'Что здесь написано?'; Q.options = pickDistr(e.name, [ls.map(x => x.name)]); Q.answer = e.name; }
    else { const L = e.k === 'tr' ? 'по-турецки' : 'на суахили'; Q.reveal = e.w + ' — ' + e.name;
      if (F <= 2) { Q.kind = e.k === 'tr' ? 'Турецкие кубики' : 'Суахили'; Q.prompt = 'Что это значит?'; Q.big = e.w; Q.options = pickDistr(e.name, [ls.map(x => x.name)]); Q.answer = e.name; }
      else { Q.kind = 'Формат 610: собери слово'; Q.prompt = 'Как сказать ' + L + ': «' + e.name + '»?'; Q.options = pickDistr(e.w, [ls.map(x => x.w)]); Q.answer = e.w; } }
  } else if (e.t === 'art' && e.g === 'ul') {
    const ls = others.filter(x => x.g === 'ul'); Q.fact = e.fact; Q.typed = false; Q.reveal = '«' + e.name + '» — ' + e.def;
    if (F <= 2) { Q.kind = 'Слово-стрелка в условии'; Q.prompt = e.q; Q.options = shuffle(e.o.slice()); Q.answer = e.n; }
    else if (F === 3) { Q.kind = 'Что значит?'; Q.prompt = 'Что значит в условии задачи:'; Q.big = '«' + e.name + '»'; Q.options = pickDistr(e.def, [ls.map(x => x.def)]); Q.answer = e.def; }
    else if (e.x !== undefined) { Q.typed = true; Q.kind = 'Формат 610: впиши число'; Q.prompt = e.q + ' Напиши ответ цифрами.'; Q.exact = e.x; Q.keys = [e.x]; }
    else { Q.kind = 'Формат 610: читай точно'; Q.prompt = e.q; Q.options = shuffle(e.o.slice()); Q.answer = e.n; }
  } else if (e.t === 'art' && e.g === 'er') {
    const ls = others.filter(x => x.g === 'er'); Q.fact = e.fact; Q.typed = false; Q.reveal = e.name + ' — ' + e.def;
    if (F === 3) { Q.kind = '🧠 Эрудиция: что это?'; Q.prompt = 'Что верно про это?'; Q.big = e.name; Q.options = pickDistr(e.def, [ls.map(x => x.def)]); Q.answer = e.def; }
    else { Q.kind = F >= 4 ? 'Формат 610: вопрос на эрудицию в тексте' : '🧠 Эрудиция из длинных текстов 610'; Q.prompt = e.q; Q.options = shuffle(e.o.slice()); Q.answer = e.n; }
  } else if (e.t === 'art' && e.g === 'comp') {
    const cs = others.filter(x => x.g === 'comp'), W = e.works[Math.floor(Math.random() * Math.min(2, e.works.length))];
    Q.reveal = e.name + ' (' + e.years + ', ' + e.land + ') — ' + e.works.join('; '); Q.fact = e.fact;
    if (F === 1 && !e.nop) { Q.kind = 'Портрет в фойе'; Q.typed = false; Q.img = e.img; Q.prompt = 'Какой композитор на портрете?'; Q.options = pickDistr(e.who, [cs.map(x => x.who)]); Q.answer = e.who; }
    else if (F <= 2) { Q.kind = 'Кто сочинил?'; Q.typed = false; Q.prompt = 'Кто сочинил эту музыку?'; Q.big = W; Q.options = pickDistr(e.who, [cs.map(x => x.who)]); Q.answer = e.who; }
    else if (F === 3) { Q.kind = 'Вспомни сам'; Q.img = e.img; Q.prompt = 'Подсказка: ' + e.clue3 + '. Кто это? Напиши фамилию.'; Q.keys = e.key; }
    else { Q.kind = 'Формат 610: фамилия композитора'; Q.prompt = 'Композитор (' + e.land + '). ' + e.works.slice(0, 2).join('; ') + '. Напиши фамилию.'; Q.keys = e.key; }
  } else if (e.t === 'art' && e.g === 'opera') {
    const os = others.filter(x => x.g === 'opera');
    Q.reveal = '«' + e.name + '» — ' + e.kind + ', ' + e.comp + '. Сюжет: ' + e.src; Q.fact = e.fact; Q.img = e.img;
    if (F === 1) { Q.kind = 'Афиша без названия'; Q.typed = false; Q.prompt = 'Какой это спектакль?'; Q.options = pickDistr(e.name, [os.filter(x => x.kind === e.kind).map(x => x.name)]); Q.answer = e.name; }
    else if (F === 2) { Q.kind = 'Из книги на сцену'; Q.typed = false; Q.prompt = 'Откуда пришёл сюжет: ' + e.kind + ' «' + e.name + '»?'; Q.options = pickDistr(e.src, [[...new Set(os.map(x => x.src))].filter(s => s !== e.src)]); Q.answer = e.src; }
    else if (F === 3) { Q.kind = 'Вспомни сам'; Q.prompt = 'Подсказка: ' + e.clue3 + '. Как называется спектакль? Напиши.'; Q.keys = e.key; }
    else { Q.kind = 'Формат 610: назови произведение'; Q.img = ''; Q.prompt = e.kind[0].toUpperCase() + e.kind.slice(1) + ', композитор ' + e.comp + '. ' + e.plot + ' Напиши название.'; Q.keys = e.key; }
  } else if (e.t === 'art' && e.g === 'lmon') {
    const ls = others.filter(x => x.g === 'lmon'), whos = [...new Set(ls.map(x => x.who))].filter(w => w !== e.who), cities = [...new Set(ls.map(x => x.city))].filter(c => c !== e.city);
    Q.reveal = e.who + ' — ' + e.city + ', ' + e.place + ' (' + e.year + ')'; Q.fact = e.story + ' ' + e.fact;
    if (F === 1) { Q.kind = 'Чей памятник?'; Q.typed = false; Q.img = e.img; Q.prompt = 'Кому этот памятник?'; Q.options = pickDistr(e.who, [whos]); Q.answer = e.who; }
    else if (F === 2) { Q.kind = 'В каком городе?'; Q.typed = false; Q.img = e.img; Q.prompt = 'Это памятник: ' + e.who + '. В каком городе он стоит?'; Q.options = pickDistr(e.city, [cities]); Q.answer = e.city; }
    else if (F === 3) { Q.kind = 'Вспомни сам'; Q.img = e.img; Q.prompt = 'Подсказка: ' + e.clue3 + '. Кому этот памятник? Напиши фамилию.'; Q.keys = e.key; }
    else { Q.kind = 'Формат 610: фамилия по фото'; Q.img = e.img; Q.prompt = e.city + ', ' + e.place + '. Чей это памятник? Напиши фамилию.'; Q.keys = e.key; }
  } else if (e.t === 'art' && e.g === 'reka') {
    const RN = n => ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII'][n];
    const ls = others.filter(x => x.g === 'reka'), COL = { ru: 'в России', w: 'в мире', inv: 'изобретение' };
    Q.fact = e.fact; Q.typed = false; Q.reveal = e.name + ' — ' + e.y + ', ' + RN(e.c) + ' век'; Q.img = e.img;
    if (F === 1) { Q.kind = 'Река времён: какой век?'; Q.prompt = 'В каком веке?'; Q.big = e.name;
      Q.options = pickDistr(RN(e.c) + ' век', [[e.c - 1, e.c + 1, e.c + 2, e.c - 2].filter(c => c >= 9 && c <= 20).map(c => RN(c) + ' век')]); Q.answer = RN(e.c) + ' век'; }
    else if (F === 2) { const sib = ls.filter(x => x.c === e.c), a = sib[Math.floor(Math.random() * sib.length)];
      Q.kind = 'Река времён: сосед по веку'; Q.img = ''; Q.prompt = 'Что было в том же веке, что «' + e.name + '»?';
      Q.options = pickDistr(a.name, [ls.filter(x => x.col === a.col && Math.abs(x.c - e.c) >= 1 && x.c !== e.c).map(x => x.name)]); Q.answer = a.name; Q.reveal = RN(e.c) + ' век: ' + e.name + ' и ' + a.name; }
    else if (F === 3) { const o = ls.filter(x => x.col !== e.col && Math.abs(x.c - e.c) === 1); const b = o[Math.floor(Math.random() * o.length)] || ls[0];
      Q.kind = 'Река времён: что раньше?'; Q.prompt = 'Что было раньше?'; Q.img = ''; Q.options = shuffle([e.name, b.name]); Q.answer = e.yr < b.yr ? e.name : b.name;
      Q.reveal = e.name + ' — ' + e.y + '; ' + b.name + ' — ' + b.y; }
    else { Q.typed = true; Q.kind = 'Формат 610: век цифрами'; Q.prompt = 'В каком веке? Напиши номер века арабскими цифрами (например, 15).'; Q.big = e.name; Q.exact = String(e.c); Q.keys = [String(e.c)]; }
  } else if (e.t === 'art' && e.g === 'lw') {
    const ls = others.filter(x => x.g === 'lw' && x.k === e.k); Q.fact = e.fact; Q.typed = false;
    if (e.k === 'word') { Q.reveal = e.name;
      if (F === 1) { Q.kind = 'Найди связь'; Q.prompt = 'Какое одно слово связывает: ' + e.c.join(' · ') + '?'; Q.options = pickDistr(e.name, [ls.map(x => x.name)]); Q.answer = e.name; }
      else if (F === 2) { Q.kind = 'Ещё одна связь'; Q.prompt = 'Слово «' + e.name.toLowerCase() + '» связано с «' + e.c[0] + '» и «' + e.c[1] + '». Что ещё с ним связано?'; Q.options = pickDistr(e.c[2], [ls.map(x => x.c[2])]); Q.answer = e.c[2]; }
      else { Q.typed = true; Q.kind = F === 3 ? 'Вспомни сам' : 'Формат 610: найди связь'; Q.prompt = 'Одно слово для трёх подсказок: ' + e.c.join(' · ') + '. Напиши его.'; Q.keys = e.key; } }
    else if (e.k === 'pun') { Q.reveal = e.name + ' — ' + e.l;
      if (F <= 2 || F === 4) { Q.kind = F === 4 ? 'Формат 610: знаки' : 'Как правильно?'; Q.prompt = 'В каком варианте все знаки стоят верно?'; Q.options = shuffle([e.ok, ...e.bad]); Q.answer = e.ok; }
      else { Q.kind = 'Какая схема?'; Q.prompt = e.ok.split('\n')[0] + ' — какая схема?'; Q.options = pickDistr(e.name, [ls.map(x => x.name)]); Q.answer = e.name; } }
    else { const q = e.q || e.name; Q.reveal = e.n + (e.k === 'num' ? ' — ' + e.name : '');
      if (F <= 2 || e.k === 'trick') { Q.kind = e.k === 'trick' ? 'Вопрос с подвохом' : 'Сколькометр'; Q.prompt = q; Q.options = shuffle(e.o.slice()); Q.answer = e.n; }
      else { Q.kind = F === 3 ? 'Сколькометр наоборот' : 'Формат 610: число'; Q.prompt = 'Где ответ — ' + e.n + '?'; Q.options = pickDistr(e.name, [ls.filter(x => x.n !== e.n).map(x => x.name)]); Q.answer = e.name; } }
  } else if (e.t === 'art' && e.g === 'nit') {
    const ls = others.filter(x => x.g === 'nit'), th = e.th[Math.floor(Math.random() * e.th.length)];
    Q.reveal = e.name + ' — ' + th.s + ': ' + th.y; Q.fact = e.fact;
    if (F === 1) { const three = shuffle(e.th).slice(0, 3); Q.kind = 'Красная нить: что в середине?'; Q.typed = false; Q.prompt = 'Что связывает: ' + three.map(x => x.s).join(' · ') + '?'; Q.options = pickDistr(e.sh, [ls.map(x => x.sh)]); Q.answer = e.sh; Q.reveal = e.name; }
    else if (F === 2) { const ban = th.x || []; Q.kind = 'Красная нить: какая нить отсюда?'; Q.typed = false; Q.img = e.img; Q.prompt = e.name + '. Что с этим связано?'; Q.options = pickDistr(th.s, [ls.filter(x => !ban.includes(x.id)).map(x => (x.th.find(y => y.k === th.k && !(y.x || []).includes(e.id)) || {}).s).filter(Boolean)]); Q.answer = th.s; }
    else if (F === 3) { Q.kind = 'Вспомни сам'; Q.img = e.img; Q.prompt = 'Подсказка: ' + e.clue3 + '. Какое это событие или имя? Напиши.'; Q.keys = e.key; Q.reveal = e.name; }
    else { Q.kind = 'Формат 610: три подсказки'; Q.prompt = e.clue3 + '. Какое это событие или имя? Напиши.'; Q.keys = e.key; Q.reveal = e.name; }
  } else if (e.t === 'art' && e.g === 'nitx') {
    Q.reveal = e.name + ': ' + e.y; Q.fact = e.fact; Q.typed = false; Q.img = e.img;
    if (F <= 2) { Q.kind = 'Красная нить: почему они связаны?'; Q.prompt = 'Что связывает: ' + e.a + ' и ' + e.b + '?'; Q.options = shuffle([e.y, ...e.n]); Q.answer = e.y; }
    else { const near = others.filter(x => x.g === 'nitx' && (x.a === e.a || x.b === e.a)).map(x => x.a === e.a ? x.b : x.a);
      Q.kind = 'Красная нить: куда она ведёт?'; Q.prompt = e.a + '. Нить: «' + e.s + '». К чему она ведёт?'; Q.options = pickDistr(e.b, [others.filter(x => x.g === 'nit' && x.sh !== e.a && !near.includes(x.sh)).map(x => x.sh)]); Q.answer = e.b; }
  } else if (e.t === 'art' && e.g === 'nitc') {
    const ls = others.filter(x => x.g === 'nitc'); Q.reveal = e.name + ' — ' + e.w; Q.fact = e.fact; Q.typed = false;
    if (F === 1) { Q.kind = 'Город и вода'; Q.prompt = 'У какой воды стоит город?'; Q.big = e.name; Q.options = pickDistr(e.w, [[...new Set(ls.map(x => x.w))].filter(w => !w.includes(e.w) && !e.w.includes(w))]); Q.answer = e.w; }
    else if (F === 2) { Q.kind = 'Город и событие'; Q.prompt = e.e + '. В каком это городе?'; Q.options = pickDistr(e.name, [ls.map(x => x.name)]); Q.answer = e.name; }
    else { Q.typed = true; Q.kind = F === 3 ? 'Вспомни сам' : 'Формат 610: город, вода, событие'; Q.prompt = (F === 3 ? '' : e.e + '. ') + 'У какой реки или моря стоит ' + e.name + '? Напиши.'; Q.keys = e.key.filter(k => k.length > 2); }
  } else if (e.t === 'art' && e.g === 'chem') {
    const cs = others.filter(x => x.g === 'chem');
    Q.reveal = e.name + ' — ' + e.land; Q.fact = e.fact;
    if (F === 1) { Q.kind = 'Узнай место'; Q.typed = false; Q.img = e.img; Q.prompt = 'Что это за место?'; Q.options = pickDistr(e.name, [cs.map(x => x.name)]); Q.answer = e.name; }
    else if (F === 2) { Q.kind = 'Где это?'; Q.typed = false; Q.prompt = e.name + '. Где это?'; Q.options = pickDistr(e.land, [cs.map(x => x.land)]); Q.answer = e.land; }
    else if (F === 3) { Q.kind = 'Вспомни сам'; Q.prompt = 'Узнай место по примете: ' + e.clue3 + '. Напиши название.'; Q.keys = e.key; }
    else { Q.kind = 'Формат 610: узнай по рисунку'; Q.img = e.img.replace('.jpg', '_p.jpg'); Q.prompt = 'Что здесь нарисовано? Напиши название.'; Q.keys = e.key; }
  } else if (e.t === 'art' && e.g === 'stih') {
    const ps = others.filter(x => x.g === 'stih' && x.auth !== e.auth); Q.reveal = '«' + e.name + '» — ' + e.auth; Q.fact = e.fact;
    if (F === 1) { Q.kind = 'Чьи это стихи?'; Q.typed = false; Q.big = e.s; Q.prompt = 'Кто их написал?'; Q.options = pickDistr(e.auth, [[...new Set(ps.map(x => x.auth))]]); Q.answer = e.auth; }
    else if (F === 2) { Q.kind = 'Узнай стихотворение'; Q.typed = false; Q.big = e.s2; Q.prompt = 'Откуда эти строки?'; Q.options = pickDistr(e.name, [ps.map(x => x.name)]); Q.answer = e.name; }
    else if (F === 3 && e.key[0].length > 2) { Q.kind = 'Вспомни сам'; Q.big = e.s; Q.prompt = 'Кто написал эти стихи? Напиши фамилию.' + (/перевод/.test(e.auth) ? ' Нужен автор, а не переводчик.' : ''); Q.keys = e.key; }
    else { Q.kind = 'Формат 610: пропуск в стихах'; Q.big = e.gap; Q.prompt = 'Верни пропущенное слово.'; Q.keys = e.wk; }
  } else if (e.t === 'art' && e.g === 'kunst') {
    const ks = others.filter(x => x.g === 'kunst'), near = ks.filter(x => x.sh === e.sh), grp = near.map(x => x.name); Q.reveal = e.name + ' — ' + e.def[0].toLowerCase() + e.def.slice(1); Q.fact = e.fact;
    if (F === 1) { Q.kind = 'Кунсткамера слов: что это значит?'; Q.typed = false; Q.img = e.img; Q.prompt = 'Что значит слово:'; Q.big = e.name; Q.options = pickDistr(e.def, [near.map(x => x.def), ks.map(x => x.def)]); Q.answer = e.def; }
    else if (F === 2) { Q.kind = 'Кунсткамера слов: какое это слово?'; Q.typed = false; Q.prompt = e.def + '. Какое это слово?'; Q.options = pickDistr(e.name, [grp, ks.map(x => x.name)]); Q.answer = e.name; }
    else if (F === 4 && e.sh < 3) { Q.kind = 'Формат 610: слова одной группы'; Q.typed = false; Q.prompt = 'Какое слово из той же группы?'; Q.big = shuffle(grp).slice(0, 3).join(', '); Q.options = pickDistr(e.name, [ks.filter(x => x.sh < 3 && x.sh !== e.sh).map(x => x.name)]); Q.answer = e.name; }
    else { Q.kind = 'Вспомни слово'; Q.img = F === 3 ? e.img : ''; Q.prompt = e.def + '. Напиши это слово.'; Q.keys = e.key; }
  } else if (e.t === 'art' && e.g === 'dnev') {
    const ds = others.filter(x => x.g === 'dnev'); Q.reveal = e.name + ' — ' + e.why; Q.fact = e.fact;
    if (F === 1) { Q.kind = 'Дневник великих'; Q.typed = false; Q.img = e.img; Q.big = e.m; Q.prompt = 'К кому обращается учитель?'; Q.options = pickDistr(e.name, [ds.filter(x => x.grp === e.grp).map(x => x.name), ds.map(x => x.name)]); Q.answer = e.name; }
    else if (F === 2) { Q.kind = 'Почему это смешно?'; Q.typed = false; Q.big = e.rem; Q.prompt = e.name + '. На чём держится шутка?'; Q.options = pickDistr(e.why, [e.w]); Q.answer = e.why; }
    else { Q.kind = F === 3 ? 'Вспомни сам' : 'Формат 610: узнай по приметам'; Q.img = F === 3 ? e.img : ''; Q.prompt = e.clue3 + '. Кто это? Напиши.'; Q.keys = e.key; }
  } else if (e.t === 'art') {
    const ms = others.filter(x => x.t === 'art' && x.g !== 'vase' && x.g !== 'mon' && x.g !== 'walk' && x.g !== 'style' && x.g !== 'trav' && x.g !== 'zone' && x.g !== 'lw' && x.g !== 'slov' && x.g !== 'voda' && x.g !== 'dsh' && x.g !== 'ul' && x.g !== 'er' && x.g !== 'reka' && x.g !== 'lmon' && x.g !== 'comp' && x.g !== 'nit' && x.g !== 'nitx' && x.g !== 'nitc' && x.g !== 'opera' && x.g !== 'chem' && x.g !== 'stih' && x.g !== 'dnev' && x.g !== 'kunst'), same = ms.filter(x => x.g === e.g), hasImg = !!imgSrc(e.img);
    const tw = e.auth ? '«' + e.name + '» — ' + e.auth : e.name;
    Q.reveal = tw; Q.fact = e.fact;
    if (F === 1 && hasImg) { Q.kind = 'Экспертиза'; Q.typed = false; Q.img = e.img; Q.prompt = 'Что изображено?'; Q.options = pickDistr(e.name, [same.map(x => x.name), ms.map(x => x.name)]); Q.answer = e.name; }
    else if (F <= 2 && e.auth) { Q.kind = 'Кто автор?'; Q.typed = false; Q.prompt = 'Кто автор?'; Q.big = '«' + e.name + '»'; Q.options = pickDistr(e.auth, [ms.map(x => x.auth).filter(Boolean)]); Q.answer = e.auth; }
    else if (F <= 2 && e.city && hasImg) { Q.kind = 'Где это?'; Q.typed = false; Q.img = e.img; Q.prompt = 'В каком городе это?'; Q.options = pickDistr(e.city, [ms.map(x => x.city).filter(Boolean)]); Q.answer = e.city; }
    else if (F <= 2) { Q.kind = 'Узнай сюжет'; Q.typed = false; Q.prompt = (e.story || e.fact.split('. ')[0] + '.') + ' Что это?'; Q.options = pickDistr(e.name, [same.map(x => x.name), ms.map(x => x.name)]); Q.answer = e.name; }
    else if (F === 4 && e.auth) { Q.kind = 'Формат 610: назови автора'; Q.prompt = 'Кто автор произведения «' + e.name + '»? Напиши фамилию.'; Q.keys = e.akey; }
    else if (e.story) { Q.kind = 'Сюжет → название'; Q.prompt = e.story + ' Как называется произведение? Напиши.'; Q.img = F === 3 ? e.img : ''; Q.keys = e.key; }
    else { Q.kind = 'Вспомни сам'; Q.img = e.img; Q.prompt = hasImg ? 'Что это? Напиши название.' : e.fact.split('. ')[0] + '. Что это? Напиши.'; Q.keys = e.key; }
  } else if (e.t === 'term') {
    const ts = others.filter(x => x.t === 'term');
    Q.reveal = e.name + ' — ' + e.def; Q.fact = e.fact;
    if (F === 1) { Q.kind = 'Понятие → определение'; Q.typed = false; Q.img = e.img; Q.prompt = 'Что значит:'; Q.big = e.name; Q.options = pickDistr(e.def, [ts.map(x => x.def)]); Q.answer = e.def; }
    else if (F === 2) { Q.kind = 'Определение → понятие'; Q.typed = false; Q.prompt = e.def + '. Кто это?'; Q.options = pickDistr(e.name, [ts.map(x => x.name)]); Q.answer = e.name; }
    else { Q.kind = F === 4 ? 'Формат 610: назови' : 'Вспомни сам'; Q.prompt = e.def + '. Кто это? Напиши.'; Q.img = F === 3 ? e.img : ''; Q.keys = e.key; }
  } else if (e.t === 'phrase') {
    Q.reveal = e.phrase + ' — ' + e.mean; Q.fact = e.fact;
    if (F === 1) { Q.kind = 'Пойми выражение'; Q.prompt = 'Что значит:'; Q.big = '«' + e.phrase + '»'; Q.sub = e.sent; Q.options = pickDistr(e.mean, [others.map(x => x.mean)]); Q.answer = e.mean; }
    else if (F === 2) { Q.kind = 'Найди выражение'; Q.prompt = 'Какое выражение значит: «' + e.mean + '»?'; Q.options = pickDistr(e.phrase, [others.map(x => x.phrase)]); Q.answer = e.phrase; }
    else if (F === 4) { Q.kind = 'Примени'; Q.prompt = 'Допиши пропущенное слово:'; Q.big = maskSent(e); Q.keys = e.key; }
    else { Q.kind = 'Вспомни слово'; Q.prompt = e.mean[0].toUpperCase() + e.mean.slice(1) + '. Допиши:'; Q.big = e.gap.replace(/\[.+?\]/, '…'); Q.keys = e.key; }
  }
  return Q;
}
function maskSent(e) {
  const st = norm(e.blank).slice(0, Math.max(3, e.blank.length - 2));
  let done = false;
  const s = e.sent.replace(/[А-Яа-яЁё\-]+/g, w => { if (!done && norm(w).startsWith(st)) { done = true; return '…'; } return w; });
  return done ? s : e.gap.replace(/\[.+?\]/, '…');
}
const razy = n => n + ' ' + (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'раза' : 'раз');
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;

/* ---------- запись результата ---------- */
function grade(id, ok, F) {
  const t = TODAY(); const r = S.ex[id] || { b: 1, d: t, ok: 0, bad: 0 };
  const from = r.b;
  if (ok) { r.b = Math.min(5, r.b + 1); r.ok++; r.bs = 0; r.rep = 0; r.d = plan(id, BOX[r.b].i, t); }
  else { r.b = r.b <= 2 ? 1 : r.b - 2; r.bad++; r.bs = (r.bs || 0) + 1; r.rep = 1; r.d = t + 1;
    const e = EXM[id];
    if (r.bs >= 2 && e.work && e.h === 'lit') S.flags[bookKey(e)] = t;
  }
  r.l = t; r.f = F; r.at = Date.now(); S.ex[id] = r;
  return { from, to: r.b };
}
function afterSession(results) {
  // ветка ремонта квиза: 3+ ошибочных экспоната одного квиза → квиз на повтор завтра
  const t = TODAY(); const bad = results.filter(x => !x.ok).map(x => x.id);
  C.quizzes.forEach(q => { if (!S.qz[q.id]) return; const n = q.ex.filter(i => bad.includes(i)).length;
    if (n >= 3 && S.qz[q.id].d > t + 1) { S.qz[q.id].d = t + 1; S.qz[q.id].rp = 1; } });
}
function rateQuiz(qid, rate, missed) {
  const t = TODAY(); const q = QZM[qid];
  const r = S.qz[qid] || { n: 0 }; r.n++; r.at = Date.now(); r.last = t; r.rate = rate; r.rp = 0;
  const steps = { easy: [21, 45, 90], ok: [7, 21, 45], hard: [2, 7, 21] }[rate];
  r.d = plan(qid, steps[Math.min(r.n - 1, 2)], t); S.qz[qid] = r;
  q.ex.forEach(id => { const ex = S.ex[id];
    if (missed.includes(id)) { S.ex[id] = Object.assign(ex || { ok: 0, bad: 0 }, { b: 1, d: t + 1, rep: 1, l: t, at: Date.now(), bad: ((ex && ex.bad) || 0) + 1 }); }
    else if (!ex) { S.ex[id] = { b: 1, d: t + (rate === 'easy' ? 2 : 1), ok: 0, bad: 0, l: t, at: Date.now() }; }
  });
  logDay({ q: qid }); S.pending = null; save();
}

/* ---------- отрисовка ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let view = 'home', inSession = false;
function go(v) { view = v; inSession = false; document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-current', b.dataset.v === v ? 'page' : 'false')); render(); scrollTo(0, 0); }
document.querySelectorAll('nav button').forEach(b => b.onclick = () => go(b.dataset.v));
$('#logo').onclick = () => go('home');
function render() {
  $('#days').textContent = Math.max(0, EXAM - TODAY()) + ' дн.';
  const m = $('#main');
  if (view === 'home') m.innerHTML = homeHTML(); else if (view === 'halls') m.innerHTML = hallsHTML(); else if (view === 'read') m.innerHTML = readHTML(); else if (view === 'cur') m.innerHTML = curHTML();
  bind();
  if (S.pending && QZM[S.pending] && !document.querySelector('.ov')) ratePanel(S.pending);
}
/* записи прогресса только по экспонатам, которые есть в каталоге */
const mine = () => Object.keys(S.ex).filter(i => EXM[i]).map(i => S.ex[i]);
function hallStats(h) {
  const ids = C.ex.filter(e => e.h === h).map(e => e.id); const c = [0, 0, 0, 0, 0, 0];
  ids.forEach(i => { const r = S.ex[i]; c[r ? r.b : 0]++; });
  return { total: ids.length, c };
}
function barHTML(st) {
  if (!st.total) return '<div class="bar"></div>';
  return '<div class="bar">' + [5, 4, 3, 2, 1].map(b => st.c[b] ? `<i style="width:${st.c[b] / st.total * 100}%;background:${BOX[b].c}" title="${BOX[b].n}: ${st.c[b]}"></i>` : '').join('') + '</div>';
}
function legendHTML() { return '<div class="legend">' + [1, 2, 3, 4, 5].map(b => `<span style="--c:${BOX[b].c}">${BOX[b].n}</span>`).join('') + '<span style="--c:#e4d6b4">ещё не знакомы</span></div>'; }
function qcardHTML(item, btnText) {
  const q = item.q;
  return `<div class="qcard"><div class="grow"><span class="tag ${q.where}">${q.where === 'app' ? 'Музей' : 'Docfarm'}</span><span class="tag">${esc(HALLM[q.h].name)}</span><span class="tag">≈${q.min} мин</span>
    <div style="font-size:20px;font-weight:700;margin-top:4px">${esc(q.title)}</div><div class="muted" style="font-size:15px">${esc(item.why)} · ${esc(q.note)}</div></div>
    <button class="btn" data-open="${q.id}">${btnText || 'Открыть'}</button></div>`;
}
function homeHTML() {
  const due = dueExhibits(); const nq = nextQuizzes(); const t = TODAY();
  const gold = mine().filter(r => r.b === 5).length, known = mine().length;
  const todayLog = LOG.days[ds(t)];
  let main;
  if (summerNow()) main = `<h2>Летние каникулы музея</h2><p>Залы отдыхают до 1 сентября. Если очень хочется — можно пройти экскурсию.</p><button class="btn" data-act="start">Экскурсия по желанию</button>`;
  else if (due.list.length) main = `<h2>Экскурсия дня</h2><p class="count">${due.list.length} экспонатов${due.all > due.list.length ? ' (ещё ' + (due.all - due.list.length) + ' подождут до завтра)' : ''} · около ${Math.max(3, Math.round(due.list.length * 0.6))} мин</p><button class="btn big" data-act="start">Начать экскурсию</button>`;
  else main = `<h2>${todayLog && todayLog.n ? 'Экскурсия дня пройдена!' : 'Сегодня повторять нечего'}</h2><p class="count">${known ? 'Все знакомые экспонаты в порядке. Можно открыть новую экспозицию ниже.' : 'Музей пока пустой: экспонаты появляются, когда проходишь квизы. Начни с первой экспозиции ниже.'}</p>`;
  const first = nq[0];
  const fam = FAMILY ? '' : `<div class="panel" style="border-color:var(--warn)"><h2>Подключите семью</h2><p>Чтобы прогресс был общим на всех устройствах и появились картинки, вставьте сюда семейную ссылку (её прислал папа) и нажмите «Подключить».</p>
    <form id="famf" class="typed" style="justify-content:flex-start"><input id="fami" placeholder="https://…/museum/#k=…" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Семейная ссылка"><button class="btn">Подключить</button></form></div>`;
  return fam + `<div class="panel"><div class="hero-row"><div class="grow">${main}</div>
      <div class="kpis" style="flex:0 1 330px"><div class="kpi"><b>${known}</b>экспонатов в музее</div><div class="kpi"><b>${gold}</b>в Золотом зале</div></div></div></div>
    ${first ? `<div class="panel"><h2>${first.why === 'Новая экспозиция' ? 'Новая экспозиция' : 'Зал на сегодня'}</h2>${qcardHTML(first)}
      ${nq.length > 1 ? `<details><summary class="muted" style="cursor:pointer">Следующие в очереди (всего ещё ${nq.length - 1})</summary>${nq.slice(1, 6).map(x => qcardHTML(x)).join('')}</details>` : ''}</div>` : ''}
    <div class="panel"><h2>Залы музея</h2>${legendHTML()}<div class="halls" style="margin-top:12px">${C.halls.map(h => { const st = hallStats(h.id); const has = st.total > 0;
      return `<button class="hall ${has ? '' : 'locked'}" ${has ? `data-hall="${h.id}"` : 'disabled'}><span class="ic">${h.icon}</span><b>${esc(h.name)}</b><span class="sub">${has ? st.total + ' экспонатов · ' + esc(h.sub) : 'Зал готовится'}</span>${has ? barHTML(st) : ''}</button>`; }).join('')}</div></div>`;
}
function hallsHTML() {
  return C.halls.map(h => { const qs = C.quizzes.filter(q => q.h === h.id); const st = hallStats(h.id);
    if (!qs.length) return `<div class="panel"><h2>${h.icon} ${esc(h.name)}</h2><p class="muted">Зал готовится: квизы появятся здесь.</p></div>`;
    return `<div class="panel" id="hall-${h.id}"><h2>${h.icon} ${esc(h.name)}</h2>${barHTML(st)}${legendHTML()}
      ${qs.map(q => { const s = quizStatus(q); const r = S.qz[q.id];
        const why = s.st === 'new' ? (q.after && !s.ready ? 'Откроется завтра — после «' + QZM[q.after].title + '»' : 'Ещё не пройден') : s.st === 'locked' ? 'Сначала — «' + QZM[q.after].title + '»' : s.st === 'due' ? 'Пора повторить · пройден ' + razy(r.n) : 'Пройден ' + razy(r.n) + ' · повтор ' + fmtIn(r.d);
        return qcardHTML({ q, why }, s.st === 'new' || s.st === 'locked' ? 'Открыть' : 'Пройти снова'); }).join('')}</div>`; }).join('');
}
function fmtIn(d) { const n = d - TODAY(); return n <= 0 ? 'сегодня' : n === 1 ? 'завтра' : 'через ' + n + ' дн.'; }
const bookKey = e => (e.work || '') + '|' + (e.auth || '');
function readHTML() {
  const books = {}; C.ex.filter(e => e.h === 'lit' && e.work && e.work !== 'русская народная сказка').forEach(e => { const k = bookKey(e); (books[k] = books[k] || { work: e.work, auth: e.auth, ex: [] }).ex.push(e.id); });
  const list = Object.entries(books).map(([k, b]) => ({ k, ...b, flag: S.flags[k], st: S.books[k] || '', bad: b.ex.reduce((s, i) => s + ((S.ex[i] && S.ex[i].bad) || 0), 0) }));
  list.sort((a, b) => (b.flag ? 1 : 0) - (a.flag ? 1 : 0) || b.bad - a.bad || a.work.localeCompare(b.work, 'ru'));
  const flagged = list.filter(b => b.flag && b.st !== 'fresh');
  return `<div class="panel"><h2>Читальный зал</h2><p class="muted">Книги, из которых в музее есть экспонаты. Если герой книги путается два раза подряд, книга поднимается наверх с пометкой «освежить» — лучше послушать её аудио, чем повторять карточки.</p>
    ${flagged.length ? `<h3 class="flag">Освежить: ${flagged.length}</h3>` : ''}
    ${list.map(b => `<div class="book"><div><b>${esc(b.work)}</b> <span class="muted">${esc(b.auth !== '—' ? b.auth : '')}</span> ${b.flag && b.st !== 'fresh' ? '<span class="flag">· освежить</span>' : ''}<div class="muted" style="font-size:13px">${b.ex.map(i => esc(EXM[i].name || EXM[i].title || '')).filter(Boolean).join(', ')}</div></div>
      <div class="seg" data-book="${esc(b.k)}">${[['', 'не знаю'], ['want', 'хочу послушать'], ['done', 'читал/слушал'], ['fresh', 'освежил']].map(([v, l]) => `<button data-st="${v}" aria-pressed="${b.st === v}">${l}</button>`).join('')}</div></div>`).join('')}</div>`;
}
function curHTML() {
  const t = TODAY(); const days = []; for (let i = 27; i >= 0; i--) { const k = ds(t - i); days.push({ k, d: LOG.days[k] || { m: 0, n: 0, ok: 0, q: [] } }); }
  const week = days.slice(-7); const wMin = week.reduce((s, x) => s + x.d.m, 0), wN = week.reduce((s, x) => s + x.d.n, 0), wOk = week.reduce((s, x) => s + x.d.ok, 0), wQ = week.reduce((s, x) => s + x.d.q.length, 0);
  const maxM = Math.max(10, ...days.map(x => x.d.m));
  const hard = Object.entries(S.ex).filter(([i, r]) => r.bad > 0 && EXM[i]).sort((a, b) => b[1].bad - a[1].bad || a[1].b - b[1].b).slice(0, 12);
  const up = []; for (let i = 1; i <= 7; i++) up.push(mine().filter(r => r.d === t + i).length);
  const phase = t < SUMMER[0] ? 'Набор экспонатов (до лета 2027)' : t <= SUMMER[1] ? 'Лето: пауза' : t < REV_START ? 'Реставрация и расширение (4 класс)' : t <= REV_END ? 'Генеральная ревизия: каждый экспонат — финальное вспоминание' : 'Финиш: только смешанные задания в формате 610';
  let kop = null; try { kop = JSON.parse(localStorage.getItem('museum-kopiya') || 'null'); } catch (e) {}
  return `<div class="panel"><h2>Проверка и сброс</h2>${TEST ? '<p>Режим проверки включён. Проходите что угодно, потом нажмите «Закончить и сбросить» наверху.</p>' : `<p>Хотите пройти квиз сами? Включите режим проверки: в прогресс Саши ничего не запишется, а в конце всё вернётся как было.</p><p><button class="btn" id="tstart">Включить режим проверки</button></p>
    <p class="muted">Один квиз, пройденный или только начатый, сбрасывается ниже, в таблице «Квизы».</p><p style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn ghost small" id="rall">Сбросить весь прогресс</button>${kop ? `<button class="btn ghost small" id="rback">Вернуть последний сброс: ${esc(kop.t)}</button>` : ''}</p>`}</div>
  <div class="panel"><h2>Кабинет куратора</h2><p class="muted">Этап: <b>${phase}</b>. До экзамена ${EXAM - t} дн. Данные: ${mode === 'cloud' ? 'общая база — одинаково на всех устройствах' : FAMILY ? 'пока только это устройство (нет связи)' : 'нет семейной ссылки — прогресс только на этом устройстве'}.</p>
    <div class="kpis"><div class="kpi"><b>${Math.round(wMin)}</b>минут за 7 дней</div><div class="kpi"><b>${wN ? Math.round(wOk / wN * 100) + '%' : '—'}</b>верных в экскурсиях (${wN})</div><div class="kpi"><b>${wQ}</b>квизов за 7 дней</div><div class="kpi"><b>${mine().length}/${C.ex.length}</b>экспонатов знакомо</div></div>
    <h3>Минуты по дням (4 недели)</h3><div class="spark">${days.map(x => `<i class="${x.d.m ? '' : 'z'}" style="height:${Math.max(3, x.d.m / maxM * 100)}%" title="${x.k}: ${x.d.m} мин, ${x.d.n} экспонатов, квизы: ${x.d.q.length}"></i>`).join('')}</div>
    <h3>Залы</h3><table><tr><th>Зал</th><th>Знакомо</th><th>Выставка и выше</th><th>Золото</th><th>Верных всего</th></tr>${C.halls.map(h => { const ids = C.ex.filter(e => e.h === h.id).map(e => e.id); if (!ids.length) return ''; const rs = ids.map(i => S.ex[i]).filter(Boolean); const ok = rs.reduce((s, r) => s + r.ok, 0), bad = rs.reduce((s, r) => s + r.bad, 0);
      return `<tr><td>${esc(h.name)}</td><td>${rs.length}/${ids.length}</td><td>${rs.filter(r => r.b >= 3).length}</td><td>${rs.filter(r => r.b === 5).length}</td><td>${ok + bad ? Math.round(ok / (ok + bad) * 100) + '%' : '—'}</td></tr>`; }).join('')}</table>
    <h3>Трудные экспонаты</h3>${hard.length ? `<table><tr><th>Экспонат</th><th>Ошибок</th><th>Ступень</th><th>Следующая встреча</th></tr>${hard.map(([i, r]) => `<tr><td>${esc(label(EXM[i]))}</td><td>${r.bad}</td><td>${BOX[r.b].n}</td><td>${fmtIn(r.d)}</td></tr>`).join('')}</table>` : '<p class="muted">Пока нет.</p>'}
    <h3>Нагрузка на неделю вперёд</h3><p>${up.map((n, i) => `<span class="tag">${['завтра', '+2', '+3', '+4', '+5', '+6', '+7'][i]}: ${n}</span>`).join(' ')}</p>
    <h3>Квизы</h3><table><tr><th>Квиз</th><th>Пройден</th><th>Оценка</th><th>Повтор</th></tr>${C.quizzes.map(q => { const r = S.qz[q.id]; return `<tr><td>${esc(q.title)}${r || begun(q.id) ? `<br><button class="btn ghost small" data-forget="${q.id}" aria-label="Сбросить: ${esc(q.title)}">Сбросить</button>` : ''}</td><td>${r ? razy(r.n) + ', ' + ds(r.last) : begun(q.id) ? 'начат' : '—'}</td><td>${r ? { easy: 'легко', ok: 'с ошибками', hard: 'трудно' }[r.rate] : ''}</td><td>${r ? fmtIn(r.d) : ''}</td></tr>`; }).join('')}</table>
    ${FAMILY ? `<h3>Семейная полка стихов</h3><p>Стихи под охраной видны только по семейной ссылке. Выберите файл полки, и он сохранится в семейной базе.</p><p><input type="file" id="polkaf" accept=".json,application/json" aria-label="Файл полки"></p><p class="muted" id="polkas" role="status"></p>
    <h3>Семейная полка «Дневника великих»</h3><p>Рисунки Виктора Чижикова видны только по семейной ссылке. Выберите файл полки один раз, и в квизе откроется «Зал Чижикова».</p><p><input type="file" id="dnevf" accept=".json,application/json" aria-label="Файл полки «Дневника великих»"></p><p class="muted" id="dnevs" role="status"></p>
    <h3>Кино для «Кунсткамеры слов»</h3><p>Озвученный диафильм виден только по семейной ссылке. Выберите файл фильма один раз, и в выпуске «Ночь перед Рождеством» появится «Кино у деда Матвея».</p><p><input type="file" id="kinof" accept=".json,application/json" aria-label="Файл фильма для «Кунсткамеры слов»"></p><p class="muted" id="kinos" role="status"></p>` : ''}
    <h3>Настройки</h3><label><input type="checkbox" data-set="freeze" ${S.settings.freeze ? 'checked' : ''}> Летняя пауза 1 июня – 31 августа 2027 (интервалы замораживаются)</label></div>`;
}
function label(e) { return e.t === 'event' ? e.date + ' — ' + e.name : e.t === 'order' ? e.a + ' / ' + e.b : e.t === 'phrase' ? e.phrase : e.t === 'poem' ? e.title + ' (' + e.auth + ')' : e.t === 'work' ? e.work + ' — ' + e.auth : e.t === 'writer' ? e.name : e.name + ' — ' + e.work; }

function bind() {
  const ff = document.getElementById('famf'); if (ff) ff.onsubmit = ev => { ev.preventDefault(); connectFamily(document.getElementById('fami').value); };
  const df = document.getElementById('dnevf'); if (df) df.onchange = () => df.files[0] && putDnev(df.files[0]);
  const kf = document.getElementById('kinof'); if (kf) kf.onchange = () => kf.files[0] && putKino(kf.files[0]);
  const pf = document.getElementById('polkaf'); if (pf) pf.onchange = () => pf.files[0] && putPolka(pf.files[0]);
  document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openQuiz(b.dataset.open));
  document.querySelectorAll('[data-act="start"]').forEach(b => b.onclick = startSession);
  document.querySelectorAll('[data-hall]').forEach(b => b.onclick = () => { go('halls'); const el = document.getElementById('hall-' + b.dataset.hall); if (el) el.scrollIntoView({ behavior: 'smooth' }); });
  document.querySelectorAll('.seg button').forEach(b => b.onclick = () => { const k = b.parentElement.dataset.book; S.books[k] = b.dataset.st; if (b.dataset.st === 'fresh' || b.dataset.st === 'done') delete S.flags[k]; save(); render(); });
  const on = (i, f) => { const e = document.getElementById(i); if (e) e.onclick = f; }; on('tstart', testStart); on('rall', () => askReset('')); on('rback', unforget);
  document.querySelectorAll('[data-forget]').forEach(b => b.onclick = () => askReset(b.dataset.forget));
  document.querySelectorAll('[data-set]').forEach(c => c.onchange = () => { S.settings[c.dataset.set] = c.checked; save(); });
}

/* ---------- внешний квиз и самооценка ---------- */
function openQuiz(qid) {
  const q = QZM[qid];
  if (q.where === 'app') { S.pending = qid; save(); location.href = q.url; return; }
  try { window.open(q.url, '_blank', 'noopener'); } catch (e) {}
  S.pending = qid; save(); ratePanel(qid, true);
}
function ratePanel(qid, justOpened) {
  const q = QZM[qid]; let rate = null; const missed = new Set();
  const ov = document.createElement('div'); ov.className = 'ov';
  ov.innerHTML = `<div class="panel" role="dialog" aria-modal="true"><h2>${justOpened ? 'Квиз открылся в новой вкладке' : 'Как прошёл квиз?'}</h2>
    <p><b>${esc(q.title)}</b><br><span class="muted">${justOpened ? 'Пройди его и возвращайся сюда — отметим, как получилось. Если вкладка не открылась: ' : 'Ссылка: '}<a href="${esc(q.url)}" target="_blank" rel="noopener">открыть квиз</a></span></p>
    <h3>Как получилось?</h3><div class="rates">${[['easy', '😀 Легко'], ['ok', '🤔 Были ошибки'], ['hard', '😓 Трудно']].map(([v, l]) => `<button data-r="${v}" aria-pressed="false">${l}</button>`).join('')}</div>
    <h3>На ком споткнулся? <span class="muted" style="font-size:15px;font-weight:400">(нажми — эти экспонаты придут на ремонт завтра)</span></h3>
    <div class="chips">${q.ex.map(i => `<button class="chip" data-x="${i}" aria-pressed="false">${esc(short(EXM[i]))}</button>`).join('')}</div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px"><button class="btn" id="rsave" disabled>Записать в журнал</button><button class="btn ghost" id="rlater">Ещё не прошёл</button></div></div>`;
  document.body.appendChild(ov);
  ov.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { rate = b.dataset.r; ov.querySelectorAll('[data-r]').forEach(x => x.setAttribute('aria-pressed', x === b)); ov.querySelector('#rsave').disabled = false; });
  ov.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { const on = !missed.has(b.dataset.x); on ? missed.add(b.dataset.x) : missed.delete(b.dataset.x); b.setAttribute('aria-pressed', on); });
  ov.querySelector('#rsave').onclick = () => { rateQuiz(qid, rate, [...missed]); ov.remove(); toast('Записано! Экспонаты «' + q.title + '» в музее.'); render(); };
  ov.querySelector('#rlater').onclick = () => { S.pending = null; save(); ov.remove(); };
}
function short(e) { return e.t === 'event' ? e.name : e.t === 'order' ? e.a + ' или ' + e.b : e.t === 'phrase' ? e.phrase : e.t === 'poem' ? e.title : e.t === 'work' ? e.work : e.name; }
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 3500); }

/* ---------- экскурсия ---------- */
let SES = null;
function startSession() {
  const due = dueExhibits();
  if (!due.list.length) { toast('Сегодня повторять нечего'); return; }
  SES = { ids: due.list, i: 0, res: [], t0: Date.now() }; inSession = true; showQ();
}
function showQ() {
  const id = SES.ids[SES.i]; const r = S.ex[id]; const Q = question(id, r.b); SES.Q = Q; SES.answered = false;
  const m = $('#main');
  m.innerHTML = `<div class="stage"><div class="dots">${SES.ids.map((x, k) => `<i class="${k < SES.res.length ? (SES.res[k].ok ? 'ok' : 'bad') : k === SES.i ? 'cur' : ''}"></i>`).join('')}</div>
    <div class="panel qbox"><div class="kind">${esc(HALLM[Q.e.h].icon + ' ' + HALLM[Q.e.h].name)} · ${esc(Q.kind)} · ступень «${BOX[r.b].n}»${r.rep ? ' · ремонт' : ''}</div>
    <div class="prompt">${esc(Q.prompt)}</div>${Q.big ? `<div class="big">${esc(Q.big)}</div>` : ''}${Q.sub ? `<div class="muted" style="font-style:italic">${esc(Q.sub)}</div>` : ''}
    ${imgSrc(Q.img) ? `<div><img src="${esc(imgSrc(Q.img))}" alt=""></div>` : ''}${Q.lines ? `<pre>${esc(Q.lines)}</pre>` : ''}
    ${Q.typed ? `<form class="typed" id="tf"><input id="ti" ${Q.exact ? 'inputmode="numeric" maxlength="4"' : ''} autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="напиши ответ" aria-label="Ответ"><button class="btn">Проверить</button></form><div style="margin-top:8px"><button class="btn ghost small" id="idk">Не помню</button></div>`
      : `<div class="opts">${Q.options.map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join('')}</div>`}
    <div id="fbx"></div></div></div>`;
  if (Q.typed) { const inp = $('#ti'); inp.focus(); $('#tf').onsubmit = ev => { ev.preventDefault(); if (inp.value.trim()) answer(Q.exact ? inp.value.replace(/\D/g, '') === Q.exact : typedOk(inp.value, Q.keys), inp.value); }; $('#idk').onclick = () => answer(false, ''); }
  else document.querySelectorAll('.opt').forEach(b => b.onclick = () => { const v = Q.options[+b.dataset.k]; document.querySelectorAll('.opt').forEach(x => { x.disabled = true; if (Q.options[+x.dataset.k] === Q.answer) x.classList.add('right'); }); if (v !== Q.answer) b.classList.add('wrong'); answer(v === Q.answer, v); });
}
function answer(ok, given) {
  if (SES.answered) return; SES.answered = true; const Q = SES.Q;
  const mv = grade(Q.id, ok, Q.F); SES.res.push({ id: Q.id, ok, mv });
  if (Q.typed) { const f = $('#tf'); f.querySelectorAll('input,button').forEach(x => x.disabled = true); $('#idk').disabled = true; }
  const moveTxt = mv.to > mv.from ? `Экспонат переезжает: ${BOX[mv.from].n} → <b style="display:inline">${BOX[mv.to].n}</b>` : mv.to < mv.from ? `Экспонат отправлен на ступень «${BOX[mv.to].n}» — завтра встретимся снова` : 'Завтра встретимся снова';
  $('#fbx').innerHTML = `<div class="fb ${ok ? 'ok' : 'bad'}"><b>${ok ? 'Верно!' : 'Правильный ответ: ' + esc(Q.reveal)}</b>${ok ? esc(Q.reveal) + '<br>' : ''}${Q.fact ? esc(Q.fact) + '<br>' : ''}<span class="muted" style="font-size:.9em">${moveTxt}</span></div>
    <div style="margin-top:14px"><button class="btn big" id="nx">${SES.i + 1 < SES.ids.length ? 'Дальше' : 'Закончить экскурсию'}</button></div>`;
  save(); const nx = $('#nx'); nx.focus(); nx.onclick = () => { SES.i++; SES.i < SES.ids.length ? showQ() : endSession(); };
}
function endSession() {
  const min = Math.min(30, (Date.now() - SES.t0) / 60000); const ok = SES.res.filter(x => x.ok).length;
  logDay({ m: min, n: SES.res.length, ok }); afterSession(SES.res); save(); inSession = false;
  const up = SES.res.filter(x => x.mv.to > x.mv.from), gold = SES.res.filter(x => x.mv.to === 5 && x.mv.from === 4);
  $('#main').innerHTML = `<div class="stage"><div class="panel" style="text-align:center"><h2>Экскурсия окончена!</h2>
    <p style="font-size:22px">Верно ${ok} из ${SES.res.length}${gold.length ? ` · <b>${gold.length}</b> в Золотом зале!` : ''}</p>
    ${up.length ? `<h3>Переехали выше</h3><div class="moves">${up.map(x => `<span class="mv">${esc(short(EXM[x.id]))}: ${BOX[x.mv.to].n}</span>`).join('')}</div>` : ''}
    ${SES.res.some(x => !x.ok) ? `<h3>На ремонт завтра</h3><div class="moves">${SES.res.filter(x => !x.ok).map(x => `<span class="mv">${esc(short(EXM[x.id]))}</span>`).join('')}</div>` : ''}
    <button class="btn big" id="home">В музей</button></div></div>`;
  $('#home').onclick = () => go('home');
}

/* ---------- старт ---------- */
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.pending && !document.querySelector('.ov') && !inSession) render(); });
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
testBar(); initStore();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
