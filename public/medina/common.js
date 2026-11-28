/* Shared live bits for the Medina variations: status, sparklines, EVoricua player, heatmap, wave */
window.MedinaCommon = (() => {
  const D = window.MEDINA_DATA || { months: [], activity: {}, last: {}, github: { total: 0, weeks: [] }, videos: [] };
  const $ = (s, r = document) => r.querySelector(s);
  const fmt = iso => iso ? new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
  const monthName = ym => ym ? new Date(ym + '-15T12:00:00').toLocaleDateString('en-US', { month: 'short' }) : '';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cur = D.months[D.months.length - 1];
  const thisMonth = s => (D.activity[s] || []).slice(-1)[0] || 0;

  function init() {
    const st = $('#status');
    if (st) {
      const v0 = D.videos[0];
      const rows = [
        ['var(--cyan)', 'Ship', 'ShipLeap · shipping software'],
        ['#7C3AED', 'Print', 'ParagonMIS · print MIS'],
        ['#E0A800', 'Drive', v0 ? `EVoricua · new video ${fmt(v0.date)}` : 'EVoricua'],
        ['var(--red)', 'Lab', `${D.github.total.toLocaleString('en-US')} contributions this year`],
      ];
      st.innerHTML = rows.map(([c, n, t], i) => `<li style="--c:${c};--n:${i}"><i></i><b>${n}</b><span>${esc(t)}</span></li>`).join('');
    }
    document.querySelectorAll('.spark').forEach(el => {
      const arr = D.activity[el.dataset.space] || [];
      const max = Math.max(1, ...arr);
      el.innerHTML = arr.map((v, i) => `<i style="height:${Math.max(6, (v / max) * 100)}%" title="${monthName(D.months[i])}: ${v}"></i>`).join('');
    });
    const sheet = $('#sheet');
    if (sheet) sheet.innerHTML = Array.from({ length: 8 }, (_, i) => `<div class="card" style="--n:${i}"></div>`).join('');
    const wave = $('#wave');
    if (wave) wave.innerHTML = Array.from({ length: 22 }, (_, i) => `<i style="--n:${i};--s:${((28 + Math.abs(Math.sin(i * 1.7)) * 70) / 100).toFixed(2)}"></i>`).join('');

    // EVoricua: plays inside the site
    const player = $('#player'), vlist = $('#vlist');
    if (player && D.videos.length) {
      let curVid = 0;
      const setPoster = i => { $('#poster-t').textContent = D.videos[i].title; $('#poster-date').textContent = fmt(D.videos[i].date); };
      const play = i => {
        const v = D.videos[i];
        player.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.id)}?autoplay=1&rel=0&modestbranding=1" title="${esc(v.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen"></iframe>`;
      };
      if (vlist) {
        vlist.innerHTML = D.videos.slice(0, 4).map((v, i) => `<li><button data-v="${i}" aria-current="${i === 0}"><span class="d">${fmt(v.date)}</span><b>${esc(v.title)}</b></button></li>`).join('');
        vlist.addEventListener('click', e => {
          const b = e.target.closest('[data-v]'); if (!b) return;
          curVid = +b.dataset.v; vlist.querySelectorAll('button').forEach(x => x.setAttribute('aria-current', x === b));
          play(curVid);
        });
      }
      player.addEventListener('click', e => { if (e.target.closest('.poster')) play(curVid); });
      setPoster(0);
    }

    const grid = $('#gh-grid');
    if (grid && D.github.weeks.length) {
      const lvl = c => c === 0 ? 0 : c < 4 ? 1 : c < 12 ? 2 : c < 30 ? 3 : 4;
      const draw = () => {
        const weeks = innerWidth <= 760 ? D.github.weeks.slice(-26) : D.github.weeks.slice(-40);
        grid.style.gridTemplateColumns = `repeat(${weeks.length}, 1fr)`;
        grid.innerHTML = weeks.map(w => w.map(c => `<i data-l="${lvl(c)}"></i>`).join('')).join('');
      };
      draw(); matchMedia('(max-width: 760px)').addEventListener?.('change', draw);
    }
    document.querySelectorAll('[data-gh-total]').forEach(e => e.textContent = D.github.total.toLocaleString('en-US'));
  }

  // The O, as a three.js shape (outer rounded square with rounded-square hole)
  function oGeometry(THREE, opts = {}) {
    const rr = (s, x, y, w, h, r) => { s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); };
    const hole = opts.hole ?? .7;
    const shape = new THREE.Shape(); rr(shape, -1, -1, 2, 2, .46);
    const h = new THREE.Path(); rr(h, -hole, -hole, hole * 2, hole * 2, Math.min(.3, .14 + (hole - .7))); shape.holes.push(h);
    const g = new THREE.ExtrudeGeometry(shape, { depth: opts.depth ?? .34, bevelEnabled: true, bevelThickness: .08, bevelSize: .06, bevelSegments: 3, curveSegments: opts.seg ?? 8 });
    g.center();
    return g;
  }
  return { D, init, oGeometry, fmt };
})();
