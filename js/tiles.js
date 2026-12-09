/* Live tiles on the homepage: each case study plays its key moment on a loop, only while it's on screen,
   and shows its finished state, still, when someone prefers reduced motion. The four run on different
   timings so they drift apart instead of moving in step. Styles are in css/tiles.css. */

/* WestJet: the window shade is down. Every so often it lifts a little for a glimpse of sky, holds,
   and closes again. Plays only while the tile is on screen. With reduced motion the shade stays down. */
(() => {
  const tile = document.querySelector('[data-live="wj"]');
  if (!tile) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; tile.classList.toggle('on', visible); }, { threshold: 0.35 }).observe(tile);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const wait = async (ms) => { await sleep(ms); while (!visible || document.hidden) await sleep(250); };

  (async () => {
    await wait(0); await wait(2200);                   // out of step with its neighbours
    for (;;) {
      tile.classList.add('peek'); await wait(1150 + 2000);    // a glimpse of sky
      tile.classList.remove('peek'); await wait(1150 + 3600); // back under wraps
    }
  })();
})();

/* Passkeys: the full phone on the sign-in screen, zoom in, tap the passkey icon in the email field,
   the iOS passkey sheet rises as the view pulls back, tap Continue, Face ID, a tick, the sheet drops
   and it starts again. No typing: that's the point. Plays only while the tile is on screen.
   Its loop is a different length from the Platinum tile's and starts later, so the two drift apart
   instead of zooming in step.
   With reduced motion it shows the passkey sheet, still. */
(() => {
  const tile = document.querySelector('[data-live="pk"]');
  if (!tile) return;
  const phone = tile.querySelector('.pk-phone'), tap = tile.querySelector('.tap');
  const on = (...c) => phone.classList.add(...c), off = (...c) => phone.classList.remove(...c);

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { on('sheet'); return; }

  let visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.35 }).observe(tile);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const wait = async (ms) => { await sleep(ms); while (!visible || document.hidden) await sleep(250); };

  // a tap at a point in the screen image's pixels
  async function press(x, y, during) {
    tap.setAttribute('transform', `translate(${x} ${y})`);
    tap.classList.remove('off', 'press'); tap.getBoundingClientRect(); tap.classList.add('on');
    await wait(380); tap.classList.add('press'); if (during) during(); await wait(140);
    tap.classList.remove('press'); tap.classList.add('off'); await sleep(320); tap.classList.remove('on', 'off');
  }

  (async () => {
    await wait(0); await wait(2600);                 // start after the Platinum tile has zoomed in
    for (;;) {
      await wait(800);
      on('zoom'); await wait(1450);
      await press(994, 972);                          // the passkey icon in the email field
      off('zoom'); await wait(260); on('sheet');       // pull back as the sheet rises
      await wait(1400);
      await press(562, 2109, () => on('press'));      // Continue
      off('press'); await wait(120);
      on('fid'); await wait(1150);                     // Face ID scans
      on('ok'); await wait(800);                       // signed in
      off('fid'); await wait(200);
      on('drop'); off('sheet'); await wait(450);       // the sheet drops away
      off('drop', 'ok'); await wait(1300);             // a breath on the full phone, then again
    }
  })();
})();

/* Petro-Points Platinum: 0 L on the full phone, zoom in, the arc fills to 1,000 L while the count
   runs on to 1,200 L; when it lands, confetti floats down and the label turns to "Status kept".
   Zoom back out, rewind, repeat.
   Plays only while the tile is on screen. With reduced motion it shows the finished state, still. */
