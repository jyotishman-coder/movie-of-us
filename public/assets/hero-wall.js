/* Movie Of Us hero: an endless, colourful "floor" of photo cards in deep perspective.
   Cards are 4:3 Christmas images, photoreal and cartoon (generated on Keyframe, Nano Banana Pro) laid on a plane tilted ~57° and turned ~34°,
   drifting slowly and seamlessly away from the viewer (new cards keep arriving from the near corner).
   Seamless loop: photo is indexed by (col - 3*row), so moving the grid exactly 3 cards across and 1 card down
   lands on an identical layout — the CSS animation can just repeat, and twins sit ~3 cards apart, not side by side. */
(function () {
  const MR = (window.MR = window.MR || {});
  // 30 photoreal + 30 cartoon Christmas images, alternating so neighbours differ in style
  const PHOTOS = [];
  for (let i = 1; i <= 30; i++) {
    const n = String(i).padStart(2, '0');
    PHOTOS.push(`/assets/hero/xmas-${n}.jpg`, `/assets/hero/toon-${n}.jpg`);
  }
  const N = PHOTOS.length;

  MR.heroWall = function (hero, plane) {
    function build() {
      const w = hero.clientWidth, h = hero.clientHeight;
      const narrow = w < 920;
      const card = Math.round(narrow ? Math.max(120, Math.min(170, w / 2.8)) : Math.max(180, Math.min(300, Math.max(w, h * 1.4) / 6.2)));
      const cardH = Math.round(card * 3 / 4); // 4:3 photos
      const gap = Math.round(card * 0.11);
      const pitch = card + gap, pitchY = cardH + gap;
      const span = Math.max(w, h) * (narrow ? 1.9 : 2.7); // plane must overfill the hero after the tilt
      const cols = Math.ceil(span / pitch) + 6;          // +6 so the 3-card loop shift never exposes an edge
      const rows = Math.ceil(span / pitchY) + 4;
      plane.style.setProperty('--card', card + 'px');
      plane.style.setProperty('--card-h', cardH + 'px');
      plane.style.setProperty('--gap', gap + 'px');
      plane.style.setProperty('--pitch', pitch + 'px');
      plane.style.setProperty('--pitch-y', pitchY + 'px');
      plane.style.setProperty('--cols', cols);
      plane.style.setProperty('--rows', rows);
      plane.style.setProperty('--dur', (Math.hypot(pitch * 3, pitchY) / 24).toFixed(2) + 's'); // one (3,1) step at ~24px/s
      const grid = document.createElement('div');
      grid.className = 'floor-grid';
      const frag = document.createDocumentFragment();
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = (((c - 3 * r) % N) + N) % N; // repeats only every (3,1) cards
          const el = document.createElement('div');
          el.className = 'floor-card';
          const img = document.createElement('img');
          img.alt = ''; img.decoding = 'async'; img.loading = 'eager'; img.draggable = false;
          img.onload = () => img.classList.add('in');
          img.src = PHOTOS[i];
          el.appendChild(img);
          frag.appendChild(el);
        }
      }
      grid.appendChild(frag);
      plane.innerHTML = '';
      plane.appendChild(grid);
    }

    build();
    let lastW = hero.clientWidth, rt;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(() => { if (Math.abs(hero.clientWidth - lastW) > 40) { lastW = hero.clientWidth; build(); } }, 200);
    });
    // pause the drift when the hero is off screen or the tab is hidden
    const setRun = (on) => hero.classList.toggle('floor-paused', !on);
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => setRun(e.isIntersecting)).observe(hero);
    document.addEventListener('visibilitychange', () => setRun(!document.hidden));
    requestAnimationFrame(() => hero.classList.add('wall-ready'));
  };
})();
