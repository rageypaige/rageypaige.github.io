/* Shared site behaviour: the nav's entrance, scroll-in reveals, the hand-drawn
   lines and the cats who walk them, and the footer's copy-email button.
   Pages opt in to the entrance by having the .anim class on <html>, set by a
   one-line script in the head when the visitor hasn't asked for reduced motion. */

// case studies: swap a few straight dividers for the hand-drawn line
(() => {
  const rule = () => {
    const d = document.createElement('div');
    d.className = 'line line--rule';
    d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<svg class="rule" viewBox="0 0 1109 14" preserveAspectRatio="none"><path fill="currentColor"/><path fill="currentColor"/></svg>';
    return d;
  };
  document.querySelectorAll('.rd-cs-meta, .rd-cs-next').forEach((el) => el.before(rule()));
})();

// entrance + reveal-on-scroll
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('anim')) return;
  document.querySelectorAll('.site-nav > *').forEach((el, i) => el.style.setProperty('--i', i));
  const go = () => root.classList.add('go');
  Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 500))]).then(() => requestAnimationFrame(go));
  document.querySelectorAll('.foot-hi, .foot-col, .foot-bar').forEach((el, i) => { el.classList.add('rv'); el.style.setProperty('--d', i * 80 + 'ms'); });
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -4% 0px', threshold: 0 });
  document.querySelectorAll('.rv, .line').forEach((el) => io.observe(el));
})();

// draw each hand-drawn line at its real width: a wandering pen stroke that swells and thins,
// lifted once part-way and restarted, the way a line drawn by hand usually is
(() => {
  const svgs = [...document.querySelectorAll('svg.rule')];
  const MID = 7;
  function stroke(x0, x1, yOf, wOf) {
    const top = [], bot = [];
    for (let x = x0; x <= x1; x += 4) {
      const e = Math.min(1, (x - x0) / 14, (x1 - x) / 22);             // taper: blunt start, thinner tail
      const hw = wOf(x) * (0.45 + 0.55 * Math.sqrt(Math.max(0, e))) / 2;
      top.push([x, yOf(x) - hw]); bot.push([x, yOf(x) + hw]);
    }
    const pts = top.concat(bot.reverse());
    let d = `M${pts[0][0]} ${pts[0][1].toFixed(2)}`;
    for (let i = 1; i < pts.length; i++) {                              // smooth through midpoints
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
      d += ` Q${ax} ${ay.toFixed(2)} ${((ax + bx) / 2).toFixed(1)} ${((ay + by) / 2).toFixed(2)}`;
    }
    return d + 'Z';
  }
  function draw() {
    svgs.forEach((svg, k) => {
      const w = Math.max(100, Math.round(svg.getBoundingClientRect().width));
      let seed = 6199 + k * 101; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
      // hand jitter: random heights every 34px, eased between so there are no kinks
      const jit = []; for (let i = 0; i <= (w + 320) / 34 + 2; i++) jit.push(rnd() * 2.2);
      const J = (x) => { const f = x / 34, i = Math.floor(f), t = (1 - Math.cos((f - i) * Math.PI)) / 2; return jit[i] * (1 - t) + jit[i + 1] * t; };
      const wave = (x) => 2.2 * Math.sin(x / 170 + k * 2) + 1.5 * Math.sin(x / 61 + 1.7);
      const width = (x) => Math.max(0.9, 1.5 + 0.4 * Math.sin(x / 83 + k) + 0.25 * Math.sin(x / 29 + 2));
      const lift = Math.round(w * (0.58 + 0.08 * k));                  // where the pen lifts
      const yA = (x) => MID + wave(x) + J(x);
      const yB = (x) => MID + 0.7 + wave(x) * 0.92 + J(x + 300) * 0.9;
      svg.setAttribute('viewBox', `0 0 ${w} 14`);
      const [pa, pb] = svg.querySelectorAll('path');
      pa.setAttribute('d', stroke(2, lift + 7, yA, width));
      pb.setAttribute('d', stroke(lift - 5, w - 2, yB, (x) => width(x) * 0.9));
      svg._yAt = (x) => (x < lift + 1 ? yA(x) : yB(x)) - MID;            // so the cat can stand on it
    });
  }
  draw(); addEventListener('resize', draw);
})();

