/* Музей стёр или вернул прогресс, пока квиз был открыт: перечитать страницу, иначе квиз запишет старое обратно */
(() => {
  const t0 = Date.now();
  const check = () => { try { if (+(localStorage.getItem('museum-sbros') || 0) > t0) location.reload(); } catch (e) {} };
  addEventListener('storage', e => { if (e.key === 'museum-sbros') check(); });
  addEventListener('pageshow', check);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
})();
