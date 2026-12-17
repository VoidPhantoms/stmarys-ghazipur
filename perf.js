/* VOID speed governor: measures the device, then keeps the 3D layers politely small and silent when nobody can see them. */
(function () {
  var w = window, n = navigator, mq = function (q) { return w.matchMedia && matchMedia(q).matches; };
  var cores = n.hardwareConcurrency || 4, mem = n.deviceMemory || 4, coarse = mq('(pointer:coarse)'), c = n.connection || {};
  var save = c.saveData || /(^|-)2g$/.test(c.effectiveType || '');
  var tier = (save || cores <= 2 || mem <= 2) ? 'low' : (coarse || cores <= 4 || mem <= 4) ? 'mid' : 'high';
  document.documentElement.setAttribute('data-tier', tier);
  w.VX = { tier: tier, coarse: coarse, fine: !coarse && mq('(hover:hover)') };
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
    if (document.hidden || !st.vis) return;
    var t = performance.now();
    if (gap && t - st.last < gap) return;                                                    // weaker devices: calmer frame rate
    st.last = t;
    return render.call(this, s, cam);
  };
})();