// the cat's lines "boil" a little, like a hand-drawn animation redrawn each frame
function boil(cat) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let seed = 4242; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
  const items = [...cat.querySelectorAll('path, circle')].map((el) => {
    if (el.tagName === 'circle') {
      const base = ['cx', 'cy', 'r'].map((a) => +el.getAttribute(a));
      return { el, frames: [0, 1, 2].map((f) => f === 0 ? base : [base[0] + rnd() * 0.5, base[1] + rnd() * 0.5, base[2] * (1 + rnd() * 0.25)]) };
    }
    const d = el.getAttribute('d');
    return { el, frames: [0, 1, 2].map((f) => f === 0 ? d : d.replace(/-?\d+(\.\d+)?/g, (n) => (+n + rnd() * 0.55).toFixed(2))) };
  });
  let f = 0;
  setInterval(() => {
    f = (f + 1) % 3;
    items.forEach(({ el, frames }) => {
      const v = frames[f];
      if (el.tagName === 'circle') { el.setAttribute('cx', v[0].toFixed(2)); el.setAttribute('cy', v[1].toFixed(2)); el.setAttribute('r', v[2].toFixed(2)); }
      else el.setAttribute('d', v);
    });
  }, 150);
}

// a cat that walks along a line toward wherever target() says
function walker(line, cat, target, maxSpeed) {
  const part = (n) => cat.querySelector(`[data-part="${n}"]`);
  const legA = part('legA'), legB = part('legB'), armL = part('armL'), armR = part('armR'), upper = part('upper');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CAT_W = 25, START = 6;
  let x = 0, dist = 0, facing = 1, idle = 0, waved = false, waveT = -1, hopT = -1;
  // a happy hop and a wave, when something good happens (the footer fish, say)
  cat._celebrate = () => { const now = performance.now(); waveT = now; if (!still) hopT = now; };
  const track = () => line.clientWidth - CAT_W - START;
  const tail = cat.querySelector('[data-part="tail"]');
  function pose(phase, moving, t) {
    const swing = moving ? Math.sin(phase) : 0;
    legA.setAttribute('transform', `rotate(${(swing * 22).toFixed(2)} 12.5 31.4)`);
    legB.setAttribute('transform', `rotate(${(-swing * 22).toFixed(2)} 12.5 31.4)`);
    let l = swing * 9, r = swing * 9;
    if (waveT >= 0) { const w = (t - waveT) / 1500; if (w < 1) r = -66 + Math.sin(w * Math.PI * 6) * 14; else waveT = -1; }
    armL.setAttribute('transform', `rotate(${l.toFixed(2)} 12.5 23.4)`);
    armR.setAttribute('transform', `rotate(${r.toFixed(2)} 12.5 23.4)`);
    tail.setAttribute('transform', `rotate(${(Math.sin(t / (moving ? 160 : 700)) * (moving ? 7 : 4)).toFixed(2)} 12.8 31.4)`);
    upper.setAttribute('transform', `translate(0 ${(moving ? Math.abs(Math.cos(phase)) * -1 : 0).toFixed(2)})`);
  }
  function frame(t) {
    const goal = Math.max(0, Math.min(track(), target(track()))), prev = x;
    let step = (goal - x) * (still ? 1 : 0.14);
    if (maxSpeed && !still) step = Math.max(-maxSpeed, Math.min(maxSpeed, step));
    x += step; if (Math.abs(goal - x) < 0.05) x = goal;
    const dx = x - prev;
    if (Math.abs(dx) > 0.02) { facing = dx > 0 ? 1 : -1; idle = 0; } else idle++;
    dist += Math.abs(dx);
    const rule = line.querySelector('svg.rule');
    let lift = rule && rule._yAt ? rule._yAt(START + x + 12.5) : 0;
    if (hopT >= 0) { const h = (t - hopT) / 520; if (h < 1) lift -= Math.sin(h * Math.PI) * 16; else hopT = -1; }
    cat.style.transform = `translate(${x.toFixed(2)}px, ${lift.toFixed(2)}px) scaleX(${facing})`;
    if (!still && x >= track() - 0.5 && !waved) { waved = true; waveT = t; }
    if (x < track() - 40) waved = false;
    pose(dist / 7, !still && idle < 4, t);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  boil(cat);
}

// footer: the cat strolls over to wherever your pointer is
(() => {
  if (!document.getElementById('line2')) return;
  const foot = document.querySelector('.site-foot'), line = document.getElementById('line2');
  let want = null;
  const setFrom = (e) => { const r = line.getBoundingClientRect(); want = e.clientX - r.left - 12; };
  foot.addEventListener('pointermove', setFrom);
  foot.addEventListener('pointerdown', setFrom);
  walker(line, document.getElementById('cat2'), (track) => want === null ? track * 0.5 : want, 2.2);
})();

// footer: over the footer your pointer becomes a little hand-drawn fish, and the cat chases it.
// Touch the fish to the cat and it gets eaten: a hop, a wave, a few hearts, then a new fish.
// Only with a mouse or trackpad; the fish's nose is exactly where you click.
(() => {
  const foot = document.querySelector('.site-foot');
  if (!foot || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wrap = document.createElement('div');
  wrap.className = 'fish-cursor'; wrap.setAttribute('aria-hidden', 'true');
  // drawn facing left, nose at (2, 12)
  wrap.innerHTML = '<svg viewBox="0 0 40 24" width="40" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'
    + '<path d="M1.6 12.4 C5.6 5.4 14.8 3.4 21.9 6.3 C25.5 7.7 27.8 9.9 29.6 11.9"/>'
    + '<path d="M2.4 11.8 C6.4 18.6 15.4 20.3 22.3 17.6 C25.6 16.3 27.9 14.3 29.5 12.2"/>'
    + '<path data-part="tail" d="M29.3 12 C31.6 9 34.2 6.4 37.9 5 C36.5 9.3 36.6 14.3 38.1 18.8 C34.4 17.4 31.7 15 29.2 12.3"/>'
    + '<path d="M12.4 7.4 C10.7 10.1 10.8 13.7 12.6 16.5"/>'
    + '<path stroke-width="1.2" d="M16.6 10.2 C17.8 11.3 17.8 12.9 16.6 14 M20.6 9.6 C21.9 10.9 21.9 13 20.6 14.4"/>'
    + '<circle cx="7.6" cy="10.3" r="1.25" fill="currentColor" stroke="none"/>'
    + '</svg>';
  document.body.appendChild(wrap);
  const svg = wrap.firstChild, tail = svg.querySelector('[data-part="tail"]');
  const cat = document.getElementById('cat2');
  let x = 0, y = 0, lastX = null, facing = -1, on = false, raf = 0, eaten = false, armed = true;
  function draw(t) {
    // the fish turns to swim the way you move, and flicks its tail
    svg.style.transform = `translate(${facing < 0 ? -2 : -38}px, -12px) scaleX(${facing < 0 ? 1 : -1})`;
    wrap.style.transform = `translate(${x}px, ${y}px)`;
    if (!still) tail.setAttribute('transform', `rotate(${(Math.sin(t / 90) * 9).toFixed(2)} 29.4 12)`);
    raf = on ? requestAnimationFrame(draw) : 0;
  }
  foot.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    x = e.clientX; y = e.clientY;
    if (lastX !== null && Math.abs(x - lastX) > 1.5) facing = x < lastX ? -1 : 1;
    lastX = x;
    if (!on && !eaten) { on = true; foot.classList.add('has-fish'); wrap.classList.add('is-on'); raf = raf || requestAnimationFrame(draw); }
    if (on && !eaten && cat) {
      const c = cat.getBoundingClientRect();
      const touching = x > c.left - 4 && x < c.right + 4 && y > c.top - 4 && y < c.bottom + 2;
      // a new fish has to swim away from the cat before it can be caught again
      if (touching && armed) gulp(c); else if (!touching) armed = true;
    }
  });
  // a hand-drawn heart, pen-drawn like the cat
  const HEART = '<svg viewBox="0 0 16 15" width="14" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13.6 C5.2 11.4 1.6 8.8 1.7 5.3 C1.8 2.6 4.6 1.3 6.6 2.9 C7.3 3.5 7.8 4.3 8 5 C8.3 4.1 8.9 3.2 9.8 2.6 C12 1.2 14.6 2.8 14.4 5.6 C14.2 9 10.6 11.6 7.6 13.9"/></svg>';
  function gulp(c) {
    eaten = true; on = false; armed = false;
    wrap.classList.add('is-eaten'); wrap.classList.remove('is-on');
    foot.classList.remove('has-fish');            // your own pointer, while the next fish is on its way
    if (cat._celebrate) cat._celebrate();
    [[-12, -6, 0], [2, -16, 140], [14, -4, 260]].forEach(([dx, dy, delay], i) => {
      const h = document.createElement('div');
      h.className = 'fish-heart'; h.setAttribute('aria-hidden', 'true'); h.innerHTML = HEART;
      h.style.left = (c.left + c.width / 2 - 7 + dx) + 'px'; h.style.top = (c.top - 6 + dy) + 'px';
      document.body.appendChild(h);
      const rise = still ? [{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 0 }]
        : [{ opacity: 0, transform: 'translateY(4px) scale(.6) rotate(0deg)' }, { opacity: 1, transform: `translateY(-10px) scale(1) rotate(${i % 2 ? 8 : -8}deg)`, offset: .3 }, { opacity: 0, transform: `translateY(-34px) scale(.9) rotate(${i % 2 ? -6 : 6}deg)` }];
      h.animate(rise, { duration: 1300, delay, easing: 'ease-out', fill: 'both' }).finished.then(() => h.remove());
    });
    setTimeout(() => {
      eaten = false; wrap.classList.remove('is-eaten');
      if (foot.matches(':hover')) { on = true; foot.classList.add('has-fish'); wrap.classList.add('is-on'); raf = raf || requestAnimationFrame(draw); }
    }, 1100);
  }
  foot.addEventListener('pointerleave', () => { on = false; lastX = null; foot.classList.remove('has-fish'); wrap.classList.remove('is-on'); });
  if (!still && typeof boil === 'function') boil(svg);
})();

