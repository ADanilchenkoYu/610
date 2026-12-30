'use strict';
/* Кино у деда Матвея: озвученный диафильм. Рисунков и звука в репозитории нет: строка базы «код-kino-<выпуск>» — описание, «код-kino-<выпуск>-m-<имя>» — рисунок, надпись или кусок звука.
   Без семейной ссылки раздел не появляется. Плёнка скачивается один раз и лежит в Cache Storage «museum-private». */
window.KINO = (box, id, tales, st, save, hush) => {
  const URLB = 'https://akunilczueybkyoaiksa.supabase.co/rest/v1/rpc/museum_get', KEY = 'sb_publishable_FTw98SWhHvXRiRuIHdfJPg_zZ8DOPsU', PC = 'museum-private';
  let fam = null, J = null, dead = false, raf = 0, load = null, au = null, ded = null, L = null, cur = -1; const U = {};
  try { const x = location.hash.match(/k=([A-Za-z0-9_-]{16,})/); fam = (x && x[1]) || localStorage.getItem('museum-family'); } catch (e) {}
  const ck = n => new URL('../__kino-' + id + '-' + n, location.href.split('#')[0]).href, $ = s => box.querySelector(s);
  const get = async p => { const r = await fetch(URLB, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_id: fam + '-kino-' + id + p }) }); if (!r.ok) throw new Error(r.status); return r.json(); };
  const ok = j => !!(j && j.kind === 'kino' && j.tl && j.media && j.rev);
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, mm = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const api = { stop() { dead = true; cancelAnimationFrame(raf); if (au) au.pause(); if (ded) ded.pause(); Object.values(U).forEach(u => URL.revokeObjectURL(u)); document.removeEventListener('keydown', keys); document.removeEventListener('fullscreenchange', full); document.documentElement.classList.remove('kfix'); }, pause() { if (au) au.pause(); if (ded) ded.pause(); } };
  let c = null;
  (async () => {
    if (!fam) return; try { c = await caches.open(PC); } catch (e) {}
    let was = null; try { const r = c && await c.match(ck('film')); if (r) was = await r.json(); } catch (e) {}
    try { const j = await get(''); if (ok(j)) J = j; } catch (e) {}
    if (J && c) { if (!was || was.rev !== J.rev) { for (const k of await c.keys()) if (k.url.startsWith(ck('m-'))) await c.delete(k); await c.put(ck('film'), new Response(JSON.stringify(J), { headers: { 'Content-Type': 'application/json' } })).catch(() => {}); } }
    J = J || (ok(was) ? was : null); if (!J || dead) return; draw();
  })();
  async function blob(n) {
    try { const r = c && await c.match(ck('m-' + n)); if (r) return r.blob(); } catch (e) {}
    for (let t = 0; ; t++) try { const j = await get('-m-' + n); if (!j || !j.b) throw new Error('нет ' + n); const s = atob(j.b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
      const b = new Blob([u], { type: J.media[n] }); if (c) await c.put(ck('m-' + n), new Response(b, { headers: { 'Content-Type': J.media[n] } })).catch(() => {}); return b; } catch (e) { if (t > 1 || dead) throw e; await new Promise(r => setTimeout(r, 700 * (t + 1))); }
  }
  const url = async n => U[n] || (U[n] = URL.createObjectURL(await blob(n)));
  function draw() {
    box.innerHTML = `<h2>Кино у деда Матвея</h2><p class="sub">«${J.t}». Старый диафильм заговорил на разные голоса. ${Math.round(J.T / 60)} минут.</p><p><button class="btn q" id="kded">Послушать деда Матвея</button></p>
    <div class="kino"><div class="kv"><div class="kl"><img class="kf" alt=""><img class="kt" alt=""></div><div class="kl"><img class="kf" alt=""><img class="kt" alt=""></div><button class="kbig" aria-label="Смотреть фильм"><span>Смотреть</span></button></div>
    <div class="kb"><button class="kp" aria-label="Смотреть">▶</button><button class="kprev" aria-label="Прошлый кадр">‹</button><button class="knext" aria-label="Следующий кадр">›</button><input type="range" min="0" max="${J.T}" step="1" value="0" aria-label="Место в фильме"><span class="ktm">0:00</span><button class="kfull" aria-label="Во весь экран">⛶</button></div></div><p class="kmsg" role="status"></p><div class="ktale" hidden></div>`;
    box.hidden = false; L = [...box.querySelectorAll('.kl')]; L.forEach(l => l.style.opacity = 0);
    url('f1').then(async u => { if (cur < 0) { L[0].children[0].src = u; L[0].children[1].src = await url('t1'); L[0].style.opacity = 1; } }).catch(() => {});
    $('.kbig').onclick = $('.kp').onclick = toggle; $('.kprev').onclick = () => jump(-1); $('.knext').onclick = () => jump(1); $('.kfull').onclick = fs; $('.kv').onclick = e => { if (!e.target.closest('button') && au) toggle(); };
    $('input').oninput = e => { if (au) { au.currentTime = +e.target.value; paint(); } };
    $('#kded').onclick = async e => { const b = e.currentTarget; if (ded && !ded.paused) return ded.pause(); hush(); if (au) au.pause(); try { if (!ded) { ded = new Audio(await url('ded')); ded.onplay = () => b.textContent = 'Пауза'; ded.onpause = ded.onended = () => b.textContent = 'Послушать деда Матвея'; } await ded.play(); } catch (x) { if (!dead) say('Не получилось, нажми ещё раз.'); } };
    document.addEventListener('keydown', keys); document.addEventListener('fullscreenchange', full); tale();
  }
  const say = t => { const e = $('.kmsg'); if (e) e.textContent = t; };
  /* вся плёнка сразу, по четыре куска; потом фильм идёт и без интернета */
  function film() {
    if (load) return load; const names = Object.keys(J.media).filter(n => n !== 'ded'), q = names.slice(), B = {}; let n = 0;
    const work = async () => { while (q.length && !dead) { const k = q.shift(); if (k[0] === 'a') B[k] = await blob(k); else await url(k); n++; say(`Дед Матвей заряжает плёнку: ${Math.round(n / names.length * 100)} %`); } };
    return load = Promise.all([work(), work(), work(), work()]).then(() => { if (dead) return; U.zvuk = URL.createObjectURL(new Blob([...Array(J.na)].map((_, i) => B['a' + i]), { type: 'audio/mpeg' }));
      au = new Audio(U.zvuk); au.onplay = () => { state(); loop(); }; au.onpause = state; au.onended = () => { state(); if (!st().kino) { st().kino = 1; save(); } if (document.fullscreenElement) document.exitFullscreen(); document.documentElement.classList.remove('kfix'); tale(); $('.ktale').scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' }); }; say(''); }).catch(e => { load = null; throw e; });
  }
  async function toggle() {
    if (au) { if (au.paused) { hush(); if (ded) ded.pause(); if (au.ended) au.currentTime = 0; au.play().catch(() => say('Нажми ещё раз.')); } else au.pause(); return; }
    if (load) return; hush(); if (ded) ded.pause(); $('.kbig span').textContent = 'Заряжаю…';
    try { await film(); if (dead) return; await au.play(); } catch (e) { if (dead) return; $('.kbig span').textContent = 'Смотреть'; say(au ? 'Плёнка готова. Нажми «Смотреть».' : 'Плёнка не загрузилась. Проверь интернет и нажми ещё раз.'); }
  }
  function state() { const p = !au.paused; $('.kp').textContent = p ? '❚❚' : '▶'; $('.kp').setAttribute('aria-label', p ? 'Пауза' : 'Смотреть'); $('.kbig').hidden = p; $('.kbig span').textContent = au.currentTime > 1 && !au.ended ? 'Дальше' : 'Смотреть'; }
  function loop() { cancelAnimationFrame(raf); const f = () => { if (dead) return; paint(); if (!au.paused) raf = requestAnimationFrame(f); }; f(); }
  const XF = .7;
  function put(l, i, t) { const [s, e, z] = J.tl[i], f = l.children[0]; if (l.dataset.i !== String(i)) { l.dataset.i = i; f.src = U['f' + (i + 1)]; l.children[1].src = U['t' + (i + 1)]; f.alt = 'Кадр ' + (i + 1); }
    let u = Math.min(1, Math.max(0, (t - s + XF) / (e - s + XF))); u = u * .75 + .25 * u * u * (3 - 2 * u); if (i % 2) u = 1 - u; f.style.transform = still ? '' : `scale(${1 + (z - 1) * u})`; }
  function paint() {
    const t = au.currentTime; let i = J.tl.findIndex(x => t < x[1]); if (i < 0) i = J.tl.length - 1;
    /* чётные кадры живут на одном слое, нечётные на другом: следующий кадр декодируется заранее */
    const a = L[i % 2], b = L[1 - i % 2], x = J.tl[i][1] - t; put(a, i, t); let u = 0;
    if (i + 1 < J.tl.length) { put(b, i + 1, t); if (x < XF) { u = 1 - x / XF; u = u * u * (3 - 2 * u); } }
    a.style.zIndex = 1; b.style.zIndex = 2; a.style.opacity = 1; b.style.opacity = u;
    const r = $('input'); if (document.activeElement !== r || !au.paused) r.value = t; r.setAttribute('aria-valuetext', `Кадр ${i + 1} из ${J.tl.length}, ${mm(t)}`); $('.ktm').textContent = mm(t) + ' / ' + mm(J.T); cur = i;
  }
  function jump(d) { if (!au) return toggle(); const i = Math.max(0, cur); au.currentTime = d < 0 && au.currentTime - J.tl[i][0] > 3 ? J.tl[i][0] : J.tl[Math.min(J.tl.length - 1, Math.max(0, i + d))][0] + .01; paint(); }
  function fs() { const k = $('.kino'), h = document.documentElement; if (document.fullscreenElement) return document.exitFullscreen(); if (h.classList.contains('kfix')) return h.classList.remove('kfix'); if (k.requestFullscreen) k.requestFullscreen().catch(() => h.classList.add('kfix')); else h.classList.add('kfix'); }
  function full() { const b = $('.kfull'); if (b) b.setAttribute('aria-label', document.fullscreenElement ? 'Свернуть' : 'Во весь экран'); }
  function keys(e) { if (e.key === 'Escape') document.documentElement.classList.remove('kfix'); if (!au || !e.target.closest) return; const on = document.fullscreenElement || document.documentElement.classList.contains('kfix') || e.target.closest('.kino'); if (!on || e.target.matches('input')) return;
    if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); toggle(); } if (e.key === 'ArrowRight') { e.preventDefault(); jump(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); jump(-1); } }
  /* после фильма: какую повесть открыть первой */
  function tale() {
    const d = $('.ktale'); if (!st().kino) return; d.hidden = false; const w = tales.find(x => x.k === st().tale);
    d.innerHTML = `<h3>Какую повесть откроешь первой?</h3><div class="ktl">${tales.map(x => `<button data-t="${x.k}" aria-pressed="${w === x}">${x.t}</button>`).join('')}</div><div class="ktr" aria-live="polite">${w ? `<p>${w.d}</p><a class="btn" href="https://ru.wikisource.org/wiki/${encodeURIComponent(w.u)}" target="_blank" rel="noopener">Открыть повесть</a>` : ''}</div>`;
    d.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { st().tale = b.dataset.t; save(); tale(); $(`[data-t="${st().tale}"]`).focus(); });
  }
  return api;
};
