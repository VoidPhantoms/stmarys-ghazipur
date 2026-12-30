/* VOID living background: a domain-warped noise shader (silky gold + teal light) that only runs while its section is on screen. */
(function () {
  'use strict';
  var tier = (window.VX && window.VX.tier) || 'mid';
  if (tier !== 'high' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  var FS = '#version 300 es\nprecision mediump float;out vec4 o;uniform vec2 r;uniform float t;'
    + 'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}'
    + 'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}'
    + 'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.02+vec2(1.7,9.2);a*=.5;}return v;}'
    + 'void main(){vec2 u=gl_FragCoord.xy/r.xy;u.x*=r.x/r.y;vec2 q=vec2(fbm(u*1.6+t*.05),fbm(u*1.6+vec2(5.2,1.3)-t*.04));vec2 w=vec2(fbm(u*1.8+q*2.2+t*.06),fbm(u*1.8+q*2.2+vec2(8.3,2.8)));float f=fbm(u*1.5+w*2.4);'
    + 'vec3 c=mix(vec3(.012,.03,.12),vec3(.035,.11,.42),smoothstep(.15,.7,f));c=mix(c,vec3(.82,.55,.24),pow(smoothstep(.55,.95,f+w.x*.25),2.6)*.5);c+=vec3(.12,.28,.62)*pow(q.x,3.)*.4;'
    + 'float g=h(gl_FragCoord.xy+fract(t)*91.)-.5;c+=g*.035;o=vec4(c,1.);}';
  function make(host) {
    var cv = document.createElement('canvas'); cv.className = 'vx-shader'; cv.setAttribute('aria-hidden', 'true');
    var gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' }); if (!gl) return;
    function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return gl.getShaderParameter(x, gl.COMPILE_STATUS) ? x : null; }
    var vs = sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}'), fs = sh(gl.FRAGMENT_SHADER, FS); if (!vs || !fs) return;
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return; gl.useProgram(pr);
    var ur = gl.getUniformLocation(pr, 'r'), ut = gl.getUniformLocation(pr, 't');
    host.insertBefore(cv, host.firstChild);
    var scale = tier === 'high' ? 0.5 : 0.38, vis = false, raf = 0, t0 = performance.now(), last = 0;
    function size() { cv.width = Math.max(2, Math.round(host.clientWidth * scale)); cv.height = Math.max(2, Math.round(host.clientHeight * scale)); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(ur, cv.width, cv.height); }
    function draw(now) { raf = 0; if (!vis || document.hidden) return; if (window.VX && window.VX.scrolling) { raf = requestAnimationFrame(draw); return; } if (now - last > 33) { last = now; gl.uniform1f(ut, (now - t0) / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3); } raf = requestAnimationFrame(draw); }
    size(); addEventListener('resize', function () { size(); });
    new IntersectionObserver(function (e) { vis = e[0].isIntersecting; if (vis && !raf) raf = requestAnimationFrame(draw); }, { rootMargin: '80px' }).observe(host);
  }
  ['#contact', '#gallery'].forEach(function (s) { var el = document.querySelector(s); if (el) { if (getComputedStyle(el).position === 'static') el.style.position = 'relative'; make(el); } });
})();
