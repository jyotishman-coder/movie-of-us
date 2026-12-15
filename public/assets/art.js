/* Movie Of Us art engine: characters, worlds, posters, reel renderer, music.
   Everything is drawn procedurally in the browser — no external images. */
(function () {
  const MR = (window.MR = window.MR || {});
  const A = (MR.art = {});
  /* the brand mark, ready to draw onto canvases (movie intro, gift card) */
  if (typeof Image !== 'undefined') { A.logo = new Image(); A.logo.src = '/assets/logo.svg'; }

  // ---------- utils ----------
  function rng(seed) {
    let s = typeof seed === 'string' ? [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) : seed >>> 0;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }
  A.rng = rng;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  A.SKIN = ['#f6d7c3', '#eac0a0', '#d49b76', '#a8714f', '#7a4b31', '#4f2f1f'];
  A.HAIR = { blonde: '#e7c46a', lightbrown: '#a8743f', darkbrown: '#5a3820', black: '#1f1a19', red: '#b4471f', grey: '#c9c6c2' };
  const COATS = ['#d9d4cc', '#1f4a3a', '#2b3e7a', '#5b5f66', '#c9a14a', '#3d6e8f', '#26272b', '#2f6b55'];
  const PET = {
    'Golden Retriever': '#d9a14e', 'Labrador Retriever': '#e8c98a', 'Flat-Coated Retriever': '#2a2422', Dachshund: '#8a4a25',
    'French Bulldog': '#d8c5ad', 'Cocker Spaniel': '#b8743a', 'Border Collie': '#26211f', 'Poodle / Doodle': '#d8b98c',
    'German Shepherd': '#9a6331', 'Husky / Elkhound': '#9aa0a6', Corgi: '#e09a4a', Beagle: '#c08848', 'Mixed / Other': '#a7794d',
    'Golden / Lab': '#d9a14e', 'Shepherd / Husky': '#9aa0a6', 'Corgi / Small': '#e09a4a',
    'Ginger tabby': '#e08a3c', 'Black & white': '#2a2624', 'Fluffy longhair': '#cbb8a0',
    Ginger: '#e08a3c', 'Black': '#26211f', 'Grey tabby': '#8d8a86', 'White': '#f1ede7', 'Calico': '#e0b07a', 'Tuxedo': '#2a2624',
  };

  // ---------- human avatar (SVG) ----------
  // p: { gender:'female'|'male', age:'kid'|'teen'|'adult'|'middle'|'senior', skin:0-5, hairLen, hairColor, glasses, facialHair, coat }
  A.avatarSVG = function (p) {
    p = Object.assign({ gender: 'female', age: 'adult', skin: 1, hairLen: 'medium', hairColor: 'darkbrown', glasses: false, facialHair: 'none', coat: '#d9d4cc' }, p || {});
    const kid = p.age === 'kid';
    const senior = p.age === 'senior';
    const skin = A.SKIN[clamp(+p.skin || 0, 0, 5)];
    const hair = A.HAIR[p.hairColor] || A.HAIR.darkbrown;
    const coat = p.coat;
    const coatDark = shade(coat, -0.25);
    const shadeSkin = shade(skin, -0.12);
    const S = kid ? 0.82 : 1;
    // body
    const bodyTop = kid ? 228 : 222;
    const legLen = kid ? 66 : 92;
    const hem = bodyTop + (kid ? 82 : 104);
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400">`;
    s += `<ellipse cx="150" cy="${hem + legLen + 10}" rx="${kid ? 58 : 70}" ry="10" fill="rgba(0,0,0,.16)"/>`;
    // legs + boots
    s += `<g transform="translate(150 0) scale(${S} 1) translate(-150 0)">`;
    s += `<rect x="118" y="${hem - 6}" width="26" height="${legLen}" rx="11" fill="#2d2a33"/><rect x="156" y="${hem - 6}" width="26" height="${legLen}" rx="11" fill="#2d2a33"/>`;
    s += `<path d="M112 ${hem + legLen - 12} h36 a8 8 0 0 1 8 8 v8 h-46 z" fill="#6b4024"/><path d="M152 ${hem + legLen - 12} h36 a8 8 0 0 1 8 8 v8 h-46 z" fill="#6b4024"/>`;
    // back hair (long)
    s += `</g>`;
    const hy = kid ? 132 : 122; // head center y
    const hr = kid ? 66 : 60;
    if (p.hairLen === 'long') s += `<path d="M${150 - hr - 6} ${hy} Q${150 - hr - 14} ${hy + 120} ${150 - hr + 6} ${hy + 132} L${150 + hr - 6} ${hy + 132} Q${150 + hr + 14} ${hy + 120} ${150 + hr + 6} ${hy} Z" fill="${hair}"/>`;
    if (p.hairLen === 'medium' && p.gender === 'female') s += `<path d="M${150 - hr - 4} ${hy} Q${150 - hr - 8} ${hy + 70} ${150 - hr + 10} ${hy + 80} L${150 + hr - 10} ${hy + 80} Q${150 + hr + 8} ${hy + 70} ${150 + hr + 4} ${hy} Z" fill="${hair}"/>`;
    // coat
    const cw = kid ? 62 : 70;
    s += `<path d="M${150 - cw + 12} ${bodyTop} Q150 ${bodyTop - 14} ${150 + cw - 12} ${bodyTop} L${150 + cw} ${hem} Q150 ${hem + 10} ${150 - cw} ${hem} Z" fill="${coat}"/>`;
    s += `<path d="M150 ${bodyTop - 4} L150 ${hem + 4}" stroke="${coatDark}" stroke-width="3"/>`;
    for (let i = 0; i < 3; i++) s += `<circle cx="160" cy="${bodyTop + 26 + i * 24}" r="4" fill="${coatDark}"/>`;
    // arms
    s += `<path d="M${150 - cw + 10} ${bodyTop + 8} Q${150 - cw - 14} ${bodyTop + 50} ${150 - cw - 4} ${bodyTop + 92}" stroke="${coat}" stroke-width="24" stroke-linecap="round" fill="none"/>`;
    s += `<path d="M${150 + cw - 10} ${bodyTop + 8} Q${150 + cw + 14} ${bodyTop + 50} ${150 + cw + 4} ${bodyTop + 92}" stroke="${coat}" stroke-width="24" stroke-linecap="round" fill="none"/>`;
    s += `<circle cx="${150 - cw - 4}" cy="${bodyTop + 98}" r="11" fill="${skin}"/><circle cx="${150 + cw + 4}" cy="${bodyTop + 98}" r="11" fill="${skin}"/>`;
    // scarf
    s += `<path d="M${150 - 40} ${bodyTop - 4} Q150 ${bodyTop + 16} ${150 + 40} ${bodyTop - 4} L${150 + 38} ${bodyTop + 12} Q150 ${bodyTop + 32} ${150 - 38} ${bodyTop + 12} Z" fill="#f2efe8"/>`;
    s += `<rect x="${150 + 12}" y="${bodyTop + 8}" width="16" height="44" rx="5" fill="#f2efe8" transform="rotate(8 ${150 + 20} ${bodyTop + 8})"/>`;
    s += `<path d="M${150 - 38} ${bodyTop + 4} Q150 ${bodyTop + 22} ${150 + 38} ${bodyTop + 4}" stroke="#8a8f98" stroke-width="3" fill="none"/>`;
    // neck + head
    s += `<rect x="138" y="${hy + hr - 14}" width="24" height="22" fill="${shadeSkin}"/>`;
    s += `<circle cx="${150 - hr + 2}" cy="${hy + 8}" r="11" fill="${shadeSkin}"/><circle cx="${150 + hr - 2}" cy="${hy + 8}" r="11" fill="${shadeSkin}"/>`;
    s += `<ellipse cx="150" cy="${hy}" rx="${hr - 4}" ry="${hr}" fill="${skin}"/>`;
    // facial hair
    if (p.facialHair === 'beard') s += `<path d="M${150 - hr + 8} ${hy + 4} Q${150 - hr + 10} ${hy + hr + 14} 150 ${hy + hr + 16} Q${150 + hr - 10} ${hy + hr + 14} ${150 + hr - 8} ${hy + 4} Q${150 + 30} ${hy + 30} 150 ${hy + 28} Q${150 - 30} ${hy + 30} ${150 - hr + 8} ${hy + 4} Z" fill="${hair}"/>`;
    if (p.facialHair === 'stubble') s += `<path d="M${150 - hr + 10} ${hy + 10} Q${150 - hr + 14} ${hy + hr - 2} 150 ${hy + hr} Q${150 + hr - 14} ${hy + hr - 2} ${150 + hr - 10} ${hy + 10} Q150 ${hy + 34} ${150 - hr + 10} ${hy + 10} Z" fill="${hair}" opacity=".28"/>`;
    // eyes
    const ey = hy + 6, ex = kid ? 23 : 21, er = kid ? 10 : 8.5;
    [-1, 1].forEach((d) => {
      s += `<ellipse cx="${150 + d * ex}" cy="${ey}" rx="${er}" ry="${er * 1.15}" fill="#fff"/>`;
      s += `<circle cx="${150 + d * ex}" cy="${ey + 1}" r="${er * 0.7}" fill="#3a2a22"/>`;
      s += `<circle cx="${150 + d * ex + 2.5}" cy="${ey - 2}" r="${er * 0.28}" fill="#fff"/>`;
      if (p.gender === 'female') s += `<path d="M${150 + d * ex - d * 10} ${ey - er} l${-d * 5} -4" stroke="#2a1d17" stroke-width="2" stroke-linecap="round"/>`;
      s += `<path d="M${150 + d * ex - 9} ${ey - er - 9} Q${150 + d * ex} ${ey - er - 14} ${150 + d * ex + 9} ${ey - er - 9}" stroke="${shade(hair, -0.2)}" stroke-width="${p.gender === 'male' ? 4 : 3}" fill="none" stroke-linecap="round"/>`;
    });
    // cheeks + nose + mouth
    s += `<ellipse cx="${150 - 34}" cy="${ey + 22}" rx="10" ry="6" fill="#d9a38a" opacity=".35"/><ellipse cx="${150 + 34}" cy="${ey + 22}" rx="10" ry="6" fill="#d9a38a" opacity=".35"/>`;
    s += `<path d="M147 ${ey + 14} Q150 ${ey + 20} 153 ${ey + 14}" stroke="${shade(skin, -0.25)}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
    s += `<path d="M136 ${ey + 28} Q150 ${ey + 42} 164 ${ey + 28}" stroke="#3a2a28" stroke-width="3.5" fill="${p.facialHair === 'beard' ? 'none' : '#fff'}" stroke-linecap="round"/>`;
    if (senior) s += `<path d="M${150 - 42} ${ey + 2} l-6 -3 M${150 + 42} ${ey + 2} l6 -3" stroke="${shade(skin, -0.22)}" stroke-width="2" stroke-linecap="round"/>`;
    // glasses
    if (p.glasses) {
      s += `<g fill="none" stroke="#2a2220" stroke-width="3"><circle cx="${150 - ex}" cy="${ey}" r="15"/><circle cx="${150 + ex}" cy="${ey}" r="15"/><path d="M${150 - ex + 15} ${ey} Q150 ${ey - 5} ${150 + ex - 15} ${ey}"/></g>`;
    }
    // front hair
    if (p.hairLen !== 'bald') {
      const top = hy - hr;
      if (p.hairLen === 'short' || p.gender === 'male' && p.hairLen !== 'long') {
        s += `<path d="M${150 - hr} ${hy - 4} Q${150 - hr - 2} ${top - 8} 150 ${top - 6} Q${150 + hr + 2} ${top - 8} ${150 + hr} ${hy - 4} Q${150 + hr - 8} ${top + 22} ${150 + 18} ${top + 20} Q150 ${top + 32} ${150 - 30} ${top + 22} Q${150 - hr + 6} ${top + 28} ${150 - hr} ${hy - 4} Z" fill="${hair}"/>`;
      } else {
        s += `<path d="M${150 - hr - 2} ${hy + 10} Q${150 - hr - 6} ${top - 10} 150 ${top - 8} Q${150 + hr + 6} ${top - 10} ${150 + hr + 2} ${hy + 10} Q${150 + hr - 6} ${top + 26} ${150 + 6} ${top + 18} Q${150 - 24} ${top + 44} ${150 - hr + 4} ${top + 40} Z" fill="${hair}"/>`;
      }
      s += `<path d="M${150 - 26} ${top + 4} Q150 ${top - 4} ${150 + 24} ${top + 6}" stroke="#fff" stroke-width="4" opacity=".18" fill="none" stroke-linecap="round"/>`;
    } else {
      s += `<path d="M${150 - hr + 6} ${hy - 4} Q${150 - hr + 2} ${hy + 22} ${150 - hr + 8} ${hy + 30}" stroke="${hair}" stroke-width="8" fill="none" opacity=".7"/><path d="M${150 + hr - 6} ${hy - 4} Q${150 + hr - 2} ${hy + 22} ${150 + hr - 8} ${hy + 30}" stroke="${hair}" stroke-width="8" fill="none" opacity=".7"/>`;
    }
    // little santa hat for kids
    if (kid) s += `<path d="M${150 - hr + 2} ${hy - hr + 16} Q150 ${hy - hr - 60} ${150 + hr + 20} ${hy - hr - 6} Q${150 + hr} ${hy - hr + 4} ${150 + hr - 4} ${hy - hr + 18} Z" fill="#d9d4cc"/><rect x="${150 - hr - 2}" y="${hy - hr + 8}" width="${hr * 2 + 4}" height="16" rx="8" fill="#fff"/><circle cx="${150 + hr + 20}" cy="${hy - hr - 6}" r="10" fill="#fff"/>`;
    s += `</svg>`;
    return s;
  };

  // ---------- pet avatar ----------
  // Breed looks: body colour, ear shape and markings. Placeholder art until the backend supplies real breed images.
  const DOG_LOOK = {
    'Golden / Lab': { c: '#d9a14e', ear: 'flop' }, 'Golden Retriever': { c: '#d9a14e', ear: 'flop' }, 'Labrador Retriever': { c: '#e8c98a', ear: 'flop' },
    'Black Lab': { c: '#26211f', ear: 'flop' }, 'Chocolate Lab': { c: '#6b3e22', ear: 'flop' }, 'Flat-Coated Retriever': { c: '#2a2422', ear: 'flop' },
    Dachshund: { c: '#8a4a25', ear: 'long' }, 'French Bulldog': { c: '#d8c5ad', ear: 'bat', muzzle: '#3a2a22' },
    Pug: { c: '#d8bf95', ear: 'tiny', muzzle: '#2a1d17' }, 'Poodle / Doodle': { c: '#d8b98c', ear: 'long', curly: true },
    'Border Collie': { c: '#26211f', ear: 'tiny', blaze: '#f4f1ec' }, 'Cocker Spaniel': { c: '#b8743a', ear: 'long', curly: true },
    'German Shepherd': { c: '#a8692f', ear: 'up', saddle: '#2a1d17', muzzle: '#2a1d17' }, Husky: { c: '#8f969e', ear: 'up', mask: '#f4f1ec', eye: '#4a90c8' },
    'Shepherd / Husky': { c: '#9aa0a6', ear: 'up', mask: '#f4f1ec' }, Corgi: { c: '#e09a4a', ear: 'up', blaze: '#f4f1ec' }, 'Corgi / Small': { c: '#e09a4a', ear: 'up', blaze: '#f4f1ec' },
    Beagle: { c: '#c08848', ear: 'long', saddle: '#2a2422', blaze: '#f4f1ec' }, 'Shih Tzu / Maltese': { c: '#f1ede7', ear: 'long', curly: true, patch: '#c99a6a' },
    Chihuahua: { c: '#e0b07a', ear: 'big' }, Pomeranian: { c: '#e8954a', ear: 'tiny', fluffy: true }, Boxer: { c: '#b86a35', ear: 'tiny', muzzle: '#2a1d17', blaze: '#f4f1ec' },
    Dalmatian: { c: '#f1ede7', ear: 'flop', spots: '#26211f' }, 'Bernese Mountain': { c: '#26211f', ear: 'flop', blaze: '#f4f1ec', cheeks: '#b5652e' },
    'Indie / Desi': { c: '#c89458', ear: 'up' }, 'Mixed / Other': { c: '#a7794d', ear: 'flop', patch: '#f1ede7' },
  };
  const CAT_LOOK = {
    'Ginger tabby': { c: '#e08a3c', tabby: true }, Ginger: { c: '#e08a3c', tabby: true }, 'Grey tabby': { c: '#8d8a86', tabby: true }, 'Brown tabby': { c: '#8a6a48', tabby: true },
    Black: { c: '#26211f', eye: '#d9a52a' }, White: { c: '#f1ede7', eye: '#4a90c8' }, 'Black & white': { c: '#2a2624', tux: true }, Tuxedo: { c: '#2a2624', tux: true },
    Calico: { c: '#f1ede7', patches: ['#e08a3c', '#2a2624'] }, Tortoiseshell: { c: '#3a2a22', patches: ['#c8702e', '#8a4a25'], eye: '#d9a52a' },
    Siamese: { c: '#efe3cf', points: '#4a3426', eye: '#4a90c8' }, Ragdoll: { c: '#f1ead9', points: '#8a7460', eye: '#4a90c8', fluffy: true },
    'Fluffy longhair': { c: '#cbb8a0', fluffy: true }, 'Persian / Fluffy': { c: '#e9dcc6', fluffy: true }, 'Russian Blue': { c: '#7d8590', eye: '#5fa86a' },
    Bengal: { c: '#d39a52', spots: '#5a3a1e' }, 'Maine Coon': { c: '#7a5a3a', tabby: true, fluffy: true }, Sphynx: { c: '#e8c3b0', bald: true, eye: '#5fa86a' },
  };
  A.DOG_BREEDS = Object.keys(DOG_LOOK);
  A.CAT_BREEDS = Object.keys(CAT_LOOK);

  A.petSVG = function (species, breedOrColor) {
    const cat = species === 'cat';
    const L = (cat ? CAT_LOOK : DOG_LOOK)[breedOrColor] || { c: PET[breedOrColor] || (cat ? '#e08a3c' : '#d9a14e'), ear: 'flop', tabby: breedOrColor === 'Grey tabby' };
    const c = L.c;
    const d = shade(c, -0.22);
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400">`;
    s += `<ellipse cx="150" cy="356" rx="80" ry="10" fill="rgba(0,0,0,.16)"/>`;
    if (cat) {
      const tail = L.points || c;
      s += `<path d="M215 300 Q270 260 250 200" stroke="${tail}" stroke-width="${L.fluffy ? 28 : 18}" fill="none" stroke-linecap="round"/>`;
      s += `<ellipse cx="150" cy="300" rx="72" ry="58" fill="${c}"/>`;
      s += `<rect x="104" y="320" width="22" height="36" rx="10" fill="${c}"/><rect x="174" y="320" width="22" height="36" rx="10" fill="${c}"/>`;
      if (L.patches) s += `<ellipse cx="118" cy="292" rx="28" ry="22" fill="${L.patches[0]}"/><ellipse cx="186" cy="308" rx="24" ry="20" fill="${L.patches[1]}"/>`;
      if (L.spots) [[120, 290], [172, 284], [150, 318], [196, 306], [108, 318]].forEach(([x, y]) => (s += `<ellipse cx="${x}" cy="${y}" rx="8" ry="6" fill="${L.spots}"/>`));
      if (L.fluffy) s += `<path d="M96 222 L84 250 L104 244 L100 268 L122 252 L150 270 L178 252 L200 268 L196 244 L216 250 L204 222 Z" fill="${shade(c, 0.12)}"/>`;
      const big = L.bald ? 14 : 0;
      const earC = L.points || c;
      s += `<path d="M${92 - big} 160 L${104 - big} ${96 - big} L140 140 Z M${208 + big} 160 L${196 + big} ${96 - big} L160 140 Z" fill="${earC}"/><path d="M${104 - big / 2} 150 L${108 - big / 2} ${112 - big / 2} L130 140 Z M${196 + big / 2} 150 L${192 + big / 2} ${112 - big / 2} L170 140 Z" fill="#f5b8b0"/>`;
      s += `<circle cx="150" cy="190" r="70" fill="${c}"/>`;
      if (L.points) s += `<ellipse cx="150" cy="206" rx="40" ry="34" fill="${L.points}" opacity=".85"/>`;
      if (L.patches) s += `<path d="M150 122 A70 70 0 0 0 86 168 Q118 168 150 140 Z" fill="${L.patches[0]}"/><path d="M150 122 A70 70 0 0 1 214 168 Q188 160 166 128 Z" fill="${L.patches[1]}"/>`;
      if (L.tux) s += `<path d="M120 210 Q150 270 180 210 Q150 230 120 210" fill="#fff"/><ellipse cx="150" cy="300" rx="30" ry="40" fill="#fff"/>`;
      if (L.tabby) s += `<path d="M130 126 l4 18 M150 122 v20 M170 126 l-4 18" stroke="${d}" stroke-width="5" stroke-linecap="round"/><path d="M84 190 h18 M86 204 h14 M198 190 h18 M200 204 h14" stroke="${d}" stroke-width="4" stroke-linecap="round"/>`;
      if (L.spots) s += `<circle cx="126" cy="146" r="5" fill="${L.spots}"/><circle cx="174" cy="146" r="5" fill="${L.spots}"/><circle cx="150" cy="134" r="4" fill="${L.spots}"/>`;
      if (L.bald) s += `<path d="M118 142 q32 -10 64 0 M124 152 q26 -6 52 0" stroke="${d}" stroke-width="2" fill="none" opacity=".5"/>`;
      const eye = L.eye || '#2f5a2a';
      [-1, 1].forEach((k) => { s += `<ellipse cx="${150 + k * 26}" cy="186" rx="12" ry="15" fill="#fff"/><ellipse cx="${150 + k * 26}" cy="188" rx="6" ry="11" fill="${eye}"/><ellipse cx="${150 + k * 26}" cy="189" rx="2.5" ry="7" fill="#15100c"/><circle cx="${150 + k * 26 + 3}" cy="182" r="3" fill="#fff"/>`; });
      s += `<path d="M144 210 h12 l-6 7 z" fill="#c9a08a"/><path d="M150 217 q-8 10 -16 4 M150 217 q8 10 16 4" stroke="#3a2a22" stroke-width="2.5" fill="none"/>`;
      if (!L.bald) s += `<path d="M110 212 h-34 M110 220 l-32 8 M190 212 h34 M190 220 l32 8" stroke="${c === '#f1ede7' || c === '#efe3cf' || c === '#f1ead9' ? '#9a948c' : '#fff'}" stroke-width="2" opacity=".8"/>`;
    } else {
      const ear = L.earC || d;
      s += `<path d="M216 280 Q258 240 246 210" stroke="${L.fluffy ? shade(c, 0.1) : c}" stroke-width="${L.fluffy ? 30 : 20}" fill="none" stroke-linecap="round"/>`;
      s += `<ellipse cx="150" cy="290" rx="80" ry="60" fill="${c}"/>`;
      if (L.saddle) s += `<path d="M86 278 Q150 222 214 278 Q150 262 86 278 Z" fill="${L.saddle}"/>`;
      if (L.spots) [[110, 290], [140, 316], [176, 286], [198, 312], [124, 268], [160, 262]].forEach(([x, y]) => (s += `<circle cx="${x}" cy="${y}" r="7" fill="${L.spots}"/>`));
      if (L.patch) s += `<ellipse cx="184" cy="292" rx="26" ry="22" fill="${L.patch}"/>`;
      s += `<rect x="96" y="300" width="26" height="56" rx="12" fill="${c}"/><rect x="178" y="300" width="26" height="56" rx="12" fill="${c}"/>`;
      if (L.blaze) s += `<rect x="96" y="336" width="26" height="20" rx="10" fill="${L.blaze}"/><rect x="178" y="336" width="26" height="20" rx="10" fill="${L.blaze}"/>`;
      if (L.fluffy) s += `<g fill="${shade(c, 0.12)}">${[96, 112, 128, 150, 172, 188, 204].map((x, i) => `<circle cx="${x}" cy="${238 + (i % 2) * 8}" r="20"/>`).join('')}</g>`;
      s += `<path d="M110 232 Q150 262 190 232 L186 250 Q150 276 114 250 Z" fill="#d9d4cc"/><circle cx="150" cy="262" r="8" fill="#e4e4e7"/>`;
      // ears behind the head
      if (L.ear === 'up') s += `<path d="M88 168 L98 92 L138 134 Z M212 168 L202 92 L162 134 Z" fill="${c}"/><path d="M100 150 L104 108 L128 136 Z M200 150 L196 108 L172 136 Z" fill="#e8b4a8"/>`;
      if (L.ear === 'big') s += `<path d="M90 172 L64 88 L136 134 Z M210 172 L236 88 L164 134 Z" fill="${c}"/><path d="M96 158 L78 104 L126 136 Z M204 158 L222 104 L174 136 Z" fill="#e8b4a8"/>`;
      if (L.ear === 'bat') s += `<ellipse cx="100" cy="118" rx="24" ry="36" fill="${c}" transform="rotate(-24 100 118)"/><ellipse cx="200" cy="118" rx="24" ry="36" fill="${c}" transform="rotate(24 200 118)"/><ellipse cx="102" cy="122" rx="12" ry="22" fill="#e8b4a8" transform="rotate(-24 102 122)"/><ellipse cx="198" cy="122" rx="12" ry="22" fill="#e8b4a8" transform="rotate(24 198 122)"/>`;
      if (L.curly) s += `<g fill="${shade(c, 0.08)}">${[[150, 116], [118, 124], [182, 124], [98, 146], [202, 146]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="22"/>`).join('')}</g>`;
      s += `<ellipse cx="150" cy="180" rx="68" ry="62" fill="${c}"/>`;
      if (L.saddle) s += `<path d="M90 160 Q150 96 210 160 Q180 132 150 134 Q120 132 90 160 Z" fill="${L.saddle}"/>`;
      if (L.cheeks) s += `<circle cx="118" cy="212" r="16" fill="${L.cheeks}"/><circle cx="182" cy="212" r="16" fill="${L.cheeks}"/><circle cx="126" cy="152" r="7" fill="${L.cheeks}"/><circle cx="174" cy="152" r="7" fill="${L.cheeks}"/>`;
      if (L.mask) s += `<path d="M150 150 Q112 150 104 200 Q110 238 150 240 Q190 238 196 200 Q188 150 150 150 Z" fill="${L.mask}"/><path d="M150 120 L140 154 L160 154 Z" fill="${L.mask}"/>`;
      if (L.blaze) s += `<path d="M150 124 Q140 150 136 196 L164 196 Q160 150 150 124 Z" fill="${L.blaze}"/>`;
      if (L.spots) s += `<circle cx="118" cy="152" r="6" fill="${L.spots}"/><circle cx="184" cy="160" r="7" fill="${L.spots}"/><circle cx="196" cy="196" r="5" fill="${L.spots}"/>`;
      if (L.patch) s += `<ellipse cx="122" cy="168" rx="24" ry="26" fill="${L.patch}"/>`;
      if (L.ear === 'flop' || !L.ear) s += `<ellipse cx="88" cy="186" rx="22" ry="44" fill="${ear}" transform="rotate(14 88 186)"/><ellipse cx="212" cy="186" rx="22" ry="44" fill="${ear}" transform="rotate(-14 212 186)"/>`;
      if (L.ear === 'long') s += `<ellipse cx="86" cy="200" rx="24" ry="58" fill="${L.curly ? shade(c, 0.08) : ear}" transform="rotate(10 86 200)"/><ellipse cx="214" cy="200" rx="24" ry="58" fill="${L.curly ? shade(c, 0.08) : ear}" transform="rotate(-10 214 200)"/>`;
      if (L.ear === 'tiny') s += `<path d="M98 136 L104 112 L132 128 Z M202 136 L196 112 L168 128 Z" fill="${ear}"/>`;
      s += `<ellipse cx="150" cy="212" rx="36" ry="26" fill="${L.muzzle || (L.blaze || L.mask ? L.blaze || L.mask : shade(c, 0.25))}"/>`;
      const eye = L.eye || '#2a1d17';
      [-1, 1].forEach((k) => { s += `<circle cx="${150 + k * 26}" cy="170" r="11" fill="${eye}"/>${L.eye ? `<circle cx="${150 + k * 26}" cy="170" r="5" fill="#15100c"/>` : ''}<circle cx="${150 + k * 26 + 3}" cy="166" r="3.5" fill="#fff"/>`; });
      s += `<ellipse cx="150" cy="200" rx="13" ry="9" fill="#2a1d17"/><path d="M150 209 v10 M150 219 q-12 10 -20 2 M150 219 q12 10 20 2" stroke="${L.muzzle ? '#0d0a08' : '#2a1d17'}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      s += `<path d="M140 226 q10 18 20 0 z" fill="#e58f8f"/>`;
    }
    s += `</svg>`;
    return s;
  };

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const f = (v) => clamp(Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt), 0, 255);
    return '#' + [f(r), f(g), f(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
  }
  A.shade = shade;

  A.svgToImage = function (svg) {
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = rej;
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  };
  A.loadImage = function (src) {
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = rej;
      img.src = src;
    });
  };

  // ---------- photo -> storybook portrait ----------
  A.photoCharacter = async function (src, opts) {
    opts = opts || {};
    const img = await A.loadImage(src);
    const W = 300, H = 400;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const x = c.getContext('2d');
    // painterly: draw small then upscale, posterize, warm
    const small = document.createElement('canvas');
    const sw = 120, sh = 150;
    small.width = sw; small.height = sh;
    const sx = small.getContext('2d');
    const r = Math.max(sw / img.width, sh / img.height);
    const dw = img.width * r, dh = img.height * r;
    sx.drawImage(img, (sw - dw) / 2, (sh - dh) / 2.6, dw, dh);
    const id = sx.getImageData(0, 0, sw, sh);
    const d = id.data, L = 7;
    for (let i = 0; i < d.length; i += 4) {
      for (let k = 0; k < 3; k++) {
        let v = d[i + k] / 255;
        v = Math.round(v * L) / L;
        d[i + k] = clamp(v * 255 * (k === 0 ? 1.06 : k === 2 ? 0.94 : 1.0) + 6, 0, 255);
      }
    }
    sx.putImageData(id, 0, 0);
    // frame: arch shape
    x.save();
    const pad = 20, ax = pad, ay = pad + 10, aw = W - pad * 2, ah = H - pad * 2 - 30;
    archPath(x, ax, ay, aw, ah);
    x.clip();
    x.imageSmoothingEnabled = true;
    x.filter = 'saturate(1.25) contrast(1.08)';
    x.drawImage(small, ax, ay, aw, ah);
    x.filter = 'none';
    const g = x.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 240);
    g.addColorStop(0, 'rgba(255,220,170,0)');
    g.addColorStop(1, 'rgba(120,40,20,.35)');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    x.restore();
    archPath(x, ax, ay, aw, ah);
    x.lineWidth = 8; x.strokeStyle = '#e4e4e7'; x.stroke();
    x.lineWidth = 2; x.strokeStyle = '#fff6d8'; x.stroke();
    // holly
    drawHolly(x, W - 52, ay + 40);
    return c;
  };
  function archPath(x, ax, ay, aw, ah) {
    x.beginPath();
    x.moveTo(ax, ay + ah);
    x.lineTo(ax, ay + aw / 2);
    x.arc(ax + aw / 2, ay + aw / 2, aw / 2, Math.PI, 0);
    x.lineTo(ax + aw, ay + ah);
    x.closePath();
  }
  function drawHolly(x, cx, cy) {
    x.fillStyle = '#2f6b3a';
    [[-14, 0, -0.5], [14, 0, 0.5]].forEach(([dx, dy, rot]) => {
      x.save(); x.translate(cx + dx, cy + dy); x.rotate(rot);
      x.beginPath(); x.ellipse(0, 0, 18, 8, 0, 0, Math.PI * 2); x.fill(); x.restore();
    });
    x.fillStyle = '#f2f2f2';
    [[-5, -4], [5, -4], [0, 4]].forEach(([dx, dy]) => { x.beginPath(); x.arc(cx + dx, cy + dy, 5.5, 0, Math.PI * 2); x.fill(); });
  }

  // Build drawable image for a character definition
  // ch: { key, name, kind:'human'|'dog'|'cat', look:{...}, photo }
  A.characterImage = async function (ch) {
    const pet = ch.kind === 'dog' || ch.kind === 'cat';
    let im = null;
    if (ch.ai) {  // drawn by our AI illustrator (server side)
      try { im = await A.loadImage(ch.ai); im.__ai = true; } catch (e) {}
      if (im) { if (pet) im.__pet = true; return im; }
    }
    if (ch.photo) {
      try { im = await A.photoCharacter(ch.photo); } catch (e) {}
    }
    if (!im && pet && ch.breed) {  // no photo: use the breed's 3D picture from the quiz, framed like a photo
      const PET_IMG = { Husky: 'shepherd-husky', Corgi: 'corgi-small' };
      const slug = String(ch.breed).toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      try { im = await A.loadImage(`/assets/flow/${ch.kind}-${PET_IMG[ch.breed] || slug}.jpg?v=2`); } catch (e) {}  // ready-made breed picture, shown as is
    }
    if (!im) im = pet ? await A.svgToImage(A.petSVG(ch.kind, ch.breed)) : await A.svgToImage(A.avatarSVG(ch.look));
    if (pet) im.__pet = true;
    return im;
  };

  // ---------- worlds ----------
  // world: village | cabin | northpole | city
  A.drawWorld = function (x, W, H, world, t, seed) {
    t = t || 0;
    const R = rng(seed || world);
    if (world === 'cabin') return drawCabin(x, W, H, t, R);
    // sky
    const sky = x.createLinearGradient(0, 0, 0, H);
    if (world === 'city') { sky.addColorStop(0, '#1d1638'); sky.addColorStop(0.6, '#4a2a5e'); sky.addColorStop(1, '#5a6283'); }
    else if (world === 'northpole') { sky.addColorStop(0, '#050b1e'); sky.addColorStop(0.6, '#0e2340'); sky.addColorStop(1, '#1f4a63'); }
    else { sky.addColorStop(0, '#0c1630'); sky.addColorStop(0.65, '#23396b'); sky.addColorStop(1, '#5a6fa3'); }
    x.fillStyle = sky; x.fillRect(0, 0, W, H);
    // stars
    for (let i = 0; i < 140; i++) {
      const sx = R() * W, sy = R() * H * 0.6, tw = 0.5 + 0.5 * Math.sin(t * 2 + i);
      x.fillStyle = `rgba(255,255,255,${0.25 + 0.6 * tw * R()})`;
      x.fillRect(sx, sy, 1.6, 1.6);
    }
    if (world === 'northpole') {
      // aurora
      for (let b = 0; b < 3; b++) {
        x.save();
        x.globalCompositeOperation = 'lighter';
        const col = ['rgba(60,255,170,', 'rgba(80,200,255,', 'rgba(170,110,255,'][b];
        for (let i = 0; i <= W; i += 6) {
          const y = H * (0.18 + b * 0.07) + Math.sin(i / 140 + t * 0.6 + b) * 40 + Math.sin(i / 53 + t) * 12;
          const gg = x.createLinearGradient(0, y - 90, 0, y + 30);
          gg.addColorStop(0, col + '0)'); gg.addColorStop(0.7, col + '0.22)'); gg.addColorStop(1, col + '0)');
          x.fillStyle = gg; x.fillRect(i, y - 90, 7, 120);
        }
        x.restore();
      }
    }
    // moon
    if (world !== 'city') {
      const mx = W * 0.8, my = H * 0.16, mr = Math.min(W, H) * 0.06;
      const mg = x.createRadialGradient(mx, my, mr * 0.2, mx, my, mr * 3);
      mg.addColorStop(0, 'rgba(255,245,220,.5)'); mg.addColorStop(1, 'rgba(255,245,220,0)');
      x.fillStyle = mg; x.fillRect(mx - mr * 3, my - mr * 3, mr * 6, mr * 6);
      x.fillStyle = '#fff5dc'; x.beginPath(); x.arc(mx, my, mr, 0, Math.PI * 2); x.fill();
      if (world === 'northpole') {
        // sleigh crossing moon
        const p = (t * 0.05) % 1.4 - 0.2;
        const sx = W * p, sy = H * 0.2 - Math.sin(p * Math.PI) * 30;
        x.fillStyle = 'rgba(10,14,30,.9)';
        x.beginPath(); x.ellipse(sx, sy, 22, 7, 0, 0, Math.PI * 2); x.fill();
        for (let k = 1; k <= 3; k++) { x.beginPath(); x.ellipse(sx + k * 30, sy - 4, 11, 5, 0, 0, Math.PI * 2); x.fill(); x.fillRect(sx + k * 30 + 6, sy - 14, 2, 8); }
      }
    }
    // hills
    x.fillStyle = world === 'city' ? '#2a1d3d' : '#1b2b4f';
    x.beginPath(); x.moveTo(0, H * 0.72);
    for (let i = 0; i <= W; i += 20) x.lineTo(i, H * 0.66 + Math.sin(i / 120 + 1) * 18 + Math.sin(i / 47) * 6);
    x.lineTo(W, H); x.lineTo(0, H); x.fill();

    if (world === 'city') drawCity(x, W, H, t, R);
    else if (world === 'northpole') drawPines(x, W, H, R, 26, H * 0.7, '#0d1d2a', '#e8f1fb');
    else drawVillage(x, W, H, t, R);

    // snow ground
    const gg = x.createLinearGradient(0, H * 0.82, 0, H);
    gg.addColorStop(0, '#dfe8f5'); gg.addColorStop(1, '#a9bcd8');
    x.fillStyle = gg;
    x.beginPath(); x.moveTo(0, H * 0.86);
    for (let i = 0; i <= W; i += 30) x.lineTo(i, H * 0.84 + Math.sin(i / 90) * 8);
    x.lineTo(W, H); x.lineTo(0, H); x.fill();
  };

  function drawVillage(x, W, H, t, R) {
    let px = -20;
    const base = H * 0.86;
    while (px < W + 40) {
      const w = 70 + R() * 70, h = 60 + R() * 70;
      const col = ['#5a3a2e', '#3e4a6b', '#3b4252', '#4a5a4a', '#584a6a'][Math.floor(R() * 5)];
      x.fillStyle = col; x.fillRect(px, base - h, w, h);
      // roof
      x.fillStyle = '#2a1f2a';
      x.beginPath(); x.moveTo(px - 8, base - h); x.lineTo(px + w / 2, base - h - w * 0.45); x.lineTo(px + w + 8, base - h); x.fill();
      x.fillStyle = '#eef3fb';
      x.beginPath(); x.moveTo(px - 8, base - h); x.lineTo(px + w / 2, base - h - w * 0.45); x.lineTo(px + w + 8, base - h); x.lineTo(px + w + 8, base - h + 6); x.lineTo(px + w / 2, base - h - w * 0.45 + 8); x.lineTo(px - 8, base - h + 6); x.fill();
      // windows
      const rows = Math.floor(h / 34);
      for (let r = 0; r < rows; r++) for (let c = 0; c < 2; c++) {
        const on = R() > 0.2;
        x.fillStyle = on ? `rgba(255,${190 + Math.floor(R() * 40)},90,${0.75 + 0.25 * Math.sin(t * 3 + r + c + px)})` : '#2a2633';
        const wx = px + 12 + c * (w - 36), wy = base - h + 14 + r * 32;
        x.fillRect(wx, wy, 14, 16);
        if (on) { x.fillStyle = 'rgba(255,200,100,.12)'; x.beginPath(); x.arc(wx + 7, wy + 8, 22, 0, Math.PI * 2); x.fill(); }
      }
      px += w + 10 + R() * 30;
    }
    // string lights
    for (let i = 0; i < W; i += 26) {
      const y = H * 0.6 + Math.sin(i / 70) * 14;
      const on = (Math.floor(t * 3) + i / 26) % 3 !== 0;
      x.fillStyle = on ? ['#fff1c9', '#ffd36b', '#7bf0a6', '#7ac8ff'][(i / 26) % 4 | 0] : '#555';
      x.beginPath(); x.arc(i, y, 3.2, 0, Math.PI * 2); x.fill();
    }
    drawTree(x, W * 0.12, H * 0.88, H * 0.34, t);
  }

  function drawCity(x, W, H, t, R) {
    let px = 0;
    while (px < W) {
      const w = 40 + R() * 70, h = H * (0.25 + R() * 0.35);
      x.fillStyle = '#1a1230'; x.fillRect(px, H * 0.84 - h, w, h);
      for (let wy = H * 0.84 - h + 10; wy < H * 0.8; wy += 16) for (let wx = px + 6; wx < px + w - 8; wx += 12) {
        if (R() > 0.45) { x.fillStyle = `rgba(255,${200 + Math.floor(R() * 50)},140,.85)`; x.fillRect(wx, wy, 5, 7); }
      }
      px += w + 4;
    }
    // market stalls
    for (let i = 0; i < 5; i++) {
      const sx = W * (0.05 + i * 0.2), sw = W * 0.14, sy = H * 0.74;
      x.fillStyle = '#6b3d22'; x.fillRect(sx, sy, sw, H * 0.1);
      x.fillStyle = i % 2 ? '#d9d4cc' : '#f1ede4';
      x.beginPath(); x.moveTo(sx - 8, sy); x.lineTo(sx + sw / 2, sy - 34); x.lineTo(sx + sw + 8, sy); x.fill();
      x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(sx + 6, sy + 8, sw - 12, 10);
    }
    for (let i = 0; i < W; i += 22) {
      const on = (Math.floor(t * 4) + i / 22) % 4 !== 0;
      x.fillStyle = on ? '#ffe08a' : '#7a6a4a';
      x.beginPath(); x.arc(i, H * 0.55 + Math.cos(i / 60) * 18, 2.8, 0, Math.PI * 2); x.fill();
    }
    drawTree(x, W * 0.88, H * 0.9, H * 0.42, t);
  }

  function drawPines(x, W, H, R, n, baseY, col, snow) {
    for (let i = 0; i < n; i++) {
      const px = R() * W, h = 60 + R() * 120, w = h * 0.45, by = baseY + R() * H * 0.14;
      for (let k = 0; k < 3; k++) {
        const ty = by - h + k * h * 0.28, tw = w * (0.5 + k * 0.25);
        x.fillStyle = col; x.beginPath(); x.moveTo(px, ty); x.lineTo(px - tw, ty + h * 0.42); x.lineTo(px + tw, ty + h * 0.42); x.fill();
        x.fillStyle = snow; x.beginPath(); x.moveTo(px, ty); x.lineTo(px - tw * 0.35, ty + h * 0.14); x.lineTo(px + tw * 0.35, ty + h * 0.14); x.fill();
      }
    }
  }

  function drawTree(x, cx, by, h, t) {
    x.fillStyle = '#4a2c1a'; x.fillRect(cx - 7, by - h * 0.12, 14, h * 0.12);
    for (let k = 0; k < 4; k++) {
      const ty = by - h + k * h * 0.2, tw = h * (0.14 + k * 0.08);
      x.fillStyle = k % 2 ? '#1f5a3d' : '#236b47';
      x.beginPath(); x.moveTo(cx, ty); x.lineTo(cx - tw, ty + h * 0.3); x.lineTo(cx + tw, ty + h * 0.3); x.fill();
    }
    for (let i = 0; i < 18; i++) {
      const a = i * 2.39, rr = (i / 18), py = by - h * 0.9 + rr * h * 0.75, pw = h * (0.08 + rr * 0.3);
      const on = Math.sin(t * 4 + i * 1.7) > -0.3;
      x.fillStyle = on ? ['#fff1c9', '#ffd166', '#8ef0ff', '#cfe8ff'][i % 4] : '#704a4a';
      x.beginPath(); x.arc(cx + Math.sin(a) * pw * 0.8, py, 3.6, 0, Math.PI * 2); x.fill();
    }
    star(x, cx, by - h - 4, 12, '#ffd34d');
  }
  function star(x, cx, cy, r, col) {
    x.fillStyle = col; x.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    x.fill();
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r * 3);
    g.addColorStop(0, 'rgba(255,240,200,.45)'); g.addColorStop(1, 'rgba(255,240,200,0)');
    x.fillStyle = g; x.fillRect(cx - r * 3, cy - r * 3, r * 6, r * 6);
  }

  function drawCabin(x, W, H, t, R) {
    const wall = x.createLinearGradient(0, 0, 0, H);
    wall.addColorStop(0, '#3a1f14'); wall.addColorStop(1, '#6b3a22');
    x.fillStyle = wall; x.fillRect(0, 0, W, H);
    for (let y = 0; y < H * 0.8; y += 34) { x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, y, W, 3); }
    // window with snow
    const wx = W * 0.62, wy = H * 0.14, ww = W * 0.22, wh = H * 0.32;
    x.fillStyle = '#152448'; x.fillRect(wx, wy, ww, wh);
    for (let i = 0; i < 40; i++) { const sx = wx + ((R() * ww + t * 10 * (0.5 + R())) % ww), sy = wy + ((R() * wh + t * 30 * (0.5 + R())) % wh); x.fillStyle = 'rgba(255,255,255,.8)'; x.fillRect(sx, sy, 2.5, 2.5); }
    x.strokeStyle = '#2a160d'; x.lineWidth = 10; x.strokeRect(wx, wy, ww, wh);
    x.lineWidth = 5; x.beginPath(); x.moveTo(wx + ww / 2, wy); x.lineTo(wx + ww / 2, wy + wh); x.moveTo(wx, wy + wh / 2); x.lineTo(wx + ww, wy + wh / 2); x.stroke();
    // fireplace
    const fx = W * 0.08, fy = H * 0.42, fw = W * 0.3, fh = H * 0.42;
    x.fillStyle = '#6e6a66'; x.fillRect(fx, fy, fw, fh);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) { x.fillStyle = (r + c) % 2 ? '#7d7873' : '#656059'; x.fillRect(fx + c * fw / 6 + (r % 2) * 8, fy + r * fh / 8, fw / 6 - 3, fh / 8 - 3); }
    x.fillStyle = '#4a2c1a'; x.fillRect(fx - 14, fy - 16, fw + 28, 18);
    const ix = fx + fw * 0.2, iy = fy + fh * 0.35, iw = fw * 0.6, ih = fh * 0.65;
    x.fillStyle = '#140a06'; x.fillRect(ix, iy, iw, ih);
    for (let i = 0; i < 7; i++) {
      const fl = ix + iw * (0.15 + i * 0.12), fhh = ih * (0.35 + 0.25 * Math.abs(Math.sin(t * 6 + i * 1.3)));
      const g = x.createLinearGradient(0, iy + ih - fhh, 0, iy + ih);
      g.addColorStop(0, 'rgba(255,220,80,0)'); g.addColorStop(0.4, 'rgba(255,170,40,.9)'); g.addColorStop(1, 'rgba(240,140,40,1)');
      x.fillStyle = g; x.beginPath(); x.moveTo(fl - 12, iy + ih); x.quadraticCurveTo(fl, iy + ih - fhh * 1.2, fl + 12, iy + ih); x.fill();
    }
    const glow = x.createRadialGradient(ix + iw / 2, iy + ih, 10, ix + iw / 2, iy + ih, W * 0.5);
    glow.addColorStop(0, 'rgba(255,150,60,.35)'); glow.addColorStop(1, 'rgba(255,150,60,0)');
    x.fillStyle = glow; x.fillRect(0, 0, W, H);
    // stockings
    ['#d9d4cc', '#2f6b55', '#d9d4cc'].forEach((c, i) => { const sx = fx + 20 + i * fw * 0.32; x.fillStyle = '#fff'; x.fillRect(sx, fy + 2, 26, 10); x.fillStyle = c; x.fillRect(sx + 2, fy + 12, 22, 34); x.fillRect(sx + 2, fy + 38, 34, 14); });
    // floor + rug
    x.fillStyle = '#4a2a18'; x.fillRect(0, H * 0.84, W, H * 0.16);
    x.fillStyle = '#26272b'; x.beginPath(); x.ellipse(W * 0.5, H * 0.93, W * 0.3, H * 0.05, 0, 0, Math.PI * 2); x.fill();
    drawTree(x, W * 0.9, H * 0.9, H * 0.6, t);
  }

  // ---------- snow overlay ----------
  A.drawSnow = function (x, W, H, t, density, seed) {
    const R = rng(seed || 99);
    const n = density || 120;
    for (let i = 0; i < n; i++) {
      const sp = 20 + R() * 50, sz = 1 + R() * 3.2;
      const px = (R() * W + Math.sin(t * 0.8 + i) * 20) % W;
      const py = (R() * H + t * sp) % H;
      x.fillStyle = `rgba(255,255,255,${0.5 + R() * 0.5})`;
      x.beginPath(); x.arc(px, py, sz, 0, Math.PI * 2); x.fill();
    }
  };

  // Place character images in a row (bottom-anchored)
  A.drawCast = function (x, imgs, W, H, opts) {
    opts = opts || {};
    const n = imgs.length;
    if (!n) return;
    const maxH = opts.height || H * 0.55;
    const each = Math.min(maxH * 0.75, ((W * (opts.spread || 0.8)) / n) * (n > 1 ? 1.4 : 1));
    const ch = each / 0.75;
    const step = n > 1 ? Math.min(each * 0.72, (W * 0.98 - each) / (n - 1)) : 0;
    const total = each + step * (n - 1);
    const startX = (W - total) / 2 + (opts.dx || 0);
    const baseY = opts.baseY || H * 0.97;
    imgs.forEach((img, i) => {
      const bob = opts.t != null ? Math.sin(opts.t * 2 + i) * 3 : 0;
      const isPet = img.__pet;
      const s = isPet ? 0.7 : 1;
      const w = each * s, h = ch * s;
      x.drawImage(img, startX + i * step + (each - w) / 2, baseY - h + bob, w, h);
    });
  };

  // ---------- poster ----------
  A.drawPoster = function (canvas, o) {
    const W = (canvas.width = o.width || 800), H = (canvas.height = o.height || 1200);
    const x = canvas.getContext('2d');
    A.drawWorld(x, W, H, o.world || 'village', o.t || 0.3, o.seed || o.title);
    A.drawSnow(x, W, H, 4, 160, 7);
    A.drawCast(x, o.imgs || [], W, H, { height: H * 0.62, baseY: H * 0.93, spread: 0.95 });
    // vignette
    const v = x.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.8);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)');
    x.fillStyle = v; x.fillRect(0, 0, W, H);
    const top = x.createLinearGradient(0, 0, 0, H * 0.3);
    top.addColorStop(0, 'rgba(5,8,20,.75)'); top.addColorStop(1, 'rgba(5,8,20,0)');
    x.fillStyle = top; x.fillRect(0, 0, W, H * 0.3);
    // title
    x.textAlign = 'center';
    x.fillStyle = '#fff';
    x.shadowColor = 'rgba(255,255,255,.7)'; x.shadowBlur = 24;
    let fs = W * 0.1;
    x.font = `500 ${fs}px "Inter Tight", "Inter Tight", Inter, sans-serif`;
    while (x.measureText(o.title).width > W * 0.86 && fs > 30) { fs -= 2; x.font = `500 ${fs}px "Inter Tight", "Inter Tight", Inter, sans-serif`; }
    x.fillText(o.title, W / 2, H * 0.12);
    x.shadowBlur = 0;
    if (o.tagline) {
      x.font = `600 ${W * 0.026}px "Inter Tight", Inter, sans-serif`;
      x.fillStyle = 'rgba(255,240,215,.92)';
      x.fillText(o.tagline.toUpperCase(), W / 2, H * 0.165);
    }
    // bottom credits
    const bot = x.createLinearGradient(0, H * 0.86, 0, H);
    bot.addColorStop(0, 'rgba(5,8,20,0)'); bot.addColorStop(1, 'rgba(5,8,20,.85)');
    x.fillStyle = bot; x.fillRect(0, H * 0.86, W, H * 0.14);
    x.fillStyle = 'rgba(255,255,255,.92)';
    x.font = `700 ${W * 0.022}px "Inter Tight", Inter, sans-serif`;
    x.fillText('B A S E D   O N   A   T R U E   S T O R Y', W / 2, H * 0.945);
    x.font = `500 ${W * 0.014}px "Inter Tight", Inter, sans-serif`;
    x.fillStyle = 'rgba(255,255,255,.55)';
    x.fillText(o.credits || 'A MOVIE OF US ORIGINAL  ·  WRITTEN WITH LOVE  ·  IN CINEMAS OF THE LIVING ROOM THIS CHRISTMAS', W / 2, H * 0.975);
    if (o.watermark) watermark(x, W, H);
    return canvas;
  };

  function watermark(x, W, H) {
    x.save();
    x.translate(W / 2, H / 2); x.rotate(-0.4);
    x.font = `800 ${Math.min(W, H) * 0.12}px "Inter Tight", Inter, sans-serif`;
    x.fillStyle = 'rgba(255,255,255,.13)'; x.textAlign = 'center';
    x.fillText('PREVIEW', 0, 0);
    x.restore();
  }

  // ---------- music: Jingle Bells (public domain, 1857), synthesized ----------
  const NOTE = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440, B4: 493.88, C5: 523.25, G3: 196, C3: 130.81, F3: 174.61 };
  const MELODY = [
    ['E4', 1], ['E4', 1], ['E4', 2], ['E4', 1], ['E4', 1], ['E4', 2], ['E4', 1], ['G4', 1], ['C4', 1.5], ['D4', 0.5], ['E4', 4],
    ['F4', 1], ['F4', 1], ['F4', 1.5], ['F4', 0.5], ['F4', 1], ['E4', 1], ['E4', 1], ['E4', 0.5], ['E4', 0.5], ['E4', 1], ['D4', 1], ['D4', 1], ['E4', 1], ['D4', 2], ['G4', 2],
    ['E4', 1], ['E4', 1], ['E4', 2], ['E4', 1], ['E4', 1], ['E4', 2], ['E4', 1], ['G4', 1], ['C4', 1.5], ['D4', 0.5], ['E4', 4],
    ['F4', 1], ['F4', 1], ['F4', 1.5], ['F4', 0.5], ['F4', 1], ['E4', 1], ['E4', 1], ['E4', 0.5], ['E4', 0.5], ['G4', 1], ['G4', 1], ['F4', 1], ['D4', 1], ['C4', 4],
  ];
  const BASS = ['C3', 'C3', 'C3', 'C3', 'F3', 'C3', 'G3', 'C3', 'C3', 'C3', 'C3', 'C3', 'F3', 'C3', 'G3', 'C3'];

  A.Music = function (feel) {
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = new AC();
    const master = ctx.createGain();
    master.gain.value = 0.0;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp);
    comp.connect(ctx.destination);
    const streamDest = ctx.createMediaStreamDestination ? ctx.createMediaStreamDestination() : null;
    if (streamDest) comp.connect(streamDest);
    const bpm = feel === 'funny' ? 168 : feel === 'romantic' || feel === 'nostalgic' ? 112 : 140;
    const beat = 60 / bpm;
    let timer = null, nextTime = 0, idx = 0, bar = 0, beatCount = 0;

    function bell(f, t, dur, vol) {
      [[1, vol], [2.76, vol * 0.25], [5.4, vol * 0.08]].forEach(([m, v]) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = f * m;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.4, dur * 1.6));
        o.connect(g); g.connect(master); o.start(t); o.stop(t + dur * 1.8 + 0.1);
      });
    }
    function pad(f, t, dur) {
      [1, 1.5, 2].forEach((m) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.value = f * m;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.035, t + 0.2); g.gain.linearRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
      });
    }
    function jingle(t) {
      const len = 0.12, buf = ctx.createBuffer(1, ctx.sampleRate * len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = buf; f.type = 'highpass'; f.frequency.value = 6000; g.gain.value = 0.07;
      s.connect(f); f.connect(g); g.connect(master); s.start(t);
    }
    function schedule() {
      while (nextTime < ctx.currentTime + 0.4) {
        const [n, d] = MELODY[idx];
        bell(NOTE[n] * 2, nextTime, d * beat, 0.16);
        const startBeat = beatCount;
        beatCount += d;
        // bass/pad & jingles every whole beat crossed
        for (let b = Math.ceil(startBeat); b < beatCount; b++) {
          const tb = nextTime + (b - startBeat) * beat;
          if (b % 4 === 0) { const root = NOTE[BASS[bar % BASS.length]]; pad(root, tb, beat * 4); bar++; }
          if (feel !== 'romantic' && b % 2 === 1) jingle(tb);
        }
        nextTime += d * beat;
        idx = (idx + 1) % MELODY.length;
      }
    }
    return {
      ctx,
      stream: streamDest ? streamDest.stream : null,
      start() {
        ctx.resume();
        nextTime = ctx.currentTime + 0.1; idx = 0; bar = 0; beatCount = 0;
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setValueAtTime(0, ctx.currentTime); master.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 1.2);
        schedule(); timer = setInterval(schedule, 100);
      },
      fadeOut(sec) { master.gain.linearRampToValueAtTime(0, ctx.currentTime + (sec || 1.5)); },
      stop() { clearInterval(timer); timer = null; master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setValueAtTime(0, ctx.currentTime); },
      close() { this.stop(); setTimeout(() => ctx.close(), 300); },
    };
  };

  // ---------- reel player / renderer ----------
  // o: { canvas, story, imgs:[{img,key}], world, duration (s), watermark, format:'wide'|'vertical', feel, music:true }
  A.Reel = function (o) {
    const canvas = o.canvas;
    const vertical = o.format === 'vertical';
    canvas.width = vertical ? 720 : 1280;
    canvas.height = vertical ? 1280 : 720;
    const W = canvas.width, H = canvas.height;
    const x = canvas.getContext('2d');
    const story = o.story;
    const total = o.duration || 120;
    const imgs = o.imgs || [];
    const worlds = worldCycle(o.world);
    const chapters = story.chapters.slice(0, o.chapterCount || story.chapters.length);

    // timeline
    const segs = [];
    let tt = 0;
    const add = (type, dur, data) => { segs.push({ type, start: tt, dur, data }); tt += dur; };
    const intro = Math.min(3, total * 0.06), title = Math.min(6, total * 0.12), credits = Math.min(10, total * 0.14);
    add('intro', intro);
    add('title', title);
    const per = (total - intro - title - credits) / chapters.length;
    chapters.forEach((c, i) => add('chapter', per, { c, i }));
    add('credits', credits);

    let raf = null, t0 = 0, music = null, onEnd = null, onProgress = null, running = false;

    function render(t) {
      const seg = segs.find((s) => t >= s.start && t < s.start + s.dur) || segs[segs.length - 1];
      const lt = t - seg.start, p = clamp(lt / seg.dur, 0, 1);
      x.save();
      x.clearRect(0, 0, W, H);
      if (seg.type === 'intro') {
        x.fillStyle = '#05070f'; x.fillRect(0, 0, W, H);
        A.drawSnow(x, W, H, t, 60, 3);
        const a = Math.sin(p * Math.PI);
        x.globalAlpha = a; x.textAlign = 'center'; x.fillStyle = '#e4e4e7';
        x.font = `500 ${W * (vertical ? 0.08 : 0.045)}px "Inter Tight", "Inter Tight", Inter, sans-serif`;
        const fs = W * (vertical ? 0.08 : 0.045), tw = x.measureText('Movie Of Us').width, ls = fs * 1.15;
        if (A.logo && A.logo.complete && A.logo.naturalWidth) x.drawImage(A.logo, W / 2 - (tw + ls * 1.25) / 2, H / 2 - 6 - fs * 0.95, ls, ls);
        x.fillText('Movie Of Us', W / 2 + ls * 0.62, H / 2 - 6);
        x.font = `600 ${W * (vertical ? 0.03 : 0.016)}px "Inter Tight", Inter, sans-serif`; x.fillStyle = '#fff';
        x.fillText('P R E S E N T S', W / 2, H / 2 + W * (vertical ? 0.07 : 0.035));
      } else if (seg.type === 'title') {
        const z = 1.08 - 0.08 * ease(p);
        x.translate(W / 2, H / 2); x.scale(z, z); x.translate(-W / 2, -H / 2);
        A.drawWorld(x, W, H, worlds[0], t, story.title);
        A.drawSnow(x, W, H, t, 140, 1);
        const rise = (1 - ease(clamp(p * 1.6, 0, 1))) * H * 0.3;
        A.drawCast(x, imgs.map((i) => i.img), W, H, { height: H * (vertical ? 0.42 : 0.62), baseY: H * 0.98 + rise, t, spread: vertical ? 0.95 : 0.7 });
        x.setTransform(1, 0, 0, 1, 0, 0);
        shadeTop(x, W, H);
        const a = clamp((p - 0.15) * 3, 0, 1);
        x.globalAlpha = a; x.textAlign = 'center'; x.fillStyle = '#fff';
        x.shadowColor = 'rgba(255,255,255,.8)'; x.shadowBlur = 30;
        fitText(x, story.title, W * 0.86, vertical ? W * 0.12 : W * 0.07, '500', '"Inter Tight", "Inter Tight", Inter, sans-serif');
        x.fillText(story.title, W / 2, H * (vertical ? 0.16 : 0.2));
        x.shadowBlur = 0;
        x.font = `600 ${W * (vertical ? 0.032 : 0.018)}px "Inter Tight", Inter, sans-serif`; x.fillStyle = 'rgba(255,240,215,.95)';
        x.fillText(story.tagline.toUpperCase(), W / 2, H * (vertical ? 0.2 : 0.27));
      } else if (seg.type === 'chapter') {
        const { c, i } = seg.data;
        const world = worlds[(i + 1) % worlds.length];
        const z = 1 + 0.07 * p, pan = (i % 2 ? -1 : 1) * W * 0.02 * p;
        x.translate(W / 2 + pan, H / 2); x.scale(z, z); x.translate(-W / 2, -H / 2);
        A.drawWorld(x, W, H, world, t, story.title + i);
        // cast composition varies per chapter
        const focus = chapterCast(imgs, i);
        A.drawCast(x, focus.map((f) => f.img), W, H, { height: H * (vertical ? 0.42 : 0.6), baseY: H * 0.99, t, spread: vertical ? 0.95 : 0.62, dx: (i % 3 - 1) * W * (vertical ? 0 : 0.14) });
        A.drawSnow(x, W, H, t, 110, i + 5);
        x.setTransform(1, 0, 0, 1, 0, 0);
        // lower third
        const a = clamp(lt / 0.8, 0, 1) * clamp((seg.dur - lt) / 0.6, 0, 1);
        x.globalAlpha = a;
        const boxH = H * (vertical ? 0.2 : 0.26);
        const g = x.createLinearGradient(0, 0, 0, boxH);
        g.addColorStop(0, 'rgba(5,8,20,.85)'); g.addColorStop(1, 'rgba(5,8,20,0)');
        x.fillStyle = g; x.fillRect(0, 0, W, boxH);
        x.textAlign = 'left'; x.fillStyle = '#e4e4e7';
        x.font = `700 ${W * (vertical ? 0.03 : 0.016)}px "Inter Tight", Inter, sans-serif`;
        x.fillText(`CHAPTER ${i + 1}`, W * 0.05, H * (vertical ? 0.06 : 0.09));
        x.fillStyle = '#fff'; x.font = `500 ${W * (vertical ? 0.06 : 0.034)}px "Inter Tight", "Inter Tight", Inter, sans-serif`;
        x.fillText(c.title, W * 0.05, H * (vertical ? 0.105 : 0.16));
        // subtitle (typewriter)
        const line = c.line;
        const shown = line.slice(0, Math.floor(line.length * clamp((lt - 0.6) / (seg.dur * 0.55), 0, 1)));
        subtitle(x, shown, W, H, vertical);
      } else {
        // credits
        x.fillStyle = '#05070f'; x.fillRect(0, 0, W, H);
        A.drawSnow(x, W, H, t, 90, 11);
        x.textAlign = 'center';
        const lines = story.credits;
        const lh = H * (vertical ? 0.045 : 0.07);
        const off = H * 0.95 - p * (lines.length * lh + H * 0.5);
        lines.forEach((l, k) => {
          const y = off + k * lh;
          if (y < -40 || y > H + 40) return;
          x.fillStyle = l.h ? '#e4e4e7' : '#fff';
          x.font = l.h ? `700 ${W * (vertical ? 0.028 : 0.015)}px "Inter Tight", Inter, sans-serif` : `700 ${W * (vertical ? 0.05 : 0.028)}px "Inter Tight", "Inter Tight", Inter, sans-serif`;
          x.fillText(l.t, W / 2, y);
        });
      }
      x.restore();
      // global fades between segments
      const edge = Math.min(lt, seg.dur - lt);
      if (edge < 0.45) { x.fillStyle = `rgba(0,0,0,${1 - edge / 0.45})`; x.fillRect(0, 0, W, H); }
      if (o.watermark) watermark(x, W, H);
      // letterbox shine
      x.fillStyle = 'rgba(255,255,255,.75)'; x.font = `600 ${W * (vertical ? 0.022 : 0.012)}px "Inter Tight", Inter, sans-serif`; x.textAlign = 'right';
      x.fillText('Movie Of Us', W - 16, H - 14);
    }

    function loop() {
      if (!running) return;
      const t = (performance.now() - t0) / 1000;
      if (t >= total) { render(total - 0.001); finish(); return; }
      if (music && t > total - 2.5) music.fadeOut(2.2);
      render(t);
      onProgress && onProgress(t / total);
      raf = requestAnimationFrame(loop);
    }
    function finish() {
      running = false;
      cancelAnimationFrame(raf);
      if (music) { music.close(); music = null; }
      onProgress && onProgress(1);
      onEnd && onEnd();
    }

    render(0.001);

    return {
      total,
      renderAt: render,
      play(cb) {
        if (running) return;
        onEnd = cb && cb.onEnd; onProgress = cb && cb.onProgress;
        if (o.music !== false) { music = A.Music(o.feel); music.start(); }
        running = true; t0 = performance.now(); loop();
        return music;
      },
      stop() { if (running) finish(); },
      // Real-time record to WebM (video + synthesized music)
      record(cb) {
        return new Promise((resolve, reject) => {
          if (!window.MediaRecorder || !canvas.captureStream) return reject(new Error('This browser cannot record video. Try Chrome.'));
          const vstream = canvas.captureStream(30);
          if (o.music !== false) { music = A.Music(o.feel); }
          const tracks = [...vstream.getVideoTracks()];
          if (music && music.stream) tracks.push(...music.stream.getAudioTracks());
          const stream = new MediaStream(tracks);
          const types = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
          const mime = types.find((t) => MediaRecorder.isTypeSupported(t)) || '';
          const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
          const chunks = [];
          rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
          rec.onstop = () => resolve(new Blob(chunks, { type: (mime || 'video/webm').split(';')[0] }));
          onEnd = () => setTimeout(() => rec.stop(), 250);
          onProgress = cb && cb.onProgress;
          rec.start(500);
          if (music) music.start();
          running = true; t0 = performance.now(); loop();
        });
      },
    };
  };

  function worldCycle(w) {
    const all = ['village', 'cabin', 'northpole', 'city'];
    const first = all.includes(w) ? w : 'village';
    return [first, ...all.filter((a) => a !== first)].flatMap((a, i, arr) => (i === 0 ? [a, a] : [a]));
  }
  function chapterCast(imgs, i) {
    if (imgs.length <= 2) return imgs;
    const humans = imgs.filter((m) => !m.img.__pet), pets = imgs.filter((m) => m.img.__pet);
    if (i === 1 || i === 4) return imgs;
    if (i % 2 === 0) return humans.slice(0, 2).concat(pets.slice(0, 1));
    return humans.slice(0, 3);
  }
  function shadeTop(x, W, H) {
    const g = x.createLinearGradient(0, 0, 0, H * 0.4);
    g.addColorStop(0, 'rgba(5,8,20,.8)'); g.addColorStop(1, 'rgba(5,8,20,0)');
    x.fillStyle = g; x.fillRect(0, 0, W, H * 0.4);
  }
  function fitText(x, text, maxW, size, weight, family) {
    let fs = size;
    x.font = `${weight} ${fs}px ${family}`;
    while (x.measureText(text).width > maxW && fs > 18) { fs -= 2; x.font = `${weight} ${fs}px ${family}`; }
  }
  function subtitle(x, text, W, H, vertical) {
    if (!text) return;
    const fs = W * (vertical ? 0.038 : 0.022);
    x.font = `600 ${fs}px "Inter Tight", Inter, sans-serif`;
    const maxW = W * (vertical ? 0.86 : 0.7);
    const words = text.split(' '), lines = [];
    let cur = '';
    words.forEach((w) => { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > maxW) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur);
    const lh = fs * 1.35, bh = lines.length * lh + fs * 0.9;
    const by = H * (vertical ? 0.74 : 0.9) - bh;
    let bw = 0; lines.forEach((l) => (bw = Math.max(bw, x.measureText(l).width)));
    x.fillStyle = 'rgba(5,8,20,.62)';
    roundRect(x, W / 2 - bw / 2 - fs * 0.8, by, bw + fs * 1.6, bh, 14); x.fill();
    x.fillStyle = '#fff'; x.textAlign = 'center';
    lines.forEach((l, k) => x.fillText(l, W / 2, by + fs * 1.15 + k * lh));
  }
  function roundRect(x, X, Y, w, h, r) {
    x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath();
  }

  A.COATS = COATS;
})();
