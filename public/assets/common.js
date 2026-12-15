/* Movie Of Us — shared helpers (API, money, toast, header, analytics) */
(function () {
  const MR = (window.MR = window.MR || {});

  // Inter Tight everywhere — preload the weights canvases use so posters/reels never fall back
  MR.fontsReady = (document.fonts && document.fonts.load)
    ? Promise.all(['300', '400', '500', '600', '700', '800'].map((w) => document.fonts.load(`${w} 32px "Inter Tight"`))).catch(() => {})
    : Promise.resolve();

  MR.api = async function (method, url, body) {
    const res = await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
      credentials: 'same-origin',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Something went wrong');
    return data;
  };

  MR.track = function (name, props) {
    try {
      navigator.sendBeacon &&
        navigator.sendBeacon('/api/funnel/event', new Blob([JSON.stringify({ name, ...props })], { type: 'application/json' }));
    } catch (e) {}
  };

  // ---------- money / currency ----------
  const RATES = { USD: { sym: '$', r: 1 }, EUR: { sym: '€', r: 0.95 }, GBP: { sym: '£', r: 0.8 }, INR: { sym: '₹', r: 84 } };
  MR.currency = () => 'USD';  // Stripe charges in USD, so every price is shown in USD
  MR.money = function (cents, cur) {
    cur = cur || MR.currency();
    const c = RATES[cur] || RATES.USD;
    const v = (cents / 100) * c.r;
    if (cur === 'INR') return c.sym + Math.round(v).toLocaleString('en-IN');
    return c.sym + v.toFixed(2);
  };
  // Display prices only: server.py recomputes every total before charging.
  MR.PRICES = {
    tiers: { 90: 3990, 120: 5990, 180: 6990 },
    chapters: { 90: 4, 120: 6, 180: 9 },
    addons: { song: 2490, book: 1490, letter: 990, express: 990 },
    bundle: 3990,
    kid: 490,
  };
  MR.ADDONS = [
    { key: 'song', img: 'obj-1', title: 'Your own song in the end credits', sub: 'Original lyrics written from your story, sung over the finale' },
    { key: 'book', img: 'obj-2', title: 'Illustrated 12-scene picture book (PDF)', sub: 'A high-res keepsake of your movie, ready to print or gift' },
    { key: 'letter', img: 'obj-3', title: 'Your personal letter, read aloud', sub: 'Our narrator reads your own words at the very end' },
    { key: 'express', img: 'obj-5', title: 'Express priority delivery (today)', sub: 'Your film jumps the queue and arrives today' },
  ];
  MR.BUNDLE = ['song', 'book', 'letter'];
  MR.TIERS = [
    { key: '90', len: '90 seconds', clock: '1:30', sub: '4 chapters · a sweet, short gift', perks: ['Full HD 1080p', '4 chapters of your story', 'Narration & original score'] },
    { key: '120', len: '2 minutes', clock: '2:00', sub: '6 chapters · most chosen', featured: true, perks: ['Full HD 1080p', '6 chapters of your story', 'TV, tablet & phone formats'] },
    { key: '180', len: '3 minutes', clock: '3:00', sub: '9 chapters · the full story', perks: ['Full HD 1080p', '9 chapters of your story', 'Longest, most detailed film'] },
  ];
  // Same rules as price_lines() in server.py: picking all three extras charges the bundle price.
  MR.orderLines = function (tier, addons, kids) {
    const T = MR.TIERS.find((t) => t.key === String(tier)) || MR.TIERS[1];
    const set = new Set(addons);
    const lines = [{ k: 'film', name: `Your film · ${T.clock} min`, cents: MR.PRICES.tiers[T.key] }];
    let saved = 0;
    if (set.has('bundle') || MR.BUNDLE.every((k) => set.has(k))) {
      MR.BUNDLE.forEach((k) => set.delete(k)); set.delete('bundle');
      const full = MR.BUNDLE.reduce((n, k) => n + MR.PRICES.addons[k], 0);
      saved = full - MR.PRICES.bundle;
      lines.push({ k: 'bundle', name: 'Everything together', cents: MR.PRICES.bundle });
    }
    MR.ADDONS.forEach((a) => { if (set.has(a.key)) lines.push({ k: a.key, name: a.title, cents: MR.PRICES.addons[a.key] }); });
    if (kids) lines.push({ k: 'kids', name: `Kids co-starring × ${kids}`, cents: kids * MR.PRICES.kid });
    return { lines, saved, total: lines.reduce((n, l) => n + l.cents, 0) };
  };

  // Book-style movie cover. Title and tagline are live text on top of the art, so "Change title" is instant.
  MR.bookCover = function (o) {
    const e = MR.esc;
    return `<div class="book ${o.cls || ''}" style="--bw:${o.width || 280}px"><div class="book-cover" style="background-image:url('${e(o.art)}')">
      <span class="bc-shade"></span>${o.mini ? '' : `<span class="bc-head"><span class="bc-kick">A Movie Of Us Original</span><span class="bc-title">${e(o.title)}</span><span class="bc-orn" aria-hidden="true"><i>✦</i></span></span>${o.starring ? `<span class="bc-star">${e(o.starring)}</span>` : ''}<span class="bc-tag">${e(o.tag || 'Based on a true story')}</span>`}
    </div><span class="book-pages" aria-hidden="true"></span></div>`;
  };

  // ---------- toast ----------
  MR.toast = function (html, ms) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = html;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), ms || 4200);
    return t;
  };

  MR.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- header ----------
  MR.header = function (opts) {
    opts = opts || {};
    const h = document.createElement('header');
    h.className = 'site-header' + (opts.light ? ' light' : '');
    h.innerHTML = `
      <a class="logo" href="/"><span class="mark"><img src="/assets/logo.svg" alt=""></span><span>Movie<em> Of Us</em></span></a>
      ${opts.nav === false ? '' : `<nav class="nav"><a href="/#sample">Sample movies</a><a href="/#how-it-works">How it works</a><a href="/#pricing">Prices</a><a href="/#faq">FAQ</a></nav>`}
      <div class="header-right">
        ${opts.account === false ? '' : '<a class="btn btn-sm btn-ghost hdr-account" href="/account">My movies</a>'}
        ${opts.cta === false ? '' : '<a class="btn btn-primary btn-sm" href="/create">Create movie</a>'}
      </div>`;
    document.body.prepend(h);
  };

  MR.draftIdFromPath = () => (location.pathname.match(/[a-f0-9-]{36}/) || [])[0];

  MR.countdown = function (el) {
    const y = new Date().getFullYear();
    let target = new Date(y, 11, 23, 23, 59, 59);
    if (Date.now() > target) target = new Date(y + 1, 11, 23, 23, 59, 59);
    // data-tiles: render days / hrs / min / sec as separate tiles instead of one line of text
    // data-tag: compact "08d 11h 04m 39s" with each number in its own <b> (used by the hero gift tag)
    const tiles = el.hasAttribute('data-tiles') || el.hasAttribute('data-tag');
    const pad = (n) => String(n).padStart(2, '0');
    if (el.hasAttribute('data-tag')) el.innerHTML = ['d', 'h', 'm', 's'].map((u) => `<span><b>00</b>${u}</span>`).join('');
    else if (tiles) el.innerHTML = ['days', 'hrs', 'min', 'sec'].map((u) => `<span class="dl-u"><b>00</b><small>${u}</small></span>`).join('<i class="dl-vr" aria-hidden="true"></i>');
    const nums = tiles ? el.querySelectorAll('b') : null;
    const tick = () => {
      let s = Math.max(0, Math.floor((target - Date.now()) / 1000));
      const d = Math.floor(s / 86400); s -= d * 86400;
      const h = Math.floor(s / 3600); s -= h * 3600;
      const m = Math.floor(s / 60); s -= m * 60;
      if (!tiles) return (el.textContent = `${d}d ${h}h ${m}m ${s}s`);
      [d, h, m, s].forEach((v, i) => {
        const t = pad(v);
        if (nums[i].textContent === t) return;
        nums[i].textContent = t;
        nums[i].classList.remove('tick'); void nums[i].offsetWidth; nums[i].classList.add('tick');
      });
      if (!el.hasAttribute('data-tag')) el.setAttribute('aria-label', `${d} days ${h} hours ${m} minutes left to order`);
    };
    tick();
    setInterval(tick, 1000);
  };

  // Downscale an uploaded image file to a JPEG data URL
  MR.fileToDataUrl = function (file, max) {
    max = max || 1100;
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * s);
        c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(img.src);
        resolve(c.toDataURL('image/jpeg', 0.88));
      };
      img.onerror = () => reject(new Error('That file does not look like an image'));
      img.src = URL.createObjectURL(file);
    });
  };
})();
