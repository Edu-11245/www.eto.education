/* =====================================================================
   ETO | home-fx.js
   حركة الهوم: أنيميشن بداية مرة واحدة + ماوس بعمق + تيلت للكروت + ظهور وقت السكرول
   - بتشتغل بس لما الهوم تتفتح، ومفيش loop شغال طول الوقت (الـ rAF بيقف لما الحركة تهدى)
   - الموبايل / reduced-motion: من غير حركة ماوس خالص
   ===================================================================== */
(function () {
  'use strict';
  var root = document.getElementById('hm-root');
  if (!root) return;

  var mm = window.matchMedia;
  var reduce = !!(mm && mm('(prefers-reduced-motion: reduce)').matches);
  var fine = !!(mm && mm('(hover:hover) and (pointer:fine)').matches);
  var raf = window.requestAnimationFrame.bind(window);
  var caf = window.cancelAnimationFrame.bind(window);

  root.classList.add('hm-js');

  /* ---------- 1) أنيميشن البداية (مرة واحدة بس) ---------- */
  if (!reduce) {
    root.classList.add('hm-intro');
    setTimeout(function () { root.classList.remove('hm-intro'); }, 2600);
  }

  /* ---------- 2) الأرقام (من بيانات الموقع الفعلية) ---------- */
  function liveNumbers() {
    var facs = document.querySelectorAll('#page-courses .cs-card:not(.is-soon)').length;
    var subs = [].filter.call(document.querySelectorAll('section[id^="page-sub-"]'), function (n) { return /^page-sub-[a-z]{3}\d{3}$/i.test(n.id); }).length;
    var f = root.querySelector('[data-stat="faculties"]');
    var s = root.querySelector('[data-stat="subjects"]');
    if (f && facs) f.setAttribute('data-count', facs);
    if (s && subs) s.setAttribute('data-count', subs);
  }
  function countUp(el) {
    var end = parseInt(el.getAttribute('data-count'), 10) || 0;
    var plus = el.getAttribute('data-plus') ? '+' : '';
    if (reduce || !end) { el.textContent = end + plus; return; }
    var t0 = 0, dur = 1300;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / dur, 1);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(end * e) + (p === 1 ? plus : '');
      if (p < 1) raf(step);
    }
    raf(step);
  }

  /* ---------- 3) ظهور الأقسام وقت السكرول (مرة واحدة لكل عنصر) ---------- */
  var sr = [].slice.call(root.querySelectorAll('.hm-sr'));
  var stats = [].slice.call(root.querySelectorAll('[data-count]'));
  var statsDone = false;
  function runStats() { if (statsDone) return; statsDone = true; liveNumbers(); stats.forEach(countUp); }

  if (reduce || !('IntersectionObserver' in window)) {
    sr.forEach(function (n) { n.classList.add('is-in'); });
    runStats();
  } else {
    var io = new IntersectionObserver(function (list) {
      list.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        io.unobserve(en.target);
        if (en.target.classList.contains('hm-stats')) runStats();
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    sr.forEach(function (n) { io.observe(n); });
  }

  if (reduce || !fine) return; // من هنا لتحت: حركة الماوس بس (للكمبيوتر)

  /* ---------- 4) عمق الماوس في الهيرو ---------- */
  var hero = root.querySelector('.hm-hero');
  var layers = [].slice.call(root.querySelectorAll('.hm-ly')).map(function (el) {
    return { el: el, d: parseFloat(el.getAttribute('data-depth')) || 10 };
  });
  var spot = root.querySelector('.hm-spot');
  var tx = 0, ty = 0, cx = 0, cy = 0, sx = 0, sy = 0, stx = 0, sty = 0, loop = 0;

  function tick() {
    loop = 0;
    cx += (tx - cx) * 0.09; cy += (ty - cy) * 0.09;
    sx += (stx - sx) * 0.12; sy += (sty - sy) * 0.12;
    for (var i = 0; i < layers.length; i++) {
      var l = layers[i];
      l.el.style.transform = 'translate3d(' + (cx * l.d).toFixed(2) + 'px,' + (cy * l.d).toFixed(2) + 'px,0)';
    }
    if (spot) spot.style.transform = 'translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0)';
    var moving = Math.abs(tx - cx) > 0.003 || Math.abs(ty - cy) > 0.003 || Math.abs(stx - sx) > 0.5 || Math.abs(sty - sy) > 0.5;
    if (moving) loop = raf(tick); // بيقف لوحده لما الحركة تهدى
  }
  function kick() { if (!loop) loop = raf(tick); }

  if (hero) {
    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      var r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      stx = e.clientX - r.left; sty = e.clientY - r.top;
      kick();
    }, { passive: true });
    hero.addEventListener('pointerleave', function () { tx = 0; ty = 0; kick(); }, { passive: true });
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && loop) { caf(loop); loop = 0; }
  });

  /* ---------- 5) تيلت + لمعة الكروت (الكارت اللي الماوس عليه بس) ---------- */
  var pend = null, pf = 0;
  function flush() {
    pf = 0;
    if (!pend) return;
    var c = pend.c, x = pend.x, y = pend.y;
    c.style.setProperty('--rx', ((0.5 - y) * 7).toFixed(2) + 'deg');
    c.style.setProperty('--ry', ((x - 0.5) * 9).toFixed(2) + 'deg');
    c.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
    c.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
  }
  [].slice.call(root.querySelectorAll('.hm-card')).forEach(function (c) {
    c.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      var r = c.getBoundingClientRect();
      pend = { c: c, x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
      if (!pf) pf = raf(flush);
    }, { passive: true });
    c.addEventListener('pointerleave', function () {
      pend = null;
      c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg');
    }, { passive: true });
  });
})();


