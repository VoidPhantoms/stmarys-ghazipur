/* VOID experience layer: cinematic opening, scroll text transitions, cursor, floating-menu behaviour, live notices from the admin app. */
(function () {
  'use strict';
  var d = document, h = d.documentElement, w = window;
  var reduce = w.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = !!(w.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches);
  var tier = (w.VX && w.VX.tier) || 'mid';
  var $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  h.classList.add('vx');

  /* ---------------- 1. loading page: 1 to 2 seconds, skippable, never waits for the 3D model ---------------- */
  var ld = $('#ld'), seen = false;
  try { seen = sessionStorage.getItem('vxSeen') === '1'; } catch (e) { }
  var t0 = 0, dur = reduce ? 200 : (seen ? 700 : 1400), cap = 2800, ready = false, opened = false;   // measured from the moment the visitor opened the page
  var elF = $('#ldFill'), elP = $('#ldPct'), elS = $('#ldSt'), elT = $('#ldTip');
  var tips = ['Tap \u201cAsk Void\u201d for instant answers about admissions and school life.', 'Use \u201cDrive through the campus\u201d to explore the 3D school.', 'Open the Gallery to browse photos by event.', 'The menu takes you to any section in one tap.'];
  if (elT) elT.textContent = tips[Math.floor(Math.random() * tips.length)];
  function open() {
    if (opened) return; opened = true;
    if (elF) elF.style.transform = 'scaleX(1)'; if (elP) elP.textContent = '100%'; if (elS) elS.textContent = 'LOADING CAMPUS \u00b7 14/14';
    if (ld) { ld.classList.add('vx-go'); ld.setAttribute('aria-hidden', 'true'); setTimeout(function () { ld.classList.add('vx-done'); }, 700); }
    h.classList.add('vx-ready');
    try { sessionStorage.setItem('vxSeen', '1'); } catch (e) { }
    hero();
  }
  var fontsOk = (d.fonts && d.fonts.ready) ? Promise.race([d.fonts.ready, new Promise(function (r) { setTimeout(r, 1200); })]) : Promise.resolve();
  var dom = new Promise(function (r) { if (d.readyState !== 'loading') r(); else d.addEventListener('DOMContentLoaded', r); });
  Promise.all([fontsOk, dom]).then(function () { ready = true; });
  (function tick() {
    if (opened) return;
    var el = performance.now() - t0, p = Math.min(1, el / dur), v = 1 - Math.pow(1 - p, 3);
    if (!ready) v = Math.min(v, 0.92);
    if (elF) elF.style.transform = 'scaleX(' + v.toFixed(3) + ')';
    if (elP) elP.textContent = Math.round(v * 100) + '%';
    if (elS) elS.textContent = 'LOADING CAMPUS \u00b7 ' + Math.round(v * 14) + '/14';
    if (el >= cap || (ready && el >= dur)) return open();
    requestAnimationFrame(tick);
  })();
  var sk = $('#ldSkip'); if (sk) sk.addEventListener('click', open);

  /* ---------------- 2. scroll text transitions ---------------- */
  function splitWords(el) {
    var tw = d.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [], n, i = 0;
    while ((n = tw.nextNode())) nodes.push(n);
    nodes.forEach(function (t) {
      var f = d.createDocumentFragment();
      t.nodeValue.split(/(\s+)/).forEach(function (p) {
        if (!p) return;
        if (/^\s+$/.test(p)) { f.appendChild(d.createTextNode(p)); return; }
        var o = d.createElement('span'), s = d.createElement('span');
        o.className = 'vx-ln'; s.textContent = p; s.style.setProperty('--i', i++); o.appendChild(s); f.appendChild(o);
      });
      t.parentNode.replaceChild(f, t);
    });
  }
  var io = ('IntersectionObserver' in w) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('vx-on'); io.unobserve(e.target); } });
  }, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' }) : null;
  var heroEls = [];
  if (!reduce) {
    $$('.section-title, .hero-copy h1').forEach(function (el) {
      if (el.querySelector('.vx-ln')) return;
      splitWords(el);
      if (el.closest('.hero')) heroEls.push(el); else if (io) io.observe(el); else el.classList.add('vx-on');
    });
    var fadeSel = '.section-kicker,.lead,.value-card,.facility-card,.update-card,.step,.story-fact,.story-side,.campus-photo,.admission-note,.contact-line,.pf,#principal .pt>p,#principal blockquote';
    $$(fadeSel).forEach(function (el, i) {
      if (el.classList.contains('reveal') || el.closest('#gg')) return;
      el.classList.add('vx-fade'); el.style.setProperty('--d', ((i % 3) * 90) + 'ms');
      if (io) io.observe(el); else el.classList.add('vx-on');
    });
    $$('.hero-copy .eyebrow,.hero-copy p,.hero-actions,.hero-statline,.scene-dock').forEach(function (el, i) { el.classList.add('vx-fade'); el.style.setProperty('--d', (400 + i * 120) + 'ms'); heroEls.push(el); });
  }
  function hero() { heroEls.forEach(function (el) { requestAnimationFrame(function () { el.classList.add('vx-on'); }); }); }
  if (reduce) hero();

  /* ---------------- 3. menu: active section, progress line, scrolled state ---------------- */
  var prog = d.createElement('div'); prog.className = 'vx-progress'; d.body.appendChild(prog);
  var links = $$('.nav a[href^="#"]'), secs = links.map(function (a) { return $(a.getAttribute('href')); }), tops = [];
  function measure() { tops = secs.map(function (q) { return q ? q.offsetTop : 1e9; }); } measure(); addEventListener('resize', measure); addEventListener('load', measure); setTimeout(measure, 3500);
  var ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      var max = h.scrollHeight - innerHeight; prog.style.setProperty('--p', max > 0 ? Math.min(1, scrollY / max).toFixed(4) : 0);
      var y = scrollY + innerHeight * 0.4, cur = -1;
      tops.forEach(function (t, i) { if (t <= y) cur = i; });
      links.forEach(function (a, i) { a.classList.toggle('on', i === cur); });
      ticking = false;
    });
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  var cta = links[links.length - 1]; if (cta && /contact/i.test(cta.getAttribute('href'))) cta.classList.add('nav-cta');

  /* ---------------- 4. 3D controls: one quiet button that opens the panel ---------------- */
  var dock = $('.scene-dock'), dh = dock && $('.dock-head', dock);
  if (dock && dh) { dh.setAttribute('role', 'button'); dh.tabIndex = 0; dh.setAttribute('aria-expanded', 'false');
    var tg = function () { dock.classList.toggle('open'); dh.setAttribute('aria-expanded', dock.classList.contains('open')); };
    dh.addEventListener('click', tg); dh.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tg(); } }); }

  /* ---------------- 5. live from the admin app: latest notice + "updated" stamp ---------------- */
  var S = w.SMC || {}, T = S.t || {};
  var notices = T['nt.announce'] || $$('#hub-notices ul')[0] && $$('#hub-notices ul li')[0] && [$('#hub-notices ul li').textContent.trim()] || [];
  var txt = (notices[0] || '').trim(), closed = false;
  try { closed = sessionStorage.getItem('vxNoticeClosed') === txt; } catch (e) { }
  if (txt && !closed) {
    var nb = d.createElement('div'); nb.className = 'vx-notice'; nb.setAttribute('role', 'region'); nb.setAttribute('aria-label', 'Latest notice');
    var b1 = d.createElement('b'); b1.textContent = 'Notice'; var a1 = d.createElement('a'); a1.href = '#explore'; a1.textContent = txt;
    var x = d.createElement('button'); x.type = 'button'; x.setAttribute('aria-label', 'Dismiss notice'); x.textContent = '\u00d7';
    x.onclick = function () { nb.remove(); h.classList.remove('vx-notice-on'); try { sessionStorage.setItem('vxNoticeClosed', txt); } catch (e) { } };
    nb.appendChild(b1); nb.appendChild(a1); nb.appendChild(x); d.body.appendChild(nb); h.classList.add('vx-notice-on');
  }
  if (S.ts) {
    var f = $('footer') || $('.footer'); if (f) { var p = d.createElement('p'); p.className = 'vx-stamp';
      p.textContent = 'Website updated ' + new Date(S.ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); f.appendChild(p); }
  }

  /* ---------------- 6. cursor: dot + ring, then the fluid splash on first move (desktop mice only) ---------------- */
  if (fine && !reduce) {
    var dot = d.createElement('i'), ring = d.createElement('i'); dot.className = 'vx-dot'; ring.className = 'vx-ring'; d.body.appendChild(ring); d.body.appendChild(dot);
    var mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my, started = false, hot = 'a,button,.btn,[role=button],.gi,.xt,input,select,textarea,summary,label';
    var loop = function () { rx += (mx - rx) * 0.2; ry += (my - ry) * 0.2; dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)'; ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)'; requestAnimationFrame(loop); };
    addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      mx = e.clientX; my = e.clientY;
      if (!started) { started = true; h.classList.add('vx-cursor'); dot.classList.add('on'); ring.classList.add('on'); rx = mx; ry = my; loop();
        if (tier !== 'low') { var sc = d.createElement('script'); sc.src = 'splash-cursor.js'; sc.async = true; d.head.appendChild(sc); } }
      var t = e.target; ring.classList.toggle('hot', !!(t && t.closest && t.closest(hot)));
    }, { passive: true });
    d.addEventListener('pointerleave', function () { ring.classList.remove('on'); dot.classList.remove('on'); });
    /* magnetic buttons */
    $$('.btn,.nav-cta').forEach(function (b) {
      b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); b.style.translate = ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + 'px ' + ((e.clientY - r.top - r.height / 2) * 0.28).toFixed(1) + 'px'; });
      b.addEventListener('pointerleave', function () { b.style.translate = ''; });
    });
  }

  /* ---------------- 7. phone menu: a bottom sheet (like the reference), built from the same links ---------------- */
  (function () {
    var btn = $('#menuBtn'), nav = $('#nav'); if (!btn || !nav) return;
    var bg = d.createElement('div'), sh = d.createElement('div'); bg.className = 'vx-sbg'; sh.className = 'vx-sheet'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-label', 'Menu');
    var top = d.createElement('div'); top.className = 'sh-top';
    var br = d.createElement('span'); br.className = 'sh-brand'; br.textContent = "ST. MARY'S";
    var x = d.createElement('button'); x.type = 'button'; x.className = 'sh-x'; x.setAttribute('aria-label', 'Close menu'); x.textContent = '\u00d7'; top.appendChild(br); top.appendChild(x);
    var nv = d.createElement('nav'); $$('a[href^="#"]', nav).forEach(function (a) { if (a.classList.contains('nav-cta')) return; var c = d.createElement('a'); c.href = a.getAttribute('href'); c.textContent = a.textContent; nv.appendChild(c); });
    var acts = d.createElement('div'); acts.className = 'sh-acts';
    var tel = $('a[href^="tel:"]'), call = d.createElement('a'); call.className = 'sh-ghost'; call.textContent = 'Call the school'; call.href = tel ? tel.getAttribute('href') : '#contact';
    var adm = d.createElement('a'); adm.className = 'sh-main'; adm.href = '#admissions'; adm.textContent = 'Admissions \u2197'; acts.appendChild(call); acts.appendChild(adm);
    sh.appendChild(top); sh.appendChild(nv); sh.appendChild(acts); d.body.appendChild(bg); d.body.appendChild(sh);
    function set(o) { sh.classList.toggle('open', o); bg.classList.toggle('open', o); btn.setAttribute('aria-expanded', o ? 'true' : 'false'); h.style.overflow = o ? 'hidden' : ''; }
    btn.addEventListener('click', function (e) { e.preventDefault(); e.stopImmediatePropagation(); set(!sh.classList.contains('open')); }, true);
    bg.addEventListener('click', function () { set(false); }); x.addEventListener('click', function () { set(false); });
    sh.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a')) set(false); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
  })();

  /* decorative hero loops (clouds, bubbles) rest whenever the hero is off screen */
  (function () { var hr = $('.hero'); if (!hr || !('IntersectionObserver' in w)) return; new IntersectionObserver(function (e) { h.classList.toggle('vx-hero-off', !e[0].isIntersecting); }, { threshold: 0 }).observe(hr); })();
})();