// everywhere else: three little yellow pen ticks fan out from the tip of your pointer, like the marks
// you'd doodle next to something to make it pop. They jitter like the cat and burst out when you click.
// Mouse and trackpad only, and they step aside in the footer, where the fish takes over.
(() => {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const foot = document.querySelector('.site-foot');
  const el = document.createElement('div');
  el.className = 'tick-cursor'; el.setAttribute('aria-hidden', 'true');
  // drawn around the pointer's tip at (0, 0), up and to the left of the arrow
  el.innerHTML = '<svg viewBox="-15 -15 30 30" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">'
    + '<path d="M-6.4 -0.2 C-8.2 -0.5 -10.1 -0.6 -12.2 -1.1"/>'
    + '<path d="M-4.9 -4.6 C-6.2 -6.1 -7.4 -7.6 -8.9 -9.3"/>'
    + '<path d="M-0.4 -6.6 C-0.5 -8.4 -0.7 -10.2 -1.1 -12.3"/>'
    + '</svg>';
  document.body.appendChild(el);
  const svg = el.firstChild;
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    el.style.transform = `translate(${e.clientX - 15}px, ${e.clientY - 15}px)`;
    el.classList.toggle('is-on', !(foot && foot.contains(e.target)));
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => el.classList.remove('is-on'));
  document.addEventListener('pointerdown', (e) => {
    if (still || e.pointerType !== 'mouse' || !el.classList.contains('is-on')) return;
    svg.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.45)', offset: .35 }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(.3, 1.4, .5, 1)' });
  });
  if (!still && typeof boil === 'function') boil(svg);
})();

