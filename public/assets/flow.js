/* Movie Of Us — quiz definition, cast builder and story writer */
(function () {
  const MR = (window.MR = window.MR || {});
  const F = (MR.flow = {});

  F.PRESETS = [
    { key: 'partner_f', label: 'My wife / partner', sub: 'For your girlfriend or wife', group: 'partner', gender: 'female', look: { gender: 'female', hairLen: 'long', hairColor: 'darkbrown', coat: '#d9d4cc' } },
    { key: 'partner_m', label: 'My husband / partner', sub: 'For your boyfriend or husband', group: 'partner', gender: 'male', look: { gender: 'male', hairLen: 'short', hairColor: 'black', coat: '#2b3e7a' } },
    { key: 'child', label: 'My child', sub: 'Starring your child', group: 'child', look: { gender: 'female', age: 'kid', hairLen: 'medium', hairColor: 'lightbrown', coat: '#d9d4cc' } },
    { key: 'grandchild', label: 'My grandchild', sub: 'Starring your grandchild', group: 'child', look: { gender: 'male', age: 'kid', hairLen: 'short', hairColor: 'blonde', coat: '#1f4a3a' } },
    { key: 'mom', label: 'Mom', sub: 'A gift she will treasure', group: 'parent', gender: 'female', look: { gender: 'female', age: 'middle', hairLen: 'medium', hairColor: 'lightbrown', coat: '#5b5f66' } },
    { key: 'dad', label: 'Dad', sub: 'A gift he will never forget', group: 'parent', gender: 'male', look: { gender: 'male', age: 'middle', hairLen: 'short', hairColor: 'darkbrown', facialHair: 'beard', coat: '#1f4a3a' } },
    { key: 'parents', label: 'Parents', sub: 'Their whole story on screen', group: 'couple', look: { gender: 'female', age: 'middle', hairLen: 'medium', hairColor: 'darkbrown', glasses: true, coat: '#c9a14a' } },
    { key: 'grandparents', label: 'Grandparents', sub: 'Watch together on the TV', group: 'couple', senior: true, look: { gender: 'male', age: 'senior', hairLen: 'short', hairColor: 'grey', glasses: true, coat: '#26272b' } },
    { key: 'friend', label: 'A close friend', sub: 'Celebrate your friendship', group: 'friend', look: { gender: 'female', hairLen: 'long', hairColor: 'red', coat: '#3d6e8f' } },
    { key: 'family', label: 'The whole family', sub: 'Everyone in one movie', group: 'family', look: { gender: 'male', age: 'kid', hairLen: 'short', hairColor: 'black', coat: '#c9a14a' } },
  ];
  F.preset = (k) => F.PRESETS.find((p) => p.key === k) || F.PRESETS[0];

  const opt = (emo, label, sub) => ({ emo, label, sub });
  const PRON = { she: { s: 'she', o: 'her', p: 'her' }, he: { s: 'he', o: 'him', p: 'his' }, they: { s: 'they', o: 'them', p: 'their' } };
  F.pron = function (a) {
    const pr = F.preset(a.preset);
    const g = a.pronoun || (pr.gender === 'female' ? 'she' : pr.gender === 'male' ? 'he' : 'they');
    return PRON[g] || PRON.they;
  };

  // ---------- shared questions (parents, grandparents, friends, family) ----------
  const FROM_Q = { key: 'from', type: 'choice', img: 'from', title: 'Who is this movie from?', options: [opt('💐', 'From your daughter'), opt('🎁', 'From your son'), opt('👨‍👩‍👧‍👦', 'From your kids'), opt('🌟', 'From your grandkids')], values: ['daughter', 'son', 'kids', 'grandkids'] };
  const SUPERPOWER_Q = { key: 'superpower', type: 'choice', custom: true, img: 'superpower', title: (a) => `What is ${a.recipientName}'s superpower?`, options: [opt('🤗', 'Warmest hugs & wisest advice'), opt('🍲', "Cooking everyone's favorite food"), opt('🛠️', 'Always showing up & fixing things'), opt('✨', 'Making every Christmas morning magical')] };
  const MEMORY_Q = { key: 'memory', type: 'choice', custom: true, img: 'memory', title: (a) => `Which memory with ${a.recipientName} has to be in the movie?`, options: [opt('🎄', 'Childhood holidays together'), opt('☕', 'Kitchen-table talks over coffee'), opt('🚗', 'Family trips we still laugh about'), opt('👏', 'Always cheering us on')] };
  const MOMENT_Q = { key: 'moment', type: 'choice', custom: true, img: 'moment', title: (a) => `What moment with ${a.recipientName || a.familyName} always brings a smile?`, options: [opt('😂', 'Laughing until our sides hurt'), opt('🗺️', 'Adventures side by side'), opt('❤️', 'Being there when it mattered most'), opt('✨', 'Our Christmas morning traditions')] };

  // ---------- story questions per group ----------
  const STORY = {
    partner: [
      { key: 'recipientName', type: 'text', title: (a) => `What is ${F.pron(a).p} first name?`, sub: 'We weave this name into your movie poster and narration.', placeholder: 'First name' },
      { key: 'years', type: 'choice', img: 'years', title: (a) => `How long have you and ${a.recipientName} been together?`, options: [opt('🌱', 'Less than a year'), opt('✨', '1 – 3 years'), opt('💛', '3 – 10 years'), opt('🏡', '10 – 25 years'), opt('👑', '25+ wonderful years')] },
      { key: 'howMet', type: 'choice', custom: true, img: 'howMet', title: (a) => `How did you and ${a.recipientName} first meet?`, options: [opt('🥂', 'Through friends'), opt('💌', 'Online / dating app'), opt('☕', 'At work or school'), opt('🎶', 'At a party or night out'), opt('✨', 'By pure chance')] },
      { key: 'impression', type: 'choice', custom: true, img: 'impression', title: (a) => `What was your first impression of ${a.recipientName}?`, options: [opt('😊', 'That unforgettable smile'), opt('✨', "It felt like we'd known each other forever"), opt('❤️', 'I knew right away — something special')] },
      { key: 'loveMost', type: 'choice', custom: true, img: 'loveMost', title: (a) => `What do you love most about ${a.recipientName}?`, options: [opt('❤️', (a) => `${a.recipientName}'s warmth and kindness`), opt('😂', 'Our endless laughs together'), opt('🕯️', 'Our quiet cozy evenings together'), opt('🤝', 'Always standing by me, no matter what')] },
      { key: 'quirk', type: 'choice', custom: true, skippable: true, img: 'quirk', title: (a) => `A charming little habit of ${a.recipientName}'s that makes you smile?`, options: [opt('🛋️', 'Always steals the blanket'), opt('☕', 'Loves coffee & sweet treats'), opt('🎵', 'Sings along to favorite songs'), opt('📖', 'Always has the best stories')] },
    ],
    child: [
      { key: 'recipientName', type: 'text', title: 'What is their first name?', sub: 'We weave this name into your movie poster and narration.', placeholder: 'First name' },
      { key: 'pronoun', type: 'choice', img: 'pronoun-kid', title: (a) => `How should the narrator refer to ${a.recipientName}?`, options: [opt('👧', 'She / Her', null, 'she'), opt('👦', 'He / Him'), opt('✨', 'They / Them')], values: ['she', 'he', 'they'] },
      { key: 'age', type: 'choice', img: 'age', title: (a) => `How old is ${a.recipientName}?`, options: [opt('🧸', '2 – 4 years'), opt('🌟', '5 – 7 years'), opt('🚀', '8 – 10 years'), opt('⚡', '11+ years')] },
      { key: 'obsession', type: 'choice', custom: true, img: 'obsession', title: (a) => `What is ${a.recipientName} completely obsessed with right now?`, options: [opt('🐶', 'Animals & puppies'), opt('🏰', 'Magic & fairy tales'), opt('🦖', 'Dinosaurs & space'), opt('⚽', 'Sports & adventures'), opt('🎨', 'Drawing, music & dancing')] },
      { key: 'proud', type: 'choice', custom: true, img: 'proud', title: (a) => `What made you so proud of ${a.recipientName} this year?`, options: [opt('🦁', 'Being brave & trying new things'), opt('💛', 'Having such a kind heart'), opt('😄', 'Making everyone laugh every day'), opt('🌱', 'Growing so big & curious')] },
    ],
    parent: [
      { key: 'recipientName', type: 'text', title: (a) => `What do you call ${F.preset(a.preset).gender === 'male' ? 'Dad' : 'Mom'}?`, sub: 'We weave this name into your movie poster and narration.', placeholder: 'First name', suggest: (a) => [F.preset(a.preset).gender === 'male' ? 'Dad' : 'Mom'] },
      FROM_Q,
      SUPERPOWER_Q,
      MEMORY_Q,
    ],
    couple: [
      { key: 'names', type: 'names2', title: (a) => (F.preset(a.preset).senior ? 'What do you call your grandparents?' : 'What are your parents\u2019 names?'), sub: 'These names appear right on your movie poster and in the story.', placeholders: ['First name', 'Second name'], suggest: (a) => (F.preset(a.preset).senior ? [['Grandma', 'Nana'], ['Grandpa', 'Papa']] : null) },
      FROM_Q,
      SUPERPOWER_Q,
      MEMORY_Q,
    ],
    friend: [
      { key: 'recipientName', type: 'text', title: 'What is their first name?', sub: 'We weave this name into your movie poster and narration.', placeholder: 'First name' },
      { key: 'pronoun', type: 'choice', img: 'pronoun-adult', title: (a) => `How should the narrator refer to ${a.recipientName}?`, options: [opt('👧', 'She / Her'), opt('👦', 'He / Him'), opt('✨', 'They / Them')], values: ['she', 'he', 'they'] },
      MOMENT_Q,
    ],
    family: [
      { key: 'familyName', type: 'text', title: 'What is your family\u2019s name?', sub: 'We weave this name into your movie poster and narration.', placeholder: 'Family name', also: 'recipientName' },
      MOMENT_Q,
    ],
  };

  // ---------- cast ----------
  // Returns [{ key, name, role, kind:'human'|'dog'|'cat', look, photo }]
  F.cast = function (draft, opts) {
    opts = opts || {};
    const a = draft.answers || {};
    const pr = F.preset(a.preset);
    const photos = draft.photos || {};
    const app = a.appearance || {};
    const list = [];
    const human = (key, name, role, base) => {
      const look = Object.assign({}, base, app[key] || {});
      list.push({ key, name, role, kind: 'human', look, photo: photos[key] || null, ai: F.aiChar(draft, key) });
    };
    const g = pr.group;
    if (g === 'partner') {
      human('recipient', a.recipientName || 'Them', 'recipient', { gender: pr.gender, age: 'adult', ...pr.look });
      human('buyer', a.buyerName || 'Me', 'buyer', { gender: pr.gender === 'female' ? 'male' : 'female', age: 'adult', hairLen: pr.gender === 'female' ? 'short' : 'long', hairColor: 'darkbrown', coat: '#2b3e7a' });
    } else if (g === 'child') {
      const pg = a.pronoun === 'he' ? 'male' : 'female';
      human('recipient', a.recipientName || 'Little one', 'recipient', { ...pr.look, gender: pg, age: 'kid' });
    } else if (g === 'parent') {
      human('recipient', a.recipientName || (pr.gender === 'female' ? 'Mom' : 'Dad'), 'recipient', { ...pr.look });
      const bg = a.from === 'son' ? 'male' : a.from === 'daughter' ? 'female' : pr.gender === 'female' ? 'female' : 'male';
      human('buyer', a.buyerName || 'Me', 'buyer', { gender: bg, age: 'adult', hairLen: bg === 'male' ? 'short' : 'medium', hairColor: 'darkbrown', coat: '#d9d4cc' });
    } else if (g === 'couple') {
      const sen = pr.senior;
      human('recipient', a.recipientName || (sen ? 'Grandma' : 'Mom'), 'recipient', { gender: 'female', age: sen ? 'senior' : 'middle', hairLen: 'medium', hairColor: sen ? 'grey' : 'lightbrown', glasses: sen, coat: '#d9d4cc' });
      human('recipient2', a.recipient2Name || (sen ? 'Grandpa' : 'Dad'), 'recipient', { gender: 'male', age: sen ? 'senior' : 'middle', hairLen: 'short', hairColor: sen ? 'grey' : 'darkbrown', glasses: true, facialHair: sen ? 'none' : 'stubble', coat: '#1f4a3a' });
    } else if (g === 'friend') {
      const pg = a.pronoun === 'he' ? 'male' : 'female';
      human('recipient', a.recipientName || 'My friend', 'recipient', { gender: pg, age: 'adult', hairLen: pg === 'male' ? 'short' : 'long', hairColor: 'red', coat: '#3d6e8f' });
      human('buyer', a.buyerName || 'Me', 'buyer', { gender: 'female', age: 'adult', hairLen: 'medium', hairColor: 'black', coat: '#d9d4cc' });
    } else if (g === 'family' && !(a.members || []).length) {
      human('recipient', a.familyName || a.recipientName || 'Family', 'recipient', { gender: 'female', age: 'adult', hairLen: 'long', hairColor: 'darkbrown', coat: '#c9a14a' });
      human('buyer', a.buyerName || 'Me', 'buyer', { gender: 'male', age: 'adult', hairLen: 'short', hairColor: 'black', coat: '#2b3e7a' });
    } else if (g === 'family') {
      (a.members || []).forEach((m, i) => {
        const kid = m.type === 'girl' || m.type === 'boy';
        const gender = m.type === 'woman' || m.type === 'girl' ? 'female' : 'male';
        human('m' + i, m.name || 'Family', 'member', { gender, age: kid ? 'kid' : 'adult', hairLen: gender === 'female' ? 'long' : 'short', hairColor: ['darkbrown', 'black', 'lightbrown', 'blonde'][i % 4], coat: MR.art ? MR.art.COATS[i % 8] : '#d9d4cc' });
      });
    }
    if (!opts.humansOnly) {
      const ec = a.extraCast || {};
      (ec.kids || []).forEach((k, i) => human('kid' + i, k.name || 'Kid', 'kid', { gender: k.gender === 'boy' ? 'male' : 'female', age: 'kid', hairLen: k.gender === 'boy' ? 'short' : 'medium', hairColor: 'lightbrown', coat: MR.art ? MR.art.COATS[(i + 3) % 8] : '#1f4a3a' }));
      ['dog', 'cat'].forEach((k) => {
        if (ec[k] && ec[k].enabled) list.push({ key: k, name: ec[k].name || (k === 'dog' ? 'Our Dog' : 'Our Cat'), role: 'pet', kind: k, breed: ec[k].breed, photo: photos[k] || null, ai: F.aiChar(draft, k) });
      });
    }
    return list;
  };

  // ---------- steps ----------
  F.steps = function (draft) {
    const a = draft.answers || {};
    const pr = F.preset(a.preset);
    const out = [{ key: 'preset', type: 'preset', title: 'Who is this movie for?' }];
    if (!a.preset) return out;
    STORY[pr.group].forEach((q) => out.push(q));
    out.push({ key: 'imagine', type: 'imagine', title: 'Imagine, that\u2019s you.' });
    out.push({ key: 'photos', type: 'photos', title: 'Add photos so the characters look just like you', sub: 'Clear, front-facing phone photos work best \u2014 we draw your characters straight from them.' });
    // like the reference, everyone without a photo gets a "Quick look" step (counted from the start, dropped once a photo is added)
    {
      F.cast(draft, { humansOnly: true }).forEach((c) => {
        if (!(draft.photos || {})[c.key]) out.push({ key: 'look_' + c.key, type: 'appearance', charKey: c.key, title: c.role === 'buyer' ? 'Quick look — how do you look?' : `Quick look — how does ${c.name} look?`, sub: 'Tap a few traits so we can draw your character accurately.' });
      });
    }
    out.push({ key: 'extraCast', type: 'cast', title: 'Who else belongs in the movie?', sub: 'Pets join for free. You can also include children as co-stars.' });
    out.push({ key: 'feel', type: 'choice', img: 'feel', title: 'How should your movie feel?', options: [opt('❤️', 'Romantic & deeply touching'), opt('🥹', 'Warm & nostalgic (happy tears)'), opt('😄', 'Lighthearted & funny'), opt('✨', 'Fairy-tale adventure')], values: ['romantic', 'nostalgic', 'funny', 'adventure'] });
    out.push({ key: 'world', type: 'choice', img: 'world', imgByValue: true, cards: true, title: 'Choose the world of your movie', options: [opt('🏘️', 'Snowy fairy-tale village', 'Lantern-lit cottages & gentle falling snow'), opt('🔥', 'Cozy timber cabin by the fire', 'Crackling hearth, glowing tree & candlelight'), opt('🛷', 'Starlit sleigh & North Pole magic', 'Northern lights, snowy pines & storybook wonder'), opt('✨', 'Twinkling winter city & market', 'Fairy lights, warm cafés & evening ice rink')], values: ['village', 'cabin', 'northpole', 'city'], preview: true });
    out.push({ key: 'mustHave', type: 'musthave', title: 'What’s a must-have in your movie?', sub: 'Tap an idea below or write anything personal — we weave it right into your story.' });
    out.push({ key: 'buyerName', type: 'text', title: 'And what’s your first name?', sub: 'So we can draw your character and put your name in the credits.', placeholder: 'Your first name', cta: 'Draw my characters for free', note: 'Free preview · No payment needed' });
    return out;
  };

  F.titleOf = (q, a) => (typeof q.title === 'function' ? q.title(a) : q.title);
  F.labelOf = (o, a) => (typeof o.label === 'function' ? o.label(a) : o.label);

  // ---------- story writer ----------
  const WORLD_TXT = {
    village: { place: 'a snowy fairy-tale village', detail: 'lantern-lit cottages', spot: 'the old stone bridge' },
    cabin: { place: 'a cozy timber cabin', detail: 'the crackling fire', spot: 'the frosted window' },
    northpole: { place: 'the starlit North Pole', detail: 'the dancing northern lights', spot: 'a moonlit sleigh' },
    city: { place: 'a twinkling winter city', detail: 'the glowing Christmas market', spot: 'the evening ice rink' },
  };
  const FEEL_TXT = {
    romantic: { tag: 'A love story written in snow', end: 'and under the falling snow, they promised each other a thousand more Christmases.' },
    nostalgic: { tag: 'Every memory, wrapped in light', end: 'and every memory glowed a little brighter than the lights on the tree.' },
    funny: { tag: 'A holly jolly comedy of errors', end: 'and nobody — absolutely nobody — mentioned the gingerbread incident again.' },
    adventure: { tag: 'A magical Christmas adventure', end: 'and somewhere far above, a sleigh bell rang just for them.' },
  };
  const lc = (s) => (s ? String(s).charAt(0).toLowerCase() + String(s).slice(1) : '');

  F.story = function (draft) {
    const a = draft.answers || {};
    const pr = F.preset(a.preset);
    const w = WORLD_TXT[a.world] || WORLD_TXT.village;
    const f = FEEL_TXT[a.feel] || FEEL_TXT.romantic;
    const R = a.recipientName || 'our star';
    const B = a.buyerName || 'me';
    const P = F.pron(a);
    const cast = F.cast(draft);
    const pets = cast.filter((c) => c.role === 'pet');
    const petLine = pets.length ? ` ${pets.map((p) => p.name).join(' and ')} ${pets.length > 1 ? 'tumble' : 'tumbles'} through the snow beside them.` : '';
    const must = (a.mustHave || '').trim();
    let title, ch;
    if (pr.group === 'partner') {
      title = `${R} & ${B}`;
      ch = [
        ['How It Began', `It started ${lc(a.howMet || 'by pure chance')}. ${B} noticed ${lc(a.impression || 'that unforgettable smile')} — and the world went quiet.`, `Snow drifts over ${w.place}. Our story opens on the day ${R} and ${B} first met — ${lc(a.howMet || 'by pure chance')}. One look was enough: ${lc(a.impression || 'that unforgettable smile')}.`],
        ['Falling Slowly', `${a.years || 'Years'} later, they still choose each other — every single day.`, `Seasons turn. Over ${lc(a.years || 'the years')} together, the two of them build a life of small moments: shared coffees, long walks past ${w.detail}, and a home that feels like Christmas all year.${petLine}`],
        ['The Little Things', `${R} ${a.quirk ? lc(a.quirk) : 'has a way of making ordinary days magical'}. ${B} wouldn't change a thing.`, `We follow a perfectly ordinary December day — and the tiny habit that makes ${B} smile: ${R} ${a.quirk ? lc(a.quirk) : 'humming carols while wrapping gifts'}.`],
        ['Christmas Eve', `What ${B} loves most? ${a.loveMost || 'Everything'}.`, `On Christmas Eve, lights flicker on across ${w.place}. ${B} remembers what they love most: ${lc(a.loveMost || 'everything about this life together')}.`],
        ['A Secret Surprise', must ? `${B} has a surprise planned — ${must}.` : `${B} has been planning a surprise for weeks…`, `At ${w.spot}, ${B} reveals the surprise: ${must || 'a tiny wrapped box and a handwritten note'}. ${R} laughs, then cries, then laughs again.`],
        ['Forever, Merry', `${f.end.charAt(0).toUpperCase() + f.end.slice(1)}`, `As bells ring out, ${R} and ${B} dance beneath the falling snow — ${f.end}`],
      ];
    } else if (pr.group === 'child') {
      title = `${R}'s Christmas Wish`;
      const ob = a.obsession || 'magic & fairy tales';
      ch = [
        ['The Night Before', `In ${w.place}, ${R} couldn't sleep — something magical was in the air.`, `It's the night before Christmas and ${R} (${a.age || 'just the right age'}) peeks out the window of ${w.place}. Snowflakes swirl. Something is coming.`],
        ['A Tiny Visitor', `A glowing snowflake whispers: “${R}, we need your help!”`, `A talking snowflake lands on the windowsill. Christmas is in trouble — and only a child who loves ${lc(ob)} can save it.${petLine}`],
        ['Into the Snow', `Brave as ever, ${R} sets off past ${w.detail}.`, `Wrapped in a red coat, ${R} sets off across the snow. Along the way ${P.s} meets creatures straight out of ${lc(ob)}.`],
        ['The Big Moment', `${R} shows the world ${P.p} superpower: ${lc(a.proud || 'a kind heart')}.`, `When everything seems lost, ${R} saves the day by simply being ${P.o}self — ${lc(a.proud || 'having such a kind heart')}.`],
        ['Christmas Is Saved', must ? `And as a reward… ${must}!` : `The whole village cheers for ${R}!`, `The lights blaze back to life. Everyone cheers. ${must ? 'There, waiting, is ' + must + '.' : 'Santa himself tips his hat.'}`],
        ['Home Again', `Back in bed, ${R} smiles — ${f.end}`, `${R} wakes up at home on Christmas morning. Was it a dream? A tiny snowflake on the pillow says otherwise — ${f.end}`],
      ];
    } else if (pr.group === 'parent' || pr.group === 'couple') {
      const couple = pr.group === 'couple';
      const R2 = a.recipient2Name || (pr.senior ? 'Grandpa' : 'Dad');
      const who = couple ? `${R} & ${R2}` : R;
      const FROM = { daughter: 'your daughter', son: 'your son', kids: 'your kids', grandkids: 'your grandkids' };
      const from = FROM[a.from] || B;
      const power = a.superpower || a.loveMost || 'Warmest hugs & wisest advice';
      const memory = a.memory || 'Childhood holidays together';
      title = couple ? `${R} & ${R2}` : `Our ${R}`;
      ch = [
        [couple ? 'Once Upon a Time' : 'Where It All Began', couple ? `Long ago, in ${w.place}, two hearts found each other.` : `Every Christmas story in this family starts with ${R}.`, couple ? `Our story opens long ago: a young ${R} and ${R2}, meeting for the very first time as snow falls over ${w.place}.` : `Snow drifts over ${w.place}. We open on ${R}, the heart of every Christmas this family has ever had.`],
        ['A Superpower', `${who}'s superpower? ${power}.`, `Every family has a hero. Ours has ${who} — and a superpower nobody can match: ${lc(power)}.${petLine}`],
        ['The Memory', `The memory that had to be in the movie: ${lc(memory)}.`, `We drift back in time to ${lc(memory)} — the moment ${from} still talks about every December.`],
        ['The Little Things', `It's the little things that make ${who} unforgettable.`, `A perfectly ordinary December day at home, ${w.detail} glowing — and all the small details that make ${who} who ${couple ? 'they are' : P.s + (P.s === 'they' ? ' are' : ' is')}.`],
        ['A Gift', must ? `One more thing — ${must}.` : `${B} has something to say.`, `At ${w.spot}, ${B} steps forward on behalf of ${from}: thank you, for everything. ${must ? 'And of course — ' + must + '.' : ''}`],
        ['Merry Christmas', `This one is for you, ${who} — ${f.end}`, `Under ${w.detail}, everyone raises a toast to ${who} — ${f.end}`],
      ];
    } else if (pr.group === 'friend') {
      const moment = a.moment || a.adventure || 'Laughing until our sides hurt';
      title = `${R} & ${B}: Best Friends`;
      ch = [
        ['The Day We Met', `Some friendships just click. This is one of them.`, `A flashback to where it all started — and the moment ${R} and ${B} just clicked.`],
        ['That Smile', `The moment that always brings a smile: ${lc(moment)}.`, `A montage of chaos and joy, starring ${lc(moment)}.${petLine}`],
        ['The Snow Day', `${w.place.charAt(0).toUpperCase() + w.place.slice(1)} — and a snowball fight for the ages.`, `Christmas week in ${w.place}. A snowball fight escalates. Nobody wins. Everybody laughs.`],
        ['Real Friends', `When it matters, ${R} shows up.`, `When things get hard, ${R} shows up — because that's what friends do.`],
        ['The Gift', must ? `${B} has one more surprise: ${must}.` : `${B} has one more surprise…`, `At ${w.spot}, ${B} hands over the perfect gift: ${must || 'this very movie'}.`],
        ['Cheers to Us', `To many more Christmases — ${f.end}`, `Two mugs of cocoa clink — ${f.end}`],
      ];
    } else {
      const fam = a.familyName ? `The ${a.familyName} Family` : 'Our Family';
      const names = (a.members || []).map((m) => m.name).filter(Boolean);
      const moment = a.moment || a.loveMost || 'Laughing until our sides hurt';
      title = `${fam} Christmas`;
      ch = [
        ['Meet the Family', `Meet ${names.length ? names.join(', ') : fam}.`, `Snow falls over ${w.place} as we meet ${names.length ? 'the family: ' + names.join(', ') : fam}.${petLine}`],
        ['That Smile', `The moment that always brings a smile: ${lc(moment)}.`, `A warm look back at the year — and the moment everyone remembers: ${lc(moment)}.`],
        ['The Tradition', `Every Christmas, the same beautiful chaos.`, `It wouldn't be Christmas without the big dinner, the music and everyone talking at once.`],
        ['A Little Chaos', 'Of course, not everything goes to plan…', `The tree tips. The cookies burn. Someone sits on a present. Nobody minds.`],
        ['The Surprise', must ? `And then — ${must}!` : 'And then, a knock at the door…', `${must ? must + ' — just as promised.' : 'A mysterious visitor in red leaves a gift on the doorstep.'}`],
        ['Together', `${fam} — ${f.end}`, `Everyone squeezes onto the sofa under ${w.detail} — ${f.end}`],
      ];
    }
    const chapters = ch.map(([t, line, text]) => ({ title: t, line, text }));
    const starring = cast.map((c) => c.name);
    const credits = [
      { h: 1, t: 'STARRING' }, ...starring.map((s) => ({ t: s })), { t: ' ' },
      { h: 1, t: 'WRITTEN WITH LOVE BY' }, { t: a.buyerName || 'You' }, { t: ' ' },
      ...(must ? [{ h: 1, t: 'FEATURING' }, { t: must }, { t: ' ' }] : []),
      { h: 1, t: 'MUSIC' }, { t: '“Jingle Bells” (J. Pierpont, 1857)' }, { t: ' ' },
      { h: 1, t: 'FILMED ON LOCATION IN' }, { t: w.place.replace(/^a |^the /, '').replace(/^\w/, (m) => m.toUpperCase()) }, { t: ' ' },
      { t: 'Merry Christmas ❤' },
    ];
    const ai = (draft.ai || {}).script || {};
    if (ai.status === 'done' && ai.data && (ai.data.chapters || []).length) {  // written by our AI writer after payment
      return { title, tagline: ai.data.tagline || f.tag, logline: ai.data.logline || ai.data.chapters[0].text, chapters: ai.data.chapters, credits, ai: true };
    }
    return { title, tagline: f.tag, logline: chapters[0].text, chapters, credits };
  };

  // Title the buyer may have changed on the poster screen ("Change title")
  F.title = (draft) => ((draft.answers || {}).movieTitle || '').trim() || F.story(draft).title;
  // Cover art: the AI poster once the backend makes one (draft.posterArt), else the world's artwork
  // 5 cover backgrounds per world (/assets/covers/<world>-1..5.jpg); the buyer picks one on the poster screen
  F.COVER_COUNT = 5;
  F.coverList = (draft) => { const w = (draft.answers || {}).world || 'village'; return Array.from({ length: F.COVER_COUNT }, (_, i) => `/assets/covers/${w}-${i + 1}.jpg`); };
  F.coverIndex = (draft) => Math.min(F.COVER_COUNT, Math.max(1, +((draft.answers || {}).cover) || 1));
  // AI (Gemini, made on our server): drawn characters + a poster per cover, when ready
  F.aiChar = (draft, key) => { const s = ((draft.ai || {}).chars || {})[key]; return s && s.status === 'done' ? s.url : null; };
  F.aiPoster = (draft, i) => { const a = draft.answers || {}; const s = ((draft.ai || {}).posters || {})[`${a.world || 'village'}-${i}`]; return s && s.status === 'done' ? s.url : null; };
  F.coverArt = (draft) => F.aiPoster(draft, F.coverIndex(draft)) || F.coverList(draft)[F.coverIndex(draft) - 1];
  // Poll the draft until test(draft) is true (AI jobs run in the background on the server)
  F.waitFor = async (id, test, ms) => {
    const end = Date.now() + (ms || 120000);
    let d = null;
    while (Date.now() < end) {
      try { d = (await MR.api('GET', '/api/drafts/' + id)).draft; if (test(d)) return d; } catch (e) {}
      await new Promise((r) => setTimeout(r, 2500));
    }
    return d;
  };
  F.names = (list) => (list.length > 1 ? list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1] : list[0] || '');

  // Script view: scenes expanded with shot directions
  F.script = function (draft) {
    const s = F.story(draft);
    const shots = ['WIDE — slow push in through falling snow', 'MEDIUM — warm candlelight, soft focus', 'CLOSE-UP — a small smile, twinkling bokeh', 'WIDE — lights flicker on across the scene', 'MEDIUM — gentle handheld, music swells', 'AERIAL — rising above the snowy rooftops'];
    return s.chapters.map((c, i) => ({ heading: `Scene ${i + 1} · ${c.title}`, shot: c.shot || shots[i % shots.length], action: c.text, narration: c.line }));
  };
})();
