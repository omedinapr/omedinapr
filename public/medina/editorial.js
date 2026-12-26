/* Concept 3c · "One Page" — native scroll; the page colour flows between places; one 3D O you go through */
const C = window.MedinaCommon; C.init();
const $ = (s, r = document) => r.querySelector(s);
const secs = [...document.querySelectorAll('.sec')];
const navLinks = [...document.querySelectorAll('.top nav a')];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
secs.forEach(s => s.style.setProperty('--sec-fg', s.dataset.fg));

// reveals
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('.rv').forEach(el => io.observe(el));
  root.classList.add('reveals');
}
root.classList.add('medina-ready');

const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ACC = { top: '#EF4553', ship: '#EF4553', print: '#7C3AED', commerce: '#8EE6AE', drive: '#EF4553', lab: '#261E15', stack: '#7FE7F2', me: '#EF4553' };

let tops = [], vh = innerHeight, docH = 1;
const measure = () => { vh = innerHeight; tops = secs.map(s => s.offsetTop); docH = document.documentElement.scrollHeight - vh; };
let gl = null, lastY = -1;
// Per-frame work is kept to: one solid-colour layer, the progress bar transform, and the 3D camera.
// Text colour, nav state and the header logo only change when the place changes (no document-wide restyle per frame).
const bgFill = document.getElementById('bgfill'), topBar = document.querySelector('.top'), progress = $('#progress');
let lastBg = '', lastCur = -1, lastHero = null;
function frame() {
  const y = scrollY; if (y === lastY) return; lastY = y;
  const mid = y + vh * .5;
  let i = 0; for (let k = 0; k < secs.length; k++) if (tops[k] <= mid) i = k;
  const next = secs[i + 1];
  // blend into the next colour as its edge crosses the middle of the screen
  const t = next ? clamp((mid - (tops[i + 1] - vh * .14)) / (vh * .14)) : 0; // short blend, no muddy in-between colours
  const bg = next ? mix(secs[i].dataset.bg, next.dataset.bg, t) : mix(secs[i].dataset.bg, secs[i].dataset.bg, 0);
  if (bg !== lastBg) { lastBg = bg; bgFill.style.backgroundColor = bg; topBar.style.backgroundColor = bg.replace('rgb(', 'rgba(').replace(')', ',.92)'); }
  const cur = t > .5 && next ? i + 1 : i;
  if (cur !== lastCur) {
    lastCur = cur;
    root.style.setProperty('--fg', secs[cur].dataset.fg);
    root.style.setProperty('--bg', secs[cur].dataset.bg);
    root.style.setProperty('--logo-o', secs[cur].id === 'lab' ? '#261E15' : '#EF4553');
    navLinks.forEach(a => a.getAttribute('href') === '#' + secs[cur].id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  }
  const hero = y < vh * .55;
  if (hero !== lastHero) { lastHero = hero; document.body.classList.toggle('at-hero', hero); }
  progress.style.transform = `scaleX(${clamp(y / docH)})`;
  gl?.update(y / vh, secs[cur].id);
}
let tick = false;
const soft = window.MedinaScroll && window.MedinaScroll.on(() => frame()); // same-frame with Lenis
addEventListener('scroll', () => { if (soft && window.MedinaScroll.lenis.isScrolling) return; if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; frame(); }); } }, { passive: true });
// in-page links glide with the same soft scroll
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a || !window.MedinaScroll) return;
  const id = a.getAttribute('href'); const el = id === '#top' ? 0 : document.querySelector(id); if (el === null) return;
  e.preventDefault(); window.MedinaScroll.to(el); history.replaceState(null, '', id);
  if (el && e.detail === 0) { el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }
});
addEventListener('resize', () => { measure(); lastY = -1; frame(); gl?.resize(); });
addEventListener('load', () => { measure(); lastY = -1; frame(); });
measure(); frame();

