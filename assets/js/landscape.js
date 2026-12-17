/*
 * Background optimization landscape.
 * A dot field samples a 2-D test function; brighter dots sit lower on the surface.
 * Click the background to drop up to three balls that roll downhill
 * (gradient descent with momentum). Press "c" to clear.
 */
(function () {
  'use strict';

  var canvas = document.getElementById('landscape');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var SURFACES = {
    camel: {
      x: [-2.2, 2.2], y: [-1.3, 1.3],
      f: function (x, y) {
        var x2 = x * x, y2 = y * y;
        return (4 - 2.1 * x2 + x2 * x2 / 3) * x2 + x * y + (-4 + 4 * y2) * y2;
      }
    },
    himmelblau: {
      x: [-5, 5], y: [-5, 5],
      f: function (x, y) {
        var a = x * x + y - 11, b = x + y * y - 7;
        return a * a + b * b;
      }
    },
    rosenbrock: {
      x: [-2, 2], y: [-1, 3],
      f: function (x, y) {
        var a = 1 - x, b = y - x * x;
        return a * a + 100 * b * b;
      }
    },
    rastrigin: {
      x: [-5.12, 5.12], y: [-5.12, 5.12],
      f: function (x, y) {
        var t = 2 * Math.PI;
        return 20 + x * x - 10 * Math.cos(t * x) + y * y - 10 * Math.cos(t * y);
      }
    }
  };

  var SPACING = 16;
  var MAX_BALLS = 3;
  var TRAIL = 70;

  var state = {
    name: SURFACES[localStorage.getItem('surface')] ? localStorage.getItem('surface') : 'camel',
    w: 0, h: 0, dpr: 1,
    dots: [], lo: 0, hi: 1,
    balls: [],
    dotRGB: '255,255,255', ballRGB: '255,255,255',
    t0: performance.now(), running: false, demoTimer: null
  };

  function surf() { return SURFACES[state.name]; }

  // Height in [0, 1] at normalized coordinates (a, b) in [0, 1]^2.
  function height(a, b) {
    var s = surf();
    var x = s.x[0] + a * (s.x[1] - s.x[0]);
    var y = s.y[1] - b * (s.y[1] - s.y[0]);
    var v = s.f(x, y);
    var raw = Math.log(1 + Math.max(v - state.fmin, 0));
    return (raw - state.lo) / (state.hi - state.lo || 1);
  }

  function readColours() {
    var cs = getComputedStyle(document.documentElement);
    state.dotRGB = (cs.getPropertyValue('--dot') || '255,255,255').trim();
    state.ballRGB = (cs.getPropertyValue('--ball') || '255,255,255').trim();
  }

  function build() {
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.w = window.innerWidth;
    state.h = window.innerHeight;
    canvas.width = Math.round(state.w * state.dpr);
    canvas.height = Math.round(state.h * state.dpr);
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

    // Find the surface's range on a coarse grid so heights normalize to [0, 1].
    var s = surf(), N = 120, fmin = Infinity, i, j, v;
    var vals = [];
    for (i = 0; i <= N; i++) {
      for (j = 0; j <= N; j++) {
        v = s.f(s.x[0] + (i / N) * (s.x[1] - s.x[0]), s.y[0] + (j / N) * (s.y[1] - s.y[0]));
        vals.push(v);
        if (v < fmin) fmin = v;
      }
    }
    state.fmin = fmin;
    var logs = vals.map(function (q) { return Math.log(1 + q - fmin); }).sort(function (p, q) { return p - q; });
    state.lo = 0;
    state.hi = logs[Math.floor(logs.length * 0.98)];

    state.dots = [];
    var cols = Math.ceil(state.w / SPACING) + 1, rows = Math.ceil(state.h / SPACING) + 1;
    for (i = 0; i < cols; i++) {
      for (j = 0; j < rows; j++) {
        var px = i * SPACING + (j % 2 ? SPACING / 2 : 0);
        var py = j * SPACING;
        var n = Math.min(Math.max(height(px / state.w, py / state.h), 0), 1);
        var depth = 1 - n;
        state.dots.push({
          x: px, y: py,
          a: 0.05 + 0.6 * depth * depth * depth,
          r: 0.6 + 1.4 * depth * depth,
          ph: (px * 0.013 + py * 0.021) % (Math.PI * 2)
        });
      }
    }
  }

  function drawField(t) {
    ctx.clearRect(0, 0, state.w, state.h);
    var rgb = state.dotRGB, d, k, a, wave = reduceMotion ? 0 : t * 0.0009;
    for (k = 0; k < state.dots.length; k++) {
      d = state.dots[k];
      a = d.a * (reduceMotion ? 1 : 0.8 + 0.2 * Math.sin(wave + d.ph));
      if (a < 0.02) continue;
      ctx.fillStyle = 'rgba(' + rgb + ',' + a.toFixed(3) + ')';
      ctx.fillRect(d.x - d.r / 2, d.y - d.r / 2, d.r, d.r);
    }
  }

  function gradient(a, b) {
    var e = 1e-3;
    return [
      (height(a + e, b) - height(a - e, b)) / (2 * e),
      (height(a, b + e) - height(a, b - e)) / (2 * e)
    ];
  }

  function stepBall(ball) {
    var g = gradient(ball.a, ball.b);
    ball.va = 0.93 * ball.va - 0.00045 * g[0];
    ball.vb = 0.93 * ball.vb - 0.00045 * g[1];
    var sp = Math.sqrt(ball.va * ball.va + ball.vb * ball.vb), cap = 0.008;
    if (sp > cap) { ball.va *= cap / sp; ball.vb *= cap / sp; }
    ball.a = Math.min(Math.max(ball.a + ball.va, 0), 1);
    ball.b = Math.min(Math.max(ball.b + ball.vb, 0), 1);
    ball.trail.push([ball.a * state.w, ball.b * state.h]);
    if (ball.trail.length > TRAIL) ball.trail.shift();
    ball.still = sp < 0.00004 ? ball.still + 1 : 0;
  }

  function drawBall(ball) {
    var rgb = state.ballRGB, tr = ball.trail, k;
    for (k = 1; k < tr.length; k++) {
      ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.6 * k / tr.length).toFixed(3) + ')';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(tr[k - 1][0], tr[k - 1][1]);
      ctx.lineTo(tr[k][0], tr[k][1]);
      ctx.stroke();
    }
    var x = ball.a * state.w, y = ball.b * state.h;
    var glow = ctx.createRadialGradient(x, y, 0, x, y, 18);
    glow.addColorStop(0, 'rgba(' + rgb + ',0.35)');
    glow.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgb(' + rgb + ')';
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
  }

  function addBall(a, b, demo) {
    if (!demo) {
      state.balls = state.balls.filter(function (q) { return !q.demo; });
      if (state.balls.length >= MAX_BALLS) state.balls.shift();
    }
    state.balls.push({ a: a, b: b, va: 0, vb: 0, trail: [], still: 0, demo: !!demo });
    start();
  }

  function scheduleDemo() {
    if (reduceMotion) return;
    clearTimeout(state.demoTimer);
    state.demoTimer = setTimeout(function () {
      if (state.balls.some(function (q) { return !q.demo; })) return;
      state.balls = [];
      addBall(0.1 + Math.random() * 0.8, 0.1 + Math.random() * 0.8, true);
    }, 2500);
  }

  function frame(t) {
    if (!state.running) return;
    drawField(t);
    for (var k = 0; k < state.balls.length; k++) {
      stepBall(state.balls[k]);
      drawBall(state.balls[k]);
    }
    var demo = state.balls.filter(function (q) { return q.demo; })[0];
    if (demo && demo.still > 120) { state.balls = []; scheduleDemo(); }
    requestAnimationFrame(frame);
  }

  function start() {
    if (reduceMotion) { redrawStatic(); return; }
    if (state.running || document.hidden) return;
    state.running = true;
    requestAnimationFrame(frame);
  }

  function redrawStatic() {
    drawField(0);
    state.balls.forEach(function (ball) {
      // Without animation, settle the ball straight away and show the path it took.
      for (var k = 0; k < 600 && ball.still < 30; k++) stepBall(ball);
      drawBall(ball);
    });
  }

  function syncButtons() {
    var buttons = document.querySelectorAll('[data-surface]');
    for (var k = 0; k < buttons.length; k++) {
      buttons[k].setAttribute('aria-pressed', buttons[k].getAttribute('data-surface') === state.name ? 'true' : 'false');
    }
  }

  function setSurface(name) {
    if (!SURFACES[name]) return;
    state.name = name;
    localStorage.setItem('surface', name);
    state.balls = [];
    build();
    syncButtons();
    if (reduceMotion) redrawStatic(); else scheduleDemo();
  }

  function clear() {
    state.balls = [];
    if (reduceMotion) redrawStatic(); else scheduleDemo();
  }

  // --- Events -------------------------------------------------------------

  document.addEventListener('click', function (e) {
    var el = e.target;
    if (el.closest && el.closest('[data-surface]')) { setSurface(el.closest('[data-surface]').getAttribute('data-surface')); return; }
    if (el.closest && el.closest('[data-action="clear"]')) { clear(); return; }
    if (el.closest && el.closest('a, button, summary, details, input, textarea, select, .panel, .back-to-top')) return;
    if (window.getSelection && String(window.getSelection())) return;
    addBall(e.clientX / state.w, e.clientY / state.h, false);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'c' || e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || e.target.isContentEditable) return;
    clear();
  });

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { build(); if (reduceMotion) redrawStatic(); }, 150);
  });

  document.addEventListener('themechange', function () { readColours(); if (reduceMotion) redrawStatic(); });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { state.running = false; } else { start(); }
  });

  readColours();
  build();
  syncButtons();
  if (reduceMotion) {
    redrawStatic();
    var hint = document.querySelector('.controls-hint');
    if (hint) hint.textContent = '◎ click the background to drop a ball (max 3) · c to clear · motion is reduced, so balls settle at once';
  } else {
    start();
    scheduleDemo();
  }
})();
