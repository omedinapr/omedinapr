/* Interactive mini-demos for Ship (ShipLeap) and Print (ParagonMIS).
   Fully client-side, sample data only, no network calls. Initialised when each section approaches the viewport. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const h = (tag, attrs = {}, html = '') => { const e = document.createElement(tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (html) e.innerHTML = html; return e; };
  const money = n => '$' + n.toFixed(2);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // smooth number tween for prices
  const tween = (el, to, ms = 380) => {
    const from = parseFloat(el.dataset.v || '0'); el.dataset.v = to;
    if (reduce || !isFinite(from)) { el.textContent = money(to); return; }
    const t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3); el.textContent = money(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };

  /* ───────────────────────── ShipLeap ───────────────────────── */
  function shipleap(root) {
    const ORDERS = [
      { id: '1042', to: 'Sample Bakery', city: 'Springfield', what: 'Menus · 2 boxes', w: 6.5, dims: '12 × 10 × 8 in' },
      { id: '1043', to: 'Demo Dental Co.', city: 'Riverton', what: 'Business cards · 1 box', w: 2.2, dims: '9 × 6 × 4 in' },
      { id: '1044', to: 'Test Studio', city: 'Lakeside', what: 'Banner · 1 tube', w: 11.8, dims: '40 × 6 × 6 in' },
      { id: '1045', to: 'Example Gym', city: 'Brookfield', what: 'Flyers · 3 boxes', w: 18.4, dims: '14 × 12 × 10 in' },
    ];
    const SERVICES = [
      { key: 'ground', name: 'Ground', carrier: 'Parcel', days: 4, base: 7.2, per: .55 },
      { key: 'twoday', name: '2-Day', carrier: 'Postal', days: 2, base: 11.5, per: .9 },
      { key: 'overnight', name: 'Overnight', carrier: 'Express', days: 1, base: 24, per: 1.6 },
    ];
    let order = 0, weight = ORDERS[0].w, pick = -1, rates = [], timer = 0;
    root.innerHTML = `
      <div class="app-bar"><i></i><i></i><i></i><b>ShipLeap · Ship</b><span class="demo-tag">Demo · sample data</span></div>
      <div class="sl">
        <aside class="sl-side" aria-hidden="true"><b class="sl-logo">SHIPLEAP<span>NEXT</span></b><span class="on">Ship</span><span>Batch</span><span>Track</span><span>Reports</span><span>Money</span></aside>
        <section class="sl-col" aria-label="Orders to ship"><h3>Orders to ship</h3><div class="sl-orders" role="radiogroup" aria-label="Pick an order"></div></section>
        <section class="sl-col sl-pkg" aria-label="Package"></section>
        <section class="sl-col sl-right" aria-label="Rates and label" aria-live="polite"></section>
      </div>`;
    const list = $('.sl-orders', root), pkg = $('.sl-pkg', root), right = $('.sl-right', root);
    list.innerHTML = ORDERS.map((o, i) => `<button type="button" role="radio" aria-checked="${i === 0}" data-i="${i}"><b>#${o.id}</b><span>${o.to}</span><small>${o.what}</small></button>`).join('');
    const price = s => s.base + s.per * weight + order * .85;
    function drawPkg() {
      const o = ORDERS[order];
      pkg.innerHTML = `<h3>Ship to</h3>
        <p class="sl-to"><b>${o.to}</b><span>${o.city}, ST 00000</span></p>
        <dl class="sl-dl"><div><dt>Box</dt><dd>${o.dims}</dd></div><div><dt>Weight</dt><dd><output id="sl-wv">${weight.toFixed(1)} lb</output></dd></div></dl>
        <label class="sl-range"><span>Adjust weight</span><input id="sl-w" type="range" min="1" max="40" step=".1" value="${weight}" aria-label="Package weight in pounds"></label>
        <button type="button" class="sl-btn" id="sl-rate">Rate this package</button>`;
      $('#sl-w', pkg).addEventListener('input', e => { weight = +e.target.value; $('#sl-wv', pkg).textContent = weight.toFixed(1) + ' lb'; if (rates.length) refreshPrices(); });
      $('#sl-rate', pkg).addEventListener('click', rate);
    }
    function idle() { right.innerHTML = `<div class="sl-empty"><span class="sl-spark" aria-hidden="true">✦</span><b>Ready to rate</b><p>Pick an order, then rate it. Every service shows up here with its price and delivery day.</p></div>`; }
    function rate() {
      clearInterval(timer); pick = -1;
      right.innerHTML = `<h3>Rates</h3><div class="sl-skel"><i></i><i></i><i></i></div>`;
      setTimeout(() => {
        rates = SERVICES.map(s => ({ ...s, p: price(s) }));
        const cheapest = Math.min(...rates.map(r => r.p));
        right.innerHTML = `<h3>Rates <small>sample prices</small></h3><div class="sl-rates" role="radiogroup" aria-label="Pick a service">${rates.map((r, i) => `
          <button type="button" role="radio" aria-checked="false" data-i="${i}" style="--k:${i}">
            <span class="sl-car">${r.carrier}</span><b>${r.name}</b><small>${r.days === 1 ? 'Tomorrow' : r.days + ' business days'}</small>
            <strong data-p="${i}">${money(r.p)}</strong>${r.p === cheapest ? '<em>Best price</em>' : r.days === 1 ? '<em class="fast">Fastest</em>' : ''}
          </button>`).join('')}</div>
          <button type="button" class="sl-btn sl-buy" id="sl-buy" disabled>Buy label</button>`;
        $('.sl-rates', right).addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; pick = +b.dataset.i; right.querySelectorAll('.sl-rates [role=radio]').forEach(x => x.setAttribute('aria-checked', x === b)); $('#sl-buy', right).disabled = false; });
        $('#sl-buy', right).addEventListener('click', buy);
      }, reduce ? 0 : 650);
    }
    function refreshPrices() { rates.forEach((r, i) => { r.p = price(r); const el = right.querySelector(`[data-p="${i}"]`); if (el) tween(el, r.p); }); }
    function buy() {
      const o = ORDERS[order], r = rates[pick];
      const track = `DEMO ${o.id} ${String(1000 + Math.floor(Math.random() * 8999))}`;
      const bars = Array.from({ length: 46 }, () => `<i style="--w:${1 + Math.floor(Math.random() * 3)}px"></i>`).join('');
      const steps = ['Label created', 'Picked up', 'In transit', 'Out for delivery', 'Delivered'];
      right.innerHTML = `<h3>Label <small>${r.carrier} ${r.name} · ${money(r.p)}</small></h3>
        <div class="sl-label"><div class="sl-lab-top"><span>FROM<br><b>ShipLeap Demo</b></span><span>TO<br><b>${o.to}</b><br>${o.city}, ST</span></div><div class="sl-bars" aria-hidden="true">${bars}</div><p class="sl-trk">${track}</p></div>
        <div class="sl-track"><svg viewBox="0 0 200 60" aria-hidden="true"><path id="sl-route" d="M8 50 C 60 50, 60 10, 110 22 S 170 8, 192 12" /><circle id="sl-dot" r="4.5" cx="8" cy="50"/></svg>
        <ol class="sl-steps">${steps.map((s, i) => `<li data-s="${i}">${s}</li>`).join('')}</ol></div>
        <button type="button" class="sl-btn ghost" id="sl-again">Ship another</button>`;
      $('#sl-again', right).addEventListener('click', () => { clearInterval(timer); rates = []; idle(); });
      const route = $('#sl-route', right), dot = $('#sl-dot', right), L = route.getTotalLength();
      let step = 0; const lis = right.querySelectorAll('.sl-steps li');
      const go = () => {
        lis.forEach((li, i) => li.classList.toggle('done', i <= step)); lis[step]?.setAttribute('aria-current', 'step');
        const target = (step / (steps.length - 1)) * L, from = parseFloat(dot.dataset.l || '0'); dot.dataset.l = target;
        const t0 = performance.now(), ms = reduce ? 0 : 900;
        const anim = now => { const k = ms ? Math.min(1, (now - t0) / ms) : 1, e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; const p = route.getPointAtLength(from + (target - from) * e); dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y); if (k < 1) requestAnimationFrame(anim); };
        requestAnimationFrame(anim);
        if (++step >= steps.length) clearInterval(timer);
      };
      go(); timer = setInterval(go, 1300);
    }
    list.addEventListener('click', e => {
      const b = e.target.closest('[data-i]'); if (!b) return;
      order = +b.dataset.i; weight = ORDERS[order].w; rates = []; clearInterval(timer);
      list.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', x === b));
      drawPkg(); idle();
    });
    // arrow keys inside radio groups
    root.addEventListener('keydown', e => {
      const g = e.target.closest('[role=radiogroup]'); if (!g || !/Arrow(Up|Down|Left|Right)/.test(e.key)) return;
      const items = [...g.querySelectorAll('[role=radio]')], i = items.indexOf(e.target); if (i < 0) return;
      e.preventDefault(); const n = items[(i + (/Down|Right/.test(e.key) ? 1 : items.length - 1)) % items.length]; n.focus(); n.click();
    });
    drawPkg(); idle();
  }

  /* ───────────────────────── ParagonMIS ───────────────────────── */
  function paragon(root) {
    const P = {
      cards: { name: 'Business cards', qty: [100, 5000, 100, 500], sizes: [['Standard', 1], ['Square', 1.15], ['Slim', .95]], papers: [['14pt matte', 1], ['16pt gloss', 1.12], ['32pt silk', 1.6]], unit: .045, setup: 18, fin: ['Round corners', .012] },
      flyers: { name: 'Flyers', qty: [50, 5000, 50, 1000], sizes: [['8.5 × 11', 1], ['5.5 × 8.5', .62], ['11 × 17', 1.9]], papers: [['80# text', 1], ['100# gloss', 1.2]], unit: .11, setup: 22, fin: ['Fold', .03] },
      banners: { name: 'Banners', qty: [1, 20, 1, 2], sizes: [['2 × 4 ft', 1], ['3 × 6 ft', 2.2], ['4 × 8 ft', 3.8]], papers: [['13oz vinyl', 1], ['18oz blockout', 1.35]], unit: 38, setup: 15, fin: ['Grommets', 6] },
    };
    const COLS = ['Prepress', 'Press', 'Finishing', 'Ready'];
    let kind = 'cards', qty = P.cards.qty[3], size = 0, paper = 0, fin = false, seq = 2041;
    root.innerHTML = `
      <div class="app-bar"><i></i><i></i><i></i><b>ParagonMIS · New estimate</b><span class="demo-tag">Demo · sample data</span></div>
      <div class="pm">
        <section class="pm-est" aria-label="Estimate">
          <div class="pm-seg" role="radiogroup" aria-label="Product">${Object.entries(P).map(([k, p]) => `<button type="button" role="radio" data-k="${k}" aria-checked="${k === kind}">${p.name}</button>`).join('')}</div>
          <label class="pm-field"><span>Quantity <output id="pm-qv"></output></span><input id="pm-q" type="range" aria-label="Quantity"></label>
          <div class="pm-field"><span id="pm-sl">Size</span><div class="pm-chips" id="pm-size" role="radiogroup" aria-labelledby="pm-sl"></div></div>
          <div class="pm-field"><span id="pm-pl">Stock</span><div class="pm-chips" id="pm-paper" role="radiogroup" aria-labelledby="pm-pl"></div></div>
          <label class="pm-check"><input type="checkbox" id="pm-fin"> <span id="pm-finl"></span></label>
          <dl class="pm-break" aria-live="polite"><div><dt>Setup &amp; prepress</dt><dd id="pm-b1"></dd></div><div><dt>Printing</dt><dd id="pm-b2"></dd></div><div><dt>Stock</dt><dd id="pm-b3"></dd></div><div><dt>Finishing</dt><dd id="pm-b4"></dd></div><div class="tot"><dt>Total</dt><dd id="pm-tot"></dd></div></dl>
          <button type="button" class="pm-btn" id="pm-create">Create job</button>
        </section>
        <section class="pm-board" aria-label="Production board">${COLS.map((c, i) => `<div class="pm-col" data-c="${i}"><h4>${c}<span></span></h4><div class="pm-list"></div></div>`).join('')}</section>
      </div>`;
    const q = $('#pm-q', root);
    const chips = (el, arr, sel) => { el.innerHTML = arr.map(([n], i) => `<button type="button" role="radio" data-i="${i}" aria-checked="${i === sel}">${n}</button>`).join(''); };
    function setKind(k) {
      kind = k; const p = P[k]; size = 0; paper = 0;
      q.min = p.qty[0]; q.max = p.qty[1]; q.step = p.qty[2]; qty = p.qty[3]; q.value = qty;
      chips($('#pm-size', root), p.sizes, 0); chips($('#pm-paper', root), p.papers, 0);
      $('#pm-finl', root).textContent = p.fin[0];
      root.querySelectorAll('.pm-seg [role=radio]').forEach(b => b.setAttribute('aria-checked', b.dataset.k === k));
      calc();
    }
    function totals() {
      const p = P[kind], sf = p.sizes[size][1], pf = p.papers[paper][1];
      const vol = kind === 'banners' ? 1 : Math.max(.55, 1 - Math.log10(qty / p.qty[0]) * .16);
      const printing = qty * p.unit * sf * vol, stock = printing * (pf - 1) + qty * p.unit * .18 * sf, finishing = fin ? qty * p.fin[1] * (kind === 'banners' ? 1 : vol) : 0;
      return { setup: p.setup, printing, stock, finishing, total: p.setup + printing + stock + finishing };
    }
    function calc() {
      $('#pm-qv', root).textContent = Number(qty).toLocaleString('en-US');
      const t = totals();
      tween($('#pm-b1', root), t.setup); tween($('#pm-b2', root), t.printing); tween($('#pm-b3', root), t.stock); tween($('#pm-b4', root), t.finishing); tween($('#pm-tot', root), t.total);
    }
    // board with FLIP moves
    const lists = [...root.querySelectorAll('.pm-list')];
    const count = () => root.querySelectorAll('.pm-col').forEach((c, i) => { c.querySelector('h4 span').textContent = lists[i].children.length; });
    function card(job, col, isNew) {
      const el = h('article', { class: 'pm-card' + (isNew ? ' new' : ''), draggable: 'true', 'data-col': col, id: 'job-' + job.n, 'aria-label': `Job ${job.n}, ${job.what}` });
      el.innerHTML = `<b>J-${job.n}</b><span>${job.what}</span><small>${job.meta}</small><button type="button" class="pm-adv"></button>`;
      lists[col].appendChild(el); label(el); count();
      if (isNew && !reduce) requestAnimationFrame(() => el.classList.remove('new')); else el.classList.remove('new');
    }
    function label(el) { const c = +el.dataset.col, b = el.querySelector('.pm-adv'); if (c >= 3) { b.textContent = '✓ Ready'; b.disabled = true; b.removeAttribute('aria-label'); } else { b.textContent = '→'; b.disabled = false; b.setAttribute('aria-label', `Move ${el.querySelector('b').textContent} to ${COLS[c + 1]}`); } }
    function move(el, to) {
      if (to === +el.dataset.col || to < 0 || to > 3) return;
      const r0 = el.getBoundingClientRect();
      el.dataset.col = to; lists[to].appendChild(el); label(el); count();
      if (reduce) return;
      const r1 = el.getBoundingClientRect();
      el.animate([{ transform: `translate(${r0.left - r1.left}px, ${r0.top - r1.top}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
    root.addEventListener('click', e => {
      const s = e.target.closest('.pm-seg [data-k]'); if (s) return setKind(s.dataset.k);
      const z = e.target.closest('#pm-size [data-i]'); if (z) { size = +z.dataset.i; chips($('#pm-size', root), P[kind].sizes, size); return calc(); }
      const pp = e.target.closest('#pm-paper [data-i]'); if (pp) { paper = +pp.dataset.i; chips($('#pm-paper', root), P[kind].papers, paper); return calc(); }
      const adv = e.target.closest('.pm-adv'); if (adv) { const c = adv.closest('.pm-card'); move(c, +c.dataset.col + 1); adv.focus(); return; }
      if (e.target.closest('#pm-create')) {
        const p = P[kind], t = totals();
        card({ n: seq++, what: `${Number(qty).toLocaleString('en-US')} ${p.name.toLowerCase()}`, meta: `${p.sizes[size][0]} · ${p.papers[paper][0]} · ${money(t.total)}` }, 0, true);
      }
    });
    q.addEventListener('input', () => { qty = +q.value; calc(); });
    $('#pm-fin', root).addEventListener('change', e => { fin = e.target.checked; calc(); });
    root.addEventListener('keydown', e => {
      const g = e.target.closest('[role=radiogroup]'); if (!g || !/Arrow(Up|Down|Left|Right)/.test(e.key)) return;
      const items = [...g.querySelectorAll('[role=radio]')], i = items.indexOf(e.target); if (i < 0) return;
      e.preventDefault(); const n = items[(i + (/Down|Right/.test(e.key) ? 1 : items.length - 1)) % items.length]; n.click(); requestAnimationFrame(() => g.querySelectorAll('[role=radio]')[(i + (/Down|Right/.test(e.key) ? 1 : items.length - 1)) % items.length]?.focus());
    });
    // drag and drop (desktop); buttons cover keyboard and touch
    let dragging = null;
    root.addEventListener('dragstart', e => { const c = e.target.closest('.pm-card'); if (!c) return; dragging = c; c.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', c.id); });
    root.addEventListener('dragend', () => { dragging?.classList.remove('drag'); dragging = null; root.querySelectorAll('.pm-col.over').forEach(c => c.classList.remove('over')); });
    root.querySelectorAll('.pm-col').forEach(col => {
      col.addEventListener('dragover', e => { if (dragging) { e.preventDefault(); col.classList.add('over'); } });
      col.addEventListener('dragleave', () => col.classList.remove('over'));
      col.addEventListener('drop', e => { e.preventDefault(); col.classList.remove('over'); if (dragging) move(dragging, +col.dataset.c); });
    });
    setKind('cards');
    card({ n: 2038, what: '2,500 flyers', meta: '8.5 × 11 · 100# gloss' }, 1);
    card({ n: 2039, what: '3 banners', meta: '3 × 6 ft · 13oz vinyl' }, 2);
    card({ n: 2040, what: '500 business cards', meta: 'Standard · 16pt gloss' }, 3);
  }

  const boot = [['#sl-demo', shipleap], ['#pm-demo', paragon]];
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    const f = boot.find(([s]) => e.target.matches(s)); f && f[1](e.target);
  }), { rootMargin: '600px 0px' });
  boot.forEach(([s]) => { const el = $(s); if (el) io.observe(el); });
})();
