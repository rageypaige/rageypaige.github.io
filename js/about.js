/* About: a yellow pen doodle over the portrait. The mustache draws itself, then the top hat,
   it holds for a moment, wipes away, and draws again. Runs only while the photo is on screen
   and the tab is showing. With reduced motion the doodle is simply there, drawn. */
(() => {
  const fig = document.querySelector('.rd-about__portrait');
  if (!fig || !fig.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const paths = [...fig.querySelectorAll('.rd-about__doodle path')];
  fig.classList.add('is-doodling');

  let visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.3 }).observe(fig);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const wait = async (ms) => { await sleep(ms); while (!visible || document.hidden) await sleep(250); };
  const pen = 'cubic-bezier(.5, 0, .3, 1)';
  const stroke = (p, from, to, duration, delay = 0) =>
    p.animate([{ strokeDashoffset: from }, { strokeDashoffset: to }], { duration, delay, easing: pen, fill: 'forwards' }).finished;

  (async () => {
    await wait(900);
    for (;;) {
      // each stroke carries its own start time and length, from tools/about-doodle.py
      const drawn = paths.map((p) => stroke(p, 1, 0, +p.dataset.d || 400, (+p.dataset.t || 0) - 900));
      await Promise.all(drawn);
      await wait(4200);
      // wipe it all away in the direction it was drawn, a beat apart
      await Promise.all(paths.map((p, i) => stroke(p, 0, -1, 480, i * 18)));
      paths.forEach((p) => p.getAnimations().forEach((a) => a.cancel()));
      await wait(900);
    }
  })();
})();

/* About: the marker swipes across each highlighted phrase, one after another in reading order,
   once the paragraph is on screen. Without script or with reduced motion they're simply highlighted. */
(() => {
  const para = document.querySelector('.rd-about__more');
  const marks = para ? [...para.querySelectorAll('.rd-hl')] : [];
  if (!marks.length || !window.CSS || !CSS.supports('transition-property', '--hl') ||
      matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  para.classList.add('is-hl-waiting');
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    let at = 900; // let the page settle in first
    marks.forEach((m) => {
      const ms = Math.min(800, Math.max(380, m.textContent.length * 24)); // longer phrases take a longer swipe
      m.style.transitionDuration = ms + 'ms';
      setTimeout(() => m.classList.add('is-on'), at);
      at += ms + 260;
    });
  }, { threshold: 0.6 }).observe(para);
})();
