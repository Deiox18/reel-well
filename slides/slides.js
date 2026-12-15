/* Reel Well · The presentation
   Keys: → / Space / PageDown = next · ← / PageUp = back · Home / End
         F = full screen · M = open the magazine (always in the same tab)
   The current slide is kept in the address (#3), so coming back to this tab
   after the magazine keeps you where you were. */
(function () {
  const stage = document.getElementById('stage');
  const slides = Array.from(document.querySelectorAll('.slide'));
  const fill = document.getElementById('strip-fill');
  const hudTitle = document.getElementById('hud-title');
  const hudCount = document.getElementById('hud-count');
  const total = slides.length;
  const pad = (n) => String(n).padStart(2, '0');
  let current = -1;
  const started = true;

  /* Fit the 1920×1080 stage to any screen */
  function fit() {
    const s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    stage.style.setProperty('--scale', s);
  }
  window.addEventListener('resize', fit);
  fit();

  /* Count-up numbers */
  function countUp(slide) {
    slide.querySelectorAll('[data-count]').forEach((el) => {
      const end = +el.dataset.count;
      const delay = 1200;
      const dur = 1200;
      const t0 = performance.now() + delay;
      el.textContent = '0';
      const step = (t) => {
        const k = Math.min(1, Math.max(0, (t - t0) / dur));
        el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  function go(i, push = true) {
    i = Math.max(0, Math.min(total - 1, i));
    if (i === current) return;
    if (current >= 0) slides[current].classList.remove('is-active');
    current = i;
    const s = slides[i];
    void s.offsetWidth; // restart the arrival animations
    s.classList.add('is-active');
    countUp(s);
    fill.style.width = ((i + 1) / total * 100) + '%';
    hudTitle.textContent = s.dataset.title || '';
    hudCount.textContent = pad(i + 1) + ' / ' + pad(total);
    document.body.classList.toggle('on-cover', i === 0);
    document.body.classList.toggle('on-closing', i === total - 1);
    if (push) history.replaceState(null, '', '#' + (i + 1));
  }
  const next = () => go(current + 1);
  const prev = () => go(current - 1);

  /* Start on the cover, or on the slide in the address (#5) */
  const fromHash = parseInt((location.hash || '').slice(1), 10);
  go(fromHash > 1 ? fromHash - 1 : 0, false);

  /* Keyboard */
  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key;
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); prev(); }
    else if (k === 'Home') go(0);
    else if (k === 'End') go(total - 1);
    else if (k === 'f' || k === 'F') toggleFull();
    else if (k === 'm' || k === 'M') window.open('../', 'reelwell');
  });

  /* Click anywhere = next (links and buttons keep working) */
  document.getElementById('viewport').addEventListener('click', (e) => {
    if (!started || e.target.closest('a, button')) return;
    next();
  });

  /* Swipe on phones / tablets */
  let x0 = null;
  document.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (x0 === null || !started) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) (dx < 0 ? next : prev)();
    x0 = null;
  });

  /* Full screen: F key and the round button (for tablets) */
  const root = document.documentElement;
  const fsBtn = document.getElementById('fs-btn');
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const canFull = !!(root.requestFullscreen || root.webkitRequestFullscreen);
  function enterFull() {
    if (fsEl() || !canFull) return;
    try {
      const r = root.requestFullscreen ? root.requestFullscreen() : root.webkitRequestFullscreen();
      if (r && r.catch) r.catch(() => {});
    } catch (e) { /* not allowed here */ }
  }
  function exitFull() {
    if (!fsEl()) return;
    (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  }
  function toggleFull() { fsEl() ? exitFull() : enterFull(); }
  function syncFull() {
    const on = !!fsEl();
    root.classList.toggle('is-full', on);
    fsBtn.setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen');
  }
  if (canFull) {
    fsBtn.hidden = false;
    fsBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleFull(); });
    document.addEventListener('fullscreenchange', syncFull);
    document.addEventListener('webkitfullscreenchange', syncFull);
  }

  window.addEventListener('hashchange', () => {
    const n = parseInt(location.hash.slice(1), 10);
    if (n && started) go(n - 1, false);
  });
})();