(() => {
  const tile = document.querySelector('[data-live="plat"]');
  if (!tile) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone = tile.querySelector('.plat'), fill = tile.querySelector('.arc-fill'), dot = tile.querySelector('.arc-dot');
  const num = tile.querySelector('.num'), keep = tile.querySelector('.keep'), live = tile.querySelector('.live-g');
  const canvas = tile.querySelector('.confetti'), ctx = canvas.getContext('2d');

  // the arc, in the screen image's own pixels: centre (551, 1230), radius 272, from the left end round to the right
  const CX = 551, CY = 1230, R = 272, A0 = 0.038;
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  function set(litres) {
    const t = Math.min(1, litres / 1000), a = Math.PI - (A0 + t * (Math.PI - 2 * A0));
    // the fill ends right under the dot's centre
    fill.style.strokeDasharray = `${((Math.PI - a) / Math.PI) * 1000} 1000`;
    dot.setAttribute('cx', (CX + R * Math.cos(a)).toFixed(1));
    dot.setAttribute('cy', (CY - R * Math.sin(a)).toFixed(1));
    num.textContent = fmt(litres) + 'L';
    if (!kept) keep.textContent = fmt(Math.max(0, 1000 - litres)) + 'L remaining';
  }
  // the left label: litres remaining while it fills, then "Status kept" with a quick crossfade
  let kept = false;
  function keepStatus(on) {
    kept = on; keep.classList.add('swap');
    setTimeout(() => { keep.textContent = on ? 'Status kept' : '0L remaining'; keep.classList.toggle('kept', on); keep.classList.remove('swap'); }, 180);
  }

  // confetti: a soft shower from the number, in Petro reds, greys and white. Gentle on purpose:
  // a few small pieces lift a little, then float down slowly like paper, swaying side to side
  const COLORS = ['#e4002b', '#c8102e', '#8a2225', '#b3b3b3', '#d9d9d9', '#ffffff', '#e4002b'];
  let bits = [], raf = 0;
  function size() { const r = tile.getBoundingClientRect(), d = devicePixelRatio || 1; canvas.width = r.width * d; canvas.height = r.height * d; ctx.setTransform(d, 0, 0, d, 0, 0); return r; }
  function burst() {
    const r = size(), n = num.getBoundingClientRect(), ox = n.left + n.width / 2 - r.left, oy = n.top + n.height / 2 - r.top, s = r.width / 600;
    bits = Array.from({ length: 44 }, () => {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1, sp = (2 + Math.random() * 3.4) * s;
      return { x: ox + (Math.random() - .5) * 30 * s, y: oy, vx: Math.cos(ang) * sp * 1.15, vy: Math.sin(ang) * sp - 1.4 * s, rot: Math.random() * 6, vr: (Math.random() - .5) * .14,
        w: (4 + Math.random() * 5) * s, h: (3 + Math.random() * 4) * s, shape: Math.floor(Math.random() * 3), c: COLORS[Math.floor(Math.random() * COLORS.length)], wob: Math.random() * 6, sway: (0.6 + Math.random() * 0.9) * s, flip: Math.random() * 6, fall: (0.55 + Math.random() * 0.5) * s, life: 1 };
    });
    cancelAnimationFrame(raf);
    const g = 0.03 * s;
    const step = () => {
      ctx.clearRect(0, 0, r.width, r.height);
      let alive = 0;
      for (const b of bits) {
        // gentle gravity, air drag, and a slow fall speed it never goes past, so pieces drift rather than drop
        b.vy = Math.min(b.vy + g, b.fall); b.vx *= 0.97; if (b.vy < 0) b.vy *= 0.97;
        b.x += b.vx + Math.sin(b.wob += 0.035) * b.sway; b.y += b.vy; b.rot += b.vr; b.flip += 0.07;
        if (b.vy > 0) b.life -= 0.0042;
        if (b.life <= 0 || b.y > r.height + 20) continue;
        alive++;
        ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(.9, b.life * 1.2)); ctx.translate(b.x, b.y); ctx.rotate(b.rot); ctx.scale(1, Math.cos(b.flip)); ctx.fillStyle = b.c;
        if (b.shape === 0) ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
        else if (b.shape === 1) { ctx.beginPath(); ctx.ellipse(0, 0, b.w / 2, b.h / 2.4, 0, 0, 7); ctx.fill(); }
        else { ctx.beginPath(); ctx.moveTo(0, -b.h / 1.6); ctx.lineTo(b.w / 1.8, b.h / 2); ctx.lineTo(-b.w / 1.8, b.h / 2); ctx.fill(); }
        ctx.restore();
      }
      if (alive) raf = requestAnimationFrame(step); else ctx.clearRect(0, 0, r.width, r.height);
    };
    raf = requestAnimationFrame(step);
  }

  if (still) { phone.classList.add('zoom'); set(1200); keep.textContent = 'Status kept'; keep.classList.add('kept'); kept = true; return; }

  let visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.35 }).observe(tile);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const wait = async (ms) => { await sleep(ms); while (!visible || document.hidden) await sleep(250); };
  const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const tween = (from, to, ms, e = ease) => new Promise((res) => {
    const t0 = performance.now();
    const step = (now) => { const t = Math.min(1, (now - t0) / ms); set(from + (to - from) * e(t)); t < 1 ? requestAnimationFrame(step) : res(); };
    requestAnimationFrame(step);
  });

  (async () => {
    set(0); await wait(0);
    for (;;) {
      await wait(900);
      phone.classList.add('zoom'); await wait(1300);
      // one smooth count: the bar is full at 1,000 L, the number settles on 1,200 L
      await tween(0, 1200, 3200);
      burst(); keepStatus(true);
      await wait(3600);
      phone.classList.remove('zoom'); await wait(1400);
      keepStatus(false); await wait(200);
      await tween(1200, 0, 800);
    }
  })();
})();

