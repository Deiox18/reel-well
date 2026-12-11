/* ==========================================================================
   Reel Well · quiz.js
   Game-show trivia: one question at a time, 15-second ring, A–D answers.
   Keyboard: A–D or 1–4 to answer, Enter / Space for "Next".
   ========================================================================== */
(() => {
  'use strict';

  const QUESTIONS = [
    { q: 'What is the country of origin of the series <em>La casa de papel</em>?', a: ['Mexico', 'Argentina', 'Spain', 'Colombia'], c: 2 },
    { q: 'In which city is the series <em>Derry Girls</em> set?', a: ['Dublin', 'Derry', 'Belfast', 'London'], c: 1 },
    { q: 'What do researchers call planned, social and attentive binge-watching?', a: ['Cringe-watching', 'Feast-watching', 'Slow-watching', 'Smart-watching'], c: 1 },
    // Option B changed from "Adrenaline": Berk et al. (1989) found laughter also lowered epinephrine (adrenaline).
    { q: 'Which stress hormone may laughter lower?', a: ['Insulin', 'Dopamine', 'Cortisol', 'Melatonin'], c: 2 },
    { q: 'Which South Korean series about a deadly survival game became a global hit in 2021?', a: ['<em>Kingdom</em>', '<em>Squid Game</em>', '<em>Sweet Home</em>', '<em>All of Us Are Dead</em>'], c: 1 },
    { q: 'In the “tragedy paradox” study, which film did the students watch?', a: ['<em>Titanic</em>', '<em>Atonement</em>', '<em>Coco</em>', '<em>Up</em>'], c: 1 },
    { q: 'During COVID-19, which group of movie fans reported less psychological distress?', a: ['Comedy fans', 'Romance fans', 'Horror fans', 'Musical fans'], c: 2 },
    { q: 'What is the warm feeling of connection after a meaningful film called?', a: ['Catharsis', 'Elevation', 'Nostalgia', 'Euphoria'], c: 1 }
  ];
  const TIME = 15;
  const KEYS = ['A', 'B', 'C', 'D'];

  const quiz = document.getElementById('quiz');
  const screen = document.getElementById('quiz-screen');
  const soundBtn = document.getElementById('quiz-sound');
  const fullBtn = document.getElementById('quiz-full');
  if (!quiz || !screen) return;

  let i = 0, score = 0, results = [], timer = 0, left = TIME, locked = false, deadline = 0;
  let soundOn = false;

  /* ---------- Sound (Web Audio, muted by default) ---------- */
  let ctx = null;
  function beep(freq, dur = 0.15, type = 'sine', vol = 0.15, when = 0) {
    if (!soundOn) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      const t = ctx.currentTime + when;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(ctx.destination);
      o.start(t); o.stop(t + dur + 0.05);
    } catch (e) { /* audio unavailable */ }
  }
  const sfx = {
    tick: () => beep(880, 0.06, 'square', 0.04),
    right: () => { beep(660, 0.14, 'triangle', 0.18); beep(990, 0.28, 'triangle', 0.18, 0.12); },
    wrong: () => { beep(180, 0.32, 'sawtooth', 0.12); },
    end: () => { [523, 659, 784, 1046].forEach((f, k) => beep(f, 0.22, 'triangle', 0.16, k * 0.13)); }
  };
  soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    soundBtn.setAttribute('aria-pressed', String(soundOn));
    if (soundOn) beep(740, 0.1, 'triangle', 0.12);
  });

  /* ---------- Fullscreen (great on the projector) ---------- */
  if (!document.fullscreenEnabled) fullBtn.hidden = true;
  fullBtn.addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else quiz.requestFullscreen().catch(() => {});
  });
  document.addEventListener('fullscreenchange', () => {
    fullBtn.textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen';
  });

  /* ---------- Screens ---------- */
  function startScreen() {
    stopTimer();
    screen.innerHTML = `
      <div class="q-start">
        <p class="label">Game show · ${QUESTIONS.length} questions</p>
        <p class="q-start__title">Are you <em>ready?</em></p>
        <p>You have ${TIME} seconds for each question. Choose A, B, C or D.</p>
        <button type="button" class="btn" data-act="start">Start the quiz</button>
        <p class="q-keys">Keyboard: A–D or 1–4 to answer · Enter for next question</p>
      </div>`;
  }

  function dots() {
    return `<div class="q-dots" aria-hidden="true">${QUESTIONS.map((_, k) => {
      const cls = k < results.length ? (results[k] ? 'is-right' : 'is-wrong') : k === i ? 'is-now' : '';
      return `<i class="${cls}"></i>`;
    }).join('')}</div>`;
  }

  function showQuestion() {
    locked = false;
    const Q = QUESTIONS[i];
    const R = 44, C = 2 * Math.PI * R;
    screen.innerHTML = `
      <div class="q-top">
        <div class="q-meta">
          <span class="q-count">Question ${i + 1} / ${QUESTIONS.length}</span>
          <span class="q-score">Score: ${score}</span>
          ${dots()}
        </div>
        <div class="ring" aria-hidden="true">
          <svg viewBox="0 0 100 100"><circle class="ring__track" cx="50" cy="50" r="${R}"/><circle class="ring__bar" cx="50" cy="50" r="${R}" stroke-dasharray="${C}" stroke-dashoffset="0"/></svg>
          <span class="ring__num">${TIME}</span>
        </div>
      </div>
      <p class="q-question" id="q-text">${Q.q}</p>
      <div class="q-answers" role="group" aria-labelledby="q-text">
        ${Q.a.map((a, k) => `<button type="button" class="q-answer" data-k="${k}" style="--i:${k}"><span class="q-answer__key">${KEYS[k]}</span><span>${a}</span></button>`).join('')}
      </div>
      <div class="q-feedback"><p class="q-feedback__msg" aria-live="assertive"></p></div>`;
    startTimer(C);
    const first = screen.querySelector('.q-answer');
    if (first && quiz.contains(document.activeElement)) first.focus({ preventScroll: true });
  }

  function startTimer(C) {
    stopTimer();
    left = TIME;
    deadline = performance.now() + TIME * 1000;
    const bar = screen.querySelector('.ring__bar');
    const num = screen.querySelector('.ring__num');
    const ring = screen.querySelector('.ring');
    let lastSec = TIME;
    const loop = (t) => {
      const ms = Math.max(0, deadline - t);
      const sec = Math.ceil(ms / 1000);
      bar.style.strokeDashoffset = (C * (1 - ms / (TIME * 1000))).toFixed(2);
      if (sec !== lastSec) {
        lastSec = sec; left = sec;
        num.textContent = sec;
        ring.classList.toggle('is-low', sec <= 5);
        if (sec <= 5 && sec > 0) sfx.tick();
      }
      if (ms <= 0) { ring.classList.add('is-out'); answer(-1); return; }
      timer = requestAnimationFrame(loop);
    };
    timer = requestAnimationFrame(loop);
  }
  function stopTimer() { cancelAnimationFrame(timer); }

  function answer(k) {
    if (locked) return;
    locked = true;
    stopTimer();
    const Q = QUESTIONS[i];
    const right = k === Q.c;
    if (right) score++;
    results.push(right);

    screen.querySelectorAll('.q-answer').forEach((b) => {
      const bk = +b.dataset.k;
      b.disabled = true;
      if (bk === Q.c) b.classList.add('is-correct');
      else if (bk === k) b.classList.add('is-wrong');
      else b.classList.add('is-dim');
    });

    const msg = screen.querySelector('.q-feedback__msg');
    const plain = Q.a[Q.c].replace(/<[^>]+>/g, '');
    if (right) { msg.textContent = 'Correct!'; sfx.right(); }
    else { msg.textContent = k === -1 ? `Time's up! It was ${KEYS[Q.c]}: ${plain}.` : `Not quite. It was ${KEYS[Q.c]}: ${plain}.`; msg.classList.add('is-wrong'); sfx.wrong(); }
    screen.querySelector('.q-score').textContent = `Score: ${score}`;
    screen.querySelector('.q-dots').outerHTML = dots();

    const last = i === QUESTIONS.length - 1;
    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'btn';
    next.dataset.act = 'next';
    next.textContent = last ? 'See my score →' : 'Next question →';
    screen.querySelector('.q-feedback').appendChild(next);
    if (quiz.contains(document.activeElement) || document.activeElement === document.body) next.focus({ preventScroll: true });
  }

  function endScreen() {
    stopTimer();
    const n = QUESTIONS.length;
    const msg = score === n ? 'Perfect score! You are a true movie expert.'
      : score >= 6 ? 'Great job! You really know your screens.'
      : score >= 4 ? 'Not bad! Read the magazine again and try one more time.'
      : 'Time for a movie night… and a second try!';
    screen.innerHTML = `
      <div class="q-end">
        <p class="label">Final score</p>
        <p class="q-end__score"><em>${score}</em> / ${n}</p>
        ${dots()}
        <p style="margin-top:1.2rem">${msg}</p>
        <button type="button" class="btn" data-act="again">Play again</button>
      </div>`;
    sfx.end();
    const btn = screen.querySelector('[data-act="again"]');
    if (quiz.contains(document.activeElement) || document.activeElement === document.body) btn.focus({ preventScroll: true });
  }

  /* ---------- Events ---------- */
  screen.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.act === 'start' || b.dataset.act === 'again') { i = 0; score = 0; results = []; showQuestion(); }
    else if (b.dataset.act === 'next') { i++; i < QUESTIONS.length ? showQuestion() : endScreen(); }
    else if (b.classList.contains('q-answer')) answer(+b.dataset.k);
  });

  // Keyboard shortcuts work while the quiz is on screen
  let quizVisible = false;
  new IntersectionObserver(([en]) => { quizVisible = en.isIntersecting; }, { threshold: 0.4 }).observe(quiz);

  document.addEventListener('keydown', (e) => {
    if (!quizVisible && !document.fullscreenElement) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t.closest && t.closest('input, textarea, .crossword')) return;
    const key = e.key.toUpperCase();
    const answers = screen.querySelectorAll('.q-answer');
    if (answers.length && !locked) {
      let k = KEYS.indexOf(key);
      if (k < 0 && ['1', '2', '3', '4'].includes(key)) k = +key - 1;
      if (k >= 0) { e.preventDefault(); answer(k); return; }
    }
    if (key === 'ENTER' || key === ' ') {
      const act = screen.querySelector('[data-act]');
      if (act && document.activeElement !== act && !(t.closest && t.closest('button, a'))) { e.preventDefault(); act.click(); }
    }
  });

  startScreen();
})();