/* One 3D O: it travels from the hero into the margin without a visual break. */
const canvas = $('#gl');
const hasGL = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
if (!hasGL) canvas.remove();
else Promise.all([import('three'), import('three/addons/loaders/SVGLoader.js')]).then(([THREE, { SVGLoader }]) => {
  const dpr = Math.min(devicePixelRatio, 1.5);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: dpr < 1.5, alpha: true });
  renderer.setPixelRatio(dpr); renderer.setClearColor(0, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, .1, 100); camera.position.set(0, 0, 10);
  const mat = new THREE.MeshStandardMaterial({ color: '#EF4553', roughness: .3, metalness: .06, transparent: true });
  // The O is built from Oscar's real logo path (same tilt, corner radii and stroke weight), extruded with a small bevel.
  const d = document.querySelector('#o-ring path').getAttribute('d');
  const svg = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 272.01 271.99"><path d="${d}"/></svg>`);
  const shapes = svg.paths.flatMap(p => SVGLoader.createShapes(p));
  const geo = new THREE.ExtrudeGeometry(shapes, { depth: 26, bevelEnabled: true, bevelThickness: 4, bevelSize: 2.5, bevelSegments: 5, curveSegments: 28 });
  geo.center(); geo.rotateX(Math.PI); geo.scale(2 / 272, 2 / 272, 2 / 272); geo.computeVertexNormals();
  const O = new THREE.Mesh(geo, mat);
  scene.add(O);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe9d8cf, 1.2));
  const key = new THREE.DirectionalLight(0xffffff, 2); key.position.set(4, 6, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0x7FE7F2, .8); rim.position.set(-6, -2, 3); scene.add(rim);

  let h = 0, place = 'top', mx = 0, my = 0, cmx = 0, cmy = 0, time = 0, last = performance.now(), running = false;
  let contextLost = false;
  const col = new THREE.Color('#EF4553'), target = new THREE.Color('#EF4553');
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; if (h < 3) wake(); }, { passive: true });
  const phone = () => innerWidth <= 760;
  // Two canvas modes use the same mesh and vertical field of view. In full-screen
  // mode we measure the exact CSS corner destination, then match its projected
  // center and size before switching to the much smaller rendering surface.
  let mode = '';
  let curDpr = dpr;
  const setDpr = v => { if (v !== curDpr) { curDpr = v; renderer.setPixelRatio(v); const m = mode; mode = ''; setMode(m || 'full'); } };
  const setMode = m => {
    if (m === mode) return; mode = m;
    canvas.classList.toggle('corner', m === 'corner');
    const w = Math.max(1, m === 'corner' ? canvas.clientWidth : innerWidth), hh = Math.max(1, m === 'corner' ? canvas.clientHeight : innerHeight);
    renderer.setSize(w, hh, false); camera.aspect = w / hh; camera.updateProjectionMatrix();
  };
  const cornerScale = 1.55;
  let destination = { x: 0, y: 0, s: .1 };
  function measureDestination() {
    const r = document.getElementById('gl-target').getBoundingClientRect();
    // At z=0, the vertical world span of the camera is 2 * tan(fov/2) * distance.
    // A point/size projected in the full canvas must occupy exactly the same
    // pixels as the matching point/size in the corner canvas.
    const worldPerPx = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z / innerHeight;
    destination = {
      x: (r.left + r.width / 2 - innerWidth / 2) * worldPerPx,
      y: (innerHeight / 2 - r.top - r.height / 2) * worldPerPx,
      s: cornerScale * r.height / innerHeight,
    };
  }
  const resize = () => { measureDestination(); const m = mode || 'full'; mode = ''; setMode(m); };
  measureDestination(); setMode('full');
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function draw(now) {
    if (contextLost || renderer.getContext().isContextLost()) { root.classList.remove('has-gl'); return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now; if (!reduce.matches) time += dt;
    cmx += (mx - cmx) * Math.min(1, dt * 3); cmy += (my - cmy) * Math.min(1, dt * 3);
    const p = phone();
    // The large mark rotates in the hero, then falls into the small corner
    // as one continuous position/scale animation; no opacity gap on desktop.
    const d = ease(clamp(h / 1.05));
    const restX = p ? 0.4 : 2.9, restY = p ? 2.45 : 0, restS = p ? .70 : 2.05;
    let x, y, s, op;
    setDpr(h > .04 && h < 1.05 ? 1 : dpr);
    if (h < 1.05) {
      setMode('full');
      x = THREE.MathUtils.lerp(restX, destination.x, d);
      y = THREE.MathUtils.lerp(restY, destination.y, d);
      s = THREE.MathUtils.lerp(restS, destination.s, d);
      // On small screens the margin is deliberately not occupied by a fixed mark.
      op = p ? 1 - ease(clamp((h - .82) / .23)) : 1;
    } else {
      setMode('corner'); x = 0; y = 0; s = cornerScale; op = p ? 0 : 1;
    }
    O.position.set(x, y, 0); O.scale.setScalar(s);
    O.rotation.set(-.15 + cmy * .3 + Math.sin(time * .4) * .05, cmx * .5 + h * .9 + time * .036, 0);
    mat.opacity = op; O.visible = op > .01;
    col.lerp(target, Math.min(1, dt * 4)); mat.color.copy(col);
    renderer.render(scene, camera);
    root.classList.add('has-gl');
  }
  // Render on demand: continuous only while the hero O idles on screen; after that, only while scroll/pointer/colour are settling.
  let dirty = true;
  const settling = () => Math.abs(mx - cmx) + Math.abs(my - cmy) > .0015 || Math.abs(col.r - target.r) + Math.abs(col.g - target.g) + Math.abs(col.b - target.b) > .004;
  function loop(now) {
    if (document.hidden || contextLost) { running = false; return; }
    const need = dirty || settling() || (h < 1.3 && !reduce.matches);
    if (need) { dirty = false; draw(now); } else { last = now; }
    if (reduce.matches || !need) { running = false; return; }
    requestAnimationFrame(loop);
  }
  const wake = () => { dirty = true; if (contextLost) return; if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); } };
  // Keep the static mark visible if the GPU/context fails; hide it only after a real render.
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); contextLost = true; root.classList.remove('has-gl'); });
  canvas.addEventListener('webglcontextrestored', () => { contextLost = false; wake(); });
  document.addEventListener('visibilitychange', wake);
  gl = { update(hh, pl) { h = hh; if (pl !== place) { place = pl; target.set(ACC[pl] || '#EF4553'); } if (reduce.matches) draw(performance.now()); else wake(); }, resize };
  lastY = -1; frame(); wake();
}).catch(() => { root.classList.remove('has-gl'); canvas.remove(); });
