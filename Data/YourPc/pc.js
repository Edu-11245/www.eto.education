/* ===== صفحة Your Pc (Eto Virtual PC) =====
   صفحة مستقلة في السايت: your-pc
   لما تسيب الصفحة، navigation.js بينادي unloadYourPc فالجهاز بيتقفل وبيتنضف بالكامل. */
(function () {
  var BASE = 'Data/YourPc/';
  var S = { sim: null, token: 0 }, simP = null, authP = null;
  var FREE = {
    intro: '', steps: [],
    done: 'الجهاز جاهز. جرّب براحتك.',
    free: { code: 'name = "Eto"\nprint("Hello", name)', say: 'ده بايثون حقيقية شغالة في المتصفح. عدّل واضغط شغّل.' }
  };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); };

  function loadYf() {
    if (window.EtoYF) return Promise.resolve();
    return new Promise(function (res) { var x = document.createElement('script'); x.src = BASE + 'yourfiles.js?v=2'; x.onload = res; x.onerror = res; document.head.appendChild(x); });
  }
  function loadSim() {
    if (window.PySim) return Promise.resolve();
    if (simP) return simP;
    simP = new Promise(function (res) {
      var x = document.createElement('script'); x.src = BASE + 'sim.js?v=18';
      x.onload = res; x.onerror = function () { simP = null; res(); }; document.head.appendChild(x);
    });
    return simP;
  }
  function loadAuth() {
    if (window.EtoAuth) return Promise.resolve();
    if (authP) return authP;
    function sc(src) { return new Promise(function (res) { var x = document.createElement('script'); x.src = src; x.onload = res; x.onerror = function () { x.remove(); res(); }; document.head.appendChild(x); }); }
    authP = sc(BASE + 'config.js?v=1').then(function () { return sc(BASE + 'auth.js?v=6'); }).then(function () { if (!window.EtoAuth) authP = null; });
    return authP;
  }
  function osNow() {
    try { var o = localStorage.getItem('eto_py_os'); if (o) return o; } catch (e) {}
    var u = (navigator.userAgent || '') + ' ' + (navigator.platform || '');
    return /Win/i.test(u) ? 'win' : /Mac|iPhone|iPad/i.test(u) ? 'mac' : 'linux';
  }
  function stop() {
    S.token++;
    if (S.sim && S.sim.destroy) { try { S.sim.destroy(); } catch (e) {} }
    S.sim = null;
  }
  window.unloadYourPc = stop;

  window.loadYourPc = function () {
    var root = document.getElementById('your-pc-root'); if (!root) return;
    stop(); var tok = S.token;
    root.innerHTML =
      '<button class="pc-top-back" type="button" onclick="goBackPage()"><i class="fa-solid fa-arrow-right"></i><span>رجوع</span></button>' +
      '<div id="pc-box"><div class="pc-loading">جاري تجهيز الجهاز...</div></div>';
    var box = document.getElementById('pc-box');
    loadYf().then(loadSim).then(function () {
      if (tok !== S.token) return;
      if (!window.PySim) { box.innerHTML = '<div class="pc-loading">مش قادر أحمّل الجهاز. اتأكد من الاتصال وجرّب تاني.</div>'; return; }
      return loadAuth().then(function () {
        if (tok !== S.token) return;
        if (!window.EtoAuth) { box.innerHTML = '<div class="pc-loading">مش قادر أحمّل نظام الحساب. جرّب تاني.</div>'; return; }
        return window.EtoAuth.gate(box, function () { return tok === S.token && document.body.contains(box); }).then(function (a) {
          if (tok !== S.token) return; start(a);
        });
      });
    });

    function start(acc) {
      var tb = root.querySelector('.pc-top-back'); if (tb) tb.remove(); /* من هنا زرار الرجوع في شريط الجهاز */
      box.innerHTML = '';
      var pf = (acc && acc.profile) || {};
      var accObj = acc ? { name: pf.name || '', email: pf.email || (acc.user && acc.user.email) || '', photo: pf.photo || '', age: pf.age || '', job: pf.job || '', year: pf.year || '',
        studyName: window.EtoAuth.studyName ? window.EtoAuth.studyName(pf.study) : '', studyOf: window.EtoAuth.studyName,
        onBack: function () { if (window.goBackPage) window.goBackPage(); },
        onOut: function () { window.EtoAuth.signOut(function () { window.loadYourPc(); }); } } : null;
      S.sim = window.PySim.mount(box, FREE, { os: osNow(), page: true, account: accObj, yf: { study: pf.study || '', year: pf.year || '' },
        onStudy: function () { return window.EtoAuth.pickStudy(pf).then(function (v) { if (v) { pf.study = v.study; pf.year = v.year; } return v; }); } });
    }
  };
})();
