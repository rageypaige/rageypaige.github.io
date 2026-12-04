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

  // how long each stroke takes, and when it starts after the one before: mustache sides,
  // their second pass, then the hat's left side, top, right side, brim, band and its hatching
  const plan = [[650, 0], [650, 380], [420, 420], [420, 220], [360, 520], [520, 260], [360, 420], [620, 260], [380, 480], [460, 260]];

  (async () => {
    await wait(900);
    for (;;) {
      let t = 0;
      const drawn = paths.map((p, i) => { const [d, gap] = plan[i] || [400, 250]; t += gap; return stroke(p, 1, 0, d, t); });
      await Promise.all(drawn);
      await wait(4200);
      // wipe it all away in the direction it was drawn, a beat apart
      await Promise.all(paths.map((p, i) => stroke(p, 0, -1, 520, i * 35)));
      paths.forEach((p) => p.getAnimations().forEach((a) => a.cancel()));
      await wait(900);
    }
  })();
})();
