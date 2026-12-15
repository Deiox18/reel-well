/* ==========================================================================
   Reel Well · quiz.js
   Game-show trivia: one question at a time, 25-second ring, A–D answers.
   Keyboard: A–D or 1–4 to answer, Enter / Space for "Next".
   ========================================================================== */
(() => {
  'use strict';

  // Question bank: easy movie and series culture. Each game picks ROUND random
  // questions and shuffles the answers, so every round is different.
  // c = index of the correct answer in a.
  const BANK = [
    { q: 'Which movie has the famous line “I\'ll be back”?', a: ['<em>Rocky</em>', '<em>The Terminator</em>', '<em>Die Hard</em>', '<em>RoboCop</em>'], c: 1 },
    { q: 'Which animated film is set in Mexico during the Day of the Dead?', a: ['<em>Coco</em>', '<em>Encanto</em>', '<em>Moana</em>', '<em>Luca</em>'], c: 0 },
    { q: 'In which country is Disney\'s <em>Encanto</em> set?', a: ['Mexico', 'Peru', 'Colombia', 'Brazil'], c: 2 },
    { q: 'What is the name of Harry Potter\'s school of magic?', a: ['Narnia', 'Hogwarts', 'Mordor', 'Gotham'], c: 1 },
    { q: 'What is the name of the cowboy toy in <em>Toy Story</em>?', a: ['Buzz', 'Rex', 'Woody', 'Jessie'], c: 2 },
    { q: 'What is the name of the friendly snowman in <em>Frozen</em>?', a: ['Olaf', 'Sven', 'Kristoff', 'Hans'], c: 0 },
    { q: 'Which superhero is also called “the Dark Knight”?', a: ['Superman', 'Spider-Man', 'Iron Man', 'Batman'], c: 3 },
    { q: 'In <em>The Matrix</em>, what color is the pill that Neo takes?', a: ['Blue', 'Red', 'Green', 'White'], c: 1 },
    { q: 'In <em>Shrek</em>, what animal is Shrek\'s talking best friend?', a: ['A horse', 'A cat', 'A donkey', 'A dragon'], c: 2 },
    { q: 'In <em>The Lion King</em>, what is the name of Simba\'s father?', a: ['Scar', 'Mufasa', 'Rafiki', 'Timon'], c: 1 },
    { q: 'Which series is about robbers in red suits and Dalí masks?', a: ['<em>Narcos</em>', '<em>Élite</em>', '<em>La casa de papel</em>', '<em>Dark</em>'], c: 2 },
    { q: 'Which series has a girl with powers called Eleven?', a: ['<em>Stranger Things</em>', '<em>Wednesday</em>', '<em>The Witcher</em>', '<em>Dark</em>'], c: 0 },
    { q: 'Which South Korean series about a deadly game became a global hit in 2021?', a: ['<em>Kingdom</em>', '<em>Squid Game</em>', '<em>Sweet Home</em>', '<em>All of Us Are Dead</em>'], c: 1 },
    { q: 'What is the real name of Iron Man?', a: ['Bruce Wayne', 'Peter Parker', 'Steve Rogers', 'Tony Stark'], c: 3 },
    { q: 'Which movie takes place on a blue alien world called Pandora?', a: ['<em>Avatar</em>', '<em>Dune</em>', '<em>Interstellar</em>', '<em>Alien</em>'], c: 0 },
    { q: 'In <em>Finding Nemo</em>, what kind of fish is Nemo?', a: ['A shark', 'A clownfish', 'A goldfish', 'A tuna'], c: 1 },
    { q: 'In the movie <em>E.T.</em>, what does the alien want to do?', a: ['Eat pizza', 'Fly to Paris', 'Phone home', 'Find a dog'], c: 2 },
    { q: 'Which wizard says “You shall not pass!” in <em>The Lord of the Rings</em>?', a: ['Dumbledore', 'Gandalf', 'Merlin', 'Voldemort'], c: 1 },
    { q: 'The yellow Minions first appeared in which movie?', a: ['<em>Shrek</em>', '<em>Madagascar</em>', '<em>Despicable Me</em>', '<em>Ice Age</em>'], c: 2 },
    { q: 'In the series <em>Wednesday</em>, what is Wednesday\'s family name?', a: ['Addams', 'Simpson', 'Munster', 'Byers'], c: 0 },
    { q: 'Who played Ken in the 2023 movie <em>Barbie</em>?', a: ['Chris Evans', 'Tom Holland', 'Ryan Gosling', 'Zac Efron'], c: 2 },
    { q: 'What is the name of the ship in James Cameron\'s 1997 movie?', a: ['Titanic', 'Black Pearl', 'Poseidon', 'Nautilus'], c: 0 }
  ];
  const ROUND = 10;
  let QUESTIONS = [];
  const shuffle = (arr) => { const a = arr.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  function newRound() {
    QUESTIONS = shuffle(BANK).slice(0, ROUND).map((Q) => {
      const order = shuffle([0, 1, 2, 3]);
      return { q: Q.q, a: order.map((k) => Q.a[k]), c: order.indexOf(Q.c) };
    });
  }
  newRound();
  const TIME = 25;
  const KEYS = ['A', 'B', 'C', 'D'];

  const quiz = document.getElementById('quiz');
  const screen = document.getElementById('quiz-screen');
  const soundBtn = document.getElementById('quiz-sound');
  const fullBtn = document.getElementById('quiz-full');
  if (!quiz || !screen) return;

  let i = 0, score = 0, points = 0, streak = 0, results = [], timer = 0, left = TIME, locked = false, deadline = 0;
  let best = 0;
  try { best = +localStorage.getItem('rw-quiz-best') || 0; } catch (e) { /* private mode */ }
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
        <p class="label">Movie trivia · ${ROUND} random questions</p>
        <p class="q-start__title">Are you <em>ready?</em></p>
        <p>${TIME} seconds per question. Answer fast for bonus points, and get 3 in a row for a streak bonus!</p>
        ${best ? `<p class="q-best">Best score on this screen: <strong>${best}</strong> points</p>` : ''}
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
          <span class="q-score">Points: ${points}</span>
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
    let gain = 0;
    if (right) {
      score++; streak++;
      const msLeft = Math.max(0, deadline - performance.now());
      gain = 100 + Math.round(100 * msLeft / (TIME * 1000));   // faster = more points
      if (streak >= 3) gain += 50;                              // streak bonus
      points += gain;
    } else streak = 0;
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
    if (right) {
      msg.textContent = streak >= 3 ? `Correct! 🔥 ${streak} in a row!` : 'Correct!';
      sfx.right();
      const pop = document.createElement('span');
      pop.className = 'q-pop'; pop.textContent = `+${gain}`;
      screen.querySelector('.q-top').appendChild(pop);
    }
    else { msg.textContent = k === -1 ? `Time's up! It was ${KEYS[Q.c]}: ${plain}.` : `Not quite. It was ${KEYS[Q.c]}: ${plain}.`; msg.classList.add('is-wrong'); sfx.wrong(); }
    screen.querySelector('.q-score').textContent = `Points: ${points}`;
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
      : score >= 7 ? 'Great job! You really know your screens.'
      : score >= 4 ? 'Not bad! Play again: the questions change every round.'
      : 'Time for a movie night… and a second try!';
    const record = points > best;
    if (record) { best = points; try { localStorage.setItem('rw-quiz-best', String(best)); } catch (e) { /* private mode */ } }
    screen.innerHTML = `
      <div class="q-end">
        <p class="label">Final score</p>
        <p class="q-end__score"><em>${points}</em> pts</p>
        <p class="q-end__sub">${score} / ${n} correct${record ? ' · <strong>New best score!</strong>' : ` · Best: ${best}`}</p>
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
    if (b.dataset.act === 'start' || b.dataset.act === 'again') { newRound(); i = 0; score = 0; points = 0; streak = 0; results = []; showQuestion(); }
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
