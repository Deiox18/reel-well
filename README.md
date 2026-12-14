# Reel Well · Issue 01 · December 2026

A multimodal digital magazine for **Intensive English I – G8**, Universidad Nacional de Colombia.
Guiding question: *To get out of the academic routine, how can movies and series help students to be happier?*

Group: Erick S. Sanchez, Diever S. Urbano, Juan D. Villanueva, Juan M. Palacios
Teacher: Senda Valentina María García Castaño

Plain HTML + CSS + JavaScript. No build step. GitHub Pages serves it as it is.

---

## 1. Preview on your computer

Some parts (the review and the summary) load from separate files, and browsers block that when you
double-click `index.html`. Use a tiny local server instead:

```
cd reel-well
python -m http.server 8000
```

Then open <http://localhost:8000>.

Useful extras:

- `http://localhost:8000/?intro` plays the 3-2-1 film intro again (it normally plays once per browser session).
- Press **P** to toggle **presentation mode** (bigger text, no film grain). Good for a weak projector.
- The quiz has a **Fullscreen** button, and you can answer with the keys **A–D** or **1–4**, and press **Enter** for the next question.

---

## 2. Add the recordings

1. Save each file with **exactly** this name:

   | Slot | File | Title | Speaker |
   |---|---|---|---|
   | A | `assets/audio/editor-welcome.m4a` ✅ | Welcome to Reel Well | Juan M. Palacios |
   | B | `assets/audio/feature-podcast.m4a` ✅ | The Reel Well Podcast: Rewatching without guilt | Juan D. Villanueva |
   | C | `assets/audio/quiz-host.m4a` ✅ | Your quiz host | Erick S. Sanchez |
   | D | `assets/audio/closing.mp3` ✅ | Watch with intention | Diever S. Urbano |

2. Open `js/main.js`. At the top there is a `CONFIG` block. For each slot that has its file, change
   `ready: false` to `ready: true`.
3. To change a speaker or a title, edit the same block.
4. **Video instead of audio?** Put the mp4 in `assets/video/`, then in that slot set
   `type: 'video'` and `src: './assets/video/your-file.mp4'`.

Keep files small: mp3 or m4a at 128 kbps is enough (m4a from a phone recorder works as is). Videos at 720p, under ~25 MB.
Nothing downloads until someone presses play.

---

## 3. Add the review and the summary

- **Derry Girls review:** open `content/review.html`, delete the "coming soon" line, paste the text
  as paragraphs (`<p>…</p>`), and set the stars in `data-rating="0"` (for example `4.5`).
- **Culture Shock summary:** open `content/summary.html`, delete the "coming soon" line and paste the
  text as paragraphs.

You don't need to touch `index.html`.

---

## 4. Add the Bienestar link

In `js/main.js` → `CONFIG`, put the official URL between the quotes:

```js
bienestarUrl: 'https://...'
```

---

## 5. Publish on GitHub Pages

1. Create a **public** repository, for example `reel-well`, and upload everything in this folder to `main`.
2. In the repository: **Settings → Pages → Source: "Deploy from a branch" → `main` / root → Save**.
3. After 1–2 minutes the site is at `https://<username>.github.io/reel-well/`.

All paths are relative, so it works in that sub-folder.

---

## 6. Folder map

```
index.html            all the magazine text and structure
css/styles.css        design, layout and animations
js/main.js            CONFIG (recordings, Bienestar link), intro, reveals, lists, flip cards
js/quiz.js            trivia quiz questions and game logic
js/crossword.js       crossword words, clues and game logic
content/review.html   Derry Girls review (paste here)
content/summary.html  Culture Shock summary (paste here)
assets/img/           optimized photos (WebP) and favicon
assets/audio/         recordings (mp3 or m4a)
assets/video/         optional mp4 recordings
```

Photos: Unsplash / Pexels. No movie posters, stills or logos are used.
