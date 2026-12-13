/* ==========================================================================
   Reel Well · main.js
   Intro, reveals, parallax, progress bar, navigation, lists, flip cards,
   self-check, content includes and media slots.
   ========================================================================== */

/* --------------------------------------------------------------------------
   ✏️ CONFIG: edit this block when the recordings and links are ready.
   - ready: false  → the card shows "Recording coming soon".
   - ready: true   → the card plays the file in `src`.
   - type: "audio" (mp3 or m4a) or "video" (mp4).
   -------------------------------------------------------------------------- */
const CONFIG = {
  media: {
    A: { title: 'Welcome to Reel Well', speaker: 'Juan M. Palacios', type: 'audio', src: './assets/audio/editor-welcome.m4a', ready: true },
    B: { title: 'The Reel Well Podcast: Rewatching without guilt', speaker: 'Juan D. Villanueva', type: 'audio', src: './assets/audio/feature-podcast.m4a', ready: true },
    C: { title: 'Your quiz host', speaker: 'Erick S. Sanchez', type: 'audio', src: './assets/audio/quiz-host.mp3', ready: false },
    D: { title: 'Watch with intention', speaker: 'Diever S. Urbano', type: 'audio', src: './assets/audio/closing.mp3', ready: false }
  },
  // Official Bienestar Universitario URL (leave '' until it is confirmed).
  bienestarUrl: ''
};

/* -------------------------------------------------------------------------- */

