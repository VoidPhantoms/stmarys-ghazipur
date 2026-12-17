/* St. Mary's Convent School: editable content.
   Lists every text block an admin can edit and applies saved edits to the page.
   Shared by the website and the admin app. It never touches page code, only text. */
(function () {
  var S = [
    { g: 'Homepage', id: 'hero.eyebrow', label: 'Small line above the headline', type: 'text', sel: '.hero-copy .eyebrow' },
    { g: 'Homepage', id: 'hero.title', label: 'Main headline (two lines)', type: 'two', em: true, sel: '.hero-copy h1', l1: 'First line', l2: 'Second line (highlighted)' },
    { g: 'Homepage', id: 'hero.intro', label: 'Introduction under the headline', type: 'text', long: 1, sel: '.hero-copy > p' },
    { g: 'Homepage', id: 'hero.objective', label: 'Guiding objective (two lines)', type: 'two', sel: '.hero-mini b', l1: 'First line', l2: 'Second line' },
    { g: 'Homepage', id: 'hero.stats', label: 'Three numbers on the homepage', type: 'cards', sel: '.hero-stat', fields: { num: { sel: 'b', label: 'Number' }, label: { sel: 'small', label: 'Label' } } },
    { g: 'Our story', id: 'story.title', label: 'Heading (two lines)', type: 'two', em: true, sel: '#story .section-title', l1: 'First line', l2: 'Second line (highlighted)' },
    { g: 'Our story', id: 'story.text', label: 'Story paragraphs', type: 'paras', sel: '#story .lead' },
    { g: 'Our story', id: 'story.facts', label: 'Three key facts', type: 'cards', sel: '.story-fact', fields: { num: { sel: 'b', label: 'Fact' }, label: { sel: 'span', label: 'Label' } } },
    { g: 'Our values', id: 'values.intro', label: 'Introduction', type: 'text', long: 1, sel: '.values-head .lead' },
    { g: 'Our values', id: 'values.cards', label: 'The six values', type: 'cards', sel: '#values .value-card', fields: { title: { sel: 'h3', label: 'Title' }, text: { sel: 'p', label: 'Description', long: 1 } } },
    { g: 'Campus', id: 'campus.intro', label: 'Campus introduction', type: 'text', long: 1, sel: '#campus .lead' },
    { g: 'Facilities', id: 'fac.intro', label: 'Introduction', type: 'text', long: 1, sel: '#facilities .lead' },
    { g: 'Facilities', id: 'fac.cards', label: 'The four facility cards', type: 'cards', sel: '.facility-card', fields: { title: { sel: 'h3', label: 'Title' }, text: { sel: 'p', label: 'Description', long: 1 } } },
    { g: 'Admissions', id: 'adm.intro', label: 'Introduction', type: 'text', long: 1, sel: '#admissions .lead' },
    { g: 'Admissions', id: 'adm.steps', label: 'The three steps', type: 'cards', sel: '#admissions .step', fields: { title: { sel: 'h3', label: 'Title' }, text: { sel: 'p', label: 'Description', long: 1 } } },
    { g: 'Admissions', id: 'adm.noteTitle', label: 'Notice box title', type: 'text', sel: '.admission-note h3' },
    { g: 'Admissions', id: 'adm.noteText', label: 'Notice box text', type: 'text', long: 1, sel: '.admission-note p' },
    { g: 'Principal', id: 'pr.name', label: 'Principal’s name', type: 'text', sel: '#principal figcaption b' },
    { g: 'Principal', id: 'pr.quotes', label: 'Two quotations', type: 'paras', sel: '#principal .pt > blockquote' },
    { g: 'Principal', id: 'pr.message', label: 'Message paragraphs', type: 'paras', sel: '#principal .pt > p:not(.sg)' },
    { g: 'Gallery', id: 'gal.intro', label: 'Gallery introduction', type: 'text', long: 1, sel: '#gallery .lead' },
    { g: 'Contact', id: 'contact.intro', label: 'Contact introduction', type: 'text', long: 1, sel: '#contact .lead' },
    { g: 'Handbook: About', id: 'hb.about', label: 'History and objective paragraphs', type: 'paras', sel: '#hub-about > p' },
    { g: 'Handbook: About', id: 'hb.special', label: 'Special facilities', type: 'ul', sel: '#hub-about ul', idx: 0 },
    { g: 'Handbook: Academics', id: 'hb.acad', label: 'Academic paragraphs', type: 'paras', sel: '#hub-academics > p' },
    { g: 'Handbook: Academics', id: 'hb.admproc', label: 'Admission procedure points', type: 'ul', sel: '#hub-academics ul', idx: 0 },
    { g: 'Handbook: Campus', id: 'hb.campus', label: 'Campus paragraphs', type: 'paras', sel: '#hub-campus > p' },
    { g: 'Handbook: Rules', id: 'hb.rules1', label: 'Rules of discipline', type: 'ul', sel: '#hub-rules ul', idx: 0 },
    { g: 'Handbook: Rules', id: 'hb.rules2', label: 'Examination rules', type: 'ul', sel: '#hub-rules ul', idx: 1 },
    { g: 'Handbook: Rules', id: 'hb.rules3', label: 'Laboratory rules', type: 'ul', sel: '#hub-rules ul', idx: 2 },
    { g: 'Handbook: Rules', id: 'hb.rules4', label: 'Computer lab rules', type: 'ul', sel: '#hub-rules ul', idx: 3 },
    { g: 'Notices', id: 'nt.announce', label: 'Announcements', type: 'ul', sel: '#hub-notices ul', idx: 0 },
    { g: 'Notices', id: 'nt.app', label: 'e-Care app features', type: 'ul', sel: '#hub-notices ul', idx: 1 },
    { g: 'Toppers', id: 'toppers', label: 'Class X toppers by year', type: 'tops' }
  ];
  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function els(f, root) { var l = Array.prototype.slice.call((root || document).querySelectorAll(f.sel)); return f.idx != null ? (l[f.idx] ? [l[f.idx]] : []) : l; }
  var R = {
    text: function (f, r) { var e = els(f, r)[0]; return e ? norm(e.textContent) : ''; },
    two: function (f, r) { var e = els(f, r)[0], a = '', b = '', after = false; if (!e) return ['', '']; for (var n = e.firstChild; n; n = n.nextSibling) { if (n.nodeName === 'BR') { after = true; continue; } if (after) b += n.textContent; else a += n.textContent; } return [norm(a), norm(b)]; },
    paras: function (f, r) { return els(f, r).map(function (e) { return norm(e.textContent); }); },
    cards: function (f, r) { return els(f, r).map(function (c) { var o = {}; Object.keys(f.fields).forEach(function (k) { var e = c.querySelector(f.fields[k].sel); o[k] = e ? norm(e.textContent) : ''; }); return o; }); },
    ul: function (f, r) { var u = els(f, r)[0]; return u ? Array.prototype.map.call(u.children, function (li) { return norm(li.textContent); }) : []; },
    tops: function (f, r) { return Array.prototype.slice.call((r || document).querySelectorAll('#hub-toppers .tops')).map(function (t) { var h = t.previousElementSibling; return { year: h && h.tagName === 'H4' ? norm(h.textContent) : '', rows: Array.prototype.map.call(t.querySelectorAll('.tc'), function (c) { return { rank: norm(c.children[0].textContent), name: norm(c.children[1].textContent), pct: norm(c.children[2].textContent) }; }) }; }); }
  };
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  var A = {
    text: function (f, v) { var e = els(f)[0]; if (e && typeof v === 'string' && norm(e.textContent) !== norm(v)) e.textContent = v; },
    two: function (f, v) { var e = els(f)[0]; if (!e || !Array.isArray(v) || same(R.two(f), [norm(v[0]), norm(v[1])])) return; e.textContent = ''; e.appendChild(document.createTextNode(v[0])); e.appendChild(document.createElement('br')); if (f.em) { var m = document.createElement('em'); m.textContent = v[1]; e.appendChild(m); } else e.appendChild(document.createTextNode(v[1])); },
    paras: function (f, v) { els(f).forEach(function (e, i) { if (typeof v[i] === 'string' && norm(e.textContent) !== norm(v[i])) e.textContent = v[i]; }); },
    cards: function (f, v) { els(f).forEach(function (c, i) { var o = v[i]; if (!o) return; Object.keys(f.fields).forEach(function (k) { var e = c.querySelector(f.fields[k].sel); if (e && typeof o[k] === 'string' && norm(e.textContent) !== norm(o[k])) e.textContent = o[k]; }); }); },
    ul: function (f, v) { var u = els(f)[0]; if (!u || !Array.isArray(v) || same(R.ul(f), v.map(norm))) return; u.textContent = ''; v.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; u.appendChild(li); }); },
    tops: function (f, v) {
      if (!Array.isArray(v) || same(R.tops(f), v)) return;
      var tops = Array.prototype.slice.call(document.querySelectorAll('#hub-toppers .tops')); if (!tops.length) return;
      var last = tops[tops.length - 1], parent = last.parentNode;
      v.forEach(function (g, i) {
        var t = tops[i], h;
        if (!t) { h = document.createElement('h4'); t = document.createElement('div'); t.className = 'tops'; var ref = tops[tops.length - 1]; ref.parentNode.insertBefore(h, ref.nextSibling); h.parentNode.insertBefore(t, h.nextSibling); tops.push(t); } else { h = t.previousElementSibling; }
        if (h && h.tagName === 'H4') h.textContent = g.year;
        t.textContent = '';
        (g.rows || []).forEach(function (r) { var c = document.createElement('div'); c.className = 'tc'; var b = document.createElement('b'), s = document.createElement('span'), e = document.createElement('em'); b.textContent = r.rank; s.textContent = r.name; e.textContent = r.pct; c.appendChild(b); c.appendChild(s); c.appendChild(e); t.appendChild(c); });
      });
      for (var k = tops.length - 1; k >= v.length; k--) { var h2 = tops[k].previousElementSibling; if (h2 && h2.tagName === 'H4') h2.remove(); tops[k].remove(); }
    }
  };
  window.SMC_SCHEMA = S;
  window.SMC_READ_ALL = function (root) { var o = {}; S.forEach(function (f) { o[f.id] = R[f.type](f, root); }); return o; };
  window.SMC_APPLY = function (c) { if (!c || !c.t) return; S.forEach(function (f) { if (c.t[f.id] !== undefined) { try { A[f.type](f, c.t[f.id]); } catch (e) { } } }); };
  if (!window.SMC_ADMIN) { var go = function () { window.SMC_APPLY(window.SMC); }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go(); }
})();
