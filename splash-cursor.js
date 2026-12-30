/* VOID splash cursor: a small real-time fluid simulation (Navier-Stokes on the GPU) that follows the mouse.
   Idea and maths from Pavel Dobryakov's WebGL Fluid Simulation (MIT). Written fresh for this site: WebGL2, sleeps when idle, light by default. */
(function () {
  'use strict';
  if (window.__vxFluid) return; window.__vxFluid = 1;
  var tier = (window.VX && window.VX.tier) || 'mid';
  var C = { SIM: tier === 'high' ? 96 : 72, DYE: tier === 'high' ? 640 : 420, ITER: tier === 'high' ? 16 : 10, CURL: 22, RADIUS: 0.2, FORCE: 5600, VDISS: 2.2, DDISS: 3.4, PRESS: 0.78, TINT: 0.17 };
  var cv = document.createElement('canvas'); cv.id = 'vxFluid'; cv.setAttribute('aria-hidden', 'true');
  var gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return;
  document.body.appendChild(cv);

  var VS = '#version 300 es\nprecision highp float;out vec2 vUv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));vUv=p;gl_Position=vec4(p*2.-1.,0.,1.);}';
  var HEAD = '#version 300 es\nprecision highp float;precision highp sampler2D;in vec2 vUv;out vec4 o;uniform vec2 t;';
  var FS = {
    splat: HEAD + 'uniform sampler2D u;uniform float a,r;uniform vec3 c;uniform vec2 p;void main(){vec2 d=vUv-p;d.x*=a;o=vec4(texture(u,vUv).xyz+exp(-dot(d,d)/r)*c,1.);}',
    advect: HEAD + 'uniform sampler2D v,s;uniform float dt,k;void main(){vec2 q=vUv-dt*texture(v,vUv).xy*t;o=texture(s,q)/(1.+k*dt);}',
    div: HEAD + 'uniform sampler2D v;void main(){vec2 C=texture(v,vUv).xy;float L=texture(v,vUv-vec2(t.x,0.)).x,R=texture(v,vUv+vec2(t.x,0.)).x,T=texture(v,vUv+vec2(0.,t.y)).y,B=texture(v,vUv-vec2(0.,t.y)).y;if(vUv.x-t.x<0.)L=-C.x;if(vUv.x+t.x>1.)R=-C.x;if(vUv.y+t.y>1.)T=-C.y;if(vUv.y-t.y<0.)B=-C.y;o=vec4(.5*(R-L+T-B),0.,0.,1.);}',
    curl: HEAD + 'uniform sampler2D v;void main(){float L=texture(v,vUv-vec2(t.x,0.)).y,R=texture(v,vUv+vec2(t.x,0.)).y,T=texture(v,vUv+vec2(0.,t.y)).x,B=texture(v,vUv-vec2(0.,t.y)).x;o=vec4(.5*(R-L-T+B),0.,0.,1.);}',
    vort: HEAD + 'uniform sampler2D v,cu;uniform float k,dt;void main(){float L=texture(cu,vUv-vec2(t.x,0.)).x,R=texture(cu,vUv+vec2(t.x,0.)).x,T=texture(cu,vUv+vec2(0.,t.y)).x,B=texture(cu,vUv-vec2(0.,t.y)).x,Cc=texture(cu,vUv).x;vec2 f=.5*vec2(abs(T)-abs(B),abs(R)-abs(L));f/=length(f)+1e-4;f*=k*Cc;f.y*=-1.;vec2 s=texture(v,vUv).xy+f*dt;o=vec4(clamp(s,-1000.,1000.),0.,1.);}',
    press: HEAD + 'uniform sampler2D p,dv;void main(){float L=texture(p,vUv-vec2(t.x,0.)).x,R=texture(p,vUv+vec2(t.x,0.)).x,T=texture(p,vUv+vec2(0.,t.y)).x,B=texture(p,vUv-vec2(0.,t.y)).x;o=vec4((L+R+B+T-texture(dv,vUv).x)*.25,0.,0.,1.);}',
    grad: HEAD + 'uniform sampler2D p,v;void main(){float L=texture(p,vUv-vec2(t.x,0.)).x,R=texture(p,vUv+vec2(t.x,0.)).x,T=texture(p,vUv+vec2(0.,t.y)).x,B=texture(p,vUv-vec2(0.,t.y)).x;vec2 s=texture(v,vUv).xy-vec2(R-L,T-B);o=vec4(s,0.,1.);}',
    clear: HEAD + 'uniform sampler2D u;uniform float k;void main(){o=k*texture(u,vUv);}',
    show: HEAD + 'uniform sampler2D u;void main(){vec3 c=max(texture(u,vUv).rgb,0.);c=1.-exp(-c*1.6);o=vec4(c,max(c.r,max(c.g,c.b)));}'
  };
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; }
  var vs = sh(gl.VERTEX_SHADER, VS); if (!vs) return;
  var P = {};
  for (var k in FS) {
    var fs = sh(gl.FRAGMENT_SHADER, FS[k]); if (!fs) return;
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    var U = {}, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var nm = gl.getActiveUniform(pr, i).name; U[nm] = gl.getUniformLocation(pr, nm); }
    P[k] = { p: pr, u: U };
  }
  var cur = null;
  function use(name) { cur = P[name]; gl.useProgram(cur.p); return cur.u; }
  function fbo(w, h, ifmt, fmt, filt) {
    var tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, gl.HALF_FLOAT, null);
    var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0);
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    return { tx: tx, f: f, w: w, h: h, tx_: 1 / w, ty_: 1 / h };
  }
  function pair(w, h, a, b, c) { var A = fbo(w, h, a, b, c), B = fbo(w, h, a, b, c); return { get r() { return A; }, get w() { return B; }, swap: function () { var t = A; A = B; B = t; } }; }
  function res(r) { var a = innerWidth / innerHeight; if (a < 1) a = 1 / a; var mn = Math.round(r), mx = Math.round(r * a); return innerWidth > innerHeight ? { w: mx, h: mn } : { w: mn, h: mx }; }
  var vel, dye, div, curl, prs, sr, dr;
  function build() {
    sr = res(C.SIM); dr = res(C.DYE); var L = gl.LINEAR, N = gl.NEAREST;
    vel = pair(sr.w, sr.h, gl.RG16F, gl.RG, L); dye = pair(dr.w, dr.h, gl.RGBA16F, gl.RGBA, L);
    div = fbo(sr.w, sr.h, gl.R16F, gl.RED, N); curl = fbo(sr.w, sr.h, gl.R16F, gl.RED, N); prs = pair(sr.w, sr.h, gl.R16F, gl.RED, N);
  }
  function resize() { var dpr = 1; cv.width = Math.max(2, Math.round(innerWidth * dpr / 2)); cv.height = Math.max(2, Math.round(innerHeight * dpr / 2)); build(); }
  function bind(tx, unit, loc) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tx); gl.uniform1i(loc, unit); }
  function blit(t) { if (t) { gl.viewport(0, 0, t.w, t.h); gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); } else { gl.viewport(0, 0, cv.width, cv.height); gl.bindFramebuffer(gl.FRAMEBUFFER, null); } gl.drawArrays(gl.TRIANGLES, 0, 3); }
  function splat(x, y, dx, dy, col) {
    var u = use('splat'); gl.uniform2f(u.t, vel.r.tx_, vel.r.ty_);
    bind(vel.r.tx, 0, u.u); gl.uniform1f(u.a, cv.width / cv.height); gl.uniform2f(u.p, x, y); gl.uniform3f(u.c, dx, dy, 0); var rd = C.RADIUS / 100; gl.uniform1f(u.r, cv.width > cv.height ? rd * (cv.width / cv.height) : rd); blit(vel.w); vel.swap();
    bind(dye.r.tx, 0, u.u); gl.uniform3f(u.c, col[0], col[1], col[2]); blit(dye.w); dye.swap();
  }
  function step(dt) {
    gl.disable(gl.BLEND); var u;
    u = use('curl'); gl.uniform2f(u.t, vel.r.tx_, vel.r.ty_); bind(vel.r.tx, 0, u.v); blit(curl);
    u = use('vort'); gl.uniform2f(u.t, vel.r.tx_, vel.r.ty_); bind(vel.r.tx, 0, u.v); bind(curl.tx, 1, u.cu); gl.uniform1f(u.k, C.CURL); gl.uniform1f(u.dt, dt); blit(vel.w); vel.swap();
    u = use('div'); gl.uniform2f(u.t, vel.r.tx_, vel.r.ty_); bind(vel.r.tx, 0, u.v); blit(div);
    u = use('clear'); bind(prs.r.tx, 0, u.u); gl.uniform1f(u.k, C.PRESS); blit(prs.w); prs.swap();
    u = use('press'); gl.uniform2f(u.t, vel.r.tx_, vel.r.ty_); bind(div.tx, 1, u.dv);
    for (var i = 0; i < C.ITER; i++) { bind(prs.r.tx, 0, u.p); blit(prs.w); prs.swap(); }
    u = use('grad'); gl.uniform2f(u.t, vel.r.tx_, vel.r.ty_); bind(prs.r.tx, 0, u.p); bind(vel.r.tx, 1, u.v); blit(vel.w); vel.swap();
    u = use('advect'); gl.uniform2f(u.t, vel.r.tx_, vel.r.ty_); bind(vel.r.tx, 0, u.v); bind(vel.r.tx, 1, u.s); gl.uniform1f(u.dt, dt); gl.uniform1f(u.k, C.VDISS); blit(vel.w); vel.swap();
    gl.uniform2f(u.t, vel.r.tx_, vel.r.ty_); bind(vel.r.tx, 0, u.v); bind(dye.r.tx, 1, u.s); gl.uniform1f(u.k, C.DDISS); blit(dye.w); dye.swap();
  }
  function draw() { var u = use('show'); bind(dye.r.tx, 0, u.u); gl.clearColor(0, 0, 0, 0); gl.viewport(0, 0, cv.width, cv.height); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); }

  /* palette from the site: gold, mint, jade, soft blue */
  var PAL = [[0.89, 0.79, 0.58], [0.5, 0.88, 0.77], [0.04, 0.55, 0.45], [0.42, 0.62, 1.0], [0.97, 0.7, 0.55]];
  var pi = 0, pt = 0;
  function colour(now) { if (now - pt > 900) { pt = now; pi = (pi + 1) % PAL.length; } var a = PAL[pi], b = PAL[(pi + 1) % PAL.length], k = Math.min(1, (now - pt) / 900); return [(a[0] + (b[0] - a[0]) * k) * C.TINT, (a[1] + (b[1] - a[1]) * k) * C.TINT, (a[2] + (b[2] - a[2]) * k) * C.TINT]; }

  var px = 0, py = 0, moved = false, lastMove = 0, running = false, last = 0, inited = false;
  function frame(now) {
    if (document.hidden) { running = false; return; }
    var dt = Math.min((now - (last || now)) / 1000, 0.016666); last = now;
    if (moved) { moved = false; }
    if (dt > 0) step(dt);
    draw();
    if (now - lastMove > 2800) { running = false; last = 0; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); cv.style.display = 'none'; return; }   // asleep: zero cost until the mouse moves again
    requestAnimationFrame(frame);
  }
  addEventListener('pointermove', function (e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    var x = e.clientX / innerWidth, y = 1 - e.clientY / innerHeight, now = performance.now();
    if (!inited) { inited = true; resize(); px = x; py = y; }
    var dx = (x - px) * C.FORCE, dy = (y - py) * C.FORCE; px = x; py = y; lastMove = now; moved = true;
    if (Math.abs(dx) + Math.abs(dy) > 0.01) splat(x, y, dx, dy, colour(now));
    if (!running) { running = true; cv.style.display = 'block'; requestAnimationFrame(frame); }
  }, { passive: true });
  var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (inited) resize(); }, 200); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && Date.now) { lastMove = performance.now(); } });
  window.__vxFluidOk = true;
})();