(() => {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const escapeHTML = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------------- Full screen (button, P key, play button) ---------------- */
  const fsTarget = document.documentElement;
  const fsSupported = !!(document.fullscreenEnabled && fsTarget.requestFullscreen);
  const isFull = () => !!document.fullscreenElement;
  const enterFull = () => { if (fsSupported && !isFull()) fsTarget.requestFullscreen().catch(() => {}); };
  const exitFull = () => { if (isFull()) document.exitFullscreen().catch(() => {}); };

  function setupFullscreen() {
    const btn = $('#fs-btn');
    if (!btn || !fsSupported) return;          // e.g. iPhone Safari: no page full screen
    btn.hidden = false;
    btn.addEventListener('click', () => (isFull() ? exitFull() : enterFull()));
    document.addEventListener('fullscreenchange', () => {
      const on = isFull();
      btn.setAttribute('aria-pressed', String(on));
      btn.setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen');
      btn.title = on ? 'Exit full screen (F)' : 'Full screen (F)';
    });
    document.addEventListener('keydown', (e) => {
      if ((e.key !== 'f' && e.key !== 'F') || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t.closest && t.closest('input, textarea, [contenteditable], .quiz')) return;
      isFull() ? exitFull() : enterFull();
    });
  }

  /* ---------------- Intro: press play, then the old film-leader countdown ---------------- */
  function runIntro(done) {
    if (!root.classList.contains('intro-on')) { done(); return; }
    const intro = $('#intro');
    const num = $('#intro-num');
    const sweep = $('.leader__sweep', intro);
    const skip = $('#intro-skip');
    const play = $('#gate-play');
    const turb = $('#film-turb');
    const disp = $('#film-disp');
    const FROM = 5;          // 5 · 4 · 3 · 2 · 1
    const SEC = 850;         // ms per number
    let start = null, raf = 0, finished = false, rolling = false, last = FROM, frame = 0;

    intro.removeAttribute('aria-hidden');

    const finish = () => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey);
      try { sessionStorage.setItem('rw-intro-seen', '1'); } catch (e) { /* private mode */ }
      intro.classList.add('is-done');
      intro.setAttribute('aria-hidden', 'true');
      root.classList.remove('intro-on');
      done();
      setTimeout(() => intro.remove(), 1000);
    };

    const burnOut = () => {
      cancelAnimationFrame(raf);
      intro.classList.add('is-burning');
      // strong warp while the film "burns"
      let k = 0;
      const warp = () => {
        k++;
        disp.setAttribute('scale', String(6 + k * 4));
        turb.setAttribute('seed', String(k));
        if (k < 18 && !finished) raf = requestAnimationFrame(warp);
      };
      raf = requestAnimationFrame(warp);
      setTimeout(finish, 650);
    };

    const tick = (t) => {
      if (start === null) start = t;
      const elapsed = t - start;
      const n = FROM - Math.floor(elapsed / SEC);
      if (n <= 0) { burnOut(); return; }
      if (n !== last) {
        last = n;
        num.textContent = n;
        num.classList.remove('is-new'); void num.offsetWidth; num.classList.add('is-new');
      }
      // a little wobble every few frames, bigger right when the number changes
      if (++frame % 3 === 0) {
        const fresh = (elapsed % SEC) < 120;
        turb.setAttribute('seed', String(frame % 97));
        disp.setAttribute('scale', fresh ? '16' : String(4 + Math.random() * 5));
      }
      sweep.style.setProperty('--sweep', (((elapsed % SEC) / SEC) * 360).toFixed(1) + 'deg');
      raf = requestAnimationFrame(tick);
    };

    const roll = () => {
      if (rolling) return;
      rolling = true;
      enterFull();                       // the click lets the browser go full screen
      intro.classList.add('is-rolling');
      num.textContent = FROM;
      setTimeout(() => { raf = requestAnimationFrame(tick); }, 350);
    };

    function onKey(e) {
      if (e.key === 'Escape') { finish(); return; }
      if (!rolling && (e.key === 'Enter' || e.key === ' ') && e.target === document.body) { e.preventDefault(); roll(); }
    }

    play.addEventListener('click', roll);
    skip.addEventListener('click', finish);
    document.addEventListener('keydown', onKey);
  }

  function startCover() {
    const cover = $('#cover');
    requestAnimationFrame(() => cover.classList.add('is-live'));
  }

  /* ---------------- Table of contents: cards, menu, rail ---------------- */
  const tocSections = $$('[data-toc-num]');

  function buildTOC() {
    const grid = $('#toc-grid');
    const menu = $('#menu-list');
    const rail = $('#rail-list');
    tocSections.forEach((sec, i) => {
      const { tocNum: n, tocTitle: t, tocBlurb: b } = sec.dataset;
      const id = sec.id;

      const li = document.createElement('li');
      li.className = 'reveal';
      li.style.setProperty('--d', i % 4);
      li.innerHTML = `<a class="toc-card" href="#${id}">
          <span class="toc-card__num">${n}</span>
          <span class="toc-card__title">${escapeHTML(t)}</span>
          <span class="toc-card__blurb">${escapeHTML(b)}</span>
          <span class="toc-card__go">Go to section →</span>
        </a>`;
      grid.appendChild(li);

      const mi = document.createElement('li');
      mi.innerHTML = `<a href="#${id}"><span>${n}</span>${escapeHTML(t)}</a>`;
      menu.appendChild(mi);

      const ri = document.createElement('li');
      ri.innerHTML = `<a href="#${id}" data-id="${id}" aria-label="${n} ${escapeHTML(t)}"><span class="rail__name">${escapeHTML(t)}</span>${n}</a>`;
      rail.appendChild(ri);
    });
  }

  function setupMenu() {
    const btn = $('#menu-btn');
    const menu = $('#menu');
    const open = () => {
      menu.hidden = false;
      requestAnimationFrame(() => menu.classList.add('is-open'));
      btn.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      const first = $('a', menu);
      if (first) first.focus();
    };
    const close = (focusBtn = true) => {
      menu.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      setTimeout(() => { menu.hidden = true; }, 350);
      if (focusBtn) btn.focus();
    };
    btn.addEventListener('click', () => (btn.getAttribute('aria-expanded') === 'true' ? close() : open()));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) close(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') close();
    });
  }

  /* Active section → top bar label + rail */
  function setupActiveSection() {
    const label = $('#topbar-current');
    const links = $$('#rail-list a');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const id = en.target.id;
        links.forEach((a) => a.classList.toggle('is-active', a.dataset.id === id));
        label.textContent = `${en.target.dataset.tocNum} · ${en.target.dataset.tocTitle}`;
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    tocSections.forEach((s) => io.observe(s));
  }

  /* ---------------- Scroll: progress bar, top bar, parallax ---------------- */
  function setupScroll() {
    const bar = $('#progress-bar');
    const topbar = $('#topbar');
    const rail = $('.rail');
    const cover = $('#cover');
    const parallax = reduceMotion ? [] : $$('[data-parallax]');
    const speeds = parallax.map((el) => parseFloat(el.dataset.parallax) || 0);
    let ticking = false;
    // Layout values are measured only a few times (load, fonts, resize),
    // never during scroll. The scroll position is read in the scroll event.
    let maxScroll = 1, coverH = 1, vh = 1, hosts = parallax.map(() => ({ top: 0, h: 0 }));
    let y = 0;   // set by measure() on the first frame

    const measure = () => {
      vh = window.innerHeight;
      maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
      coverH = cover.offsetHeight;
      y = window.scrollY;
      hosts = parallax.map((el) => {
        const r = el.parentElement.getBoundingClientRect();
        return { top: r.top + y, h: r.height };
      });
    };

    const update = () => {
      ticking = false;
      // writes only below this line
      bar.style.transform = `scaleX(${Math.min(1, y / maxScroll)})`;
      topbar.classList.toggle('is-solid', y > 60);
      rail.classList.toggle('is-visible', y > coverH * 0.75);
      for (let i = 0; i < parallax.length; i++) {
        const top = hosts[i].top - y;
        if (top + hosts[i].h < -200 || top > vh + 200) continue;
        const offset = (top + hosts[i].h / 2 - vh / 2) * speeds[i] * -1;
        parallax[i].style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      }
    };
    const onScroll = () => {
      y = window.scrollY;
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    };
    // Re-measure at most once per frame, at the start of the frame
    let measurePending = false;
    const remeasure = () => {
      if (measurePending) return;
      measurePending = true;
      requestAnimationFrame(() => { measurePending = false; measure(); update(); });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', remeasure);
    // fonts, images and the review/summary can change the page height after load
    window.addEventListener('load', remeasure);
    if (document.fonts) document.fonts.ready.then(remeasure);
    document.addEventListener('rw:content', remeasure);
    remeasure();
  }

  /* ---------------- Reveals (staggered), develop, count-up ---------------- */
  function setupReveals() {
    // Stagger siblings: each reveal gets its index among reveal siblings
    const groups = new Map();
    $$('.reveal').forEach((el) => {
      if (el.style.getPropertyValue('--d')) return;
      const p = el.parentElement;
      const i = groups.get(p) || 0;
      el.style.setProperty('--d', Math.min(i, 5));
      groups.set(p, i + 1);
    });

    // Pull quote words
    $$('.pq-word').forEach((w, i) => { w.style.transitionDelay = `${300 + i * 70}ms`; });

    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
    $$('.reveal, .develop').forEach((el) => io.observe(el));

    // Count-up numbers
    const nums = $$('[data-count]');
    const cio = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        countUp(en.target);
        cio.unobserve(en.target);
      });
    }, { threshold: 0.6 });
    nums.forEach((n) => cio.observe(n));
  }

  function formatCount(v, decimals, prefix) {
    let s = v.toFixed(decimals);
    if (decimals > 0 && Math.abs(v) < 1) s = s.replace(/^0/, '');   // APA style: .32
    return prefix + s;
  }
  function countUp(el) {
    const target = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const prefix = el.dataset.prefix || '';
    if (reduceMotion) { el.textContent = formatCount(target, decimals, prefix); return; }
    const dur = 1800;
    const t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = formatCount(target * eased, decimals, prefix);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------------- Projector dust (canvas) ---------------- */
  function setupDust() {
    const canvas = $('#dust');
    if (!canvas || reduceMotion) return;
    const ctx = canvas.getContext('2d');
    const cover = $('#cover');
    let w = 0, h = 0, dpr = 1, raf = 0, running = false;
    let motes = [];

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = cover.clientWidth; h = cover.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(90, (w * h) / 16000));
      motes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.6 + 0.4,
        vx: (Math.random() - 0.5) * 0.12,
        vy: -(Math.random() * 0.18 + 0.04),
        a: Math.random() * 0.5 + 0.15,
        tw: Math.random() * Math.PI * 2
      }));
    };

    // Brightness follows the cone: strongest near the centre line from the top
    const inBeam = (x, y) => {
      const cx = w / 2;
      const spread = (y + h * 0.2) * 0.32 + 40;
      const d = Math.abs(x - cx) / spread;
      return Math.max(0, 1 - d);
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        m.x += m.vx; m.y += m.vy; m.tw += 0.01;
        if (m.y < -10) { m.y = h + 10; m.x = Math.random() * w; }
        if (m.x < -10) m.x = w + 10; else if (m.x > w + 10) m.x = -10;
        const glow = 0.25 + inBeam(m.x, m.y) * 0.9;
        const alpha = m.a * glow * (0.75 + Math.sin(m.tw) * 0.25);
        ctx.beginPath();
        ctx.fillStyle = `rgba(255, 228, 190, ${alpha.toFixed(3)})`;
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };

    const start = () => { if (!running) { running = true; raf = requestAnimationFrame(draw); } };
    const stop = () => { running = false; cancelAnimationFrame(raf); };

    requestAnimationFrame(resize);   // measure after the first layout, not during boot
    window.addEventListener('resize', () => { resize(); });
    new IntersectionObserver(([en]) => (en.isIntersecting ? start() : stop())).observe(cover);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  }

  /* ---------------- Film-strip marquee: duplicate for a seamless loop ---------------- */
  function setupFilmstrips() {
    $$('.filmstrip__track').forEach((track) => {
      track.innerHTML += track.innerHTML;
    });
  }

  /* ---------------- Large background images, only when needed ---------------- */
  function setupLazyBackgrounds() {
    const imgs = $$('img[data-src-lg]');
    if (!window.matchMedia('(min-width: 1000px)').matches) return;   // no layout read
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.src = en.target.dataset.srcLg;
        io.unobserve(en.target);
      });
    }, { rootMargin: '600px 0px' });
    imgs.forEach((i) => io.observe(i));
  }

  /* ---------------- Self-check ---------------- */
  function setupSelfCheck() {
    const box = $('#selfcheck');
    if (!box) return;
    const answers = [null, null, null, null];
    const out = $('#selfcheck-result');
    box.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-q]');
      if (!b) return;
      const q = +b.dataset.q;
      answers[q] = +b.dataset.v;
      $$(`button[data-q="${q}"]`, box).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      if (answers.every((a) => a !== null)) {
        const yes = answers.reduce((s, a) => s + a, 0);
        out.innerHTML = yes >= 3
          ? `<small>${yes} of 4 · Your result</small>You're a feast-watcher! 🍿 Keep it up.`
          : `<small>${yes} of 4 · Your result</small>Cringe-watch alert. Time to adjust your habits: try the 5 tips above.`;
        // restart the animation
        out.style.animation = 'none'; void out.offsetWidth; out.style.animation = '';
      }
    });
    $$('button[data-q]', box).forEach((b) => b.setAttribute('aria-pressed', 'false'));
  }

  /* ---------------- Top lists (tabs) ---------------- */
  const LISTS = [
    { id: 'comfort', tab: 'Comfort rewatches', tag: 'Comfort', items: [
      { t: 'Friends', y: '1994–2004', q: 'Friends 1994', b: 'six friends, one coffee shop, endless comfort.' },
      { t: 'The Office', y: 'US · 2005–2013', q: 'The Office US 2005', b: 'awkward office life that feels like home.' },
      { t: 'Brooklyn Nine-Nine', y: '2013–2021', q: 'Brooklyn Nine-Nine 2013', b: 'a police comedy that is really about friendship.' },
      { t: 'Gilmore Girls', y: '2000–2007', q: 'Gilmore Girls 2000', b: 'fast talk, small town, warm coffee.' }
    ] },
    { id: 'tears', tab: 'Tearjerkers to watch with friends', tag: 'Tearjerker', items: [
      { t: 'Coco', y: '2017', q: 'Coco 2017', b: 'family, memory and music.' },
      { t: 'Up', y: '2009', q: 'Up 2009', b: 'the first ten minutes will break you, in a good way.' },
      { t: 'Atonement', y: '2007', q: 'Atonement 2007', b: 'the film from our “tragedy paradox” article.', link: '#science' },
      { t: 'The Pursuit of Happyness', y: '2006', q: 'The Pursuit of Happyness 2006', b: 'a father who never gives up.' }
    ] },
    { id: 'laughs', tab: 'Laughs for exam week', tag: 'Laughs', items: [
      { t: 'Derry Girls', y: '2018–2022', q: 'Derry Girls 2018', b: 'teenagers in 1990s Northern Ireland (see our review!).', link: '#culture' },
      { t: 'Ted Lasso', y: '2020–2023', q: 'Ted Lasso 2020', b: 'kindness as a superpower.' },
      { t: 'Paddington 2', y: '2017', q: 'Paddington 2 2017', b: 'pure joy in a little bear.' },
      { t: 'The Grand Budapest Hotel', y: '2014', q: 'The Grand Budapest Hotel 2014', b: 'colorful, fast and funny.' }
    ] },
    { id: 'better', tab: 'Movies that make you a better person', tag: 'Better person', items: [
      { t: 'Wonder', y: '2017', q: 'Wonder 2017', b: 'choose kind.' },
      { t: 'Soul', y: '2020', q: 'Soul 2020', b: 'what makes life worth living?' },
      { t: 'Dead Poets Society', y: '1989', q: 'Dead Poets Society 1989', b: 'seize the day.' },
      { t: 'The Intouchables', y: '2011', q: 'The Intouchables 2011', b: 'an unlikely friendship.' }
    ] },
    { id: 'brave', tab: 'Brave enough?', tag: 'Brave', items: [
      { t: 'A Quiet Place', y: '2018', q: 'A Quiet Place 2018', b: 'don’t make a sound.' },
      { t: 'Get Out', y: '2017', q: 'Get Out 2017', b: 'horror with a message.' },
      { t: 'Train to Busan', y: '2016', q: 'Train to Busan 2016', b: 'zombies on a train, and a lot of heart.' },
      { t: 'Coraline', y: '2009', q: 'Coraline 2009', b: 'a spooky start for beginners.' }
    ] }
  ];

  const trailerURL = (q) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q + ' trailer').replace(/%20/g, '+');

  function blurbHTML(item) {
    const text = escapeHTML(item.b);
    if (!item.link) return text;
    // Turn the cross-reference in brackets/quotes into an in-page link
    if (item.link === '#culture') return text.replace('see our review!', '<a href="#culture">see our review!</a>');
    if (item.link === '#science') return text.replace('“tragedy paradox” article', '<a href="#science">“tragedy paradox” article</a>');
    return text;
  }

  function setupLists() {
    const tabs = $('#list-tabs');
    const panels = $('#list-panels');
    LISTS.forEach((list, li) => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'tab';
      tab.id = `tab-${list.id}`;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', `panel-${list.id}`);
      tab.setAttribute('aria-selected', li === 0 ? 'true' : 'false');
      tab.tabIndex = li === 0 ? 0 : -1;
      tab.textContent = list.tab;
      tabs.appendChild(tab);

      const panel = document.createElement('div');
      panel.className = 'list-panel';
      panel.id = `panel-${list.id}`;
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      panel.tabIndex = 0;
      if (li !== 0) panel.hidden = true;
      panel.innerHTML = `<h3 class="list-panel__title">${escapeHTML(list.tab)}</h3>
        <ol class="movie-grid">${list.items.map((m, i) => `
          <li class="movie" style="--i:${i}">
            <span class="movie__rank">${String(i + 1).padStart(2, '0')}</span>
            <h4 class="movie__title">${escapeHTML(m.t)}</h4>
            <div class="movie__meta"><span class="movie__year">${escapeHTML(m.y)}</span><span class="movie__tag">${escapeHTML(list.tag)}</span></div>
            <p class="movie__blurb">${blurbHTML(m)}</p>
            <a class="movie__cta" href="${trailerURL(m.q)}" target="_blank" rel="noopener">Watch trailer ↗<span class="sr-only"> (${escapeHTML(m.t)}, opens YouTube)</span></a>
          </li>`).join('')}
        </ol>`;
      panels.appendChild(panel);
    });

    const allTabs = $$('.tab', tabs);
    const select = (tab, focus = true) => {
      allTabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const p = document.getElementById(t.getAttribute('aria-controls'));
        p.hidden = !on;
        if (on) {   // replay card entrance
          $$('.movie', p).forEach((m) => { m.style.animation = 'none'; void m.offsetWidth; m.style.animation = ''; });
        }
      });
      if (focus) tab.focus();
    };
    tabs.addEventListener('click', (e) => { const t = e.target.closest('.tab'); if (t) select(t, false); });
    tabs.addEventListener('keydown', (e) => {
      const i = allTabs.indexOf(document.activeElement);
      if (i < 0) return;
      let n = null;
      if (e.key === 'ArrowRight') n = (i + 1) % allTabs.length;
      if (e.key === 'ArrowLeft') n = (i - 1 + allTabs.length) % allTabs.length;
      if (e.key === 'Home') n = 0;
      if (e.key === 'End') n = allTabs.length - 1;
      if (n !== null) { e.preventDefault(); select(allTabs[n]); }
    });
  }

  /* ---------------- Flip cards ---------------- */
  function setupFlips() {
    document.addEventListener('click', (e) => {
      const card = e.target.closest('.flip');
      if (!card) return;
      card.setAttribute('aria-pressed', card.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
    });
  }

  /* ---------------- Content includes (review + summary) ---------------- */
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="half"><stop offset="50%" stop-color="currentColor"/><stop offset="50%" stop-color="transparent"/></linearGradient></defs><path d="M12 2.6l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.4l-5.9 3.3 1.3-6.6L2.5 9.5l6.6-.8z" fill="FILL" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>';

  function renderStars(rating) {
    const box = $('#review-stars');
    if (!box) return;
    if (!rating || rating <= 0) {
      box.innerHTML = [1, 2, 3, 4, 5].map(() => STAR.replace('FILL', 'none')).join('') + '<span class="stars__text">Rating coming soon</span>';
      box.setAttribute('aria-label', 'Rating coming soon');
      return;
    }
    const r = Math.max(0, Math.min(5, rating));
    box.innerHTML = [1, 2, 3, 4, 5].map((i) => {
      const fill = r >= i ? 'currentColor' : r >= i - 0.5 ? 'url(#half)' : 'none';
      return STAR.replace('FILL', fill);
    }).join('') + `<span class="stars__text">${r} / 5</span>`;
    box.setAttribute('aria-label', `Rating: ${r} out of 5 stars`);
  }

  async function loadIncludes() {
    renderStars(0);
    const blocks = $$('[data-include]');
    await Promise.all(blocks.map(async (block) => {
      try {
        const res = await fetch(block.dataset.include, { cache: 'no-cache' });
        if (!res.ok) return;                       // keep the "coming soon" text
        const html = (await res.text()).trim();
        if (!html) return;
        block.innerHTML = html;
        const rate = $('[data-rating]', block);
        if (rate) renderStars(parseFloat(rate.dataset.rating));
      } catch (err) {
        // Opened as a local file (file://): fetch is blocked. Keep the placeholder.
      }
    }));
    document.dispatchEvent(new Event('rw:content'));   // page height may have changed
  }

  /* ---------------- Media slots ---------------- */
  const ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg>';
  const ICON_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/></svg>';
  const ICON_TV = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 2.8l4 3.2 4-3.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  const fmt = (s) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');
  const allMedia = [];

  function soonCard(el, m) {
    el.innerHTML = `<div class="player is-soon">
        <button class="player__btn" type="button" disabled aria-label="Recording coming soon">${ICON_TV}</button>
        <div class="player__info">
          <span class="player__kicker"><span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>Now playing</span>
          <p class="player__title">${escapeHTML(m.title)}</p>
          <p class="player__by">${escapeHTML(m.speaker)}</p>
        </div>
        <p class="player__soon">Recording coming soon</p>
      </div>`;
  }

  function setupMedia() {
    $$('.media-slot').forEach((el) => {
      const m = CONFIG.media[el.dataset.slot];
      if (!m) return;
      if (!m.ready) { soonCard(el, m); return; }

      if (m.type === 'video') {
        el.innerHTML = `<div class="player">
            <div class="player__info" style="grid-column:1/-1">
              <span class="player__kicker"><span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>Now playing</span>
              <p class="player__title">${escapeHTML(m.title)}</p>
              <p class="player__by">${escapeHTML(m.speaker)}</p>
            </div>
            <video controls preload="none" playsinline src="${escapeHTML(m.src)}"></video>
          </div>`;
        const v = $('video', el);
        const card = $('.player', el);
        allMedia.push(v);
        v.addEventListener('play', () => { pauseOthers(v); card.classList.add('is-playing'); });
        v.addEventListener('pause', () => card.classList.remove('is-playing'));
        v.addEventListener('error', () => soonCard(el, m));
        return;
      }

      el.innerHTML = `<div class="player">
          <button class="player__btn" type="button" aria-label="Play: ${escapeHTML(m.title)}">${ICON_PLAY}</button>
          <div class="player__info">
            <span class="player__kicker"><span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>Now playing</span>
            <p class="player__title">${escapeHTML(m.title)}</p>
            <p class="player__by">${escapeHTML(m.speaker)}</p>
          </div>
          <div class="player__bar">
            <span class="player__time">0:00</span>
            <div class="player__track" role="slider" tabindex="0" aria-label="Seek" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="player__fill"></div></div>
            <span class="player__dur">--:--</span>
          </div>
          <audio preload="none" src="${escapeHTML(m.src)}"></audio>
        </div>`;
      const card = $('.player', el);
      const audio = $('audio', el);
      const btn = $('.player__btn', el);
      const fill = $('.player__fill', el);
      const track = $('.player__track', el);
      allMedia.push(audio);

      btn.addEventListener('click', () => (audio.paused ? audio.play().catch(() => {}) : audio.pause()));
      audio.addEventListener('play', () => { pauseOthers(audio); card.classList.add('is-playing'); btn.innerHTML = ICON_PAUSE; btn.setAttribute('aria-label', `Pause: ${m.title}`); });
      audio.addEventListener('pause', () => { card.classList.remove('is-playing'); btn.innerHTML = ICON_PLAY; btn.setAttribute('aria-label', `Play: ${m.title}`); });
      audio.addEventListener('loadedmetadata', () => { $('.player__dur', el).textContent = fmt(audio.duration); });
      audio.addEventListener('timeupdate', () => {
        const p = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
        fill.style.width = p + '%';
        track.setAttribute('aria-valuenow', Math.round(p));
        $('.player__time', el).textContent = fmt(audio.currentTime);
      });
      audio.addEventListener('error', () => soonCard(el, m));   // file missing → coming soon
      const seek = (ratio) => { if (audio.duration) audio.currentTime = Math.max(0, Math.min(1, ratio)) * audio.duration; };
      track.addEventListener('click', (e) => { const r = track.getBoundingClientRect(); seek((e.clientX - r.left) / r.width); });
      track.addEventListener('keydown', (e) => {
        if (!audio.duration) return;
        if (e.key === 'ArrowRight') { audio.currentTime = Math.min(audio.duration, audio.currentTime + 5); e.preventDefault(); }
        if (e.key === 'ArrowLeft') { audio.currentTime = Math.max(0, audio.currentTime - 5); e.preventDefault(); }
      });
    });
  }
  function pauseOthers(current) { allMedia.forEach((m) => { if (m !== current && !m.paused) m.pause(); }); }

  /* ---------------- Bienestar link ---------------- */
  function setupBienestar() {
    const a = $('#bienestar-link');
    if (!a) return;
    if (CONFIG.bienestarUrl) {
      a.href = CONFIG.bienestarUrl;
      a.target = '_blank';
      a.rel = 'noopener';
      a.removeAttribute('aria-disabled');
      a.textContent = 'Visit Bienestar Universitario ↗';
    } else {
      a.addEventListener('click', (e) => e.preventDefault());
    }
  }

  /* ---------------- Presentation mode: press P ---------------- */
  function setupPresentMode() {
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'p' && e.key !== 'P') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t.closest && t.closest('input, textarea, [contenteditable], .quiz')) return;
      const on = document.body.classList.toggle('present');
      on ? enterFull() : exitFull();
    });
  }

  /* ---------------- Boot ---------------- */
  buildTOC();
  setupMenu();
  setupFilmstrips();
  setupLists();
  setupSelfCheck();
  setupFlips();
  setupMedia();
  setupBienestar();
  setupPresentMode();
  setupFullscreen();
  setupLazyBackgrounds();
  loadIncludes();
  setupScroll();
  setupActiveSection();
  setupDust();
  setupReveals();
  runIntro(startCover);
})();
