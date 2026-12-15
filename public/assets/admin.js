/* Movie Of Us · team admin panel (/admin)
   Overview: what needs attention, today's numbers, last 14 days, conversion funnel, what people buy, all orders.
   Order page: production brief + checklist, due time, movie upload (TV 16:9 + phone 9:16), deliver & email,
   approved script, their story, cast, poster, photos, team notes, history.
   Reviews: publish or hide (for content only, never for low stars). Activity: who did what, when.
   Every request is checked on the server: only emails in ADMIN_EMAILS get any data. */
(function () {
  const { esc, money, flow, art } = MR;
  const app = document.getElementById('app');
  const S = { me: null, data: null, filter: 'all', q: '', timer: 0 };
  const H = 3600000, DAY = 24 * H;

  const STAGES = {
    new: ['Ready to make', 'b-new'],
    script: ['Waiting on script', 'b-wait'],
    production: ['In production', 'b-prod'],
    delivered: ['Delivered', 'b-done'],
  };
  const VIDEO = { group: 'movie', noun: 'video', accept: 'video/mp4,video/quicktime,video/webm', types: 'MP4, MOV or WebM', ext: /\.(mp4|mov|webm|m4v)$/i, max: 2048 };
  const UP = {
    wide: VIDEO, vertical: VIDEO,
    song: { group: 'extra', noun: 'song', accept: 'audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,.mp3,.m4a,.wav', types: 'MP3, M4A or WAV', ext: /\.(mp3|m4a|wav)$/i, max: 300 },
    book: { group: 'extra', noun: 'picture book', accept: 'application/pdf,.pdf', types: 'PDF', ext: /\.pdf$/i, max: 300 },
  };
  const ROLE = { recipient: 'Starring', buyer: 'Co-starring', recipient2: 'Co-starring' };
  const WORLD = { village: 'Snowy village', cabin: 'Cozy cabin', northpole: 'North Pole', city: 'Winter city' };
  const TIER = { 90: '90 seconds', 120: '2 minutes', 180: '3 minutes' };
  const TIER_SHORT = { 90: '90 sec', 120: '2 min', 180: '3 min' };
  const FEEL = { romantic: 'Romantic & touching', nostalgic: 'Warm & nostalgic', funny: 'Funny & playful', magical: 'Magical & dreamy', epic: 'Epic adventure' };
  const STORY = {
    recipientName: 'Starring', recipient2Name: 'Also starring', buyerName: 'From', familyName: 'Family name', members: 'Family members',
    years: 'Together for', howMet: 'How they met', impression: 'First impression', loveMost: 'What they love most', quirk: 'Charming habit',
    age: 'Age', pronoun: 'Pronouns', obsession: 'Obsessed with', proud: 'Proud of', from: 'Who it’s from', superpower: 'Superpower',
    memory: 'Memory to include', moment: 'Moment that makes them smile', highlight: 'Highlight of the year', tradition: 'Family tradition',
    feel: 'Feel', mustHave: 'Must be in the movie', dogBreed: 'Dog breed', photoMode: 'Photos',
  };

  // ---------- helpers ----------
  async function call(method, url, body) {
    const res = await fetch(url, { method, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) { S.me = null; login(); throw new Error('signed out'); }
    if (!res.ok) throw new Error(data.error || 'Something went wrong');
    return data;
  }
  const toast = (m) => (MR.toast ? MR.toast(m) : alert(m));
  const day = (t) => (t ? new Date(t).toLocaleDateString([], { day: 'numeric', month: 'short' }) : '');
  const when = (t) => (t ? new Date(t).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—');
  const mb = (b) => (b < 1048576 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1048576).toFixed(b > 104857600 ? 0 : 1) + ' MB');
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  function span(ms) {
    const a = Math.abs(ms), d = Math.floor(a / DAY), h = Math.floor((a % DAY) / H), m = Math.floor((a % H) / 60000);
    return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${Math.max(1, m)}m`;
  }
  const rel = (ms) => (ms < 0 ? `${span(ms)} late` : `in ${span(ms)}`);
  const badge = (stage) => `<span class="bd ${STAGES[stage][1]}">${STAGES[stage][0]}</span>`;
  const title = (d) => { try { return flow.title(d); } catch (e) { return 'Untitled movie'; } };
  const buyer = (d) => (d.answers || {}).buyerName || (d.customerEmail || '').split('@')[0] || 'Customer';
  const cover = (d) => { try { return flow.coverArt(d); } catch (e) { return ''; } };
  const kidsOf = (d) => ((d.answers || {}).extraCast || {}).kids || [];
  const addons = (d) => {
    const ad = (d.order || {}).addons || [];
    const has = (k) => ad.includes(k) || (['song', 'book', 'letter'].includes(k) && ad.includes('bundle'));
    return { song: has('song'), book: has('book'), letter: has('letter'), express: ad.includes('express') };
  };
  function meta(d) {
    const o = d.order || {}, x = addons(d), k = kidsOf(d).length;
    return [TIER_SHORT[o.tier] || o.tier, k ? `${k} child${k > 1 ? 'ren' : ''}` : '', ['song', 'book', 'letter'].filter((n) => x[n]).join(', ')].filter(Boolean).join(' · ');
  }
  function urgency(r, now) {
    if (r.stage === 'delivered' || !r.due) return null;
    const left = r.due - now, total = (r.express ? 8 : 24) * H;
    return { left, used: Math.min(1, Math.max(0, 1 - left / total)), cls: left < 0 ? 'late' : left < 6 * H ? 'soon' : 'ok' };
  }
  function dueCell(r, now) {
    if (r.stage === 'delivered') return `<span class="mut">Sent ${day(r.deliveredAt) || ''}</span>`;
    if (r.stage === 'script') return `<span class="mut">Starts after script</span><small>paid ${span(now - (r.order.paidAt || now))} ago</small>`;
    const u = urgency(r, now);
    if (!u) return '<span class="mut">—</span>';
    return `<span class="${u.cls === 'ok' ? '' : u.cls}">${rel(u.left)}</span><div class="due-bar ${u.cls}"><i style="width:${(u.used * 100).toFixed(0)}%"></i></div>`;
  }
  function toChristmas() {
    const n = new Date(), y = n.getMonth() === 11 && n.getDate() > 25 ? n.getFullYear() + 1 : n.getFullYear();
    return Math.ceil((new Date(y, 11, 25) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / DAY);
  }
  const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };

  // one shared hover tooltip for every chart mark and hint
  const tip = document.createElement('div'); tip.className = 'adm-tip'; document.body.appendChild(tip);
  document.addEventListener('mouseover', (e) => { const t = e.target.closest('[data-tip]'); if (!t) return; tip.innerHTML = t.dataset.tip; tip.classList.add('on'); });
  document.addEventListener('mousemove', (e) => { if (!tip.classList.contains('on')) return; tip.style.left = Math.min(innerWidth - tip.offsetWidth - 12, e.clientX + 14) + 'px'; tip.style.top = e.clientY - tip.offsetHeight - 12 + 'px'; });
  document.addEventListener('mouseout', (e) => { const t = e.target.closest('[data-tip]'); if (t && !t.contains(e.relatedTarget)) tip.classList.remove('on'); });

  // ---------- sign in ----------
  function login(msg) {
    clearInterval(S.timer);
    app.innerHTML = `<div class="adm-login"><div class="adm-logo"><span class="mark"><img src="/assets/logo.svg" alt=""></span><span>Movie<em> Of Us</em></span><span class="adm-tag">Team</span></div>
      <h1>Team sign-in</h1><p>Enter your work email. If it's on the team list, we'll email you a one-time sign-in link (valid for 1 hour).</p>
      <form id="lf"><input class="text-input" type="email" required placeholder="you@company.com" autocomplete="email"><button class="btn btn-primary btn-block">Email me a sign-in link</button></form>
      <div id="lm">${msg ? `<p class="adm-note">${esc(msg)}</p>` : ''}</div>
      <p class="adm-fine">Customers can't use this page. Only team emails set by your CTO can sign in.</p></div>`;
    app.querySelector('#lf').onsubmit = async (e) => {
      e.preventDefault();
      const b = e.target.querySelector('button'); b.disabled = true;
      try {
        const r = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: e.target.querySelector('input').value }) }).then((x) => x.json());
        app.querySelector('#lm').innerHTML = `<p class="adm-note">✉️ If that email is on the team, a sign-in link is on its way. Check your inbox.</p>`
          + (r.devLink ? `<div class="dev-link"><b>Local test site:</b> email isn't connected, so here is the link:<br><a href="${esc(r.devLink)}">${esc(r.devLink)}</a></div>` : '');
      } catch (x) { app.querySelector('#lm').innerHTML = '<p class="adm-note">Something went wrong. Try again.</p>'; }
      b.disabled = false;
    };
  }

  // ---------- shell ----------
  function shell(tab, inner) {
    const st = (S.data || {}).stats || {};
    const todo = (st.new || 0) + (st.production || 0);
    app.innerHTML = `<header class="adm-top"><a class="adm-logo" href="#" data-t="orders"><span class="mark"><img src="/assets/logo.svg" alt=""></span><span>Movie<em> Of Us</em></span><span class="adm-tag">Team</span></a>
      <nav class="adm-nav"><a href="#" data-t="orders" class="${tab === 'orders' ? 'on' : ''}">Orders${todo ? ` <i class="hot" data-tip="${todo} to make">${todo}</i>` : ''}</a>
        <a href="#reviews" class="${tab === 'reviews' ? 'on' : ''}">Reviews${st.pendingReviews ? ` <i class="hot">${st.pendingReviews}</i>` : ''}</a>
        <a href="#activity" class="${tab === 'activity' ? 'on' : ''}">Activity</a></nav>
      <div class="adm-who"><span class="xmas">🎄 ${toChristmas()} days to Christmas</span><span><i class="dot"></i>${esc(S.me.email)}</span><button class="link-btn" id="out">Sign out</button></div></header>
      <main class="adm-main" id="main">${inner}</main>`;
    app.querySelector('#out').onclick = async () => { await fetch('/api/auth/logout', { method: 'POST' }); S.me = null; login('Signed out.'); };
  }
  const loading = (tab) => shell(tab, '<div class="adm-center"><span class="spinner"></span></div>');

  // ---------- charts (single series, monochrome; hover any bar for details) ----------
  function revenueChart(days) {
    const max = Math.max(1, ...days.map((d) => d.revenue));
    const total = days.reduce((s, d) => s + d.revenue, 0), orders = days.reduce((s, d) => s + d.orders, 0);
    const best = days.reduce((a, b) => (b.revenue > a.revenue ? b : a), days[0]);
    return `<section class="card chart"><div class="ch-h"><h2>Revenue · last 14 days</h2><div class="ch-big">${money(total)}<small>${orders} order${orders === 1 ? '' : 's'}</small></div></div>
      <div class="bars">${days.map((d, i) => {
        const h = d.revenue ? Math.max(4, (d.revenue / max) * 84) : 0;   // headroom for the label
        const lbl = new Date(d.t).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
        return `<div class="bar ${i === days.length - 1 ? 'today' : ''}" data-tip="<b>${esc(lbl)}</b><br>${money(d.revenue)} · ${d.orders} order${d.orders === 1 ? '' : 's'}">
          <div class="col"><i style="height:${h}%"></i>${d === best && d.revenue ? `<em style="bottom:calc(${h}% + 6px)">${money(d.revenue)}</em>` : ''}</div>
          <small>${i % 2 === 1 || i === days.length - 1 ? (i === days.length - 1 ? 'Today' : new Date(d.t).getDate()) : ''}</small></div>`;
      }).join('')}</div></section>`;
  }
  // All-time revenue: running total since the first order (line + soft area), hover for any day.
  function allTimeChart(ins, totalAll) {
    let pts = ins.allTime.slice();
    let unit = 'day';
    const group = (keyFn) => {   // long histories: weekly / monthly points keep the line readable
      const m = new Map();
      pts.forEach((p) => { const k = keyFn(new Date(p.t)); const g = m.get(k) || { t: p.t, orders: 0, revenue: 0 }; g.orders += p.orders; g.revenue += p.revenue; m.set(k, g); });
      return [...m.values()];
    };
    if (pts.length > 730) { pts = group((d) => d.getFullYear() * 12 + d.getMonth()); unit = 'month'; }
    else if (pts.length > 120) { pts = group((d) => Math.floor((d - new Date(2020, 0, 6)) / (7 * DAY))); unit = 'week'; }
    let run = ins.undated[1];
    pts.forEach((p) => { run += p.revenue; p.total = run; });
    const max = Math.max(1, run), n = pts.length;
    const X = (i) => (n === 1 ? 50 : (i / (n - 1)) * 100), Y = (v) => 100 - (v / max) * 92;
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(2)},${Y(p.total).toFixed(2)}`).join(' ');
    const fmt = (t) => new Date(t).toLocaleDateString([], unit === 'month' ? { month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' });
    const ticks = [0, 0.5, 1].map((f) => max * f);
    const xl = [0, Math.floor((n - 1) / 2), n - 1].filter((v, i, a) => a.indexOf(v) === i);
    const best = pts.reduce((a, b) => (b.revenue > a.revenue ? b : a), pts[0]);
    return `<section class="card chart all-time"><div class="ch-h"><div><h2>Revenue · all time</h2>
        <p class="mut ch-sub">Running total since ${fmt(pts[0].t)}${best.revenue ? ` · best ${unit} ${fmt(best.t)}: ${money(best.revenue)}` : ''}</p></div>
        <div class="ch-big">${money(totalAll)}<small>${ins.paidCount} paid order${ins.paidCount === 1 ? '' : 's'}</small></div></div>
      <div class="at-plot" data-pts='${esc(JSON.stringify(pts.map((p) => [p.t, p.revenue, p.total, p.orders])))}' data-unit="${unit}">
        <div class="at-y">${ticks.map((v) => `<span style="bottom:${100 - Y(v)}%">${money(Math.round(v / 100) * 100).replace('.00', '')}</span>`).join('')}</div>
        <div class="at-area">
          ${ticks.map((v) => `<i class="grid" style="bottom:${100 - Y(v)}%"></i>`).join('')}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="atg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
            <path d="${line} L100,100 L${X(0).toFixed(2)},100 Z" fill="url(#atg)"/><path d="${line}" fill="none" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>
          <i class="at-cross"></i><i class="at-dot" style="left:${X(n - 1)}%;bottom:${100 - Y(run)}%"></i>
        </div>
        <div class="at-x">${xl.map((i) => `<span style="left:${X(i)}%">${i === n - 1 ? 'Today' : fmt(pts[i].t)}</span>`).join('')}</div>
      </div>
      ${ins.undated[0] ? `<p class="adm-fine">Includes ${money(ins.undated[1])} from ${ins.undated[0]} early test order${ins.undated[0] > 1 ? 's' : ''} saved without a payment date (counted at the start).</p>` : ''}
    </section>`;
  }
  function wireAllTime() {
    const plot = app.querySelector('.at-plot');
    if (!plot) return;
    const pts = JSON.parse(plot.dataset.pts), unit = plot.dataset.unit, area = plot.querySelector('.at-area');
    const cross = plot.querySelector('.at-cross'), dot = plot.querySelector('.at-dot');
    const max = Math.max(1, pts[pts.length - 1][2]), n = pts.length;
    const lbl = (t) => new Date(t).toLocaleDateString([], unit === 'month' ? { month: 'long', year: 'numeric' } : { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    const show = (i) => {
      const p = pts[i], x = n === 1 ? 50 : (i / (n - 1)) * 100, y = (p[2] / max) * 92;
      cross.style.left = x + '%'; cross.classList.add('on'); dot.style.left = x + '%'; dot.style.bottom = y + '%';
      tip.innerHTML = `<b>${unit === 'week' ? 'Week of ' : ''}${esc(lbl(p[0]))}</b><br>${money(p[1])} · ${p[3]} order${p[3] === 1 ? '' : 's'}<br>Running total ${money(p[2])}`;
      tip.classList.add('on');
    };
    area.onmousemove = (e) => {
      const r = area.getBoundingClientRect();
      show(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width) * (n - 1)))));
      tip.style.left = Math.min(innerWidth - tip.offsetWidth - 12, e.clientX + 14) + 'px'; tip.style.top = e.clientY - tip.offsetHeight - 12 + 'px';
    };
    area.onmouseleave = () => { cross.classList.remove('on'); tip.classList.remove('on'); const last = n - 1; dot.style.left = (n === 1 ? 50 : 100) + '%'; dot.style.bottom = (pts[last][2] / max) * 92 + '%'; };
  }

  function funnelChart(f) {
    const top = f[0][1] || 1;
    return `<section class="card chart"><div class="ch-h"><h2>Conversion · last 30 days</h2><div class="ch-big">${pct(f[3][1], f[0][1])}%<small>of visitors who start, pay</small></div></div>
      <div class="hbars">${f.map(([name, n], i) => `<div class="hb" data-tip="<b>${esc(name)}</b><br>${n} visitor${n === 1 ? '' : 's'} · ${pct(n, top)}% of starts${i ? ` · ${pct(n, f[i - 1][1])}% of previous step` : ''}">
        <div class="hb-l"><span>${esc(name)}</span><b>${n}</b></div><div class="hb-t"><i style="width:${Math.max(n ? 2 : 0, (n / top) * 100)}%"></i></div>
        ${i ? `<small class="kept">${pct(n, f[i - 1][1])}% kept</small>` : ''}</div>`).join('')}</div></section>`;
  }
  function mixChart(ins) {
    const n = ins.paidCount || 1;
    const row = (name, c) => `<div class="hb" data-tip="<b>${esc(name)}</b><br>${c} of ${ins.paidCount} orders">
      <div class="hb-l"><span>${esc(name)}</span><b>${pct(c, n)}%</b></div><div class="hb-t"><i style="width:${Math.max(c ? 2 : 0, (c / n) * 100)}%"></i></div></div>`;
    return `<section class="card chart"><div class="ch-h"><h2>What people buy</h2><div class="ch-big">${money(ins.aov)}<small>average order</small></div></div>
      <div class="hbars tight"><h3>Movie length</h3>${['90', '120', '180'].map((t) => row(TIER[t], (ins.tiers.find((x) => x[0] === t) || [0, 0])[1])).join('')}
      <h3>Extras chosen</h3>${ins.extras.map(([nm, c]) => row(nm, c)).join('')}</div></section>`;
  }

  // ---------- orders overview ----------
  async function orders(silent) {
    if (!silent) loading('orders');
    S.data = await call('GET', '/api/admin/orders');
    if (location.hash && location.hash !== '#') return;   // user opened something else meanwhile
    const { stats: st, orders: rows, now, insights: ins } = S.data;
    const active = (r) => r.stage === 'new' || r.stage === 'production';
    const late = rows.filter((r) => active(r) && r.due && r.due < now);
    const soon = rows.filter((r) => active(r) && r.due && r.due >= now && r.due - now < 6 * H);
    const stuck = rows.filter((r) => r.stage === 'script' && now - (r.order.paidAt || now) > DAY);
    const counts = {
      all: rows.length, new: st.new, script: st.script, production: st.production,
      soon: rows.filter((r) => active(r) && r.due && r.due - now < DAY).length,
      delivered: rows.filter((r) => r.stage === 'delivered').length, express: rows.filter((r) => r.express && r.stage !== 'delivered').length,
    };
    const FILTERS = [['all', 'All'], ['new', 'Ready to make'], ['production', 'In production'], ['soon', 'Due in 24h'], ['express', 'Express'], ['script', 'Waiting on script'], ['delivered', 'Delivered']];
    const q = S.q.trim().toLowerCase();
    const shown = rows.filter((r) => {
      const f = S.filter;
      if (f === 'soon' ? !(active(r) && r.due && r.due - now < DAY) : f === 'express' ? !(r.express && r.stage !== 'delivered') : f !== 'all' && r.stage !== f) return false;
      if (!q) return true;
      return [r.order.id, r.customerEmail, buyer(r), title(r), (r.answers || {}).recipientName].join(' ').toLowerCase().includes(q);
    }).sort((a, b) => {   // most urgent first: late/soonest due, then newest
      const pri = (r) => (active(r) ? 0 : r.stage === 'script' ? 1 : 2);
      return pri(a) - pri(b) || (pri(a) === 0 ? (a.due || 9e15) - (b.due || 9e15) : (b.order.paidAt || 0) - (a.order.paidAt || 0));
    });
    const alerts = [
      late.length && ['crit', '⛔', `${late.length} order${late.length > 1 ? 's' : ''} late`, `${late.map((r) => r.order.id).slice(0, 3).join(', ')}: deliver or email the customer`, 'soon'],
      soon.length && ['warn', '⏱', `${soon.length} due within 6 hours`, soon.map((r) => `${r.order.id} ${rel(r.due - now)}`).slice(0, 3).join(' · '), 'soon'],
      st.new && ['info', '🎬', `${st.new} ready to start`, 'Script approved, nobody has started yet', 'new'],
      stuck.length && ['warn', '✍️', `${stuck.length} script${stuck.length > 1 ? 's' : ''} waiting over 24h`, 'Paid but not approved: a friendly reminder email helps', 'script'],
      st.pendingReviews && ['info', '★', `${st.pendingReviews} review${st.pendingReviews > 1 ? 's' : ''} to check`, 'Publish genuine reviews whatever the stars', '#reviews'],
    ].filter(Boolean);
    const ot = ins.onTime;
    shell('orders', `
      <div class="ov-head"><div><p class="mut">${greet()}, ${esc(S.me.email.split('@')[0])}</p><h1 class="adm-h1">Orders</h1></div>
        <p class="mut ov-date">${new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })} · auto-refreshes every 30s</p></div>
      <div class="alerts">${alerts.length ? alerts.map(([c, ic, t, sub, go]) => `<button class="al al-${c}" data-go="${go}"><span class="al-i">${ic}</span><span><b>${t}</b><small>${esc(sub)}</small></span><span class="al-go">→</span></button>`).join('')
        : '<div class="al al-ok"><span class="al-i">✓</span><span><b>All caught up</b><small>Nothing late, due soon or waiting to start.</small></span></div>'}</div>
      <div class="adm-stats">
        <div class="tile"><small>Orders today</small><b>${st.newToday}</b><em>${ins.yesterday} yesterday</em></div>
        <div class="tile"><small>Revenue today</small><b>${money(st.revenueToday)}</b><em>${money((ins.days[ins.days.length - 2] || {}).revenue || 0)} yesterday</em></div>
        <div class="tile total"><small>Total revenue</small><b>${money(st.revenueAll)}</b><em>${st.orders} paid order${st.orders === 1 ? '' : 's'} · avg ${money(ins.aov)}</em></div>
        <div class="tile"><small>To make now</small><b>${st.new + st.production}</b><em>${st.new} not started · ${st.production} in production</em></div>
        <div class="tile"><small>Waiting on script</small><b>${st.script}</b><em>customer must approve first</em></div>
        <div class="tile ${late.length ? 'crit' : ''}"><small>Due in 24h</small><b>${st.dueSoon}</b><em>${late.length ? `<span class="late">${late.length} late</span>` : 'none late'}</em></div>
        <div class="tile"><small>On-time delivery</small><b>${ot[1] ? pct(ot[0], ot[1]) + '%' : '—'}</b><em>${ins.medianMakeMs != null ? `typical make time ${span(ins.medianMakeMs)}` : 'no deliveries yet'}</em></div>
      </div>
      ${allTimeChart(ins, st.revenueAll)}
      <div class="charts">${revenueChart(ins.days)}${funnelChart(ins.funnel)}${mixChart(ins)}</div>
      <div class="adm-bar"><div class="adm-chips">${FILTERS.map(([k, l]) => `<button data-f="${k}" class="${S.filter === k ? 'on' : ''}">${l} <i>${counts[k]}</i></button>`).join('')}</div>
        <input class="text-input adm-search" id="q" placeholder="Search name, email, order or title" value="${esc(S.q)}"></div>
      <div class="adm-table">
        <div class="tr th"><span>Movie</span><span>Customer</span><span>Order</span><span>Paid</span><span>Status</span><span>Due</span></div>
        ${shown.map((r) => `<a class="tr" href="#order/${r.id}">
          <span class="mv"><img src="${esc(cover(r))}" alt="" loading="lazy"><span><b>${esc(title(r))}</b><small>${esc(meta(r))}</small></span></span>
          <span><b>${esc(buyer(r))}</b><small>${esc(r.customerEmail || 'no email')}</small></span>
          <span><b class="mono">${esc(r.order.id)}</b><small>${when(r.order.paidAt)}</small></span>
          <span><b>${money(r.amount)}</b>${r.order.testMode ? '<small>test order</small>' : ''}</span>
          <span class="st">${badge(r.stage)}${r.express && r.stage !== 'delivered' ? '<span class="bd b-exp">Express</span>' : ''}</span>
          <span class="due">${dueCell(r, now)}</span></a>`).join('') || `<div class="adm-empty">${rows.length ? 'No orders match this filter.' : 'No paid orders yet. They appear here the moment a customer pays.'}</div>`}
      </div>`);
    wireAllTime();
    app.querySelectorAll('.adm-chips button').forEach((b) => (b.onclick = () => { S.filter = b.dataset.f; orders(true); }));
    app.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => {
      if (b.dataset.go[0] === '#') { location.hash = b.dataset.go; return; }
      S.filter = b.dataset.go; orders(true).then(() => app.querySelector('.adm-bar').scrollIntoView({ behavior: 'smooth' }));
    }));
    const qi = app.querySelector('#q');
    qi.oninput = () => { S.q = qi.value; clearTimeout(qi._t); qi._t = setTimeout(() => { orders(true).then(() => { const n = app.querySelector('#q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }); }, 250); };
    clearInterval(S.timer);
    S.timer = setInterval(() => { if ((!location.hash || location.hash === '#') && !document.activeElement.matches('#q')) orders(true).catch(() => {}); }, 30000);
  }

  // ---------- one order ----------
  async function imgURL(c) {
    try { const im = await art.characterImage(c); return im instanceof HTMLCanvasElement ? im.toDataURL('image/jpeg', 0.85) : im.src; } catch (e) { return ''; }
  }
  function briefText(d, story, scenes, cast) {
    const o = d.order || {}, a = d.answers || {}, x = addons(d);
    const L = [`MOVIE OF US · PRODUCTION BRIEF · ${o.id}`, `"${story.title}"${story.tagline ? ' · ' + story.tagline : ''}`, '',
      `Length: ${TIER[o.tier] || o.tier} · ${(MR.PRICES.chapters || {})[o.tier] || scenes.length} chapters paid · script has ${scenes.length} scenes`, `World: ${WORLD[a.world] || a.world || '-'} · cover ${flow.coverIndex(d)}`,
      `Feel: ${FEEL[a.feel] || a.feel || '-'}`, `Due: ${d.due ? when(d.due) : 'after script approval'}${x.express ? ' (EXPRESS)' : ''}`,
      `Cast: ${cast.map((c) => `${c.name} (${ROLE[c.key] || (c.kind === 'dog' || c.kind === 'cat' ? c.kind + (c.breed ? ', ' + c.breed : '') : 'co-star')})`).join(', ')}`,
      `Extras: ${['letter', 'song', 'book'].filter((k) => x[k]).map((k) => ({ letter: 'letter read aloud', song: 'original song', book: 'picture book' }[k])).join(', ') || 'none'}`];
    if (a.mustHave) L.push(`Must have: ${a.mustHave}`);
    if (d.scriptEdits) L.push('', 'CUSTOMER NOTES:', d.scriptEdits);
    if (o.letter) L.push('', 'LETTER (read aloud at the end):', o.letter);
    L.push('', 'SCRIPT:');
    scenes.forEach((s) => L.push('', s.heading, s.shot || '', s.action || '', s.narration ? `VO: "${s.narration}"` : ''));
    return L.join('\n');
  }

  async function order(id) {
    clearInterval(S.timer);
    loading('orders');
    const { order: d, log, now } = await call('GET', '/api/admin/orders/' + id);
    if (!S.data) S.data = await call('GET', '/api/admin/orders').catch(() => null);
    const o = d.order || {}, a = d.answers || {}, mv = d.movie || {}, ex = d.extras || {}, x = addons(d), cl = d.checklist || {};
    let cast = [];
    try { cast = flow.cast(d); } catch (e) {}
    let story = { title: title(d), tagline: '' }, scenes = [];
    try { story = flow.story(d); story.title = title(d); scenes = flow.script(d); } catch (e) {}
    const aiPoster = flow.aiPoster(d, flow.coverIndex(d));
    const posters = Object.entries((d.ai || {}).posters || {}).filter(([, v]) => v.status === 'done');
    const photos = Object.entries(d.photos || {}).filter(([, v]) => v);
    const kids = kidsOf(d);
    const u = urgency(d, now);
    const others = ((S.data || {}).orders || []).filter((r) => r.customerEmail && r.customerEmail === d.customerEmail && r.id !== d.id);
    const custLink = location.origin + '/movie/' + d.id;
    const preset = flow.preset(a.preset);
    const storyRows = Object.keys(STORY).filter((k) => a[k] != null && a[k] !== '' && !(Array.isArray(a[k]) && !a[k].length))
      .map((k) => [STORY[k], k === 'feel' ? FEEL[a[k]] || a[k] : Array.isArray(a[k]) ? a[k].join(', ') : typeof a[k] === 'object' ? Object.values(a[k]).join(', ') : String(a[k])]);
    const STEPS = [['Paid', o.paidAt], ['Script approved', d.scriptApprovedAt], ['In production', d.productionAt], ['Delivered', d.deliveredAt]];
    const stepOn = { script: 1, new: 2, production: 3, delivered: 4 }[d.stage];
    const gap = (i) => (i && STEPS[i][1] && STEPS[i - 1][1] ? `+${span(STEPS[i][1] - STEPS[i - 1][1])}` : '');

    const paidCh = (MR.PRICES.chapters || {})[o.tier] || scenes.length;
    const shortScript = scenes.length && scenes.length < paidCh;
    // deliverables: movie files are ticked automatically; paid extras are ticked by the team
    const items = [
      { k: 'movie', icon: '🎬', name: `The movie · ${TIER[o.tier] || o.tier}`, sub: `${paidCh} chapters, TV 16:9 (1920×1080)`, auto: !!mv.wide },
      { k: 'vertical', icon: '📱', name: 'Phone version 9:16', sub: 'Optional · for Reels / Stories', auto: !!mv.vertical, optional: true },
      x.letter && { k: 'letter', icon: '✉️', name: 'Letter read aloud', sub: 'At the end of the movie, text below' },
      x.song && { k: 'song', icon: '🎵', name: 'Original song', sub: 'Personal Christmas song with their names · MP3', auto: !!ex.song },
      x.book && { k: 'book', icon: '📖', name: 'Picture book', sub: 'Printable storybook of their movie · PDF', auto: !!ex.book },
      kids.length && { k: 'kids', icon: '🧒', name: `${kids.length} child co-star${kids.length > 1 ? 's' : ''}`, sub: kids.map((k) => `${k.name || 'Child'} (${k.gender || '?'})`).join(', ') },
    ].filter(Boolean);
    const isDone = (it) => (it.auto !== undefined ? it.auto : !!cl[it.k]);
    const required = items.filter((it) => !it.optional);
    const doneN = required.filter(isDone).length;
    const upBox = (fmt, label, hint) => {
      const k = UP[fmt], m = (k.group === 'movie' ? mv : ex)[fmt];
      const preview = !m ? '' : fmt === 'song' ? `<div class="up-file"><span>🎵</span><audio src="${esc(m.url)}" controls preload="metadata"></audio></div>`
        : fmt === 'book' ? `<a class="up-file pdf" href="${esc(m.url)}" target="_blank" rel="noopener"><span>📖</span><b>Open picture book (PDF)</b></a>`
        : `<video src="${esc(m.url)}" controls preload="metadata" class="${fmt}"></video>`;
      return `<div class="up ${m ? 'has' : ''} up-${fmt}" data-fmt="${fmt}"><div class="up-h"><b>${label}</b><small>${hint}</small></div>
        ${m ? `${preview}
          <div class="up-meta">${esc(m.file || k.noun)} · ${mb(m.size)} · ${when(m.at)} by ${esc(m.by.split('@')[0])}</div>
          <div class="up-act"><label class="btn btn-ghost btn-sm">Replace<input type="file" accept="${k.accept}" hidden></label><button class="link-btn rm">Remove</button></div>`
        : `<label class="drop"><input type="file" accept="${k.accept}" hidden><span>⬆</span><b>Choose or drop the ${k.noun}</b><small>${k.types} · up to ${k.max >= 1024 ? k.max / 1024 + ' GB' : k.max + ' MB'}</small></label>`}
        <div class="prog hidden"><div></div><small></small></div></div>`;
    };

    shell('orders', `
      <a class="adm-back" href="#">← All orders</a>
      <div class="od-hero">
        <div class="od-poster" id="heroPoster"><img src="${esc(aiPoster || cover(d))}" alt=""></div>
        <div class="od-title">
          <p class="mono mut">${esc(o.id)} · paid ${when(o.paidAt)}</p>
          <h1>${esc(story.title)}</h1>
          <p class="od-tag">${esc(story.tagline || '')}</p>
          <div class="od-badges">${badge(d.stage)}${x.express ? '<span class="bd b-exp">Express</span>' : ''}${o.testMode ? '<span class="bd b-test">Test order</span>' : ''}</div>
          <div class="facts">
            <div><small>For</small><b>${esc(preset.label || '—')}</b></div>
            <div><small>Length</small><b>${esc(TIER[o.tier] || o.tier)}</b></div>
            <div><small>World</small><b>${esc(WORLD[a.world] || a.world || '—')} · cover ${flow.coverIndex(d)}</b></div>
            <div><small>Feel</small><b>${esc(FEEL[a.feel] || a.feel || '—')}</b></div>
            <div><small>Paid</small><b>${money(d.amount)}</b></div>
          </div>
        </div>
        <div class="od-cta">
          <button class="btn btn-primary btn-sm" id="brief">⧉ Copy production brief</button>
          <a class="btn btn-ghost btn-sm" href="/movie/${d.id}" target="_blank" rel="noopener">Customer's page ↗</a>
          ${d.customerEmail ? `<a class="btn btn-ghost btn-sm" href="mailto:${esc(d.customerEmail)}?subject=${encodeURIComponent('Your Movie Of Us order ' + o.id)}">✉ Email customer</a>` : ''}
        </div>
      </div>
      ${u ? `<div class="due-banner ${u.cls}"><div><b>${u.left < 0 ? `Late by ${span(u.left)}` : `Due ${rel(u.left)}`}</b><span>Deliver by ${new Date(d.due).toLocaleString([], { weekday: 'long', hour: 'numeric', minute: '2-digit' })}${x.express ? ' · Express (8h)' : ' · Standard (24h)'}</span></div><div class="due-bar big ${u.cls}"><i style="width:${(u.used * 100).toFixed(0)}%"></i></div></div>`
        : d.stage === 'script' ? `<div class="due-banner wait"><div><b>Waiting for the customer to approve the script</b><span>Paid ${span(now - (o.paidAt || now))} ago. The due time starts when they approve. You can prepare, but the story may still change.</span></div></div>`
        : `<div class="due-banner done"><div><b>✓ Delivered ${when(d.deliveredAt)}</b><span>${d.scriptApprovedAt ? `Made in ${span(d.deliveredAt - d.scriptApprovedAt)} after script approval` : ''}${d.due ? (d.deliveredAt <= d.due ? ' · on time' : ' · late') : ''}</span></div></div>`}
      ${o.amountMismatch ? '<div class="od-alert">⚠ Stripe charged a different amount than this order’s total. Check the payment in Stripe before making the movie.</div>' : ''}
      <div class="od-grid"><div class="od-main">
        <section class="card">
          <div class="card-h"><h2>Production brief</h2><span class="mut">${doneN} of ${required.length} done</span></div>
          <div class="prog-line"><i style="width:${pct(doneN, required.length)}%"></i></div>
          <div class="checks">${items.map((it) => `<label class="ck ${isDone(it) ? 'on' : ''} ${it.auto !== undefined ? 'auto' : ''}">
            ${it.auto !== undefined ? `<span class="box">${isDone(it) ? '✓' : ''}</span>` : `<input type="checkbox" data-ck="${it.k}" ${isDone(it) ? 'checked' : ''}><span class="box">✓</span>`}
            <span class="ck-i">${it.icon}</span><span class="ck-t"><b>${esc(it.name)}</b><small>${esc(it.sub)}${it.auto !== undefined ? (isDone(it) ? ' · uploaded' : ' · upload below') : cl[it.k] ? ` · done by ${esc(cl[it.k].by.split('@')[0])}, ${when(cl[it.k].at)}` : ''}</small></span></label>`).join('')}</div>
          ${shortScript ? `<div class="hl warn"><b>⚠ Script is shorter than what they paid for</b><p>They paid for ${paidCh} chapters, the script below has ${scenes.length}. Add ${paidCh - scenes.length} more scene${paidCh - scenes.length > 1 ? 's' : ''} in production so the movie runs the full ${TIER[o.tier] || ''}.</p></div>` : ''}
          ${a.mustHave ? `<div class="hl"><b>Must be in the movie</b><p>${esc(a.mustHave)}</p></div>` : ''}
          ${d.scriptEdits ? `<div class="hl"><b>Customer’s notes for the team</b><p>${esc(d.scriptEdits)}</p></div>` : ''}
          ${o.letter ? `<div class="hl gold"><b>Letter to read aloud at the end</b><p>${esc(o.letter)}</p></div>` : ''}
        </section>
        <section class="card prod">
          <div class="card-h"><h2>Production</h2></div>
          <div class="steps">${STEPS.map(([l, t], i) => `<div class="${i < stepOn ? 'done' : i === stepOn ? 'next' : ''}"><i>${i < stepOn ? '✓' : i + 1}</i><b>${l}</b><small>${i < stepOn ? `${when(t)} ${gap(i) ? `<em>${gap(i)}</em>` : ''}` : d.stage !== 'delivered' && i === 3 && d.due ? 'due ' + when(d.due) : ''}</small></div>`).join('')}</div>
          <div class="ups">${upBox('wide', 'TV version · 16:9', 'Required · 1920×1080 MP4')}${upBox('vertical', 'Phone version · 9:16', 'Optional · 1080×1920')}</div>
          ${x.song || x.book || ex.song || ex.book ? `<h3 class="up-sec">Paid extras</h3><div class="ups extras">${x.song || ex.song ? upBox('song', 'Original song', 'Paid extra · plays on their movie page') : ''}${x.book || ex.book ? upBox('book', 'Picture book', 'Paid extra · opens and downloads as PDF') : ''}</div>` : ''}
          <div class="prod-act">
            ${d.stage === 'new' ? '<button class="btn btn-ghost" data-st="production">▶ Start production</button>' : ''}
            ${d.stage === 'production' ? '<button class="link-btn" data-st="approved">Move back to queue</button>' : ''}
            ${d.stage === 'delivered'
              ? `<span class="ok">✓ Delivered ${when(d.deliveredAt)}</span><button class="link-btn" data-st="production">Re-open to fix</button>`
              : `<button class="btn btn-primary" id="deliver" ${mv.wide && d.stage !== 'script' ? '' : 'disabled'} ${!mv.wide ? 'data-tip="Upload the TV version first"' : d.stage === 'script' ? 'data-tip="The customer hasn’t approved the script yet"' : ''}>✉ Deliver &amp; email customer</button>`}
          </div>
          ${!S.me.email_on ? `<p class="adm-fine">Email isn't connected yet, so customers don't get an automatic email. After delivering, send them their link yourself: <button class="link-btn" id="copyLink">copy customer link</button></p>` : ''}
        </section>
        <section class="card"><div class="card-h"><h2>${d.scriptApprovedAt ? 'Approved script' : 'Script (not approved yet)'}</h2><button class="link-btn" id="copyScript">Copy script</button></div>
          <p class="mut">“${esc(story.title)}”${story.tagline ? ' · ' + esc(story.tagline) : ''} · ${scenes.length} scenes${story.ai ? ' · written by AI from their answers' : ''}</p>
          <div class="scenes">${scenes.map((s, i) => `<div class="sc"><span class="sc-n">${i + 1}</span><div><h4>${esc(s.heading.replace(/^Scene \d+ · /, ''))}</h4><small>${esc(s.shot || '')}</small><p>${esc(s.action || '')}</p>${s.narration ? `<p class="nar">“${esc(s.narration)}”</p>` : ''}</div></div>`).join('')}</div>
        </section>
        <section class="card"><div class="card-h"><h2>Their story</h2><span class="mut">what the customer told us</span></div>
          <dl class="ans">${storyRows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('') || '<dd class="mut">No story answers</dd>'}</dl></section>
      </div>
      <aside class="od-side">
        <section class="card"><h2>Customer</h2>
          <p class="big">${esc(buyer(d))}</p>
          <p>${d.customerEmail ? `<a href="mailto:${esc(d.customerEmail)}">${esc(d.customerEmail)}</a>` : '<span class="mut">No email</span>'}</p>
          <p class="mut">${others.length ? `${others.length + 1} orders with us: ${others.map((r) => `<a href="#order/${r.id}">${esc(r.order.id)}</a>`).join(', ')}` : 'First order'}</p>
          ${o.stripePaymentIntent ? `<p class="mut mono">Stripe ${esc(o.stripePaymentIntent)}</p>` : ''}
        </section>
        <section class="card"><h2>Order</h2>
          ${(o.lines || []).map((l) => `<div class="ln"><span>${esc(l.name)}${l.qty > 1 ? ' × ' + l.qty : ''}</span><b>${money(l.cents * (l.qty || 1))}</b></div>`).join('')}
          <div class="ln tot"><span>Total paid</span><b>${money(d.amount)}</b></div>
        </section>
        <section class="card"><h2>Cast · ${cast.length}</h2><div class="cast">${cast.map((c, i) => `<figure><a target="_blank" rel="noopener" data-ci="${i}"><img alt="" data-ci="${i}"></a><figcaption><b>${esc(c.name)}</b><small>${esc(ROLE[c.key] || (c.kind === 'dog' || c.kind === 'cat' ? (c.breed || c.kind) : 'Co-star'))}${c.ai ? ' · AI' : c.photo ? ' · photo' : ''}</small></figcaption></figure>`).join('')}</div></section>
        <section class="card"><h2>Poster</h2><a id="posterLink" target="_blank" rel="noopener" download="${esc(story.title.replace(/[^\w]+/g, '-'))}-poster"><img class="poster" id="posterImg" alt=""></a>
          <p class="mut">${aiPoster ? 'AI poster' : 'Drawn poster'} · cover ${flow.coverIndex(d)} · click to download</p>
          ${posters.length > 1 ? `<div class="thumbs">${posters.map(([k, v]) => `<a href="${esc(v.url)}" target="_blank" rel="noopener" data-tip="${esc(k)}"><img src="${esc(v.url)}" alt=""></a>`).join('')}</div>` : ''}</section>
        <section class="card"><h2>Customer photos · ${photos.length}</h2>${photos.length ? `<div class="thumbs">${photos.map(([k, url]) => `<a href="${esc(url)}" download target="_blank" rel="noopener"><img src="${esc(url)}" alt=""><small>${esc(k)}</small></a>`).join('')}</div><p class="adm-fine">Deleted automatically 30 days after upload.</p>` : (d.photosDeletedAt ? `<p class="mut">Deleted ${when(d.photosDeletedAt)} under the 30-day privacy rule</p>` : '<p class="mut">No photos uploaded: cast drawn from their description</p>')}</section>
        <section class="card"><h2>Team notes</h2><textarea class="text-input" id="tn" rows="4" placeholder="Private notes for the team (customers never see these)">${esc(d.teamNotes || '')}</textarea><button class="btn btn-ghost btn-sm" id="saveNote">Save notes</button></section>
        <section class="card"><h2>History</h2><ul class="hist">${log.map((l) => `<li><b>${esc(l.action)}</b><small>${when(l.t)} · ${esc(l.who.split('@')[0])}</small></li>`).join('') || '<li class="mut">No team actions yet</li>'}</ul></section>
      </aside></div>`);

    // pictures: the same cast drawings and poster the customer saw
    Promise.all(cast.map(imgURL)).then((urls) => {
      urls.forEach((u2, i) => app.querySelectorAll(`[data-ci="${i}"]`).forEach((el) => { if (el.tagName === 'IMG') el.src = u2; else el.href = u2; }));
      const pi = app.querySelector('#posterImg'), pl = app.querySelector('#posterLink');
      if (!pi) return;
      if (aiPoster) { pi.src = aiPoster; pl.href = aiPoster; return; }
      Promise.all(urls.map((u2) => (u2 ? art.loadImage(u2).catch(() => null) : null))).then((imgs) => {
        const c = document.createElement('canvas');
        art.drawPoster(c, { title: story.title, tagline: story.tagline, world: a.world, imgs: imgs.filter(Boolean) });
        const durl = c.toDataURL('image/jpeg', 0.9);
        pi.src = durl; pl.href = durl;
        const hp = app.querySelector('#heroPoster img'); if (hp) hp.src = durl;
      });
    });

    // actions
    app.querySelectorAll('[data-st]').forEach((b) => (b.onclick = async () => {
      try { await call('POST', `/api/admin/orders/${d.id}/status`, { status: b.dataset.st }); order(d.id); } catch (e) { toast(e.message); }
    }));
    app.querySelectorAll('[data-ck]').forEach((c) => (c.onchange = async () => {
      try { await call('POST', `/api/admin/orders/${d.id}/check`, { item: c.dataset.ck, done: c.checked }); order(d.id); } catch (e) { toast(e.message); c.checked = !c.checked; }
    }));
    const dv = app.querySelector('#deliver');
    if (dv) dv.onclick = async () => {
      const missing = required.filter((it) => !isDone(it)).map((it) => it.name);
      if (!confirm(`${missing.length ? `Not ticked yet: ${missing.join(', ')}.\n\n` : ''}Deliver "${story.title}" to ${d.customerEmail || 'the customer'}? Their page will switch to the movie${S.me.email_on ? ' and they get an email' : ''}.`)) return;
      dv.disabled = true;
      try { const r = await call('POST', `/api/admin/orders/${d.id}/deliver`); toast(r.emailed ? 'Delivered and emailed 🎬' : 'Delivered. Email not sent: send the link yourself.'); order(d.id); } catch (e) { toast(e.message); dv.disabled = false; }
    };
    const copy = async (text, msg) => { try { await navigator.clipboard.writeText(text); toast(msg); } catch (e) { prompt('Copy this', text); } };
    const cl2 = app.querySelector('#copyLink');
    if (cl2) cl2.onclick = () => copy(custLink, 'Customer link copied');
    app.querySelector('#brief').onclick = () => copy(briefText(d, story, scenes, cast), 'Production brief copied: paste it into your notes or tools');
    app.querySelector('#copyScript').onclick = () => copy(scenes.map((s) => `${s.heading}\n${s.shot || ''}\n${s.action || ''}${s.narration ? `\nVO: "${s.narration}"` : ''}`).join('\n\n'), 'Script copied');
    app.querySelector('#saveNote').onclick = async () => { try { await call('POST', `/api/admin/orders/${d.id}/note`, { text: app.querySelector('#tn').value }); toast('Notes saved'); } catch (e) { toast(e.message); } };
    app.querySelectorAll('.up').forEach((box) => {
      const fmt = box.dataset.fmt;
      const rm = box.querySelector('.rm');
      if (rm) rm.onclick = async () => { if (confirm(`Remove this ${UP[fmt].noun}?`)) { await call('POST', `/api/admin/orders/${d.id}/${UP[fmt].group}-remove`, { format: fmt }); order(d.id); } };
      const input = box.querySelector('input[type=file]');
      input.onchange = () => input.files[0] && upload(d.id, fmt, input.files[0], box);
      const drop = box.querySelector('.drop');
      if (drop) {
        drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
        drop.ondragleave = () => drop.classList.remove('over');
        drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) upload(d.id, fmt, f, box); };
      }
    });
  }

  function upload(id, fmt, file, box) {
    const k = UP[fmt];
    if (!k.ext.test(file.name)) return toast(`Choose a ${k.types} file`);
    if (file.size > k.max * 1048576) return toast(`That file is over ${k.max >= 1024 ? k.max / 1024 + ' GB' : k.max + ' MB'}`);
    const pg = box.querySelector('.prog'), bar = pg.firstElementChild, lab = pg.querySelector('small');
    pg.classList.remove('hidden');
    const xr = new XMLHttpRequest();
    xr.open('PUT', `/api/admin/orders/${id}/${k.group}?${k.group === 'movie' ? 'format' : 'kind'}=${fmt}`);
    xr.setRequestHeader('X-File-Name', file.name.replace(/[^\w .()-]/g, '').slice(0, 120));
    xr.upload.onprogress = (e) => { if (e.lengthComputable) { const p = e.loaded / e.total; bar.style.width = (p * 100).toFixed(1) + '%'; lab.textContent = `Uploading ${Math.round(p * 100)}% · ${mb(e.loaded)} of ${mb(e.total)}`; } };
    xr.onload = () => {
      if (xr.status === 200) { toast(`${k.noun[0].toUpperCase() + k.noun.slice(1)} uploaded`); order(id); }
      else { let m = 'Upload failed'; try { m = JSON.parse(xr.responseText).error || m; } catch (e) {} lab.textContent = m; bar.style.width = '0'; }
    };
    xr.onerror = () => { lab.textContent = 'Upload failed. Check the connection and try again.'; };
    xr.send(file);
  }

  // ---------- reviews ----------
  async function reviews() {
    clearInterval(S.timer);
    loading('reviews');
    const r = await call('GET', '/api/admin/reviews');
    const stars = (n) => `<span class="stars">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;
    const all = r.reviews, cnt = (s) => all.filter((x) => x.status === s).length;
    const avg = all.length ? all.reduce((s, x) => s + x.rating, 0) / all.length : 0;
    const dist = [5, 4, 3, 2, 1].map((n) => [n, all.filter((x) => x.rating === n).length]);
    shell('reviews', `<h1 class="adm-h1">Reviews</h1>
      <div class="rv-top">
        <section class="card rv-sumcard"><div class="rv-avg"><b>${all.length ? avg.toFixed(1) : '—'}</b>${stars(Math.round(avg))}<small>${all.length} review${all.length === 1 ? '' : 's'} received</small></div>
          <div class="hbars tight">${dist.map(([n, c]) => `<div class="hb row" data-tip="${c} review${c === 1 ? '' : 's'} with ${n}★"><span class="hb-n">${n}★</span><div class="hb-t"><i style="width:${all.length ? (c / all.length) * 100 : 0}%"></i></div><b>${c}</b></div>`).join('')}</div></section>
        <section class="card"><h2>On the website now</h2><p class="big">${r.public.count ? `${r.public.average.toFixed(1)} ★ from ${r.public.count}` : 'Hidden'}</p><p class="mut">${r.public.count ? 'Shown on the offer page before checkout.' : 'The reviews section stays hidden until the first review is published.'}</p>
          <p class="mut">${cnt('pending')} to check · ${cnt('published')} published · ${cnt('hidden')} hidden</p></section>
        <section class="card adm-rule"><h2>The rule</h2><p>Publish every genuine review, whatever its stars. Hide one only because of its words (rude, private details, spam, not about the movie), never because the rating is low. A hidden review’s stars still count in the average.</p></section>
      </div>
      <div class="rv-list">${all.map((x) => `<div class="card rv"><div class="rv-h">${stars(x.rating)} <span class="bd ${{ pending: 'b-wait', published: 'b-done', hidden: 'b-late' }[x.status]}">${x.status === 'pending' ? 'to check' : x.status}</span></div>
        <p>${x.text ? '“' + esc(x.text) + '”' : '<span class="mut">No words, stars only</span>'}</p>
        <small>${esc(x.name)} · ${esc(x.about || '')} · ${when(x.at)} · <a href="#order/${x.id}">${esc(x.orderId || 'order')}</a>${x.showText ? '' : ' · customer chose: don’t show text'}${x.checkedBy ? ` · checked by ${esc(x.checkedBy.split('@')[0])}` : ''}</small>
        <div class="rv-act">${x.status !== 'published' ? `<button class="btn btn-primary btn-sm" data-r="${x.id}" data-s="published">Publish</button>` : ''}${x.status !== 'hidden' ? `<button class="btn btn-ghost btn-sm" data-r="${x.id}" data-s="hidden">Hide words</button>` : ''}${x.status !== 'pending' ? `<button class="link-btn" data-r="${x.id}" data-s="pending">Back to “to check”</button>` : ''}</div></div>`).join('') || '<div class="card adm-empty">No reviews yet. Customers can rate their movie once it has been delivered.</div>'}</div>`);
    app.querySelectorAll('[data-r]').forEach((b) => (b.onclick = async () => { await call('POST', '/api/admin/reviews/' + b.dataset.r, { status: b.dataset.s }); reviews(); }));
  }

  // ---------- activity ----------
  const isSign = (a) => /sign/.test(a);
  async function activity() {
    clearInterval(S.timer);
    loading('activity');
    const r = await call('GET', '/api/admin/audit');
    const f = S.actFilter || 'all';
    const log = r.log.filter((l) => f === 'all' || (f === 'signin' ? isSign(l.action) : !isSign(l.action)));
    const signs = r.log.filter((l) => isSign(l.action)), blocked = signs.filter((l) => /blocked/.test(l.action));
    const blockedN = blocked.reduce((t, l) => t + (l.n || 1), 0);
    const groups = {};
    log.forEach((l) => { const k = new Date(l.t).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' }); (groups[k] = groups[k] || []).push(l); });
    const icon = (a) => (/blocked/.test(a) ? '🚫' : /signed in/.test(a) ? '🔑' : /signed out/.test(a) ? '👋' : /sign-in link/.test(a) ? '🔗'
      : /deliver/.test(a) ? '✉️' : /upload/.test(a) ? '⬆️' : /remov/.test(a) ? '🗑' : /production|ready/.test(a) ? '▶️' : /review/.test(a) ? '★' : /note/.test(a) ? '📝' : /tick/.test(a) ? '✓' : '•');
    const tabs = [['all', 'All', r.log.length], ['orders', 'Order work', r.log.length - signs.length], ['signin', 'Sign-ins', signs.length]];
    shell('activity', `<h1 class="adm-h1">Activity</h1>
      <p class="mut">Every team action and every team sign-in is recorded with who, when and from which IP address. Team access ends after ${S.me.sessionHours || 12} hours; then they sign in again.</p>
      ${blocked.length ? `<div class="al al-warn act-alert"><span class="al-i">🚫</span><span><b>${blockedN} blocked sign-in attempt${blockedN > 1 ? 's' : ''}</b><small>Someone not on the team list tried to sign in. Nothing was sent to them. If one is a teammate’s typo, nothing to do; if you see many, tell your CTO.</small></span></div>` : ''}
      <div class="adm-chips act-tabs">${tabs.map(([k, l, n]) => `<button data-af="${k}" class="${f === k ? 'on' : ''}">${l} <i>${n}</i></button>`).join('')}</div>
      ${Object.entries(groups).map(([g, ls]) => `<h3 class="act-day">${esc(g)}</h3><div class="card act-list">${ls.map((l) => `<div class="act ${/blocked/.test(l.action) ? 'bad' : ''}"><span class="act-i">${icon(l.action)}</span>
        <span class="act-t"><b>${esc(l.action)}${l.n > 1 ? ` × ${l.n}` : ''}</b><small>${esc(l.who || '')}${l.detail && isSign(l.action) ? ` · IP ${esc(l.detail)}` : ''}</small></span>
        ${l.did ? `<a href="#order/${l.did}" class="mono">${esc(l.orderId || 'open')}</a>` : '<span></span>'}<span class="mut">${new Date(l.t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span></div>`).join('')}</div>`).join('') || '<div class="card adm-empty">Nothing here yet.</div>'}`);
    app.querySelectorAll('[data-af]').forEach((b) => (b.onclick = () => { S.actFilter = b.dataset.af; activity(); }));
  }

  // ---------- router ----------
  async function route() {
    if (!S.me) return;
    tip.classList.remove('on');
    const h = location.hash.replace(/^#/, '');
    try {
      if (h.startsWith('order/')) await order(h.slice(6));
      else if (h === 'reviews') await reviews();
      else if (h === 'activity') await activity();
      else await orders();
      window.scrollTo(0, 0);
    } catch (e) { if (e.message !== 'signed out') shell('orders', `<div class="adm-empty">${esc(e.message)} · <a href="#">Back to orders</a></div>`); }
  }
  window.addEventListener('hashchange', route);
  document.addEventListener('click', (e) => { const a = e.target.closest('a[data-t="orders"]'); if (a) { e.preventDefault(); if (location.hash) location.hash = ''; else route(); } });

  (async function boot() {
    try { S.me = await call('GET', '/api/admin/me'); } catch (e) { return; }
    route();
  })();
})();
