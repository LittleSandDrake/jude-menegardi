{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(pointer: fine)').matches;
  const PHONE = matchMedia('(max-aspect-ratio: 1/1), (max-width: 700px)');

  const DEFAULT = {
    nome: 'Jude Menegardi',
    sottotitolo: 'la donna pirata',
    foto_copertina: 'assets/foto-prologo.webp',
    bio: "Jude Menegardi, per tutti la “Donna Pirata”. Cantautrice e chitarrista diplomata al liceo musicale di Parma prosegue gli studi tra accademie e master, passando anche per Area Sanremo e Amici. Nella sua musica mostra due anime, Giulia è sensibile e introspettiva mentre La Donna Pirata ribelle pronta a lottare per la propria libertà.",
    ritratto: '',
    uscita: { titolo: "Parco Immagine", spotify: 'https://open.spotify.com/intl-it/artist/33Dut5UKh6cmlMeTKf6f8k', apple_music: 'https://music.apple.com/it/artist/jude-menegardi/1424530156', deezer: 'https://www.deezer.com/it/artist/49925972', amazon_music: 'https://music.amazon.com/artists/B07GBJVJZ7/jude-menegardi', beatport: 'https://www.beatport.com/it/artist/jude-menegardi/1299024', tidal: 'https://tidal.com/artist/jude-menegardi/15093776', youtube: 'https://www.youtube.com/@judemenegardithepirate' },
    concerti: Array.from({ length: 6 }, () => ({ data: '', locale: '', citta: '', mappa: '' })),
    email: 'la-tua-email@esempio.it',
    social: { instagram: 'https://www.instagram.com/jude_the_pirate/', facebook: 'https://www.facebook.com/Jude.Menegardi' }
  };


  // the scenes, in sailing order; id is also the #hash; x is the stop on the route bar (0–1000)
  const SCENES = [
    { id: 'prologo', icon: 'star', t: 'Prologo', s: 'benvenuti', bg: 'assets/06a-approdo.webp', focus: '62% 55%', fx: '74%', side: 'l', med: '74% 62%', x: 100 },
    { id: 'covo', n: 'I', t: 'Biografia', s: 'la sua storia', go: 'Scopri le canzoni', bg: 'assets/06b-covo.webp', focus: '30% 55%', fx: '34%', side: 'r', med: '38% 58%', x: 300 },
    { id: 'canzoni', n: 'II', t: 'Canzoni', s: 'la sua musica', go: 'Scopri le date', bg: 'assets/06c-baia.webp', focus: '30% 60%', fx: '84%', side: 'r', med: '30% 72%', x: 500 },
    { id: 'date', n: 'III', t: 'Date', s: 'i concerti', go: 'Contatti', bg: 'assets/06d-arcipelago.webp', focus: '40% 55%', fx: '46%', side: 'r', med: '52% 52%', x: 700 },
    { id: 'tesoro', n: 'IV', t: 'Contatti', s: 'scrivi al capitano', go: 'Ricomincia lo spettacolo', bg: 'assets/06e-tesoro.webp', focus: '62% 60%', fx: '56%', side: 'l', med: '50% 66%', x: 900 }
  ];
  const SC = Object.fromEntries(SCENES.map(s => [s.id, s]));
  const nextOf = id => SCENES[(SCENES.findIndex(s => s.id === id) + 1) % SCENES.length];
  const RY = 42; // height of the route line on the bar, in 0–100

  const state = { cur: null, busy: false, len: 0, stopLen: {}, open: false, data: DEFAULT };
  let idle = [];

  // ---------- small helpers ----------
  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v; // only ever static markup from this file
      else if (k === 'style') for (const [sk, sv] of Object.entries(v)) { if (sk.startsWith('--')) el.style.setProperty(sk, sv); else el.style[sk] = sv; }
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
    return el;
  }
  // the frame takes the proportions of the photo she uploads (kept between 5:8 and square)
  function fitPoster(img) {
    const r = img.naturalWidth / img.naturalHeight;
    if (r) img.parentElement.style.setProperty('--r', Math.min(1, Math.max(0.62, r)).toFixed(4));
  }
  const web = u => { try { const x = new URL(String(u || '')); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch (e) { return ''; } };
  // photos: a full web address, or a file in the site (as the editing panel saves it, e.g. /assets/uploads/foto.jpg)
  const img = u => {
    const t = String(u || '').trim();
    if (/^https?:/i.test(t)) return web(t);
    if (!t || t.includes('..') || /^[a-z]+:/i.test(t) || !/\.(jpe?g|png|webp|avif|gif)$/i.test(t)) return '';
    return t.replace(/^\/+/, '').replace(/ /g, '%20'); // relative, so it also works before the domain is connected
  };
  // where her music can be heard, in the order shown on the playbill
  const PLATFORMS = [['spotify', 'Spotify'], ['apple_music', 'Apple Music'], ['deezer', 'Deezer'], ['amazon_music', 'Amazon Music'], ['beatport', 'Beatport'], ['tidal', 'Tidal'], ['youtube', 'YouTube']];
  // until she pastes her own page, each plaque opens the platform's home page
  const HOME = { Spotify: 'https://open.spotify.com/', 'Apple Music': 'https://music.apple.com/', Deezer: 'https://www.deezer.com/', 'Amazon Music': 'https://music.amazon.it/',
    Beatport: 'https://www.beatport.com/', Tidal: 'https://tidal.com/', YouTube: 'https://www.youtube.com/', Instagram: 'https://www.instagram.com/', Facebook: 'https://www.facebook.com/' };
  const tag = (label, u) => h('a', { class: 'tag', href: web(u) || HOME[label], target: '_blank', rel: 'noopener', 'aria-label': label + ' (si apre in una nuova scheda)' }, label);
  const k = t => h('p', { class: 'k', text: t });
  const t2 = t => h('h2', { class: 't2', text: t });
  const p = t => h('p', { class: 'p', text: t });
  const str = (v, d) => (typeof v === 'string' && v.trim() ? v.trim() : d);
  function nextBtn(id) {
    const n = nextOf(id), own = SCENES.find(s => s.id === id).go;
    const label = own || (n.id === 'prologo' ? 'Ricomincia lo spettacolo' : `Salpa verso ${n.t}`);
    return h('button', { class: own ? 'back go' : 'back', type: 'button', onclick: () => go(n.id) }, label);
  }

  // ---------- playbills ----------
  // a date typed as 2027-01-12 (as the panel's calendar saves it) shows as "12 Gennaio"
  const MESI = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
  function giornoMese(v) {
    const t = str(v, '');
    const m = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m && +m[2] >= 1 && +m[2] <= 12 ? `${+m[3]} ${MESI[+m[2] - 1]}` : t;
  }
  function ticket(c, i) {
    const locale = str(c.locale, ''), citta = str(c.citta, '');
    const dove = [locale, citta].filter(Boolean).join(' - ');
    // the map opens the venue on Google Maps, unless she pastes a map link of her own
    const mappa = web(c.mappa) || (dove ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([locale, citta].filter(Boolean).join(', ')) : 'https://www.google.com/maps');
    return h('div', { class: 'tix' },
      h('span', { class: 'tix-n' }, h('small', { text: 'N°' }), h('b', { text: String(i + 1).padStart(2, '0') })),
      h('span', { class: 'tix-m' },
        h('b', { class: 'tix-d', text: giornoMese(c.data) || 'GG Mese' }),
        h('span', { class: 'tix-l', text: dove || 'Locale - Città' }),
        h('a', { class: 'tix-a', href: mappa, target: '_blank', rel: 'noopener', 'aria-label': 'Mappa del concerto (si apre in una nuova scheda)' }, 'Mappa')));
  }
  function billBody(id, d) {
    switch (id) {
      case 'prologo': {
        const src = img(d.foto_copertina);
        return [h('p', { class: 'kbig', text: 'Stasera in scena' }), h('h1', { class: 't1', text: d.nome }), h('p', { class: 'sub', text: d.sottotitolo }),
          h('div', { class: 'poster' }, src ? h('img', { src, alt: d.nome, onload: e => fitPoster(e.target) }) : 'Qui la foto in scena'),
          h('div', { class: 'salpa-wrap' }, h('button', { class: 'salpa', type: 'button', onclick: () => go('covo') }, h('span', { text: 'Salpa' })))];
      }
      case 'covo': {
        const src = img(d.ritratto);
        // the space under the title stays empty until she writes her biography
        return [k('Atto I · Biografia'), t2('Biografia'),
          h('div', { class: 'bio' }, src ? h('div', { class: 'cameo' }, h('img', { src, alt: 'Ritratto di ' + d.nome })) : null, d.bio ? p(d.bio) : null),
          nextBtn(id)];
      }
      case 'canzoni': {
        const u = d.uscita || {};
        return [k('Atto II · Canzoni'), t2('Canzoni'),
          h('div', { class: 'rel-area' },
            h('div', { class: 'scroll' }, h('div', { class: 'sc-in' },
              h('p', { class: 'sc-k', text: 'Ultima uscita' }), h('p', { class: str(u.titolo, DEFAULT.uscita.titolo).length > 34 ? 'rel long' : 'rel', text: str(u.titolo, DEFAULT.uscita.titolo) }))),
            h('div', { class: 'tags' }, PLATFORMS.map(([key, label]) => tag(label, u[key])))),
          nextBtn(id)];
      }
      case 'date': {
        const list = Array.isArray(d.concerti) ? d.concerti.filter(c => c && typeof c === 'object') : [];
        // the tickets scroll inside the playbill; title and button stay in place
        return [k('Atto III · Date'), t2('Prossimi concerti'),
          list.length ? h('div', { class: 'tixs', tabindex: '0', 'aria-label': 'Elenco dei concerti' }, list.slice(0, 40).map(ticket)) : h('div', { class: 'tixs' }, p('Nuove date in arrivo.')), nextBtn(id)];
      }
      case 'tesoro': {
        const mail = str(d.email, '');
        const ok = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(mail);
        const s = d.social || {};
        return [k('Atto IV · Contatti'), t2('Contatta il capitano'),
          h('div', { class: 'contact' }, p('Per concerti, eventi e collaborazioni scrivimi:'),
            ok ? h('a', { class: 'mail', href: 'mailto:' + mail, text: mail }) : h('span', { class: 'mail', text: mail }),
            h('div', { class: 'tags' }, tag('Instagram', s.instagram), tag('Facebook', s.facebook))),
          nextBtn(id)];
      }
    }
    return [];
  }

  // ---------- building the stage ----------
  function buildScenes(d) {
    const op = $('#opening');
    for (const s of SCENES.slice().reverse()) {
      const sec = h('section', { class: 'scene', id: 'sc-' + s.id, 'data-id': s.id, 'aria-label': `${s.t}: ${s.s}`, 'aria-hidden': 'true' },
        h('div', { class: 'bd', style: { backgroundImage: `url(${s.bg})`, '--pos': s.focus, '--fx': s.fx } }),
        h('div', { class: 'slot ' + s.side + ' big' }, h('article', { class: 'bill' }, h('div', { class: 'bi' }, billBody(s.id, d)))));
      sec.inert = true;
      op.prepend(sec);
    }
  }

  function buildCurtains() {
    const N = 10, gap = 0.6, sw = 100 / N + gap;
    for (const c of $$('.cur')) {
      for (let i = 0; i < N; i++) {
        const inner = h('i', { style: { width: (100 / sw) * 100 + '%', left: (-i * (100 / N) / sw) * 100 + '%' } });
        c.append(h('div', { class: 'strip', style: { left: i * (100 / N) + '%', width: sw + '%' } }, inner));
      }
    }
    // how tightly the fabric bunches at the sides when open: tighter on phones, where the stage is narrow
    state.openX = i => -i * ((100 / N) / sw) * (1 - (PHONE.matches ? 0.1 : 0.17)) * 100;
    PHONE.addEventListener('change', () => {
      if (state.open) for (const set of strips()) gsap.set(set, { xPercent: i => state.openX(i) });
    });
  }

  // the route bar: a wavy dotted line through the five stops, the ship on it
  function buildRoute() {
    const NS = 'http://www.w3.org/2000/svg';
    const pts = [];
    for (let x = 20; x <= 980; x += 5) pts.push(`${x} ${(RY + 7 * Math.sin((x - 100) / 200 * 2 * Math.PI)).toFixed(2)}`);
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'rt-route'); svg.setAttribute('viewBox', '0 0 1000 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', 'M' + pts.join(' L'));
    path.id = 'rtPath';
    svg.append(path);
    const rt = $('#rtIn');
    rt.append(svg);
    for (const s of SCENES) {
      rt.append(h('button', { class: 'st', type: 'button', 'data-id': s.id, 'aria-label': s.n ? `Atto ${s.n}, ${s.t}: ${s.s}` : `Prologo: ${s.s}`, style: { left: s.x / 10 + '%' }, onclick: () => go(s.id) },
        h('span', { class: 'st-med', style: { backgroundImage: `url(${s.bg})`, backgroundPosition: s.med } }),
        h('span', { class: 'st-lab' }, h('b', { text: s.n ? `Atto ${s.n}` : 'Prologo' }))));
    }
    rt.append(h('div', { class: 'rt-ship', id: 'rtShip', 'aria-hidden': 'true' },
      h('div', { class: 'so' }, h('div', { class: 'sf' }, h('img', { src: 'assets/13-nave.webp', alt: '' })))));
  }

  function buildFootlights() {
    const f = $('#foot');
    for (let i = 0; i < 7; i++) f.append(h('img', { src: 'assets/12-luce.webp', alt: '' }));
  }

  // ---------- the ship ----------
  function measureStops() {
    const path = $('#rtPath');
    const L = path.getTotalLength();
    for (const s of SCENES) {
      let best = 0, bd = Infinity;
      for (let l = 0; l <= L; l += 1) {
        const d = Math.abs(path.getPointAtLength(l).x - s.x);
        if (d < bd) { bd = d; best = l; }
      }
      state.stopLen[s.id] = best;
    }
  }
  function placeShip(l) {
    const pt = $('#rtPath').getPointAtLength(l);
    const s = $('#rtShip');
    s.style.left = pt.x / 10 + '%';
    s.style.top = pt.y + '%';
    state.len = l;
  }
  function follow() {
    const bar = $('#rotta');
    if (bar.scrollWidth <= bar.clientWidth + 2) return;
    const s = $('#rtShip');
    bar.scrollLeft = s.offsetLeft - bar.clientWidth / 2;
  }
  function sail(id) {
    const to = state.stopLen[id];
    if (to == null || Math.abs(to - state.len) < 1) return Promise.resolve();
    const dir = to > state.len ? 1 : -1;
    const dur = RM ? 0 : Math.min(2.4, Math.max(0.9, Math.abs(to - state.len) / 260));
    const o = { l: state.len };
    gsap.to('#rtShip .sf', { scaleX: dir, duration: RM ? 0 : 0.35, ease: 'power2.out' });
    gsap.to('#rtShip', { '--side': -dir, duration: RM ? 0 : Math.min(1, dur * 0.6), ease: 'sine.inOut' });
    return new Promise(res => {
      gsap.to(o, { l: to, duration: dur, ease: 'power1.inOut', onUpdate() { placeShip(o.l); follow(); }, onComplete: res });
    });
  }
  function markHere(id) {
    for (const b of $$('.st')) {
      const on = b.dataset.id === id;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    }
  }

  // ---------- the ship's wheel shown while the curtain is closed ----------
  let spin = null;
  function wheelIn() {
    const w = $('#wheel');
    gsap.killTweensOf(w);
    if (!spin && !RM) spin = gsap.to('#wheel > *', { rotation: '+=360', duration: 1.8, ease: 'none', repeat: -1, transformOrigin: '50% 50%' });
    gsap.fromTo(w, { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: RM ? 0 : 0.5, ease: 'back.out(1.5)' });
  }
  function wheelOut() {
    const w = $('#wheel');
    gsap.to(w, { opacity: 0, scale: 0.85, duration: RM ? 0 : 0.35, ease: 'power1.in', onComplete: () => { if (spin) { spin.kill(); spin = null; } } });
  }

  // ---------- curtains ----------
  const strips = () => [$$('.cur.l .strip'), $$('.cur.r .strip')];
  function closeCurtains() {
    state.open = false;
    const tl = gsap.timeline();
    if (RM) { tl.set(strips().flat(), { xPercent: 0, skewX: 0 }).set('.cur', { '--fold': 0 }).call(wheelIn); return tl; }
    for (const set of strips()) tl.to(set, { xPercent: 0, duration: 1.05, ease: 'power2.inOut', stagger: { each: 0.03, from: 'end' } }, 0);
    tl.to('.cur', { '--fold': 0, duration: 0.8, ease: 'power1.in' }, 0.25)
      .to(strips().flat(), { skewX: 1.6, duration: 0.16, ease: 'sine.out', yoyo: true, repeat: 1 }, 1.1)
      .call(wheelIn, null, 0.75);
    return tl;
  }
  function openCurtains(onStart) {
    state.open = true;
    const tl = gsap.timeline();
    if (RM) { tl.call(wheelOut); for (const set of strips()) tl.set(set, { xPercent: i => state.openX(i) }); tl.set('.cur', { '--fold': 1 }); if (onStart) tl.call(onStart); return tl; }
    tl.call(wheelOut, null, 0);
    for (const set of strips()) {
      tl.to(set, { xPercent: i => state.openX(i), duration: 1.3, ease: 'power3.inOut', stagger: { each: 0.035, from: 'end' } }, 0.2);
      tl.to(set, { skewX: -4, duration: 0.6, ease: 'sine.inOut', yoyo: true, repeat: 1, stagger: { each: 0.035, from: 'end' } }, 0.2);
    }
    tl.to('.cur', { '--fold': 1, duration: 1, ease: 'power1.out' }, 0.45);
    if (onStart) tl.call(onStart, null, 0.45);
    return tl;
  }

  // ---------- scenes ----------
  function show(id) {
    for (const t of idle) t.kill();
    idle = [];
    for (const s of $$('.scene')) {
      const on = s.dataset.id === id;
      s.classList.toggle('on', on);
      s.setAttribute('aria-hidden', on ? 'false' : 'true');
      s.inert = !on;
    }
    markHere(id);
    const sec = $('#sc-' + id);
    if (!RM) idle.push(gsap.fromTo($('.bd', sec), { scale: 1.09 }, { scale: 1, duration: 16, ease: 'power2.out' }));
    const bill = $('.bill', sec);
    if (bill) {
      gsap.killTweensOf(bill);
      const lift = bill.getBoundingClientRect().bottom - $('#opening').getBoundingClientRect().top + 40;
      gsap.set(bill, { y: RM ? 0 : -lift, rotation: 0 });
      $('.bi', sec).scrollTop = 0;
    }
    const s = SC[id];
    $('#live').textContent = `${s.t}: ${s.s}`;
    document.title = id === 'prologo' ? `${state.data.nome} · ${state.data.sottotitolo}` : `${s.t} · ${state.data.nome}`;
  }
  function dropBill(id) {
    const bill = $('#sc-' + id + ' .bill');
    if (!bill || RM) return;
    const tl = gsap.timeline();
    tl.to(bill, { y: 0, duration: 1.15, ease: 'back.out(1.1)' })
      .fromTo(bill, { rotation: 2.6 }, { rotation: 0, duration: 2.4, ease: 'elastic.out(1, 0.28)' }, '-=0.5')
      .to(bill, { rotation: 0.45, duration: 1.6, ease: 'sine.inOut' })
      .to(bill, { rotation: -0.45, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    idle.push(tl);
  }

  async function go(id) {
    if (state.busy || !SC[id] || id === state.cur) return;
    state.busy = true;
    try {
      markHere(id);
      await Promise.all([sail(id), closeCurtains()]);
      state.cur = id;
      if (location.hash.slice(1) !== id) location.hash = id;
      show(id);
      await new Promise(r => setTimeout(r, RM ? 0 : 850)); // the wheel turns while the scene changes
      await openCurtains(() => dropBill(id));
    } finally {
      state.busy = false;
    }
  }

  // ---------- ambient motion ----------
  function ambient() {
    if (RM) return;
    gsap.to('.wv.a', { xPercent: 2.5, yPercent: -6, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    gsap.to('.wv.b', { xPercent: -2.5, yPercent: 5, duration: 2.1, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    gsap.to('.glow', { opacity: 'random(0.82, 1)', duration: 0.18, ease: 'none', repeat: -1, repeatRefresh: true });
    gsap.fromTo('#rtShip img', { rotation: -2.5, y: '0%' }, { rotation: 2.5, y: '-5%', duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    gsap.to('.rt-route path', { strokeDashoffset: -32, duration: 2, ease: 'none', repeat: -1 });
    if (FINE) {
      const th = $('#theatre');
      const bx = gsap.quickTo('.bd', 'x', { duration: 0.9, ease: 'power3' });
      const by = gsap.quickTo('.bd', 'y', { duration: 0.9, ease: 'power3' });
      const wx = gsap.quickTo('.waves', 'x', { duration: 0.9, ease: 'power3' });
      th.addEventListener('pointermove', e => {
        const r = th.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
        bx(-nx * 18); by(-ny * 10); wx(nx * 26);
      });
      th.addEventListener('pointerleave', () => { bx(0); by(0); wx(0); });
    }
  }

  // ---------- start ----------
  function preload(list) {
    const bar = $('#loaderBar');
    let done = 0;
    return Promise.all(list.map(src => new Promise(res => {
      const im = new Image();
      im.onload = im.onerror = () => { done++; bar.style.width = (done / list.length * 100) + '%'; res(); };
      im.src = src;
    })));
  }
  async function loadContent() {
    try {
      const r = await fetch('content.json', { cache: 'no-store' });
      if (!r.ok) return DEFAULT;
      const j = await r.json();
      const d = Object.assign({}, DEFAULT, j);
      for (const key of ['nome', 'sottotitolo', 'bio', 'email']) d[key] = str(d[key], DEFAULT[key]);
      return d;
    } catch (e) { return DEFAULT; }
  }

  async function start() {
    const assets = ['f-crest', 'f-band', 'f-shaft', 'f-cap', 'f-base', 'f-mold-h', 'f-mold-v', 'f-sill', 'rotta', '02-sipario', '03-mantovana', '06a-approdo', '06b-covo', '06c-baia', '06d-arcipelago', '06e-tesoro', '07-onde', '10-locandina', '11-biglietto', '12-luce', '13-nave', '14-salpa', '15-timone', '16-pergamena', '17-targhetta', 'f-cornice', 'foto-prologo'].map(n => `assets/${n}.webp`);
    const [d] = await Promise.all([loadContent(), preload(assets), Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2500))])]);
    state.data = d;
    buildScenes(d);
    buildCurtains();
    buildRoute();
    buildFootlights();
    measureStops();

    const first = SC[location.hash.slice(1)] ? location.hash.slice(1) : 'prologo';
    state.cur = first;
    placeShip(state.stopLen[first]);
    follow();
    ambient();
    wheelIn();
    show(first);
    $('#loader').classList.add('done');
    state.busy = true;
    await new Promise(r => setTimeout(r, RM ? 0 : 1100));
    await openCurtains(() => dropBill(first));
    state.busy = false;

    addEventListener('hashchange', () => { const id = location.hash.slice(1); if (SC[id]) go(id); });
  }

  start();
}
