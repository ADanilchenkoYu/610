/* Музей Саши: работа без интернета. Свои файлы — сначала из сети (чтобы обновления приходили сразу), без связи — из кэша. */
const CACHE = 'museum-v110';
const CORE = ['./', 'index.html', 'app.js', 'sbros.js', 'catalog.js', 'manifest.webmanifest', 'fonts/Lora-Variable.ttf', 'fonts/Lora-Italic-Variable.ttf',
  'img/oleg.jpg', 'img/cosette.jpg', 'icons/icon-192.png', 'parochki/', 'klassiki/', 'lenta/', 'mify/', 'fenestra/', 'skulptura/', 'vazy/', 'pamyatniki/', 'nevsky/', 'stroika/', 'stil/', 'puti/', 'zony/', 'logika/', 'logika/data.js', 'detektiv/', 'raek/', 'raek/data.js', 'fedot/', 'fedot/data.js', 'kassa/', 'kassa/data.js', 'voda/', 'voda/data.js', 'deshifr/', 'deshifr/data.js', 'ekspress/', 'ekspress/data.js', 'reka/', 'reka/data.js', 'kamen/', 'kamen/data.js', 'kamen/map.js', 'kapel/', 'kapel/data.js', 'nit/', 'nit/data.js', 'opera/', 'opera/data.js', 'opera/app.js', 'chemodan/', 'more/', 'more/data.js', 'chtenie/', 'chtenie/guttaperchevyy/data.js?v=1', 'chemodan/data.js', 'chemodan/map.js', 'chemodan/app.js', 'stihi/', 'stihi/app.js?v=13', 'stihi/zaly.js?v=13', 'stihi/data/poems.json?v=13', 'stihi/data/tasks.json?v=13', 'dnevnik/', 'dnevnik/data.js?v=30', 'dnevnik/suflyor.js?v=30', 'dnevnik/app.js?v=30', 'kunstkamera/', 'kunstkamera/data.js?v=4', 'kunstkamera/kino.js?v=4', 'kunstkamera/app.js?v=4'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'museum-private').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  /* звук и видео — мимо сервис-воркера: Safari не играет медиа, если ответ на Range-запрос идёт через него */
  if (e.request.headers.has('range') || /\.(mp3|m4a|mp4|webm)$/i.test(u.pathname)) return;
  /* GitHub Pages велит хранить файлы 10 минут; страницы и код каждый раз сверяем с сервером, иначе обновление видно не сразу */
  const code = e.request.mode === 'navigate' || /(\/|\.(html|js|json))$/i.test(u.pathname);
  e.respondWith((code ? fetch(e.request, { cache: 'no-cache' }) : fetch(e.request)).then(r => { if (r.ok) { const cl = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cl)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
