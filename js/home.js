/* Homepage only: the typing verb, and the hero cat walking the line as you scroll.
   walker() and the line drawing come from site.js, which loads first. */

// typing verbs
(() => {
  const VERBS = ['design', 'user test', 'sketch', 'refine', 'polish', 'ship'];
  const word = document.getElementById('word'), verb = document.getElementById('verb'), h1 = document.querySelector('h1');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const jitter = (base) => base + Math.random() * base * 0.8;
  async function backspace() { verb.classList.add('typing'); while (word.textContent.length) { word.textContent = word.textContent.slice(0, -1); await wait(jitter(45)); } }
  async function type(text) { for (let i = 1; i <= text.length; i++) { word.textContent = text.slice(0, i); await wait(i === 1 ? 160 : jitter(70)); } verb.classList.remove('typing'); }
  async function loop() {
    let i = 0; await wait(document.documentElement.classList.contains('anim') ? 3800 : 2600);
    while (true) {
      i = (i + 1) % VERBS.length;
      if (still) { word.textContent = VERBS[i]; await wait(3200); continue; }
      await backspace(); await wait(260); await type(VERBS[i]); await wait(i === 0 ? 3400 : 2200);
    }
  }
  // hold the headline at its tallest so nothing jumps as the word changes
  function reserve() {
    const keep = word.textContent; h1.style.minHeight = ''; let max = 0;
    for (const v of VERBS) { word.textContent = v; max = Math.max(max, h1.offsetHeight); }
    word.textContent = keep; h1.style.minHeight = max + 'px';
  }
  document.fonts.ready.then(reserve); addEventListener('resize', reserve);
  loop();
})();

// hero: the cat walks the line as you scroll, until the line nears the top of the screen
(() => {
  const line = document.getElementById('line');
  walker(line, document.getElementById('cat'), (track) => {
    const lineTop = line.getBoundingClientRect().top + scrollY;
    const span = Math.max(240, lineTop - 160);
    return Math.min(1, Math.max(0, scrollY / span)) * track;
  });
})();