// copy email, and back to top
(() => {
  const btn = document.getElementById('copy');
  if (btn) {
    const label = document.getElementById('copyLabel'), status = document.getElementById('copyStatus');
    btn.addEventListener('click', async () => {
      const email = btn.dataset.email;
      try { await navigator.clipboard.writeText(email); label.textContent = 'Copied!'; status.textContent = 'Email address copied'; }
      catch (e) { location.href = 'mailto:' + email; return; }
      setTimeout(() => { label.textContent = 'Copy email'; status.textContent = ''; }, 1800);
    });
  }
  const top = document.getElementById('toTop');
  if (top) top.addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
})();

// links: hovering draws a loose pen circle around the link instead of an underline.
// A new loop each time, like circling something on paper. The page you're on stays circled in the nav.
(() => {
  const SKIP = '.card, .rd-work__item, .rd-cs-toc ol a, [aria-label="Home"]';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ok = (a) => a && !a.matches(SKIP) && !a.querySelector('img, svg:not(.scribble), video, picture') && a.textContent.trim()
    && a.getClientRects().length === 1;                                     // skip links that wrap onto two lines
  let seed = 9001; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function loop(w, h) {
    const padX = Math.min(12, 5 + w * 0.05), padY = Math.min(10, 3 + h * 0.18);
    const cx = w / 2 + (rnd() - 0.5) * 2, cy = h / 2 + (rnd() - 0.5) * 1.5;
    const rx = w / 2 + padX, ry = h / 2 + padY, tilt = (rnd() - 0.5) * 0.07;
    const start = -2.35 + (rnd() - 0.5) * 0.5;                              // pen goes down top-left
    const sweep = Math.PI * 2 + 0.35 + rnd() * 0.3;                          // and overshoots past where it started
    const ph = rnd() * 6, n = 56, pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, a = start + sweep * t;
      const s = 1 - 0.05 + 0.1 * t + 0.025 * Math.sin(t * 9 + ph);          // spirals out a little, wobbles
      const x = rx * s * Math.cos(a), y = ry * (s + 0.04 * t) * Math.sin(a);
      pts.push([cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt)]);
    }
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      d += ` Q${ax.toFixed(1)} ${ay.toFixed(1)} ${((ax + bx) / 2).toFixed(1)} ${((ay + by) / 2).toFixed(1)}`;
    }
    return d;
  }

  function draw(a) {
    let svg = a.querySelector(':scope > svg.scribble');
    if (!svg) {
      a.classList.add('scrib');
      svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'scribble'); svg.setAttribute('aria-hidden', 'true');
      svg.innerHTML = '<path pathLength="1"/>';
      a.append(svg);
    }
    const w = a.offsetWidth, h = a.offsetHeight;
    svg.setAttribute('width', w); svg.setAttribute('height', h); svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const p = svg.firstChild;
    p.setAttribute('d', loop(w, h));
    p.style.strokeWidth = Math.max(1.4, Math.min(2.6, h / 16)).toFixed(2);
  }
  const on = (a) => { if (!ok(a)) return; draw(a); a.getBoundingClientRect(); requestAnimationFrame(() => a.classList.add('scrib-on')); };
  const off = (a) => { if (!a.classList.contains('scrib-here')) a.classList.remove('scrib-on'); };

  // delegated, so links added later (an unlocked case study) get it too
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch') return;
    const a = e.target.closest('a'); if (a && !a.contains(e.relatedTarget)) on(a);
  });
  document.addEventListener('pointerout', (e) => {
    const a = e.target.closest('a'); if (a && !a.contains(e.relatedTarget)) off(a);
  });
  document.addEventListener('focusin', (e) => { const a = e.target.closest('a'); if (a && a.matches(':focus-visible')) on(a); });
  document.addEventListener('focusout', (e) => { const a = e.target.closest('a'); if (a) off(a); });

  // the page you're on stays circled, drawn in once the nav has arrived
  const here = document.querySelector('.site-nav a[aria-current="page"]');
  if (here && ok(here)) {
    seed = 31337; draw(here); here.classList.add('scrib-here');
    setTimeout(() => here.classList.add('scrib-on'), still || !document.documentElement.classList.contains('anim') ? 0 : 900);
  }
  addEventListener('resize', () => { if (here && here.classList.contains('scrib-here')) { seed = 31337; draw(here); } });
})();
