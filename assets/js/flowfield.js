/* Phase portrait background.
 * Particles drift along the vector field of a dynamical system and leave
 * fading trails. 3D systems (Lorenz) are drawn as a 2D projection. Clicking empty space releases a brighter tracer from that
 * state; press "c" to clear tracers. Choice of system is saved. */
(function () {
  'use strict';

  var canvas = document.getElementById('flowfield');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var SYSTEMS = {
    vanderpol: {
      // x'' - mu (1 - x^2) x' + x = 0: every start settles on one limit cycle
      f: function (x, y) { return [y, 1.2 * (1 - x * x) * y - x]; },
      xr: [-3.2, 3.2], yr: [-5, 5], dt: 0.012
    },
    pendulum: {
      // damped pendulum: spirals into the hanging rest states
      f: function (x, y) { return [y, -Math.sin(x) - 0.18 * y]; },
      xr: [-2 * Math.PI, 2 * Math.PI], yr: [-3.4, 3.4], dt: 0.02, wrap: true
    },
    duffing: {
      // double-well oscillator with damping: two basins
      f: function (x, y) { return [y, x - x * x * x - 0.22 * y]; },
      xr: [-2, 2], yr: [-1.6, 1.6], dt: 0.016
    },
    hopf: {
      // normal form past a Hopf bifurcation: stable circle of radius 1
      f: function (x, y) { var s = 1 - x * x - y * y; return [x * s - y, y * s + x]; },
      xr: [-2, 2], yr: [-2, 2], dt: 0.012
    },
    lorenz: {
      // Lorenz system (sigma 10, rho 28, beta 8/3): a 3D chaotic attractor,
      // drawn in the x-z plane so the two wings show
      f: function (x, y, z) { return [10 * (y - x), x * (28 - z) - y, x * y - (8 / 3) * z]; },
      xr: [-26, 26], yr: [-2, 54], dt: 0.003, tracerSteps: 1,
      project: function (p) { return [p.x, p.z]; },
      lift: function (u, v) { return { x: u, y: u + (Math.random() - 0.5), z: v }; },
      sample: function () {
        return { x: -25 + Math.random() * 50, y: -30 + Math.random() * 60, z: Math.random() * 50 };
      }
    }
  };

  var MAX_TRACERS = 3;
  var current = 'vanderpol';
  try {
    var saved = localStorage.getItem('flow');
    if (saved && SYSTEMS[saved]) current = saved;
  } catch (e) {}

  var W = 0, H = 0, dpr = 1;
  var view = { cx: 0, cy: 0, sx: 1, sy: 1 };
  var particles = [];
  var tracers = [];
  var colours = {};
  var running = false;

  function readColours() {
    var cs = getComputedStyle(document.documentElement);
    colours.bg = (cs.getPropertyValue('--bg-rgb') || '11, 15, 20').trim();
    colours.flow = (cs.getPropertyValue('--flow') || '94, 234, 212').trim();
    colours.tracer = (cs.getPropertyValue('--tracer') || '255, 196, 120').trim();
    colours.light = document.documentElement.getAttribute('data-theme') === 'paper';
  }

  function sys() { return SYSTEMS[current]; }

  function fitView() {
    var s = sys();
    view.sx = W / (s.xr[1] - s.xr[0]);
    view.sy = H / (s.yr[1] - s.yr[0]);
    view.cx = (s.xr[0] + s.xr[1]) / 2;
    view.cy = (s.yr[0] + s.yr[1]) / 2;
  }

  function toScreen(x, y) {
    return [W / 2 + (x - view.cx) * view.sx, H / 2 - (y - view.cy) * view.sy];
  }
  function toState(px, py) {
    return [view.cx + (px - W / 2) / view.sx, view.cy - (py - H / 2) / view.sy];
  }

  function randomState() {
    var s = sys();
    if (s.sample) return s.sample();
    // start a little outside the view so flow enters from the edges too
    var mx = (s.xr[1] - s.xr[0]) * 0.1, my = (s.yr[1] - s.yr[0]) * 0.1;
    return { x: s.xr[0] - mx + Math.random() * (s.xr[1] - s.xr[0] + 2 * mx),
             y: s.yr[0] - my + Math.random() * (s.yr[1] - s.yr[0] + 2 * my), z: 0 };
  }

  // the plotted (u, v) coordinates of a state
  function proj(p) {
    var s = sys();
    return s.project ? s.project(p) : [p.x, p.y];
  }

  function newParticle() {
    var p = randomState();
    p.age = 0;
    p.life = 120 + Math.random() * 260;
    return p;
  }

  function step(p, dt) {
    var s = sys();
    var k1 = s.f(p.x, p.y, p.z);
    var k2 = s.f(p.x + 0.5 * dt * k1[0], p.y + 0.5 * dt * k1[1], p.z + 0.5 * dt * (k1[2] || 0));
    p.x += dt * k2[0];
    p.y += dt * k2[1];
    p.z += dt * (k2[2] || 0);
    if (s.wrap) {
      var span = s.xr[1] - s.xr[0];
      if (p.x > s.xr[1]) p.x -= span;
      else if (p.x < s.xr[0]) p.x += span;
    }
    return Math.sqrt(k2[0] * k2[0] + k2[1] * k2[1]);
  }

  function bad(p) { return !isFinite(p.x) || !isFinite(p.y) || !isFinite(p.z); }

  function clearCanvas() {
    ctx.fillStyle = 'rgb(' + colours.bg + ')';
    ctx.fillRect(0, 0, W, H);
  }

  function segment(q0, q1) {
    var a = toScreen(q0[0], q0[1]), b = toScreen(q1[0], q1[1]);
    if (Math.abs(a[0] - b[0]) > W / 2) return; // skip the jump when an angle wraps
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
  }

  // Reduced motion: one still picture of streamlines, no animation
  function drawStill() {
    var s = sys();
    clearCanvas();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(' + colours.flow + ',0.22)';
    ctx.beginPath();
    for (var i = 0; i < 260; i++) {
      var p = newParticle();
      for (var k = 0; k < 160; k++) {
        var q0 = proj(p);
        step(p, s.dt);
        if (bad(p)) break;
        segment(q0, proj(p));
      }
    }
    ctx.stroke();
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fitView();
    var n = Math.min(520, Math.max(140, Math.floor((W * H) / 4200)));
    particles = [];
    for (var i = 0; i < n; i++) {
      var p = newParticle();
      p.age = Math.random() * p.life;
      particles.push(p);
    }
    clearCanvas();
    if (reduceMotion) drawStill();
  }

  function frame() {
    if (!running) return;
    var s = sys();

    // fade old trails toward the background colour
    ctx.fillStyle = 'rgba(' + colours.bg + ',' + (colours.light ? 0.09 : 0.075) + ')';
    ctx.fillRect(0, 0, W, H);

    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(' + colours.flow + ',' + (colours.light ? 0.38 : 0.42) + ')';
    ctx.beginPath();
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var q0 = proj(p);
      step(p, s.dt);
      p.age++;
      var q1 = proj(p);
      var out = Math.abs(q1[0] - view.cx) > (s.xr[1] - s.xr[0]) || Math.abs(q1[1] - view.cy) > (s.yr[1] - s.yr[0]);
      if (p.age > p.life || out || bad(p)) {
        particles[i] = newParticle();
        continue;
      }
      segment(q0, q1);
    }
    ctx.stroke();

    // tracers: brighter and thicker, they run until they settle
    for (var j = tracers.length - 1; j >= 0; j--) {
      var t = tracers[j];
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = 'rgba(' + colours.tracer + ',0.95)';
      ctx.beginPath();
      for (var k = 0; k < (s.tracerSteps || 3); k++) {
        var t0 = proj(t);
        var speed = step(t, s.dt);
        segment(t0, proj(t));
        t.still = speed < 0.02 ? t.still + 1 : 0;
      }
      ctx.stroke();
      var th = proj(t);
      var head = toScreen(th[0], th[1]);
      ctx.fillStyle = 'rgba(' + colours.tracer + ',1)';
      ctx.beginPath();
      ctx.arc(head[0], head[1], 3.2, 0, Math.PI * 2);
      ctx.fill();
      t.age++;
      if (t.still > 90 || t.age > 1800 || bad(t)) tracers.splice(j, 1);
    }

    requestAnimationFrame(frame);
  }

  function start() {
    if (reduceMotion || running) return;
    running = true;
    requestAnimationFrame(frame);
  }
  function stop() { running = false; }

  function syncButtons() {
    var btns = document.querySelectorAll('[data-flow]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-pressed', btns[i].getAttribute('data-flow') === current ? 'true' : 'false');
    }
  }

  function setSystem(name) {
    if (!SYSTEMS[name]) return;
    current = name;
    try { localStorage.setItem('flow', name); } catch (e) {}
    tracers = [];
    resize();
    syncButtons();
  }

  function addTracer(px, py) {
    if (reduceMotion) return;
    var st = toState(px, py);
    var s = sys();
    var t = s.lift ? s.lift(st[0], st[1]) : { x: st[0], y: st[1], z: 0 };
    t.age = 0;
    t.still = 0;
    if (tracers.length >= MAX_TRACERS) tracers.shift();
    tracers.push(t);
  }

  var IGNORE = 'a, button, summary, details, input, textarea, select, label, .card, .site-nav, .site-footer';

  document.addEventListener('click', function (e) {
    var target = e.target;
    if (!target || !target.closest) return;
    var flowBtn = target.closest('[data-flow]');
    if (flowBtn) { setSystem(flowBtn.getAttribute('data-flow')); return; }
    if (target.closest('[data-action="clear-tracers"]')) { tracers = []; return; }
    if (target.closest(IGNORE)) return;
    if (window.getSelection && String(window.getSelection())) return;
    addTracer(e.clientX, e.clientY);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'c' && e.key !== 'C') return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var el = document.activeElement;
    if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
    tracers = [];
  });

  document.addEventListener('themechange', function () {
    readColours();
    clearCanvas();
    if (reduceMotion) drawStill();
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else start();
  });

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 150);
  });

  readColours();
  resize();
  syncButtons();
  if (reduceMotion) {
    var hint = document.querySelector('.flow-hint');
    if (hint) hint.textContent = 'Motion is off because your system asks for reduced motion.';
  }
  start();
})();
