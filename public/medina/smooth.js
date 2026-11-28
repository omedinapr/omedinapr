/* Soft scroll for the Medina variations: Lenis (pinned 1.1.20).
   All scroll-linked visuals subscribe to Lenis' own 'scroll' event, which fires inside lenis.raf(),
   so the page, the O-portal and the 3D camera move in the same frame (no separate easing, no desync).
   Touch stays native. Smoothing stays on even with prefers-reduced-motion (Oscar asked for it; Windows'
   'Animation effects' off sets that flag), just a bit quicker there. Add ?smooth=0 to the URL to turn it off. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const api = {
    lenis: null,
    on(fn) { if (api.lenis) { api.lenis.on('scroll', fn); return true; } return false; },
    to(target, opts = {}) {
      if (api.lenis) return api.lenis.scrollTo(target, { duration: 1.5, easing: t => 1 - Math.pow(2, -10 * t), ...opts });
      const top = typeof target === 'number' ? target : (typeof target === 'string' ? document.querySelector(target) : target)?.getBoundingClientRect().top + scrollY;
      scrollTo({ top: top || 0, behavior: reduce ? 'auto' : 'smooth' });
    },
  };
  const off = /[?&]smooth=0(&|$)/.test(location.search);
  if (!off && window.Lenis) {
    const lenis = new Lenis({ lerp: reduce ? 0.12 : 0.075, smoothWheel: true, wheelMultiplier: 1, syncTouch: false });
    api.lenis = lenis;
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    document.documentElement.classList.add('soft-scroll');
  }
  window.MedinaScroll = api;
})();
