/* VOID speed governor: measures the device, then keeps the 3D layers politely small and silent when nobody can see them. */
(function () {
  var w = window, n = navigator, mq = function (q) { return w.matchMedia && matchMedia(q).matches; };
  var cores = n.hardwareConcurrency || 4, mem = n.deviceMemory || 4, coarse = mq('(pointer:coarse)'), c = n.connection || {};
  var save = c.saveData || /(^|-)2g$/.test(c.effectiveType || '');
  var tier = (save || cores <= 2 || mem <= 2) ? 'low' : (coarse || cores <= 4 || mem <= 4) ? 'mid' : 'high';
  document.documentElement.setAttribute('data-tier', tier);
  w.VX = { tier: tier, coarse: coarse, fine: !coarse && mq('(hover:hover)'), scrolling: false };
  var st0;                                                                                 // while the page is moving, every background effect rests: scrolling gets the whole GPU
  var root = document.documentElement;
  var rest = function () { if (!w.VX.scrolling) root.classList.add('vx-scrolling'); w.VX.scrolling = true; clearTimeout(st0); st0 = setTimeout(function () { w.VX.scrolling = false; root.classList.remove('vx-scrolling'); }, 160); };
  addEventListener('scroll', rest, { passive: true }); addEventListener('wheel', rest, { passive: true }); addEventListener('touchmove', rest, { passive: true });
  if (!w.THREE || !THREE.WebGLRenderer) return;
  var P = THREE.WebGLRenderer.prototype, cap = { low: 1, mid: 1.35, high: 1.75 }[tier];
  var setPR = P.setPixelRatio;
  P.setPixelRatio = function (v) { return setPR.call(this, Math.min(v, cap)); };          // fewer pixels, same look
  var render = P.render, gap = { low: 1000 / 24, mid: 1000 / 40, high: 0 }[tier];
  P.render = function (s, cam) {
    var st = this.__vx || (this.__vx = { last: 0, vis: true });
    if (!st.io && 'IntersectionObserver' in w && this.domElement) {                         // stop drawing when scrolled out of view
      st.io = new IntersectionObserver(function (e) { st.vis = e[0].isIntersecting; }, { rootMargin: '160px' });
      st.io.observe(this.domElement);
    }
    if (st.bg === undefined && this.domElement) { try { st.bg = getComputedStyle(this.domElement).position === 'fixed'; } catch (e) { st.bg = false; } if (st.bg && this.getPixelRatio) { var capBg = tier === 'high' ? 1 : 0.75; if (this.getPixelRatio() > capBg) this.setPixelRatio(capBg); } }
    if (document.hidden || !st.vis || w.VX.scrolling) return;
    var t = performance.now();
    var g = st.bg ? Math.max(gap, 1000 / 30) : gap;                                           // the full-screen background never needs more than 30 fps
    if (g && t - st.last < g) return;                                                    // weaker devices: calmer frame rate
    st.last = t;
    return render.call(this, s, cam);
  };
})();