/* =====================================================================
   حركة الماوس لكل صفحات الموقع (مش الهوم بس)
   - توهج ناعم بيمشي ورا الماوس + ميل خفيف وإضاءة للكروت اللي الماوس عليها
   - مستمع واحد على document، ومفيش حاجة شغالة لما الماوس واقف
   - بتتقفل على الموبايل واللمس وprefers-reduced-motion
   ===================================================================== */
(function () {
  'use strict';
  var mm = window.matchMedia;
  if (!mm || mm('(prefers-reduced-motion: reduce)').matches || !mm('(hover:hover) and (pointer:fine)').matches) return;

  var CARDS = '.cs-card:not(.is-soon),.cs-item,.cs-folder,.ed-card,.ed-tag,.ed-grade,.tool-card,.student-special-card,.summary-card,' +
              '.lg-card:not(.soon),.lg-lvl:not(.soon),.lg-unit.open,.lg-sec,.lg-tool,.lg-word,.lg-note,.lg-letter,.lg-dict-item';
  var raf = window.requestAnimationFrame.bind(window);

  var glow = document.createElement('div');
  glow.id = 'eto-cursor-glow';
  glow.setAttribute('aria-hidden', 'true');
  document.body.appendChild(glow);

  var gx = 0, gy = 0, shown = false, pending = null, queued = false, cur = null;

  function clear() {
    if (cur) { cur.classList.remove('fx-on'); cur.style.removeProperty('--fx-rx'); cur.style.removeProperty('--fx-ry'); cur = null; }
  }
  function frame() {
    queued = false;
    var e = pending; if (!e) return; pending = null;
    glow.style.transform = 'translate3d(' + (e.x - 160) + 'px,' + (e.y - 160) + 'px,0)';
    if (!shown) { shown = true; glow.classList.add('on'); }
    var t = e.t && e.t.closest ? e.t.closest(CARDS) : null;
    if (t && t.closest('.hm-card')) t = null;
    if (t !== cur) {
      clear();
      if (t) { cur = t; t.classList.add('fx-tilt', 'fx-on'); }
    }
    if (cur) {
      var r = cur.getBoundingClientRect();
      if (r.width && r.height) {
        var px = (e.x - r.left) / r.width, py = (e.y - r.top) / r.height;
        var k = Math.max(.25, Math.min(1, r.width / 420));
        cur.style.setProperty('--fx-rx', ((0.5 - py) * 7 * k).toFixed(2) + 'deg');
        cur.style.setProperty('--fx-ry', ((px - 0.5) * 9 * k).toFixed(2) + 'deg');
      }
    }
  }
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    pending = { x: e.clientX, y: e.clientY, t: e.target };
    if (!queued) { queued = true; raf(frame); }
  }, { passive: true });
  document.addEventListener('pointerleave', function () { pending = null; clear(); shown = false; glow.classList.remove('on'); }, { passive: true });
  document.documentElement.addEventListener('mouseleave', function () { pending = null; clear(); shown = false; glow.classList.remove('on'); });
  window.addEventListener('scroll', clear, { passive: true });
  document.addEventListener('pointerdown', function () { clear(); }, { passive: true });
})();
