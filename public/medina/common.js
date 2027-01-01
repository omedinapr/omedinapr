/* Shared live bits for the Medina variations: status, sparklines, EVoricua player, wave */
window.MedinaCommon = (() => {
  const D = window.MEDINA_DATA || { months: [], activity: {}, last: {}, videos: [] };
  const $ = (s, r = document) => r.querySelector(s);
  const fmt = iso => iso ? new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
  const monthName = ym => ym ? new Date(ym + '-15T12:00:00').toLocaleDateString('en-US', { month: 'short' }) : '';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // Bundled data (data.js) renders instantly; live data from the site's own API replaces it when available.
  let curVid = 0, wired = false;

  function renderStatus() {
    const st = $('#status'); if (!st) return;
    const v0 = D.videos[0];
    const rows = [
      ['var(--cyan)', 'Ship', 'ShipLeap · shipping software'],
      ['#7C3AED', 'Print', 'ParagonMIS · print MIS'],
      ['#14865B', 'Commerce', 'EvoCart · in beta'],
      ['#E0A800', 'Drive', v0 ? `EVoricua · new video ${fmt(v0.date)}` : 'EVoricua'],
      ['var(--red)', 'Lab', 'Experiments & code'],
    ];
    st.innerHTML = rows.map(([c, n, t], i) => `<li style="--c:${c};--n:${i}"><i></i><a href="#${n.toLowerCase()}"><b>${n}</b><span>${esc(t)}</span></a></li>`).join('');
  }
  function renderVideos() {
    const player = $('#player'), vlist = $('#vlist');
    if (!player || !D.videos.length) return;
    if (curVid >= D.videos.length) curVid = 0;
    if (!player.querySelector('iframe')) { $('#poster-t').textContent = D.videos[curVid].title; $('#poster-date').textContent = fmt(D.videos[curVid].date); }
    if (vlist) vlist.innerHTML = D.videos.slice(0, 4).map((v, i) => `<li><button data-v="${i}" aria-current="${i === curVid}"><span class="d">${fmt(v.date)}</span><b>${esc(v.title)}</b></button></li>`).join('');
    if (wired) return; wired = true;
    const play = i => {
      const v = D.videos[i];
      player.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.id)}?autoplay=1&rel=0&modestbranding=1" title="${esc(v.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen"></iframe>`;
    };
    vlist?.addEventListener('click', e => {
      const b = e.target.closest('[data-v]'); if (!b) return;
      curVid = +b.dataset.v; vlist.querySelectorAll('button').forEach(x => x.setAttribute('aria-current', x === b));
      play(curVid);
    });
    player.addEventListener('click', e => { if (e.target.closest('.poster')) play(curVid); });
  }
  function renderGitHub() {
    const grid = $('#gh-grid'), period = $('#gh-period'), empty = $('#gh-empty');
    if (!grid) return;
    const calendar = D.github;
    const valid = calendar && /^\d{4}-\d{2}-\d{2}$/.test(calendar.through) && Array.isArray(calendar.weeks) &&
      calendar.weeks.length >= 43 && calendar.weeks.length <= 55 && calendar.weeks.every(w => Array.isArray(w) && w.length === 7 && w.every(d => d === null || (/^\d{4}-\d{2}-\d{2}$/.test(d.date) && Number.isInteger(d.level) && d.level >= 0 && d.level <= 4)));
    if (!valid) { grid.replaceChildren(); empty.textContent = 'Activity unavailable. View the public GitHub profile.'; empty.hidden = false; return; }
    const wasEmpty = !grid.childNodes.length;
    const cells = document.createDocumentFragment();
    const labels = ['No activity','Low activity','Moderate activity','High activity','Very high activity'];
    for (const week of calendar.weeks) for (const day of week) {
      const cell = document.createElement('i');
      if (day === null) cell.className = 'gh-blank';
      else { cell.dataset.l = String(day.level); cell.title = day.date + ' · ' + labels[day.level]; }
      cell.setAttribute('aria-hidden', 'true');
      cells.append(cell);
    }
    grid.replaceChildren(cells);
    grid.style.gridTemplateColumns = 'repeat(' + calendar.weeks.length + ', minmax(10px, 1fr))';
    const first = calendar.weeks.flat().find(d => d !== null);
    grid.setAttribute('aria-label', 'Public GitHub contribution activity from ' + first.date + ' through ' + calendar.through + '. Color intensity indicates activity level.');
    period.textContent = 'Through ' + fmt(calendar.through) + ', ' + calendar.through.slice(0,4);
    empty.hidden = true;
    const scroll = grid.parentElement;
    if (wasEmpty && scroll.scrollWidth > scroll.clientWidth) scroll.scrollLeft = scroll.scrollWidth;
  }
  async function refresh() {
    if (!document.querySelector('meta[name="medina-api"]')) return; // only the deployed site has the API
    const get = async url => { const c = new AbortController(); const t = setTimeout(() => c.abort(), 6000); try { const r = await fetch(url, { signal: c.signal }); return r.ok ? await r.json() : null; } catch { return null; } finally { clearTimeout(t); } };
    const [v, g] = await Promise.all([get('/api/medina/videos'), get('/api/medina/github')]);
    let changed = false;
    if (v && Array.isArray(v.videos) && v.videos.length) { D.videos = v.videos; renderVideos(); changed = true; }
    if (g && Array.isArray(g.weeks) && g.weeks.length && g.through) { D.github = g; renderGitHub(); }
    if (changed) renderStatus();
  }
  function init() {
    renderStatus(); renderVideos(); renderGitHub();
    document.querySelectorAll('.spark').forEach(el => {
      const arr = (D.activity || {})[el.dataset.space] || [];
      const max = Math.max(1, ...arr);
      el.innerHTML = arr.map((v, i) => `<i style="height:${Math.max(6, (v / max) * 100)}%" title="${monthName(D.months[i])}: ${v}"></i>`).join('');
    });
    const wave = $('#wave');
    if (wave) wave.innerHTML = Array.from({ length: 22 }, (_, i) => `<i style="--n:${i};--s:${((28 + Math.abs(Math.sin(i * 1.7)) * 70) / 100).toFixed(2)}"></i>`).join('');
    refresh();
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
