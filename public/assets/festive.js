/* Movie Of Us festive layer — premium, monochrome Christmas details.
   - snowfall: layered depth snow with bokeh, gentle sway and scroll parallax (fixed canvas, pointer-events none)
   - sparkles: frosty ✦ sparkles that trail the cursor over [data-sparkle] areas
   - garlands: multicolour fairy lights draped in swags, twinkling (.garland[data-swags])
   - countdown: flip-style countdown to Christmas Day (#xmasCount)
   Everything pauses when the tab is hidden and stays still for prefers-reduced-motion. */
(function () {
  const MR = (window.MR = window.MR || {});
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- snow + sparkles ----------
  function snow() {
    const cv = document.createElement('canvas');
    cv.className = 'snowfall';
    cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    const x = cv.getContext('2d');
    let W = 0, H = 0;
    function size() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = window.innerWidth; H = window.innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size();
    window.addEventListener('resize', size);

    const target = () => Math.round(Math.min(120, (W * H) / 15000));
    function flake(anywhere) {
      const z = Math.random();                      // depth: 0 far … 1 near
      return {
        x: Math.random() * W, y: anywhere ? Math.random() * H : -12 - Math.random() * 40, z,
        r: 0.5 + z * z * 2.8, vy: 10 + z * 34, ph: Math.random() * 6.28, sw: 0.3 + Math.random() * 1.1,
        a: 0.18 + z * 0.55, bokeh: z > 0.94,
      };
    }
    const flakes = [];
    for (let i = 0; i < target(); i++) flakes.push(flake(true));

    // ---- snow crystals: six-armed dendrites, pre-rendered once as glowing sprites ----
    const SPR = 96;                                   // sprite size in px (drawn scaled down)
    const DESIGNS = [
      { branches: [[0.34, 0.30], [0.58, 0.24], [0.78, 0.13]], hex: 0.13, tip: 'dot' },
      { branches: [[0.28, 0.20], [0.50, 0.34], [0.72, 0.18]], hex: 0, tip: 'fork', plate: true },
      { branches: [[0.40, 0.26], [0.66, 0.30]], hex: 0.16, tip: 'dot', inner: true },
      { branches: [[0.30, 0.16], [0.46, 0.24], [0.62, 0.20], [0.80, 0.10]], hex: 0.09, tip: 'none' },
    ];
    function makeSprite(d) {
      const c = document.createElement('canvas'); c.width = c.height = SPR;
      const g = c.getContext('2d');
      const R = SPR * 0.42;
      g.translate(SPR / 2, SPR / 2);
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.shadowColor = 'rgba(200,225,255,.95)'; g.shadowBlur = SPR * 0.05;
      const ice = g.createRadialGradient(0, 0, 0, 0, 0, R);
      ice.addColorStop(0, '#ffffff'); ice.addColorStop(0.6, '#f2f8ff'); ice.addColorStop(1, '#cfe3ff');
      g.strokeStyle = ice; g.fillStyle = ice;
      for (let k = 0; k < 6; k++) {
        g.save(); g.rotate((k * Math.PI) / 3);
        g.lineWidth = SPR * 0.026;
        g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -R); g.stroke();
        g.lineWidth = SPR * 0.018;
        for (const [at, len] of d.branches) {
          const y = -R * at, l = R * len;
          g.beginPath(); g.moveTo(0, y); g.lineTo(-l * 0.72, y - l * 0.72); g.moveTo(0, y); g.lineTo(l * 0.72, y - l * 0.72); g.stroke();
        }
        if (d.tip === 'dot') { g.beginPath(); g.arc(0, -R, SPR * 0.022, 0, 6.283); g.fill(); }
        if (d.tip === 'fork') { g.beginPath(); g.moveTo(0, -R * 0.9); g.lineTo(-R * 0.08, -R * 1.0); g.moveTo(0, -R * 0.9); g.lineTo(R * 0.08, -R * 1.0); g.stroke(); }
        if (d.inner) { g.lineWidth = SPR * 0.012; g.beginPath(); g.moveTo(0, -R * 0.22); g.lineTo(-R * 0.1, -R * 0.32); g.lineTo(0, -R * 0.42); g.lineTo(R * 0.1, -R * 0.32); g.closePath(); g.stroke(); }
        g.restore();
      }
      if (d.hex) {                                    // little hexagonal core
        g.lineWidth = SPR * 0.016; g.beginPath();
        for (let k = 0; k <= 6; k++) { const a = (k * Math.PI) / 3 + Math.PI / 6; g.lineTo(Math.cos(a) * R * d.hex, Math.sin(a) * R * d.hex); }
        g.stroke();
      }
      if (d.plate) { g.globalAlpha = 0.35; g.beginPath(); g.arc(0, 0, R * 0.12, 0, 6.283); g.fill(); g.globalAlpha = 1; }
      g.shadowBlur = 0; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, SPR * 0.02, 0, 6.283); g.fill();
      return c;
    }
    const sprites = DESIGNS.map(makeSprite);
    const crystalTarget = () => Math.max(3, Math.min(8, Math.round((W * H) / 200000)));
    function crystal(anywhere) {
      const z = 0.25 + Math.random() * 0.75;
      return {
        x: Math.random() * W, y: anywhere ? Math.random() * H : -40 - Math.random() * 120, z,
        size: (4 + z * z * 5) * (W < 600 ? 0.8 : 1), vy: 9 + z * 20, ph: Math.random() * 6.28, sw: 0.25 + Math.random() * 0.5,
        rot: Math.random() * 6.28, vr: (Math.random() < 0.5 ? -1 : 1) * (0.15 + Math.random() * 0.45),
        tilt: Math.random() * 6.28, vt: 0.3 + Math.random() * 0.5, a: 0.22 + z * 0.3,
        spr: sprites[(Math.random() * sprites.length) | 0],
      };
    }
    const crystals = [];
    for (let i = 0; i < crystalTarget(); i++) crystals.push(crystal(true));

    // cursor sparkles
    const sparks = [];
    let lastSpark = { x: -999, y: -999 };
    document.addEventListener('pointermove', (e) => {
      if (reduce || e.pointerType === 'touch') return;
      if (!e.target.closest || !e.target.closest('[data-sparkle]')) return;
      const dx = e.clientX - lastSpark.x, dy = e.clientY - lastSpark.y;
      if (dx * dx + dy * dy < 140) return;
      lastSpark = { x: e.clientX, y: e.clientY };
      for (let i = 0; i < 2; i++) {
        sparks.push({ x: e.clientX + (Math.random() - 0.5) * 10, y: e.clientY + (Math.random() - 0.5) * 10, vx: (Math.random() - 0.5) * 30, vy: 10 + Math.random() * 30, life: 0, max: 0.7 + Math.random() * 0.6, r: 2 + Math.random() * 3.5, rot: Math.random() * 3 });
      }
      if (sparks.length > 90) sparks.splice(0, sparks.length - 90);
    }, { passive: true });

    function star(cx, cy, r, rot) {
      x.save(); x.translate(cx, cy); x.rotate(rot); x.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        x.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        x.lineTo(Math.cos(a + Math.PI / 4) * r * 0.22, Math.sin(a + Math.PI / 4) * r * 0.22);
      }
      x.closePath(); x.fill(); x.restore();
    }

    let push = 0, lastY = window.scrollY;
    window.addEventListener('scroll', () => { push += window.scrollY - lastY; lastY = window.scrollY; }, { passive: true });

    // cards the snow must never fall over (several are rendered later by JS, so the list is refreshed)
    const HOLE_SEL = '.poster-card, .step-card, .sc-tile, .addon, .price-card, .guarantee, .cta-strip';
    let holes = [], holesAt = -1e9;
    function refreshHoles(now) {
      holesAt = now;
      holes = [...document.querySelectorAll(HOLE_SEL)].map((el) => ({ el, rad: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0 }));
    }

    let last = performance.now(), raf = 0;
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      x.clearRect(0, 0, W, H);
      const want = target();
      while (flakes.length < want) flakes.push(flake(false));
      if (flakes.length > want) flakes.length = want;
      const shift = Math.max(-60, Math.min(60, push)); push = 0;
      for (const f of flakes) {
        f.ph += dt * f.sw;
        f.y += f.vy * dt - shift * (0.12 + f.z * 0.45);       // nearer flakes move more when the page scrolls
        f.x += (Math.sin(f.ph) * (6 + f.z * 16) + 5) * dt;
        if (f.y > H + 16) Object.assign(f, flake(false));
        else if (f.y < -50) f.y = H + 10;
        if (f.x > W + 16) f.x = -16; else if (f.x < -16) f.x = W + 16;
        if (f.bokeh) {
          const g = x.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 4.5);
          g.addColorStop(0, `rgba(255,255,255,${(f.a * 0.4).toFixed(3)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
          x.fillStyle = g; x.beginPath(); x.arc(f.x, f.y, f.r * 4.5, 0, 6.283); x.fill();
        } else {
          x.fillStyle = `rgba(255,255,255,${f.a.toFixed(3)})`; x.beginPath(); x.arc(f.x, f.y, f.r, 0, 6.283); x.fill();
        }
      }
      const cw = crystalTarget();
      while (crystals.length < cw) crystals.push(crystal(false));
      if (crystals.length > cw) crystals.length = cw;
      for (const c of crystals) {
        c.ph += dt * c.sw; c.rot += dt * c.vr; c.tilt += dt * c.vt;
        c.y += c.vy * dt - shift * (0.12 + c.z * 0.45);
        c.x += (Math.sin(c.ph) * (8 + c.z * 14) + 4) * dt;
        if (c.y > H + 40) Object.assign(c, crystal(false));
        else if (c.y < -160) c.y = H + 30;
        if (c.x > W + 40) c.x = -40; else if (c.x < -40) c.x = W + 40;
        const flip = 0.55 + 0.45 * Math.abs(Math.cos(c.tilt));   // slow 3D tumble: the crystal foreshortens as it turns
        const glint = Math.pow(Math.max(0, Math.cos(c.tilt)), 24); // brief catch-light when it faces the viewer
        x.save();
        x.translate(c.x, c.y); x.rotate(c.rot); x.scale(1, flip);
        x.globalAlpha = Math.min(0.75, c.a + glint * 0.25);
        x.drawImage(c.spr, -c.size, -c.size, c.size * 2, c.size * 2);
        x.restore();
      }
      x.globalAlpha = 1;
      // keep the snow off every card: punch each visible card's rounded shape out of the snow layer
      if (now - holesAt > 1500) refreshHoles(now);
      x.globalCompositeOperation = 'destination-out';
      x.fillStyle = '#000';
      for (const h of holes) {
        const r = h.el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > H || r.right < 0 || r.left > W || !r.width) continue;
        x.beginPath();
        if (x.roundRect) x.roundRect(r.left - 0.5, r.top - 0.5, r.width + 1, r.height + 1, h.rad);
        else x.rect(r.left, r.top, r.width, r.height);
        x.fill();
      }
      x.globalCompositeOperation = 'source-over';
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += dt;
        if (s.life >= s.max) { sparks.splice(i, 1); continue; }
        const k = 1 - s.life / s.max;
        s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 18 * dt; s.rot += dt * 2;
        x.shadowColor = 'rgba(255,255,255,.9)'; x.shadowBlur = 8;
        x.fillStyle = `rgba(255,255,255,${(0.95 * k).toFixed(3)})`;
        star(s.x, s.y, s.r * (0.6 + k * 0.6), s.rot);
        x.shadowBlur = 0;
      }
      raf = requestAnimationFrame(frame);
    }
    if (reduce) { frame(performance.now()); cancelAnimationFrame(raf); return; }  // a still dusting of snow
    raf = requestAnimationFrame(frame);
    document.addEventListener('visibilitychange', () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
    });
  }

  // ---------- fairy-light garlands ----------
  function garland(el) {
    const swags = +el.dataset.swags || 4;
    const top = 4, sag = 26;
    function draw() {
      const W = el.clientWidth;
      if (!W) return;
      const seg = W / swags;
      let d = `M0 ${top}`;
      const pts = [];
      for (let i = 0; i < swags; i++) {
        const x0 = i * seg, cx = x0 + seg / 2, x1 = x0 + seg, cy = top + sag * 2;
        d += ` Q ${cx.toFixed(1)} ${cy} ${x1.toFixed(1)} ${top}`;
        const n = Math.max(4, Math.round(seg / 44));
        for (let k = 1; k < n; k++) {
          const t = k / n, u = 1 - t;
          pts.push([u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * top + 2 * u * t * cy + t * t * top]);
        }
      }
      const COLORS = ['red', 'green', 'gold', 'blue', 'pink'];    // classic multicolour string, repeating
      const bulbs = pts.map(([px, py], i) => {
        const delay = (-Math.random() * 4).toFixed(2), dur = (2.4 + Math.random() * 2.4).toFixed(2);
        return `<g transform="translate(${px.toFixed(1)} ${py.toFixed(1)})"><rect x="-2" y="-1" width="4" height="4.5" rx="1" fill="#4a4a50"/><ellipse class="bulb ${COLORS[i % COLORS.length]}" cx="0" cy="8.5" rx="3.6" ry="5.6" style="animation-delay:${delay}s;animation-duration:${dur}s"/></g>`;
      }).join('');
      el.innerHTML = `<svg width="${W}" height="70" viewBox="0 0 ${W} 70" aria-hidden="true"><path d="${d}" fill="none" stroke="#38383e" stroke-width="1.4"/>${bulbs}</svg>`;
    }
    draw();
    let w = el.clientWidth;
    if ('ResizeObserver' in window) new ResizeObserver(() => { if (Math.abs(el.clientWidth - w) > 8) { w = el.clientWidth; draw(); } }).observe(el);
  }

  // ---------- countdown to Christmas Day ----------
  function countdown(el) {
    const now0 = new Date();
    let target = new Date(now0.getFullYear(), 11, 25, 0, 0, 0);
    if (now0 >= target && now0 < new Date(now0.getFullYear(), 11, 26)) {
      el.innerHTML = '<p class="xc-merry">Merry Christmas ❄</p>';
      return;
    }
    if (now0 >= target) target = new Date(now0.getFullYear() + 1, 11, 25);
    const units = [['d', 'Days'], ['h', 'Hours'], ['m', 'Minutes'], ['s', 'Seconds']];
    el.innerHTML = units.map(([k, l]) => `<div class="xc-unit"><div class="xc-num" data-k="${k}"><span>00</span></div><div class="xc-label">${l}</div></div>`).join('');
    const cells = {};
    el.querySelectorAll('.xc-num').forEach((n) => (cells[n.dataset.k] = n));
    function tick() {
      let s = Math.max(0, Math.floor((target - new Date()) / 1000));
      const v = { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
      for (const k in v) {
        const txt = String(v[k]).padStart(2, '0');
        const span = cells[k].firstElementChild;
        if (span.textContent !== txt) {
          span.textContent = txt;
          if (!reduce) { cells[k].classList.remove('flip'); void cells[k].offsetWidth; cells[k].classList.add('flip'); }
        }
      }
    }
    tick();
    setInterval(tick, 1000);
  }

  // ---------- rotating word (slot-machine roll) ----------
  // The word box animates its width so the rest of the sentence closes up smoothly; the old word rolls up and out,
  // the new one rolls in from below.
  MR.wordRotator = function (box, words, hold) {
    if (!box || !words.length) return;
    hold = hold || 2400;
    const measure = document.createElement('span');
    measure.className = 'rw';
    measure.style.cssText = 'position:absolute;visibility:hidden;left:-9999px;top:0';
    box.appendChild(measure);
    const widthOf = (w) => { measure.textContent = w; return measure.getBoundingClientRect().width; };
    let i = 0;
    let cur = document.createElement('span');
    cur.className = 'rw';
    cur.textContent = words[0];
    box.appendChild(cur);
    box.style.width = widthOf(words[0]) + 'px';
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { box.style.width = widthOf(words[i]) + 'px'; });
    setInterval(() => {
      if (document.hidden) return;
      i = (i + 1) % words.length;
      const next = document.createElement('span');
      next.className = 'rw enter';
      next.textContent = words[i];
      box.appendChild(next);
      box.style.width = widthOf(words[i]) + 'px';
      const old = cur;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        old.classList.add('leave');
        next.classList.remove('enter');
      }));
      setTimeout(() => old.remove(), 700);
      cur = next;
    }, hold);
  };

  MR.festive = function () {
    snow();
    document.querySelectorAll('.garland').forEach(garland);
    const c = document.getElementById('xmasCount');
    if (c) countdown(c);
  };
})();
