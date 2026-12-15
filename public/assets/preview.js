/* Movie Of Us free-preview funnel. Same order as the reference flow:
   drawing -> characters -> ticket (email) -> painting -> poster -> length -> /offer/<id> (order + Stripe) */
(function () {
  const { api, esc, track, art, flow } = MR;
  const stage = document.getElementById('stage');
  let draft = null;
  let images = {}; // key -> image
  let magicLink = null;
  let aiOn = false; // server has an AI key (the key itself never comes to the browser)
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const STILLS = ['/assets/hero/toon-06.jpg', '/assets/hero/toon-14.jpg', '/assets/hero/toon-23.jpg', '/assets/hero/toon-11.jpg'];

  function progress(p) {
    document.getElementById('pct').textContent = p + '% done';
    document.getElementById('bar').style.width = p + '%';
  }
  const castSpec = (list) => (list || flow.cast(draft)).map((c) => ({ key: c.key, name: c.name, kind: c.kind, breed: c.breed, look: c.look }));
  const aiSlot = (d, group, k) => ((d.ai || {})[group] || {})[k];
  const castList = () => flow.names(flow.cast(draft).map((c) => c.name));
  const show = (html) => { stage.innerHTML = html; stage.classList.remove('stage-in'); void stage.offsetWidth; stage.classList.add('stage-in'); window.scrollTo({ top: 0 }); };

  async function init() {
    const id = MR.draftIdFromPath();
    try {
      const r = await api('GET', '/api/drafts/' + id);
      draft = r.draft; aiOn = !!r.aiOn;
    } catch (e) {
      stage.innerHTML = `<h1>We couldn't find that movie</h1><p class="sub">The link may be wrong or expired.</p><a class="btn btn-primary" href="/create">Start a new movie</a>`;
      return;
    }
    localStorage.setItem('mr_last_draft', draft.id);
    if (draft.order && draft.order.paid) return (location.href = '/movie/' + draft.id);
    const st = draft.answers._pstage || 'drawing';
    if (st === 'drawing') return drawing();
    await buildImages();
    if (st === 'characters') return characters();
    if (!draft.customerEmail) return ticket();
    if (st === 'ticket' || st === 'email' || st === 'painting') return painting();
    if (st === 'poster') return posterReady();
    if (st === 'length' || st === 'story') return lengthPick();
    drawing();
  }

  function setStage(s) {
    draft.answers._pstage = s;
    return api('PATCH', '/api/drafts/' + draft.id, { answers: { _pstage: s } }).then((r) => (draft = r.draft)).catch(() => {});
  }

  async function buildImages(onEach) {
    const cast = flow.cast(draft);
    for (const c of cast) {
      images[c.key] = await art.characterImage(c);
      onEach && onEach(c);
    }
    return cast;
  }

  function saveLinkCard() {
    if (draft.customerEmail) return '';
    return `<div class="save-card glass-card" id="saveCard"><h4>Don’t want to wait? Save your preview link</h4>
      <p>We’ll keep working right here, and also email you a private link so you never lose your progress.</p>
      <form class="inline-form" id="saveForm"><input class="text-input" type="email" required placeholder="you@email.com" autocomplete="email"><button class="btn btn-ghost btn-sm">Save my link</button></form><div id="saveMsg"></div></div>`;
  }
  function wireSaveCard() {
    const f = document.getElementById('saveForm');
    if (!f) return;
    f.onsubmit = async (e) => {
      e.preventDefault();
      try {
        const r = await api('POST', `/api/drafts/${draft.id}/email`, { email: f.querySelector('input').value, marketing: false });
        draft = r.draft; magicLink = r.magicLink;
        document.getElementById('saveCard').innerHTML = `<h4>✓ Link saved</h4><p>Your private link is on its way to ${esc(draft.customerEmail)}.</p>${devLink(r.magicLink)}`;
      } catch (err) { document.getElementById('saveMsg').innerHTML = `<div class="error">${esc(err.message)}</div>`; }
    };
  }
  const devLink = (l) => (l ? `<div class="dev-link"><b>Local dev:</b> no email server is set up, so here is the private sign-in link that would be emailed:<br><a href="${l}">${l}</a></div>` : '');

  // ---------- 1. drawing characters ----------
  async function drawing() {
    progress(80);
    const cast = flow.cast(draft);
    const rows = ['Reading your story', ...cast.map((c) => 'Drawing ' + c.name)];
    show(`<h1>We’re drawing your characters</h1><p class="sub">Give us a few moments while our illustrators bring ${esc(castList())} to life.</p>
      <div class="draw-hero"><video autoplay muted loop playsinline preload="auto" poster="/assets/hero-film-poster.jpg"><source src="/assets/hero-film.mp4" type="video/mp4"></video><span class="draw-hero-glow"></span></div>
      <p class="gen-status"><span class="spinner"></span><span id="status">Studying your answers & details…</span></p>
      <div class="gen-list">${rows.map((n, i) => `<div class="gen-row"><span class="gen-name">${esc(n)}</span><span class="bar"><div id="g${i}"></div></span><span class="p" id="p${i}">0%</span></div>`).join('')}</div>
      ${saveLinkCard()}`);
    wireSaveCard();
    track('characters_generating', { draftId: draft.id });
    const statuses = ['Studying your answers & details…', 'Sketching faces & outfits…', 'Adding festive coats & scarves…', 'Final touches & sparkle…'];
    // rows fill side by side, each a little behind the one before (like a real render queue)
    const pct = rows.map(() => 0);
    const speed = rows.map((_, i) => (i === 0 ? 3.2 : 1.5 - i * 0.12));
    // AI: ask our server to draw everyone, then follow the real progress (rows wait at 94% until that drawing is back)
    const rowDone = new Set();
    let aiSettled = !aiOn;
    let aiDone = Promise.resolve();
    if (aiOn) {
      try { draft = (await api('POST', `/api/drafts/${draft.id}/ai/characters`, { cast: castSpec(cast) })).draft; } catch (e) { aiSettled = true; }
      const keys = cast.map((c) => c.key);
      const notBusy = (d, k) => { const s = aiSlot(d, 'chars', k); return !s || s.status !== 'working'; };
      if (!aiSettled) aiDone = flow.waitFor(draft.id, (d) => { keys.forEach((k, i) => notBusy(d, k) && rowDone.add(i + 1)); return keys.every((k) => notBusy(d, k)); }, 150000)
        .then((d) => { if (d) draft = d; aiSettled = true; });
    }
    let t = 0;
    while (pct.some((p) => p < 100)) {
      t++;
      pct.forEach((p, i) => {
        if (p >= 100 || t < i * 6) return;
        const cap = !aiSettled && i > 0 && !rowDone.has(i) ? 94 : 100;
        pct[i] = Math.min(cap, p + speed[i] * (0.6 + Math.random() * 0.8) * (cap < 100 && p > 80 ? 0.15 : 1));
        document.getElementById('g' + i).style.width = pct[i] + '%';
        document.getElementById('p' + i).textContent = Math.floor(pct[i]) + '%';
      });
      const avg = pct.reduce((a, b) => a + b, 0) / pct.length;
      document.getElementById('status').textContent = statuses[Math.min(3, Math.floor(avg / 26))];
      await sleep(90);
    }
    await aiDone;
    await buildImages();
    await setStage('characters');
    characters();
  }

  // ---------- 2. meet characters ----------
  function charCanvas(img) {
    const c = document.createElement('canvas');
    c.width = 300; c.height = 400;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(150, 170, 20, 150, 200, 260);
    g.addColorStop(0, '#2a2a2e'); g.addColorStop(1, '#131315');
    x.fillStyle = g; x.fillRect(0, 0, 300, 400);
    x.drawImage(img, 0, 0, 300, 400);
    return c;
  }

  function characters() {
    progress(85);
    const cast = flow.cast(draft);
    show(`<h1>Meet ${esc(castList())}</h1><p class="sub">This is how you look in your movie. Want to tweak someone? You get one free adjustment per character.</p>
      <div class="char-grid" id="grid"></div>
      <div class="sticky-cta"><button class="btn btn-primary btn-block" id="go">Continue →</button>
      <div class="small-note">Your movie poster is being prepared in the background</div></div>`);
    const grid = stage.querySelector('#grid');
    const ROLE = { recipient: 'Starring', buyer: 'Co-starring', member: 'Starring', kid: 'Little co-star', pet: 'Furry co-star' };
    cast.forEach((c, i) => {
      const card = document.createElement('div');
      card.className = 'char-card';
      card.style.setProperty('--d', i * 90 + 'ms');
      const frame = document.createElement('div');
      frame.className = 'cc-frame';
      frame.appendChild(charCanvas(images[c.key]));
      card.appendChild(frame);
      const used = ((draft.characters || {})[c.key] || {}).redrawCount >= 1;
      card.insertAdjacentHTML('beforeend', `<span class="cc-role">${ROLE[c.role] || 'Starring'}</span><b>${esc(c.name)}</b><button class="adj-btn" ${used ? 'disabled title="Free adjustment used"' : ''}>✎ ${used ? 'Adjusted' : 'Adjust'}</button>`);
      card.querySelector('.adj-btn').onclick = () => adjust(c);
      grid.appendChild(card);
    });
    stage.querySelector('#go').onclick = async () => {
      if (draft.customerEmail) { await setStage('painting'); return painting(); }
      await setStage('ticket');
      ticket();
    };
  }

  function adjust(c) {
    const isPet = c.kind !== 'human';
    const TWEAKS = isPet
      ? (c.photo ? [['Fluffier & lighter coat', {}], ['Darker coat', {}], ['Use a different photo', 'photo']] : [['Use a photo of my pet instead', 'photo']])
      : [
          ['Make hair shorter', { hairLen: c.look.hairLen === 'long' ? 'medium' : 'short' }],
          ['Make hair longer', { hairLen: c.look.hairLen === 'short' ? 'medium' : 'long' }],
          [c.look.glasses ? 'Remove glasses' : 'Add glasses', { glasses: !c.look.glasses }],
          ['Add a neat beard', { facialHair: 'beard' }],
          ['Look slightly older', { age: c.look.age === 'adult' ? 'middle' : 'senior' }],
          ['Look slightly younger', { age: c.look.age === 'senior' ? 'middle' : 'adult' }],
          ['Brighter, warmer smile', {}],
          ['Change coat color', { coat: art.COATS[(art.COATS.indexOf(c.look.coat) + 1) % art.COATS.length] }],
          [c.photo ? 'Use a different photo' : 'Use a photo instead', 'photo'],
        ].filter(([l]) => !(c.look.age === 'kid' && /older|younger|beard/.test(l)));
    const m = document.createElement('div');
    m.className = 'modal-back';
    m.innerHTML = `<div class="modal"><h3>Adjust ${esc(c.name)}</h3><p>Tap a quick tweak or describe what you'd like changed.</p>
      <div class="chips">${TWEAKS.map(([l], i) => `<button class="chip" data-i="${i}">+ ${l}</button>`).join('')}</div>
      <textarea class="text-input" style="min-height:80px" placeholder="e.g. curly hair, a green sweater, freckles…"></textarea>
      <div class="row"><button class="btn btn-ghost btn-sm" id="cancel">Cancel</button><button class="btn btn-primary btn-sm" id="redraw">Redraw character</button></div></div>`;
    document.body.appendChild(m);
    const picked = new Set();
    m.querySelectorAll('.chip').forEach((b) => (b.onclick = () => { b.classList.toggle('on'); picked.has(b.dataset.i) ? picked.delete(b.dataset.i) : picked.add(b.dataset.i); }));
    m.querySelector('#cancel').onclick = () => m.remove();
    m.onclick = (e) => { if (e.target === m) m.remove(); };
    m.querySelector('#redraw').onclick = async () => {
      const ch = [...picked].map((i) => TWEAKS[i][1]);
      if (ch.includes('photo')) {
        m.remove();
        return pickPhoto(c.key, async () => { await afterAdjust(c); });
      }
      const patch = Object.assign({}, ...ch.filter((x) => typeof x === 'object'));
      const note = m.querySelector('textarea').value.trim();
      const tweaks = [...picked].map((i) => TWEAKS[i][0]).filter((l) => !/photo/i.test(l));
      m.remove();
      if (!isPet) {
        const app = Object.assign({}, draft.answers.appearance || {});
        app[c.key] = Object.assign({}, c.look, patch, note ? { note } : {});
        await api('PATCH', '/api/drafts/' + draft.id, { answers: { appearance: app } }).then((r) => (draft = r.draft));
      }
      await afterAdjust(c, [...tweaks, note].filter(Boolean).join('; '));
    };
  }
  async function afterAdjust(c, note) {
    if (aiOn) {
      const card = [...stage.querySelectorAll('.char-card')].find((x) => x.querySelector('b') && x.querySelector('b').textContent === c.name);
      if (card) card.classList.add('redrawing');
      MR.toast(`✨ Redrawing ${esc(c.name)}…`);
      try {
        const spec = castSpec(flow.cast(draft).filter((x) => x.key === c.key));
        draft = (await api('POST', `/api/drafts/${draft.id}/ai/characters`, { cast: spec, redraw: c.key, note: note || '' })).draft;
        const d = await flow.waitFor(draft.id, (x) => { const s = aiSlot(x, 'chars', c.key); return !s || s.status !== 'working'; }, 120000);
        if (d) draft = d;
      } catch (e) { MR.toast(esc(e.message)); }
    }
    const chars = {};
    chars[c.key] = { redrawCount: (((draft.characters || {})[c.key] || {}).redrawCount || 0) + 1 };
    draft = (await api('PATCH', '/api/drafts/' + draft.id, { characters: chars })).draft;
    const nc = flow.cast(draft).find((x) => x.key === c.key);
    images[c.key] = await art.characterImage(nc);
    track('character_redraw', { draftId: draft.id, props: { key: c.key } });
    characters();
    MR.toast(`✨ ${esc(c.name)} has been redrawn`);
  }

  const fileInput = document.getElementById('file');
  function pickPhoto(key, done) {
    fileInput.value = '';
    fileInput.onchange = async () => {
      const f = fileInput.files[0];
      if (!f) return;
      try {
        const dataUrl = await MR.fileToDataUrl(f);
        draft = (await api('POST', `/api/drafts/${draft.id}/photos`, { key, dataUrl })).draft;
        done();
      } catch (e) { MR.toast(esc(e.message)); }
    };
    fileInput.click();
  }

  // ---------- 3. cinema ticket + email ----------
  function ticket() {
    progress(89);
    const art0 = flow.coverArt(draft);
    show(`<div class="ticket">
        <div class="tk-main" style="background-image:url('${art0}')"><span class="tk-shade"></span>
          <span class="tk-kicker"><i>✦</i> Your cinema ticket <i>✦</i></span>
          <h2>${esc(castList())}</h2><small>in the main roles</small></div>
        <div class="tk-stub"><span class="tk-thumb" style="background-image:url('${art0}')"><i>✦</i></span><b>Preview</b><span class="tk-code" aria-hidden="true"></span></div>
      </div>
      <form class="gate-card glass-card" id="ef">
        <h2>Curtain up!</h2>
        <p>Enter your email to reveal your movie poster and story preview. We’ll also send you a private link so you can come back anytime.</p>
        <label class="field-label" for="em">Your email address</label>
        <div class="em-wrap"><svg class="em-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg><input class="text-input" id="em" type="email" required placeholder="you@email.com" autocomplete="email"></div>
        <label class="check"><input type="checkbox" id="mk"> Send me occasional seasonal gift ideas from Movie Of Us (optional, unsubscribe anytime).</label>
        <button class="btn btn-primary btn-block reveal-btn"><b>Reveal my movie poster</b><small>Free · No payment details needed</small></button>
        <div class="gate-trust"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 5 6v5c0 4.5 3 8.3 7 9.5 4-1.2 7-5 7-9.5V6z"/><path d="m9 12 2 2 4-4"/></svg>Free preview · One payment only if you order · No subscription</div><div id="emErr"></div>
      </form>`);
    const f = stage.querySelector('#ef');
    f.onsubmit = async (e) => {
      e.preventDefault();
      const btn = f.querySelector('button');
      btn.disabled = true;
      try {
        const r = await api('POST', `/api/drafts/${draft.id}/email`, { email: f.querySelector('#em').value, marketing: f.querySelector('#mk').checked });
        draft = r.draft; magicLink = r.magicLink;
        track('email_captured', { draftId: draft.id });
        await setStage('painting');
        painting();
      } catch (err) { btn.disabled = false; stage.querySelector('#emErr').innerHTML = `<div class="error">${esc(err.message)}</div>`; }
    };
  }

  // ---------- 4. painting the poster ----------
  async function painting() {
    progress(92);
    const cast = flow.cast(draft);
    const place = { village: 'a snowy fairy-tale village', cabin: 'a cozy timber cabin', northpole: 'the starlit North Pole', city: 'a twinkling winter city' }[draft.answers.world] || 'your movie world';
    show(`<h1>Painting your movie poster…</h1><p class="sub">Placing ${esc(castList())} into ${place}.</p>
      <div class="paint-card">
        <div class="paint-art" style="background-image:url('${flow.coverArt(draft)}')"><span class="paint-sweep"></span>
          <div class="paint-cast" id="pc"></div></div>
        <div class="gen-row"><span class="gen-name" id="ps">Placing your cast into the scene…</span><span class="bar"><div id="pg"></div></span><span class="p" id="pp">0%</span></div>
      </div>
      ${draft.customerEmail ? `<div class="saved-note"><span>✓</span><div><b>Saved!</b> Your private link is on its way to ${esc(draft.customerEmail)}.</div></div>${devLink(magicLink)}` : ''}`);
    const pc = stage.querySelector('#pc');
    cast.forEach((c) => { const cv = charCanvas(images[c.key]); cv.title = c.name; pc.appendChild(cv); });
    const labels = ['Placing your cast into the scene…', 'Painting snow & lights…', 'Writing your story…', 'Adding the title…'];
    const bar = (p) => {
      document.getElementById('pg').style.width = p + '%';
      document.getElementById('pp').textContent = Math.floor(p) + '%';
      document.getElementById('ps').textContent = labels[Math.min(3, Math.floor(p / 26))];
    };
    let posterDone = Promise.resolve();
    let settled = true;
    if (aiOn && !flow.aiPoster(draft, flow.coverIndex(draft))) {
      const pk = `${draft.answers.world || 'village'}-${flow.coverIndex(draft)}`;
      try {
        draft = (await api('POST', `/api/drafts/${draft.id}/ai/poster`, { cover: flow.coverIndex(draft) })).draft;
        settled = false;
        posterDone = flow.waitFor(draft.id, (d) => { const s = aiSlot(d, 'posters', pk); return !s || s.status !== 'working'; }, 150000)
          .then((d) => { if (d) draft = d; settled = true; });
      } catch (e) {}
    }
    let p = 0;
    while (p < 100) {
      p = Math.min(settled ? 100 : 96, p + (settled ? 2 : p < 70 ? 1 : 0.12));
      bar(p);
      await sleep(60);
    }
    await posterDone;
    track('poster_ready', { draftId: draft.id });
    await setStage('poster');
    posterReady();
  }

  // ---------- 5. poster ready + change title ----------
  function posterReady() {
    progress(94);
    const cover = () => MR.bookCover({ art: flow.coverArt(draft), title: flow.title(draft), starring: 'Starring ' + castList(), width: Math.min(320, window.innerWidth - 90) });
    show(`<div class="center"><span class="pill ok-pill">✓ Your free movie poster is ready</span><h1 class="poster-h" id="ttl">${esc(flow.title(draft))}</h1></div>
      <div class="book-stage" id="bs">${cover()}</div>
      <div class="cover-pick"><p class="cp-label">Pick your cover</p><div class="cp-row" role="radiogroup" aria-label="Cover background">${flow.coverList(draft).map((src, i) => `<button class="cp-thumb ${i + 1 === flow.coverIndex(draft) ? 'on' : ''}" role="radio" aria-checked="${i + 1 === flow.coverIndex(draft)}" aria-label="Cover ${i + 1}" data-i="${i + 1}"><img src="${flow.aiPoster(draft, i + 1) || src}" alt="" loading="lazy"></button>`).join('')}</div></div>
      <div class="center" id="tbox"><button class="btn btn-ghost btn-sm" id="chg">✎ Change title</button></div>
      <div class="sticky-cta"><button class="btn btn-primary btn-block" id="go">Continue →</button></div>`);
    const tbox = stage.querySelector('#tbox');
    const wire = () => {
      const b = tbox.querySelector('#chg');
      if (!b) return;
      b.onclick = () => {
        tbox.innerHTML = `<form class="title-edit" id="tf"><input class="text-input" maxlength="42" value="${esc(flow.title(draft))}" aria-label="Movie title"><div class="row"><button class="btn btn-primary btn-sm">Save title</button><button type="button" class="btn btn-ghost btn-sm" id="tc">Cancel</button></div></form>`;
        const inp = tbox.querySelector('input');
        inp.focus(); inp.select();
        inp.oninput = () => { stage.querySelector('.bc-title').textContent = inp.value || ' '; };
        const reset = () => { tbox.innerHTML = '<button class="btn btn-ghost btn-sm" id="chg">✎ Change title</button>'; stage.querySelector('#bs').innerHTML = cover(); wire(); };
        tbox.querySelector('#tc').onclick = reset;
        tbox.querySelector('#tf').onsubmit = async (e) => {
          e.preventDefault();
          const v = inp.value.trim();
          draft = (await api('PATCH', '/api/drafts/' + draft.id, { answers: { movieTitle: v } })).draft;
          stage.querySelector('#ttl').textContent = flow.title(draft);
          reset();
          MR.toast('Title saved');
        };
      };
    };
    wire();
    stage.querySelectorAll('.cp-thumb').forEach((b) => (b.onclick = () => {
      const i = +b.dataset.i;
      draft.answers.cover = i;
      stage.querySelectorAll('.cp-thumb').forEach((x) => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
      const bc = stage.querySelector('.book-cover');
      bc.classList.remove('painting');
      bc.style.backgroundImage = `url('${flow.coverArt(draft)}')`;
      bc.classList.remove('cover-swap'); void bc.offsetWidth; bc.classList.add('cover-swap');
      api('PATCH', '/api/drafts/' + draft.id, { answers: { cover: i } }).then((r) => (draft = r.draft)).catch(() => {});
      track('cover_picked', { draftId: draft.id, props: { cover: i } });
      if (aiOn && !flow.aiPoster(draft, i)) paintCover(i, b);
    }));
    stage.querySelector('#go').onclick = async () => { await setStage('length'); lengthPick(); };
  }

  // Paint the cast into another cover (server-side AI, max 5 per movie); the plain scene shows meanwhile
  async function paintCover(i, thumb) {
    const pk = `${draft.answers.world || 'village'}-${i}`;
    const bc = () => stage.querySelector('.book-cover');
    bc() && bc().classList.add('painting');
    try {
      draft = (await api('POST', `/api/drafts/${draft.id}/ai/poster`, { cover: i })).draft;
      const d = await flow.waitFor(draft.id, (x) => { const s = aiSlot(x, 'posters', pk); return !s || s.status !== 'working'; }, 150000);
      if (d) draft = d;
    } catch (e) { /* limit reached or AI busy: keep the plain scene */ }
    const url = flow.aiPoster(draft, i);
    if (url && thumb) thumb.querySelector('img').src = url;
    if (flow.coverIndex(draft) === i && bc()) {
      bc().classList.remove('painting');
      if (url) { bc().style.backgroundImage = `url('${url}')`; bc().classList.remove('cover-swap'); void bc().offsetWidth; bc().classList.add('cover-swap'); }
    }
  }

  // ---------- 6. choose the length ----------
  function lengthPick() {
    progress(98);
    const P = MR.PRICES;
    const cv = flow.coverArt(draft);
    const strip = (n) => `<span class="filmstrip"><img src="${cv}" alt="">${STILLS.slice(0, n).map((s) => `<img src="${s}" alt="" loading="lazy">`).join('')}</span>`;
    const full = P.tiers[180] + P.addons.song + P.addons.book + P.addons.letter;
    const opts = [
      { k: 'complete', tier: '180', addons: ['bundle'], time: '~5:00', badge: 'Complete gift', note: 'Includes custom song, picture book (PDF) & personal letter', price: P.tiers[180] + P.bundle, was: full, n: 4 },
      { k: '120', tier: '120', time: '2:00', badge: 'Most chosen', price: P.tiers[120], n: 2 },
      { k: '180', tier: '180', time: '3:00', price: P.tiers[180], n: 3 },
      { k: '90', tier: '90', time: '1:30', price: P.tiers[90], n: 1 },
    ];
    show(`<p class="eyebrow">Last step before your full story</p><h1>How long should your movie be?</h1>
      <p class="sub">You can still change this on the next page before ordering.</p>
      <div class="len-list">${opts.map((o) => `<button class="len-opt ${o.k === 'complete' ? 'complete' : ''}" data-k="${o.k}">
        <span class="lo-time"><b>${o.time}</b><small>minutes</small></span>
        <span class="lo-mid">${o.badge ? `<span class="lo-badge">${o.badge}</span>` : ''}${o.note ? `<small>${o.note}</small>` : `<small>${P.chapters[o.tier]} chapters</small>`}</span>
        <span class="lo-price"><b>${MR.money(o.price)}</b>${o.was ? `<small>instead of ${MR.money(o.was)} individually</small>` : ''}</span>
        ${strip(o.n)}
      </button>`).join('')}</div>`);
    stage.querySelectorAll('.len-opt').forEach((b) => (b.onclick = async () => {
      const o = opts.find((x) => x.k === b.dataset.k);
      b.classList.add('picked');
      const prev = (draft.answers.selectedAddons || []).filter((a) => !['bundle', 'song', 'book', 'letter'].includes(a));
      const addons = o.addons ? [...prev, ...o.addons] : prev;
      await api('PATCH', '/api/drafts/' + draft.id, { answers: { selectedTier: o.tier, selectedAddons: addons } }).catch(() => {});
      track('length_chosen', { draftId: draft.id, props: { option: o.k } });
      location.href = '/offer/' + draft.id;
    }));
  }

  init();
})();
