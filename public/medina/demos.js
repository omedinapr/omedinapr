/* Interactive demos built on REAL app screens (sample data, names blurred).
   Each step is a real screenshot; hotspot buttons sit exactly on the real controls; a pulsing hint shows the next click.
   ShipLeap's selected-rate state is drawn with ShipLeap's own CSS values (ns-rate.is-selected). No network calls. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pct = (box, W, H) => `left:${box[0] / W * 100}%;top:${box[1] / H * 100}%;width:${box[2] / W * 100}%;height:${box[3] / H * 100}%`;

  function player(root, cfg) {
    const { W, H, brand } = cfg;
    root.style.setProperty('--ratio', `${W} / ${H}`);
    root.innerHTML = `
      <div class="app-bar"><i></i><i></i><i></i><b>${cfg.title}</b><span class="demo-tag">Demo · sample data</span></div>
      <div class="stage" style="--hint:${brand}"><img class="shot a" alt="" decoding="async"><img class="shot b" alt="" decoding="async" aria-hidden="true"><div class="layer"></div></div>
      <div class="cap"><p class="cap-t" aria-live="polite"></p><div class="cap-b"><button type="button" class="cap-btn ghost" data-restart>Restart</button><button type="button" class="cap-btn" data-next>Next step →</button></div></div>`;
    const stage = $('.stage', root), layer = $('.layer', root), cap = $('.cap-t', root);
    const imgs = [$('.shot.a', root), $('.shot.b', root)];
    let front = 0, state = null, ctx = {};
    const src = name => ({ src: `/medina/assets/demo/${name}.webp`, srcset: `/medina/assets/demo/${name}-${W}.webp ${W}w, /medina/assets/demo/${name}.webp ${W * 2}w` });
    const preload = names => names.forEach(n => { const i = new Image(); i.sizes = '(max-width: 760px) 100vw, 1070px'; const s = src(n); i.srcset = s.srcset; i.src = s.src; });
    async function show(name, alt) {
      const back = imgs[1 - front], s = src(name);
      if (imgs[front].dataset.n === name) { imgs[front].alt = alt; return; }
      back.sizes = '(max-width: 760px) 100vw, 1070px'; back.srcset = s.srcset; back.src = s.src; back.alt = alt; back.dataset.n = name;
      try { await back.decode(); } catch (e) {}
      back.classList.add('on'); back.removeAttribute('aria-hidden');
      imgs[front].classList.remove('on'); imgs[front].setAttribute('aria-hidden', 'true'); imgs[front].alt = '';
      front = 1 - front;
    }
    function go(id, extra = {}) {
      Object.assign(ctx, extra);
      state = cfg.states[id];
      const s = typeof state.img === 'function' ? state.img(ctx) : state.img;
      show(s, state.alt);
      cap.textContent = typeof state.caption === 'function' ? state.caption(ctx) : state.caption;
      layer.innerHTML = '';
      (state.overlays ? state.overlays(ctx) : []).forEach(o => layer.insertAdjacentHTML('beforeend', `<div class="ov ${o.cls || ''}" style="${pct(o.box, W, H)};${o.style || ''}" aria-hidden="true">${o.html || ''}</div>`));
      state.hot(ctx).forEach(h => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'hot' + (h.primary ? ' primary' : '') + (h.round ? ' round' : '');
        b.style.cssText = pct(h.box, W, H); b.setAttribute('aria-label', h.label);
        if (h.primary && h.tip) b.dataset.tip = h.tip;
        b.addEventListener('click', () => h.go());
        layer.appendChild(b);
      });
      if (state.preload) preload(state.preload(ctx));
      const p = layer.querySelector('.hot.primary');
      $('[data-next]', root).disabled = !p;
    }
    cfg.go = go;
    root.addEventListener('click', e => {
      if (e.target.closest('[data-restart]')) { ctx = {}; go(cfg.start); }
      if (e.target.closest('[data-next]')) layer.querySelector('.hot.primary')?.click();
    });
    go(cfg.start);
  }

  /* ───────────── ShipLeap (screens 1366 × 742) ───────────── */
  const RATES = [
    { box: [957, 149, 386, 54], name: 'USPS Ground Advantage', price: 12.10 },
    { box: [957, 209, 386, 54], name: 'USPS Priority Mail', price: 15.90 },
    { box: [957, 268, 386, 54], name: 'UPS Ground', price: 16.30 },
    { box: [957, 328, 386, 79], name: 'UPS 2nd Day Air', price: 34.80 },
    { box: [957, 412, 386, 57], name: 'UPS Next Day Air Saver', price: 58.20 },
  ];
  const money = n => '$' + n.toFixed(2);
  const ship = {
    W: 1366, H: 742, brand: '#2f80ed', title: 'ShipLeap · Ship', start: 'ready',
    states: {
      ready: {
        img: 'sl-1-ready', alt: 'ShipLeap Ship screen with a sample order for Sample Bakery, ready to rate',
        caption: 'A sample order is loaded. Click the Rates panel to rate the package.',
        hot: () => [{ box: [962, 150, 376, 230], label: 'Get rates for this package', primary: true, tip: 'Get rates', go: () => ship.go('rates') }],
        preload: () => ['sl-2-rates'],
      },
      rates: {
        img: 'sl-2-rates', alt: 'ShipLeap rates list: USPS and UPS services with prices, arrival days and tags',
        caption: c => c.pick == null ? 'Every carrier, priced and dated. Pick a service.' : `${RATES[c.pick].name} selected, ${money(RATES[c.pick].price)}. Click SHIP to buy the label.`,
        overlays: c => c.pick == null ? [] : [
          { box: RATES[c.pick].box, cls: 'sl-sel' },
          { box: [RATES[c.pick].box[0] + 13, RATES[c.pick].box[1] + RATES[c.pick].box[3] / 2 - 8, 16, 16], cls: 'sl-radio' },
          { box: [1167, 620, 182, 44], cls: 'sl-price', html: money(RATES[c.pick].price) },
          { box: [950, 686, 400, 39], cls: 'sl-ship', html: `SHIP (${money(RATES[c.pick].price)})` },
        ],
        hot: c => [
          ...RATES.map((r, i) => ({ box: r.box, label: `Choose ${r.name}, ${money(r.price)}`, primary: c.pick == null && i === 0, tip: 'Pick a rate', go: () => ship.go('rates', { pick: i }) })),
          ...(c.pick == null ? [] : [{ box: [950, 686, 400, 39], label: 'Ship: buy the label', primary: true, tip: 'Buy the label', go: () => ship.go('track') }]),
        ],
        preload: () => ['sl-3-track'],
      },
      track: {
        img: 'sl-3-track', alt: 'ShipLeap shipment page: delivered, tracking history, route map and costs (sample data)',
        caption: 'Label bought. The shipment page follows the package all the way to the door.',
        hot: () => [{ box: [1230, 78, 100, 26], label: 'Ship again: start over', primary: true, tip: 'Ship again', go: () => ship.go('ready', { pick: null }) }],
        preload: () => ['sl-1-ready'],
      },
    },
  };

  /* ───────────── ParagonMIS (screens 1440 × 900) ───────────── */
  const Q = ['1', '5', '10', '25', '100'];
  const CHIPS = { 1: [297, 335, 78, 22], 5: [379, 335, 78, 22], 10: [460, 335, 78, 22], 25: [542, 335, 78, 22], 100: [624, 335, 78, 22] };
  const para = {
    W: 1440, H: 900, brand: '#7c3aed', title: 'ParagonMIS · Create Estimate', start: 'estimate',
    states: {
      estimate: {
        img: 'pm-1-estimate', alt: 'ParagonMIS Create Estimate screen for the demo company',
        caption: 'A new estimate. Click Add product.',
        hot: () => [{ box: [937, 832, 112, 30], label: 'Add product', primary: true, tip: 'Add product', go: () => para.go('picker') }],
        preload: () => ['pm-2-picker', 'pm-3-q1'],
      },
      picker: {
        img: 'pm-2-picker', alt: 'ParagonMIS product picker filtered to demo catalog items',
        caption: 'The product picker. Choose Business Cards — 500ct.',
        hot: () => [{ box: [405, 278, 628, 40], label: 'Choose Business Cards — 500ct', primary: true, tip: 'Pick this one', go: () => para.go('config', { q: '1' }) }],
        preload: () => Q.map(q => 'pm-3-q' + q),
      },
      config: {
        img: c => 'pm-3-q' + c.q, alt: 'ParagonMIS configure dialog: quantity, base price and line total',
        caption: c => c.q === '1' ? 'Pick a quantity and watch the price update, then Add product.' : `Quantity ${c.q}: the line total updates. Add product when ready.`,
        hot: c => [
          ...Q.map(q => ({ box: CHIPS[q], label: `Quantity ${q}`, go: () => para.go('config', { q }) })),
          { box: [1031, 689, 117, 32], label: 'Add product to the estimate', primary: true, tip: 'Add product', go: () => para.go('lines') },
        ],
        preload: c => ['pm-4-q' + c.q],
      },
      lines: {
        img: c => 'pm-4-q' + c.q, alt: 'ParagonMIS estimate with the business cards line item, subtotal, NJ tax and total',
        caption: c => c.saved ? 'Saved (in the demo). That is a real estimate screen from ParagonMIS.' : 'The line lands in the estimate with tax and totals. Use − / + to change it, then Save Estimate.',
        overlays: c => c.saved ? [{ box: [1092, 70, 320, 54], cls: 'pm-toast', html: '<b>✓</b> Estimate saved <small>demo</small>' }] : [],
        hot: c => [
          { box: [517, 376, 30, 30], label: 'Decrease quantity', round: true, go: () => para.go('lines', { q: Q[Math.max(0, Q.indexOf(c.q) - 1)], saved: false }) },
          { box: [584, 376, 30, 30], label: 'Increase quantity', round: true, go: () => para.go('lines', { q: Q[Math.min(Q.length - 1, Q.indexOf(c.q) + 1)], saved: false }) },
          ...(c.saved ? [] : [{ box: [1255, 13, 157, 34], label: 'Save Estimate', primary: true, tip: 'Save', go: () => para.go('lines', { saved: true }) }]),
        ],
        preload: c => Q.filter(q => q !== c.q).map(q => 'pm-4-q' + q),
      },
    },
  };

  const boot = [['#sl-demo', ship], ['#pm-demo', para]];
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    const f = boot.find(([s]) => e.target.matches(s)); if (f) player(e.target, f[1]);
  }), { rootMargin: '700px 0px' });
  boot.forEach(([s]) => { const el = $(s); if (el) io.observe(el); });
})();
