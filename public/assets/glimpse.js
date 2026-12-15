/* Movie Of Us "glimpse": a short cinematic animation of the customer's own AI poster.
   Slow camera move down from the sky to the cast, falling snow, twinkling lights, their title in gold,
   a "Starring" card and a watermark. Runs in the browser: no extra AI cost, different for every customer. */
(function () {
  const MR = (window.MR = window.MR || {});
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fade = (t, a, b, c, d) => (t < a || t > d ? 0 : t < b ? (t - a) / (b - a) : t > c ? 1 - (t - c) / (d - c) : 1);

  MR.glimpse = function (canvas, o) {
    const DUR = o.duration || 14;
    const ctx = canvas.getContext('2d');
    const img = new Image();
    let ready = false, raf = 0, start = 0, playing = false, onEnd = null, lastT = 0;
    const rand = (s) => { const x = Math.sin(s * 9301 + 49297) * 233280; return x - Math.floor(x); };
    const flakes = Array.from({ length: 140 }, (_, i) => ({ x: rand(i), y: rand(i + 500), r: 0.6 + rand(i + 900) * 2.2, s: 0.025 + rand(i + 1300) * 0.05, w: rand(i + 1700) * 6.28 }));
    const glints = Array.from({ length: 26 }, (_, i) => ({ x: rand(i + 2100), y: 0.2 + rand(i + 2500) * 0.7, p: rand(i + 2900) * 6.28, r: 1.5 + rand(i + 3300) * 3 }));

    function size() {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, Math.round(r.width * dpr)), h = Math.round(w * 9 / 16);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      return { w, h, k: w / 1000 };
    }

    function draw(t) {
      lastT = t;
      const { w, h, k } = size();
      ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, w, h);
      if (!ready) return;
      const p = clamp(t / DUR, 0, 1);
      // camera: full-width crop of the portrait poster, gliding from the sky (top) down to the cast, slowly pushing in
      const zoom = 1 + 0.12 * ease(p);
      const sw = img.width / zoom, sh = sw * 9 / 16;
      const endY = img.height * 0.58 - sh / 2;            // centre on the cast band of the poster
      const sy = clamp(img.height * 0.02 + (endY - img.height * 0.02) * ease(clamp(p * 1.15, 0, 1)), 0, img.height - sh);
      const sx = (img.width - sw) / 2 + Math.sin(t * 0.25) * img.width * 0.006;
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);

      // warm twinkling lights
      ctx.globalCompositeOperation = 'lighter';
      glints.forEach((g) => {
        const a = 0.18 + 0.22 * Math.sin(t * 2.2 + g.p);
        const gr = ctx.createRadialGradient(g.x * w, g.y * h, 0, g.x * w, g.y * h, g.r * 6 * k);
        gr.addColorStop(0, `rgba(255,214,140,${a})`); gr.addColorStop(1, 'rgba(255,214,140,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(g.x * w, g.y * h, g.r * 6 * k, 0, 6.28); ctx.fill();
      });
      ctx.globalCompositeOperation = 'source-over';

      // vignette + cinematic bars
      const v = ctx.createRadialGradient(w / 2, h * 0.55, h * 0.3, w / 2, h * 0.55, w * 0.75);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
      const bar = h * 0.07;
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, bar); ctx.fillRect(0, h - bar, w, bar);

      // snow
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      flakes.forEach((f) => {
        const y = ((f.y + t * f.s) % 1) * h, x = (f.x + Math.sin(t * 0.6 + f.w) * 0.01) * w;
        ctx.globalAlpha = 0.35 + f.r / 4; ctx.beginPath(); ctx.arc(x, y, f.r * k * 1.3, 0, 6.28); ctx.fill();
      });
      ctx.globalAlpha = 1;

      // title in festive gold (0.8s - 6.4s)
      const ta = fade(t, 0.8, 2.2, 5.4, 6.6);
      if (ta > 0) {
        ctx.save(); ctx.globalAlpha = ta; ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 18 * k;
        ctx.fillStyle = '#f1d58a'; ctx.font = `600 ${15 * k}px Cinzel, Georgia, serif`;
        ctx.fillText('A  MOVIE OF US  ORIGINAL', w / 2, h * 0.2);
        let fs = 64 * k; ctx.font = `${fs}px 'Berkshire Swash', Georgia, serif`;
        while (ctx.measureText(o.title).width > w * 0.84 && fs > 24 * k) { fs -= 2 * k; ctx.font = `${fs}px 'Berkshire Swash', Georgia, serif`; }
        const g = ctx.createLinearGradient(0, h * 0.3 - fs, 0, h * 0.3);
        g.addColorStop(0, '#fff3c4'); g.addColorStop(0.55, '#f1c75b'); g.addColorStop(1, '#b8862b');
        ctx.fillStyle = g; ctx.fillText(o.title, w / 2, h * 0.2 + fs * 1.1);
        if (o.tag) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = `600 ${13 * k}px Cinzel, Georgia, serif`; ctx.fillText(o.tag.toUpperCase(), w / 2, h * 0.2 + fs * 1.1 + 30 * k); }
        ctx.restore();
      }
      // "Starring" card (8.6s - end)
      const sa = fade(t, 8.6, 9.8, DUR + 1, DUR + 2);
      if (sa > 0 && o.starring) {
        ctx.save(); ctx.globalAlpha = sa;
        const sg = ctx.createLinearGradient(0, h * 0.62, 0, h - bar);
        sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,.78)');
        ctx.fillStyle = sg; ctx.fillRect(0, h * 0.62, w, h * 0.38 - bar);
        ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = 14 * k;
        ctx.fillStyle = '#f1d58a'; ctx.font = `600 ${13 * k}px Cinzel, Georgia, serif`; ctx.fillText('STARRING', w / 2, h - bar - 44 * k);
        ctx.fillStyle = '#fff'; ctx.font = `500 ${24 * k}px 'Inter Tight', system-ui, sans-serif`; ctx.fillText(o.starring, w / 2, h - bar - 16 * k);
        ctx.restore();
      }
      // watermark
      ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = '#fff'; ctx.textAlign = 'right';
      ctx.font = `600 ${12 * k}px 'Inter Tight', system-ui, sans-serif`; ctx.fillText('PREVIEW · Movie Of Us', w - 16 * k, h - bar / 2 + 4 * k);
      ctx.restore();
      // gentle fade in / out
      const black = 1 - Math.min(fade(t, 0, 0.8, DUR - 0.9, DUR), 1);
      if (black > 0 && (t < 0.8 || t > DUR - 0.9)) { ctx.fillStyle = `rgba(0,0,0,${black})`; ctx.fillRect(0, 0, w, h); }
    }

    function frame(now) {
      const t = (now - start) / 1000;
      if (t >= DUR) { playing = false; draw(DUR - 0.95); if (onEnd) onEnd(); return; }
      draw(t); raf = requestAnimationFrame(frame);
    }

    const api = {
      renderAt(t) { lastT = t; if (ready) draw(t); },
      play(opts) { onEnd = (opts || {}).onEnd; cancelAnimationFrame(raf); playing = true; start = performance.now(); raf = requestAnimationFrame(frame); },
      stop() { cancelAnimationFrame(raf); playing = false; },
    };
    img.onload = () => {
      ready = true;
      const go = () => { if (!playing) draw(lastT); };
      (document.fonts && document.fonts.load ? Promise.all([document.fonts.load("40px 'Berkshire Swash'"), document.fonts.load('600 14px Cinzel')]).catch(() => {}) : Promise.resolve()).then(go);
      go();
    };
    img.src = o.image;
    window.addEventListener('resize', () => { if (!playing && ready) draw(lastT); });
    return api;
  };
})();