/* Duet Booth: the "me and me" strip prints down into your "strip ready" screen, each photo develops
   in turn from blank paper, then the words and buttons fade in. Hold, fade, repeat.
   Plays only while the tile is on screen. With reduced motion the finished screen shows as a still. */
(() => {
  const tile = document.querySelector('[data-live="dt"]');
  if (!tile) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const win = tile.querySelector('.dw'), devs = [...tile.querySelectorAll('.dw-dev')];

  let visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.35 }).observe(tile);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const wait = async (ms) => { await sleep(ms); while (!visible || document.hidden) await sleep(250); };

  (async () => {
    await wait(0); await wait(1300);                   // a beat after its neighbours
    for (;;) {
      await wait(500);
      win.classList.add('is-print'); await wait(1300);     // the strip prints down
      for (const d of devs) { d.classList.add('gone'); await wait(550); }   // each photo develops
      await wait(400);
      win.classList.add('is-words'); await wait(3000);      // your duet strip is ready
      win.classList.add('is-out'); await wait(600);
      // reset out of sight, with no transitions, then bring the screen back
      win.querySelectorAll('.dw-print, .dw-dev, .dw-copy').forEach((el) => (el.style.transition = 'none'));
      win.classList.remove('is-print', 'is-words'); devs.forEach((d) => d.classList.remove('gone'));
      win.getBoundingClientRect();
      win.querySelectorAll('.dw-print, .dw-dev, .dw-copy').forEach((el) => (el.style.transition = ''));
      win.classList.remove('is-out');
    }
  })();
})();

/* Design system: the home screen in light mode beside a hand-drawn switch. The switch flips, the
   dark theme spreads across the screen, it holds, then flips back. Plays only while the tile is on
   screen. With reduced motion it shows dark mode, still. */
(() => {
  const tile = document.querySelector('[data-live="ds"]');
  if (!tile) return;
  const sw = tile.querySelector('.ds-switch');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { tile.classList.add('dark'); return; }
  if (typeof boil === 'function') boil(sw);

  let visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.35 }).observe(tile);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const wait = async (ms) => { await sleep(ms); while (!visible || document.hidden) await sleep(250); };

  (async () => {
    await wait(0); await wait(1800);                 // out of step with its neighbours
    for (;;) {
      tile.classList.add('dark'); await wait(1150 + 2600);     // flip to dark, hold
      tile.classList.remove('dark'); await wait(1150 + 2400);  // and back to light
    }
  })();
})();
