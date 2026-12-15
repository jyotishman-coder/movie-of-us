/* Movie Of Us quiz engine */
(function () {
  const { api, esc, track, art, flow } = MR;
  const stage = document.getElementById('stage');
  let draft = null;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function init() {
    const id = MR.draftIdFromPath();
    if (id) {
      try {
        draft = (await api('GET', '/api/drafts/' + id)).draft;
        if (draft.status !== 'quiz' && draft.answers._done) return (location.href = '/preview/' + id);
      } catch (e) {
        draft = null;
        history.replaceState(null, '', '/create');
      }
    }
    if (!draft) {
      draft = { answers: { _step: 1 }, photos: {} };
      const last = localStorage.getItem('mr_last_draft');
      if (last) {
        try {
          const d = (await api('GET', '/api/drafts/' + last)).draft;
          if (d && d.status === 'quiz' && d.answers._step > 1) showResume(d);
        } catch (e) {}
      }
    }
    render();
  }

  function showResume(d) {
    const name = d.answers.recipientName || d.answers.familyName || 'your movie';
    const t = MR.toast(`You have an unfinished movie for <b>${esc(name)}</b>. <a href="/quiz/${d.id}">Continue where you left off →</a>`, 9000);
  }

  function steps() { return flow.steps(draft); }
  function cur() { return Math.min(draft.answers._step || 1, steps().length); }

  function setProgress() {
    const all = steps();
    const n = cur();
    const total = draft.answers.preset ? all.length : 12;
    // same curve as the reference: 6% on step 1, then (n-1)/(total+2), at least 10%, capped at 82% before the preview
    const pct = n <= 1 ? 6 : Math.min(82, Math.max(10, Math.round(((n - 1) / (total + 2)) * 100)));
    document.getElementById('stepLabel').textContent = `Step ${n} of ${total}`;
    document.getElementById('pct').textContent = `${pct}% done`;
    document.getElementById('bar').style.width = pct + '%';
    const back = document.getElementById('back');
    back.onclick = (e) => {
      e.preventDefault();
      if (n <= 1) return (location.href = '/');
      go(n - 1);
    };
  }

  async function save(patch, extra) {
    if (!draft.id) return;
    const r = await api('PATCH', '/api/drafts/' + draft.id, Object.assign({ answers: patch }, extra || {}));
    draft = r.draft;
  }

  async function go(n) {
    draft.answers._step = n;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    save({ _step: n }).catch(() => {});
  }

  async function answer(key, value, extraPatch) {
    const patch = Object.assign({}, extraPatch || {});
    if (key) patch[key] = value;
    Object.assign(draft.answers, patch);
    const n = cur();
    const all = steps();
    track('step_complete', { draftId: draft.id, step: n, props: { key } });
    if (n >= all.length) {
      patch._done = true;
      await save(patch, { status: 'preview' });
      location.href = '/preview/' + draft.id;
      return;
    }
    patch._step = n + 1;
    draft.answers._step = n + 1;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    await save(patch);
  }

  function header(q) {
    const a = draft.answers;
    return `<h1>${esc(flow.titleOf(q, a))}</h1>${q.sub ? `<p class="sub">${esc(q.sub)}</p>` : ''}`;
  }

  // ---------- render ----------
  function render() {
    setProgress();
    const q = steps()[cur() - 1];
    const R = RENDER[q.type];
    stage.innerHTML = '';
    R(q);
    const first = stage.querySelector('input.text-input');
    if (first && !('ontouchstart' in window)) first.focus();
  }

  // Option pictures generated on Keyframe (public/assets/flow/<key>.jpg); the emoji stays as a fallback.
  const FIMG_V = 2;
  const slug = (t) => String(t).toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const fimg = (key, fallback = '') => `<img src="/assets/flow/${key}.jpg?v=${FIMG_V}" alt="" loading="lazy" decoding="async" data-f="${esc(fallback)}" onerror="this.parentNode.classList.remove('pic');this.replaceWith(document.createTextNode(this.dataset.f))">`;
  const RENDER = {
    preset(q) {
      stage.innerHTML = `<h1>${q.title}</h1><div class="meta"><span class="pill">Takes about 2 min</span><span class="pill green">Free preview</span></div><div class="options"></div>`;
      const box = stage.querySelector('.options');
      flow.PRESETS.forEach((p) => {
        const b = document.createElement('button');
        b.className = 'opt' + (draft.answers.preset === p.key ? ' selected' : '');
        b.innerHTML = `<span class="emo pic">${fimg('who-' + p.key)}</span><span class="txt">${esc(p.label)}<small>${esc(p.sub)}</small></span><span class="arr">→</span>`;
        b.onclick = async () => {
          b.classList.add('selected');
          if (!draft.id || draft.answers.preset !== p.key) {
            const r = await api('POST', '/api/drafts', { preset: p.key });
            draft = r.draft;
            localStorage.setItem('mr_last_draft', draft.id);
            history.replaceState(null, '', '/quiz/' + draft.id);
            track('quiz_start', { draftId: draft.id, props: { preset: p.key } });
          }
          answer(null, null, { preset: p.key });
        };
        box.appendChild(b);
      });
    },

    text(q) {
      const val = draft.answers[q.key] || '';
      const sug = q.suggest ? q.suggest(draft.answers) : null;
      stage.innerHTML = `${header(q)}<input class="text-input" maxlength="50" placeholder="${esc(q.placeholder || '')}" value="${esc(val)}" autocomplete="off">
        ${sug ? `<div class="chips name-sug">${sug.map((x) => `<button class="chip">${esc(x)}</button>`).join('')}</div>` : ''}
        <div class="actions"><button class="btn btn-primary btn-block" disabled>${esc(q.cta || 'Continue')}</button>${q.note ? `<div class="small-note">${esc(q.note)}</div>` : ''}</div>`;
      const inp = stage.querySelector('input'), btn = stage.querySelector('.actions button');
      const upd = () => (btn.disabled = !inp.value.trim());
      inp.oninput = upd; upd();
      stage.querySelectorAll('.name-sug .chip').forEach((c) => (c.onclick = () => { inp.value = c.textContent; upd(); inp.focus(); }));
      const submit = () => {
        const v = inp.value.trim();
        if (!v) return;
        const val2 = v.charAt(0).toUpperCase() + v.slice(1);
        answer(q.key, val2, q.also ? { [q.also]: val2 } : null);
      };
      btn.onclick = submit;
      inp.onkeydown = (e) => { if (e.key === 'Enter') submit(); };
    },

    choice(q) {
      const a = draft.answers;
      stage.innerHTML = `${header(q)}<div class="options${q.cards ? ' option-cards' : ''}"></div>`;
      const box = stage.querySelector('.options');
      q.options.forEach((o, i) => {
        const label = flow.labelOf(o, a);
        const value = q.values ? q.values[i] : label;
        const b = document.createElement('button');
        b.className = 'opt' + (a[q.key] === value ? ' selected' : '');
        const imgKey = q.img ? `${q.img}-${q.imgByValue ? value : i}` : '';
        b.innerHTML = `<span class="emo${imgKey ? ' pic' : ''}">${imgKey ? fimg(imgKey, o.emo) : o.emo}</span><span class="txt">${esc(label)}${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</span>`;
        b.onclick = async () => {
          box.querySelectorAll('.opt').forEach((x) => x.classList.remove('selected'));
          b.classList.add('selected');
          await sleep(180);
          answer(q.key, value);
        };
        box.appendChild(b);
      });
      if (q.custom) {
        const wrap = document.createElement('div');
        wrap.className = 'custom-wrap';
        wrap.innerHTML = `<button class="opt"><span class="emo${q.img ? ' pic' : ''}">${q.img ? fimg('custom', '✍️') : '✍️'}</span><span class="txt">Write your own answer</span></button>`;
        wrap.firstChild.onclick = () => {
          wrap.innerHTML = `<input class="text-input" maxlength="160" placeholder="Type your answer…"><div class="actions"><button class="btn btn-primary btn-block" disabled>Continue</button></div>`;
          const inp = wrap.querySelector('input'), btn = wrap.querySelector('button');
          inp.focus();
          inp.oninput = () => (btn.disabled = !inp.value.trim());
          const go = () => inp.value.trim() && answer(q.key, inp.value.trim());
          btn.onclick = go;
          inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
        };
        stage.appendChild(wrap);
      }
      if (q.skippable) {
        const s = document.createElement('div');
        s.className = 'actions';
        s.innerHTML = '<button class="link-btn">Skip this question</button>';
        s.firstChild.onclick = () => answer(q.key, '');
        stage.appendChild(s);
      }
    },

    names2(q) {
      const a = draft.answers;
      const ph = q.placeholders || ['First name', 'Second name'];
      const sug = q.suggest ? q.suggest(a) : null;
      const field = (id, i, v) => `<input class="text-input" id="${id}" maxlength="50" placeholder="${ph[i]}" value="${esc(v || '')}" autocomplete="off">
        ${sug ? `<div class="chips name-sug" data-for="${id}">${sug[i].map((x) => `<button class="chip">${esc(x)}</button>`).join('')}</div>` : '<div style="height:12px"></div>'}`;
      stage.innerHTML = `${header(q)}${field('n1', 0, a.recipientName)}${field('n2', 1, a.recipient2Name)}
        <div class="actions"><button class="btn btn-primary btn-block" disabled>Continue</button></div>`;
      const n1 = stage.querySelector('#n1'), n2 = stage.querySelector('#n2'), btn = stage.querySelector('.actions button');
      const upd = () => (btn.disabled = !(n1.value.trim() && n2.value.trim()));
      n1.oninput = n2.oninput = upd; upd();
      stage.querySelectorAll('.name-sug').forEach((g) => g.querySelectorAll('.chip').forEach((c) => (c.onclick = () => { const t = stage.querySelector('#' + g.dataset.for); t.value = c.textContent; upd(); })));
      const cap = (v) => v.charAt(0).toUpperCase() + v.slice(1);
      const go = () => { if (!btn.disabled) answer(null, null, { recipientName: cap(n1.value.trim()), recipient2Name: cap(n2.value.trim()) }); };
      btn.onclick = go;
      n2.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    },

    members(q) {
      const list = (draft.answers.members || []).slice();
      if (!list.length) list.push({ name: '', type: 'woman' }, { name: '', type: 'man' });
      const TYPES = [['woman', 'Woman'], ['man', 'Man'], ['girl', 'Girl'], ['boy', 'Boy']];
      const draw = () => {
        stage.innerHTML = `${header(q)}<div id="rows"></div>
          <button class="btn btn-ghost btn-sm" id="add" ${list.length >= 6 ? 'disabled' : ''}>+ Add family member</button>
          <div class="actions"><button class="btn btn-primary btn-block" id="go">Continue</button></div>`;
        const rows = stage.querySelector('#rows');
        list.forEach((m, i) => {
          const r = document.createElement('div');
          r.className = 'cast-card on';
          r.innerHTML = `<div class="kid-row"><input class="text-input" placeholder="Name" maxlength="24" value="${esc(m.name)}"><button class="btn btn-ghost btn-sm" aria-label="Remove">✕</button></div>
            <div class="chips">${TYPES.map(([k, l]) => `<button class="chip ${m.type === k ? 'on' : ''}" data-k="${k}">${l}</button>`).join('')}</div>`;
          r.querySelector('input').oninput = (e) => (m.name = e.target.value);
          r.querySelector('.kid-row button').onclick = () => { list.splice(i, 1); draw(); };
          r.querySelectorAll('.chip').forEach((c) => (c.onclick = () => { m.type = c.dataset.k; draw(); }));
          rows.appendChild(r);
        });
        stage.querySelector('#add').onclick = () => { list.push({ name: '', type: 'girl' }); draw(); };
        stage.querySelector('#go').onclick = () => {
          const clean = list.filter((m) => m.name.trim()).map((m) => ({ name: m.name.trim(), type: m.type }));
          if (!clean.length) return MR.toast('Add at least one family member');
          answer('members', clean);
        };
      };
      draw();
    },

    imagine(q) {
      // Placeholder sample until the backend renders a real preview: the matching sample clip from the landing gallery.
      const SAMPLE = { partner: ['movie-1', 'Emma & Max'], child: ['movie-2', 'Lily’s Christmas Wish'], couple: ['movie-3', 'Rose & Arthur'], family: ['movie-4', 'The Sharma Family'], friend: ['movie-5', 'Sam & Jo'], parent: ['movie-6', 'Our Mom'] };
      const [clip, name] = SAMPLE[flow.preset(draft.answers.preset).group] || SAMPLE.partner;
      const src = `/assets/samples/${clip}.mp4?v=2`;
      stage.innerHTML = `<div class="imagine">
          <h1>Imagine,<br><span>that’s you.</span></h1>
          <div class="sample-frame">
            <button class="sample-card" aria-label="Play sample movie: ${esc(name)}">
              <video class="bg" src="${src}#t=2" muted playsinline preload="auto" aria-hidden="true" tabindex="-1"></video>
              <video class="fg" src="${src}#t=2" muted playsinline preload="auto" loop></video>
              <span class="pill dark sample-tag">▶ Watch sample movie · ${esc(name)}</span>
              <span class="play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z"/></svg></span>
            </button>
          </div>
          <p class="imagine-note">Your free preview takes about 2 minutes</p>
          <div class="actions"><button class="btn btn-primary btn-block" id="go">Design my characters →</button></div>
        </div>`;
      const card = stage.querySelector('.sample-card'), fg = card.querySelector('.fg'), bg = card.querySelector('.bg');
      card.onclick = () => {
        if (fg.paused) { fg.currentTime = 0; bg.currentTime = 0; fg.play().catch(() => {}); bg.play().catch(() => {}); card.classList.add('playing'); track('sample_play', { draftId: draft.id, props: { clip } }); }
        else { fg.pause(); bg.pause(); card.classList.remove('playing'); }
      };
      fg.onplay = () => { bg.loop = true; };
      stage.querySelector('#go').onclick = () => answer('sampleSeen', true);
    },

    photos(q) {
      const chars = flow.cast(draft, { humansOnly: true });
      const isKid = ['child', 'grandchild'].includes(draft.answers.preset);
      const draw = () => {
        const has = chars.some((c) => draft.photos[c.key]);
        stage.innerHTML = `${header(q)}<div class="photo-grid"></div>
          <label class="consent"><input type="checkbox" id="consent" ${draft.answers.photoConsent ? 'checked' : ''}>
          <span>${isKid ? "I confirm I have permission to share this child's photo as their parent or legal guardian" : 'I confirm I have permission to share these photos'} to create our animated movie. Photos are kept private and auto-deleted after 30 days.</span></label>
          <div class="actions">
            ${has ? '<button class="btn btn-primary btn-block" id="cont">Continue with photos</button>' : ''}
            <button class="link-btn" id="skip">Continue without ${has ? 'more photos' : 'a photo'}</button>
            <div class="small-note">${has ? 'Anyone without a photo gets a few quick appearance questions.' : 'You can also send photos after you order'}</div>
          </div>
          <div class="trust-row"><span><svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/></svg>Kept private · Auto-deleted</span><span><svg viewBox="0 0 24 24"><path d="M3 3l18 18"/><path d="M10.6 5.2A9.8 9.8 0 0 1 12 5c6 0 9.5 7 9.5 7a17 17 0 0 1-3 3.8M6.6 6.6C4 8.3 2.5 12 2.5 12s3.5 7 9.5 7a9.6 9.6 0 0 0 5.4-1.6"/></svg>Never published</span></div>`;
        const grid = stage.querySelector('.photo-grid');
        chars.forEach((c) => {
          const s = document.createElement('div');
          s.className = 'photo-slot';
          const url = draft.photos[c.key];
          const label = c.role === 'buyer' ? 'Me' : c.name;
          s.innerHTML = url
            ? `<img src="${url}" alt=""><button class="rm" aria-label="Remove photo">✕</button><span class="name-tag">${esc(label)}</span>`
            : `<span class="cam"><svg viewBox="0 0 24 24"><path d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3v10H4z"/><circle cx="12" cy="13.2" r="3.3"/></svg></span><b>${esc(label)}</b><small>⤒ Tap to add photo</small>`;
          s.onclick = (e) => {
            if (e.target.classList.contains('rm')) {
              e.stopPropagation();
              api('PATCH', `/api/drafts/${draft.id}/photos`, { key: c.key }).then((r) => { draft = r.draft; draw(); });
              return;
            }
            pickPhoto(c.key, s, draw);
          };
          grid.appendChild(s);
        });
        const consent = stage.querySelector('#consent');
        consent.onchange = () => save({ photoConsent: consent.checked });
        const cont = stage.querySelector('#cont');
        if (cont) cont.onclick = () => {
          if (!consent.checked) { consent.closest('.consent').style.borderColor = '#ffffff'; return MR.toast('Please confirm you have permission to use these photos'); }
          const all = chars.every((c) => draft.photos[c.key]);
          answer('photoMode', all ? 'uploaded' : 'partial', { photoConsent: true });
        };
        stage.querySelector('#skip').onclick = () => answer('photoMode', has ? 'partial' : 'skipped');
      };
      draw();
    },

    appearance(q) {
      const c = flow.cast(draft, { humansOnly: true }).find((x) => x.key === q.charKey);
      const look = Object.assign({}, c.look);
      const kid = look.age === 'kid';
      // Same traits as the reference. The drawing on the right is a placeholder until the backend renders real character previews.
      const groups = [];
      groups.push(['hairLen', 'Hair length', [['short', 'Short'], ['medium', 'Medium'], ['long', 'Long'], ['bald', 'Bald']]]);
      groups.push(['hairColor', 'Hair color', [['blonde', 'Blonde'], ['lightbrown', 'Light brown'], ['darkbrown', 'Dark brown'], ['black', 'Black'], ['red', 'Auburn / Red'], ['grey', 'Grey / Silver']]]);
      groups.push(['glasses', 'Glasses?', [[false, 'No'], [true, 'Yes 👓']]]);
      if (!kid) groups.push(['age', 'Age range', [['adult', '20 – 39'], ['middle', '40 – 59'], ['senior', '60+']]]);
      if (!kid) groups.push(['facialHair', 'Facial hair (optional)', [['none', 'None'], ['stubble', 'Stubble'], ['beard', 'Beard']]]);
      stage.innerHTML = `${header(q)}<div class="appearance-layout"><div id="traits"></div><div class="live"><div id="av"></div>Preview</div></div>
        <div class="actions"><button class="btn btn-primary btn-block">Continue</button></div>`;
      const traits = stage.querySelector('#traits'), av = stage.querySelector('#av');
      const draw = () => {
        av.innerHTML = art.avatarSVG(look);
        traits.innerHTML = '';
        groups.forEach(([k, label, opts]) => {
          const g = document.createElement('div');
          g.className = 'trait-group';
          g.innerHTML = `<h4>${label}</h4><div class="chips"></div>`;
          const box = g.querySelector('.chips');
          box.classList.add('g-' + k);
          opts.forEach(([v, l]) => {
            const b = document.createElement('button');
            const on = k === 'glasses' ? !!look.glasses === v : String(look[k] || (k === 'facialHair' ? 'none' : '')) === String(v);
            b.className = 'chip' + (on ? ' on' : '');
            b.innerHTML = (k === 'hairColor' ? `<i class="dot" style="background:${art.HAIR[v]}"></i>` : '') + esc(l);
            b.onclick = () => { look[k] = v; draw(); };
            box.appendChild(b);
          });
          traits.appendChild(g);
        });
      };
      draw();
      stage.querySelector('.actions button').onclick = () => {
        const app = Object.assign({}, draft.answers.appearance || {});
        app[c.key] = look;
        answer('appearance', app);
      };
    },

    cast(q) {
      const ec = JSON.parse(JSON.stringify(draft.answers.extraCast || {}));
      ec.dog = ec.dog || { enabled: false, breed: 'Golden / Lab', name: '' };
      ec.cat = ec.cat || { enabled: false, breed: 'Ginger tabby', name: '' };
      ec.kids = ec.kids || [];
      const DOGS = ['Golden / Lab', 'Black Lab', 'Chocolate Lab', 'German Shepherd', 'Husky', 'Beagle', 'Pug', 'Indie / Desi', 'Dachshund', 'French Bulldog', 'Poodle / Doodle', 'Shih Tzu / Maltese', 'Border Collie', 'Cocker Spaniel', 'Corgi', 'Pomeranian', 'Chihuahua', 'Boxer', 'Dalmatian', 'Bernese Mountain', 'Mixed / Other'];
      const CATS = ['Ginger tabby', 'Grey tabby', 'Brown tabby', 'Black', 'White', 'Black & white', 'Calico', 'Tortoiseshell', 'Siamese', 'Ragdoll', 'Persian / Fluffy', 'Fluffy longhair', 'Russian Blue', 'Bengal', 'Maine Coon', 'Sphynx'];
      if (!DOGS.includes(ec.dog.breed)) ec.dog.breed = 'Golden / Lab';
      if (!CATS.includes(ec.cat.breed)) ec.cat.breed = 'Ginger tabby';
      // Placeholder thumbnails (drawn in code) until the backend supplies real breed / character images.
      const thumb = (svg) => `<span class="thumb">${svg.replace('viewBox="0 0 300 400"', 'viewBox="40 70 220 220"')}</span>`;
      const kidThumb = () => `<span class="thumb">${fimg('kid-costar')}</span>`;
      // Photo from /assets/flow when one exists; otherwise the breed is drawn in code (placeholder until real images are added).
      const PET_IMG = { Husky: 'shepherd-husky', Corgi: 'corgi-small' };
      const petThumb = (k, b) => `<span class="thumb"><img src="/assets/flow/${k}-${PET_IMG[b] || slug(b)}.jpg?v=${FIMG_V}" alt="" loading="lazy" decoding="async" data-k="${k}" data-b="${esc(b)}" onerror="this.outerHTML=MR.art.petSVG(this.dataset.k,this.dataset.b).replace('viewBox=&quot;0 0 300 400&quot;','viewBox=&quot;40 70 220 220&quot;')"></span>`;
      const check = '<span class="cast-check" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9"/></svg></span>';
      const sync = () => { const cur = stage.querySelector('#go'); cur.textContent = (ec.dog.enabled || ec.cat.enabled || ec.kids.length) ? 'Continue with our cast →' : 'No one else — just us! →'; };
      const draw = () => {
        stage.innerHTML = `${header(q)}<div id="cards"></div>
          <div class="actions"><button class="btn btn-primary btn-block" id="go"></button></div>`;
        const cards = stage.querySelector('#cards');
        [['dog', 'Our dog', DOGS, "Dog's name (e.g. Bruno)"], ['cat', 'Our cat', CATS, "Cat's name (e.g. Luna)"]].forEach(([k, label, list, ph]) => {
          const p = ec[k];
          const card = document.createElement('div');
          card.className = 'cast-card' + (p.enabled ? ' on' : '');
          card.innerHTML = `<div class="cast-head" role="button" tabindex="0" aria-pressed="${p.enabled}">${(draft.photos[k] ? thumb(`<img src="${draft.photos[k]}" alt="">`) : petThumb(k, p.breed))}<span>${label}<small>Included free</small></span>${check}</div>`;
          if (p.enabled) {
            const body = document.createElement('div');
            body.className = 'cast-body';
            body.innerHTML = `<input class="text-input pet-name" maxlength="20" placeholder="${ph}" value="${esc(p.name)}">
              <div class="upload-row"><span>Optional: upload a photo of your ${k}</span><button class="btn btn-ghost btn-sm up">${draft.photos[k] ? 'Change photo' : '📷 Add photo'}</button></div>
              <div class="pick-label">Pick the closest look (or upload a photo above)<span>${list.length} looks · scroll for more</span></div>
              <div class="breed-grid" tabindex="0" aria-label="${list.length} looks, scroll for more">${list.map((b) => `<button class="breed ${p.breed === b ? 'on' : ''}" data-b="${esc(b)}">${petThumb(k, b)}<span>${esc(b)}</span></button>`).join('')}</div>`;
            body.querySelectorAll('.breed').forEach((c) => (c.onclick = () => {
              p.breed = c.dataset.b;
              body.querySelectorAll('.breed').forEach((x) => x.classList.toggle('on', x === c));
              if (!draft.photos[k]) card.querySelector('.cast-head .thumb').outerHTML = petThumb(k, p.breed);
            }));
            // show exactly two rows (same size as before), scroll for the rest; keep the picked look in view
            const grid = body.querySelector('.breed-grid');
            requestAnimationFrame(() => {
              const t = grid.querySelector('.breed');
              if (t) grid.style.maxHeight = (t.offsetHeight * 2 + 8) + 'px';
              const on = grid.querySelector('.breed.on');
              if (on && on.offsetTop + on.offsetHeight > grid.clientHeight) grid.scrollTop = on.offsetTop - 4;
              const end = () => grid.classList.toggle('at-end', grid.scrollTop + grid.clientHeight >= grid.scrollHeight - 4);
              grid.onscroll = end; end();
            });
            body.querySelector('.pet-name').oninput = (e) => (p.name = e.target.value);
            body.querySelector('.up').onclick = () => pickPhoto(k, null, draw);
            card.appendChild(body);
          }
          const head = card.querySelector('.cast-head');
          head.onclick = () => { p.enabled = !p.enabled; draw(); };
          head.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); head.click(); } };
          cards.appendChild(card);
        });
        const kc = document.createElement('div');
        kc.className = 'cast-card' + (ec.kids.length ? ' on' : '');
        const kidsLabel = ['child', 'grandchild'].includes(draft.answers.preset) ? 'Include siblings or cousins' : 'Include children';
        kc.innerHTML = `<div class="cast-head" style="cursor:default">${kidThumb()}<span>${kidsLabel}<small class="price">+ ${MR.money(MR.PRICES.kid)} per child</small></span><button class="btn btn-ghost btn-sm add" ${ec.kids.length >= 4 ? 'disabled' : ''}>+ Add child</button></div>`;
        if (ec.kids.length) {
          const kb = document.createElement('div');
          kb.className = 'cast-body';
          ec.kids.forEach((kd, i) => {
            const key = 'kid' + i;
            const r = document.createElement('div');
            r.className = 'kid-block';
            r.innerHTML = `<div class="kid-row"><input class="text-input" placeholder="Child ${i + 1}'s name" maxlength="20" value="${esc(kd.name)}">
              <button class="chip ${kd.gender === 'girl' ? 'on' : ''}">Girl</button><button class="chip ${kd.gender === 'boy' ? 'on' : ''}">Boy</button><button class="btn btn-ghost btn-sm rm" aria-label="Remove child">✕</button></div>
              <div class="upload-row"><span>Optional: upload a photo of ${esc(kd.name.trim() || `Child ${i + 1}'s name`)}</span><button class="btn btn-ghost btn-sm up">${draft.photos[key] ? 'Change photo' : '📷 Add photo'}</button></div>`;
            const inp = r.querySelector('input');
            inp.oninput = (e) => { kd.name = e.target.value; r.querySelector('.upload-row span').textContent = `Optional: upload a photo of ${kd.name.trim() || `Child ${i + 1}'s name`}`; };
            const [g, b] = r.querySelectorAll('.chip');
            g.onclick = () => { kd.gender = 'girl'; draw(); };
            b.onclick = () => { kd.gender = 'boy'; draw(); };
            r.querySelector('.rm').onclick = () => { ec.kids.splice(i, 1); draw(); };
            r.querySelector('.up').onclick = () => pickPhoto(key, null, draw);
            kb.appendChild(r);
          });
          const n = ec.kids.length;
          kb.insertAdjacentHTML('beforeend', `<p class="kid-pay-note">${n} child${n > 1 ? 'ren' : ''} × ${MR.money(MR.PRICES.kid)} = <b>+ ${MR.money(n * MR.PRICES.kid)}</b>, added to your total at checkout. Nothing to pay now.</p>`);
          kc.appendChild(kb);
        }
        kc.querySelector('.add').onclick = () => { ec.kids.push({ name: '', gender: 'girl' }); draw(); };
        cards.appendChild(kc);
        sync();
        stage.querySelector('#go').onclick = () => {
          const any = ec.dog.enabled || ec.cat.enabled || ec.kids.length;
          if (!any) return answer('extraCast', { dog: { ...ec.dog, enabled: false }, cat: { ...ec.cat, enabled: false }, kids: [], noneSelected: true });
          ec.kids = ec.kids.map((k, i) => ({ ...k, name: k.name.trim() || `Child ${i + 1}` }));
          answer('extraCast', ec);
        };
      };
      draw();
    },

    musthave(q) {
      const val = draft.answers.mustHave || '';
      const CH = ['Our song', 'Favorite food', 'Pet nickname', 'Our saying', 'Our ritual', 'Our dream', 'Our Christmas morning'];
      stage.innerHTML = `${header(q)}<div class="chips">${CH.map((c) => `<button class="chip">+ ${c}</button>`).join('')}</div>
        <textarea class="text-input" maxlength="400" placeholder="Write anything special — inside jokes, a favorite song, a trip, or a message for the ending…">${esc(val)}</textarea>
        <div class="actions"><button class="btn btn-primary btn-block" id="go">${val ? 'Save & continue' : 'Continue'}</button><button class="link-btn" id="skip">Skip for now</button></div>`;
      const ta = stage.querySelector('textarea'), go = stage.querySelector('#go'), skip = stage.querySelector('#skip');
      // like the reference: "Continue" + "Skip for now" while empty, a single "Save & continue" once something is written
      const upd = () => { const has = !!ta.value.trim(); go.textContent = has ? 'Save & continue →' : 'Continue →'; skip.style.display = has ? 'none' : ''; };
      stage.querySelectorAll('.chip').forEach((c) => (c.onclick = () => {
        const label = c.textContent.replace('+ ', '');
        ta.value = (ta.value.trim() ? ta.value.trim() + '\n' : '') + label + ': ';
        ta.focus();
        upd();
      }));
      ta.oninput = upd; upd();
      go.onclick = () => answer('mustHave', ta.value.trim());
      stage.querySelector('#skip').onclick = () => answer('mustHave', '');
    },
  };

  const fileInput = document.getElementById('file');
  function pickPhoto(key, slot, done) {
    fileInput.value = '';
    fileInput.onchange = async () => {
      const f = fileInput.files[0];
      if (!f) return;
      if (slot) slot.innerHTML = '<span class="spinner"></span><small>Uploading…</small>';
      try {
        const dataUrl = await MR.fileToDataUrl(f);
        const r = await api('POST', `/api/drafts/${draft.id}/photos`, { key, dataUrl });
        draft = r.draft;
        track('photo_upload', { draftId: draft.id, props: { key } });
      } catch (e) {
        MR.toast(esc(e.message));
      }
      done();
    };
    fileInput.click();
  }

  init();
})();
