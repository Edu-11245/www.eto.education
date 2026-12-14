(function (root) {
  var CFG = root.ETO_CONFIG || {}, SDK = 'https://www.gstatic.com/firebasejs/9.23.0/';
  var SAVED = 'eto_saved_login', libP = null, A = null, DB = null;
  var E = { user: null, profile: null };
  var JOBS = ['طالب مدرسة', 'طالب جامعة', 'موظف', 'مبرمج', 'صاحب شغل حر', 'مش شغال دلوقتي', 'أخرى'];
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); };

  var loaded = {};
  function script(src) {
    if (loaded[src]) return loaded[src];
    return loaded[src] = new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { s.remove(); delete loaded[src]; rej(new Error('load')); };
      document.head.appendChild(s);
    });
  }
  function css() {
    if (document.getElementById('eto-auth-css')) return;
    var l = document.createElement('link'); l.id = 'eto-auth-css'; l.rel = 'stylesheet';
    l.href = 'Data/YourPc/' + 'auth.css?v=7'; document.head.appendChild(l);
  }
  function lib() {
    if (libP) return libP;

    var p = root.firebase ? Promise.resolve() : script(SDK + 'firebase-app-compat.js');
    libP = p
      .then(function () { return Promise.all([
        root.firebase.auth ? 0 : script(SDK + 'firebase-auth-compat.js'),
        root.firebase.database ? 0 : script(SDK + 'firebase-database-compat.js')]); })
      .then(function () {
        var u = CFG.firebase && CFG.firebase.databaseURL;
        if (!/^https:\/\/[\w-]+(\.[\w-]+)*\.(firebaseio\.com|firebasedatabase\.app)\/?$/.test(u || '')) { var er = new Error('cfg'); er.code = 'eto/no-database-url'; throw er; }
        var app = root.firebase.apps.filter(function (a) { return a.name === 'eto-pc'; })[0] || root.firebase.initializeApp(CFG.firebase, 'eto-pc');
        A = app.auth(); DB = app.database();
        A.languageCode = 'ar';
      })
      .catch(function (e) { libP = null; throw e; });
    return libP;
  }
  function msg(e) {
    var c = (e && e.code) || '';
    var m = {
      'auth/invalid-email': 'الإيميل مش مكتوب صح.',
      'auth/missing-password': 'اكتب الباسورد.',
      'auth/weak-password': 'الباسورد ضعيف، لازم 6 حروف أو أرقام على الأقل.',
      'auth/email-already-in-use': 'الإيميل ده عنده حساب بالفعل. جرّب تسجيل الدخول.',
      'auth/user-not-found': 'مفيش حساب بالإيميل ده.',
      'auth/wrong-password': 'الباسورد غلط.',
      'auth/invalid-credential': 'الإيميل أو الباسورد غلط.',
      'auth/too-many-requests': 'محاولات كتير. استنى شوية وجرّب تاني.',
      'auth/network-request-failed': 'مفيش اتصال بالنت.',
      'auth/popup-closed-by-user': 'قفلت نافذة جوجل قبل ما تكمّل.',
      'auth/cancelled-popup-request': 'قفلت نافذة جوجل قبل ما تكمّل.',
      'auth/popup-blocked': 'المتصفح منع نافذة جوجل. اسمح بالنوافذ المنبثقة.',
      'auth/unauthorized-domain': 'دومين الموقع مش مضاف في Firebase (Authentication > Settings > Authorized domains).',
      'auth/operation-not-allowed': 'طريقة الدخول دي مش مفعّلة في Firebase Console.',
      'PERMISSION_DENIED': 'قواعد Realtime Database بتمنع الوصول. راجع الرولز.'
    };
    return m[c] || ('حصلت مشكلة (' + (c || 'غير معروفة') + ').');
  }

  function loadProfile(uid) { return DB.ref('users/' + uid).once('value').then(function (d) { return d.val(); }); }
  function saveProfile(u, p) {
    var T = root.firebase.database.ServerValue.TIMESTAMP, ref = DB.ref('users/' + u.uid);
    var data = {
      name: p.name, age: p.age, job: p.job, study: p.study || '', year: p.year || '', email: u.email || '', photo: p.photo || (u.photoURL || ''),
      createdAt: p.createdAt || T, updatedAt: T
    };
    return ref.update(data).then(function () { return ref.once('value'); }).then(function (d) { return d.val(); });
  }
  E.updateProfile = function (patch) {
    if (!E.user) return Promise.reject(new Error('no user'));
    var n = Object.assign({}, E.profile, patch);
    return saveProfile(E.user, n).then(function (d) { E.profile = d; return d; });
  };

  var LAMP = { on: false, api: null };

  function lampBase() { return 'Data/YourPc/'; }

  function lampSet(st, on, fromLamp) {
    LAMP.on = on;
    st.classList.toggle('on', on);
    var sd = st.querySelector('.au-side'); if (sd) sd.inert = !on;
    if (!fromLamp && LAMP.api) LAMP.api.set(on);
  }

  function stage(box) {
    var st = box.firstElementChild;
    if (st && st.__eto) return st;
    LAMP.on = false; LAMP.api = null;
    box.innerHTML = '<div class="au" dir="rtl"><div class="au-sky"></div><div class="au-in"><div class="au-scene"></div><div class="au-side"></div></div><div class="au-stat"></div></div>';
    st = box.firstElementChild; st.__eto = true;
    st.querySelector('.au-side').inert = true;
    script(lampBase() + 'lamp.js?v=4').then(function () {
      if (!st.isConnected || !root.EtoLamp) return;
      LAMP.api = root.EtoLamp.mount(st, { on: LAMP.on, onToggle: function (v) { lampSet(st, v, true); } });
    }, function () { lampSet(st, true, true); });
    return st;
  }

  function shell(box, inner, view) {
    var st = stage(box), side = st.querySelector('.au-side');
    side.innerHTML = '<div class="au-card' + (st.classList.contains('on') ? ' au-swap' : '') + '"><div class="au-logo"><i class="fa-solid fa-laptop-code"></i></div>' + inner + '</div>';
    st.classList.remove('chk');
    st.classList.toggle('lg', view === 'login');
    if (view !== 'login' && !LAMP.on) lampSet(st, true, false);
    return side.firstChild;
  }

  function status(box, text) {
    var st = stage(box);
    st.classList.add('chk'); st.classList.remove('lg');
    st.querySelector('.au-stat').innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>' + esc(text) + '</span>';
    st.querySelector('.au-side').innerHTML = '';
  }
  function setErr(card, t) { var e = card.querySelector('.au-err'); if (e) { e.textContent = t || ''; e.style.display = t ? '' : 'none'; } }
  function busy(card, on) { card.querySelectorAll('button,input,select').forEach(function (x) { x.disabled = on; }); card.classList.toggle('au-busy', on); }

  /* ---------- اختيار الدراسة (كلية أو ثانوية عامة) ---------- */
  var SEC = { id: 'secondary', name: 'ثانوية عامة', uni: 'المرحلة الثانوية', icon: 'fa-school', color: '#f59e0b' };
  function facs() { return (root.ETO_FACULTIES || []).filter(function (f) { return f && f.id && f.years && f.years.length; }); }
  function studyName(id) { if (id === 'secondary') return SEC.name; var f = facs().filter(function (x) { return x.id === id; })[0]; return f ? f.name : ''; }
  function studyPicker(cur) {
    var val = { study: (cur && cur.study) || '', year: (cur && cur.year) || '' };
    var opts = facs().map(function (f) { return { id: f.id, name: f.name, uni: f.uni, icon: f.icon || 'fa-building-columns', color: f.color || '#2563eb' }; }).concat([SEC]);
    var el = document.createElement('div'); el.className = 'st';
    el.innerHTML = '<div class="st-g">' + opts.map(function (o) {
      return '<button type="button" class="st-o" data-v="' + esc(o.id) + '" style="--c:' + esc(o.color) + '"><span class="st-i"><i class="fa-solid ' + esc(o.icon) + '"></i></span>' +
        '<span class="st-t"><b>' + esc(o.name) + '</b><small>' + esc(o.uni || '') + '</small></span><i class="fa-solid fa-circle-check st-k"></i></button>';
    }).join('') + '</div><div class="st-y"><small>أنهي سنة؟</small><div class="st-yg"></div></div>';
    var yBox = el.querySelector('.st-y'), yg = el.querySelector('.st-yg');
    function paint() {
      el.querySelectorAll('.st-o').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-v') === val.study); });
      var f = facs().filter(function (x) { return x.id === val.study; })[0];
      yBox.style.display = f ? '' : 'none';
      if (f) {
        yg.innerHTML = f.years.map(function (y) { return '<button type="button" class="st-yb' + (y.id === val.year ? ' on' : '') + '" data-y="' + esc(y.id) + '">' + esc(y.label) + '</button>'; }).join('');
      }
    }
    el.addEventListener('click', function (e) {
      var o = e.target.closest('.st-o'), y = e.target.closest('.st-yb');
      if (o) { var v = o.getAttribute('data-v'); if (v !== val.study) { val.study = v; val.year = ''; var f = facs().filter(function (x) { return x.id === v; })[0]; if (f && f.years.length === 1) val.year = f.years[0].id; } paint(); }
      else if (y) { val.year = y.getAttribute('data-y'); paint(); }
    });
    paint();
    return { el: el, get: function () { return { study: val.study, year: val.study === 'secondary' ? '' : val.year }; },
      check: function () { if (!val.study) return 'اختار كليتك أو ثانوية عامة.'; if (val.study !== 'secondary' && !val.year) return 'اختار السنة الدراسية.'; return ''; } };
  }
  /* نافذة صغيرة لتغيير الدراسة بعد التسجيل (بتتنادى من درايف Your Files) */
  E.pickStudy = function (cur) {
    css();
    return new Promise(function (res) {
      var d = document.createElement('div'); d.className = 'au-ov'; d.dir = 'rtl';
      d.innerHTML = '<div class="au-dlg au-dlg-w"><h3>اختار دراستك</h3><p>ملفاتك في درايف Your Files بتتجهز على حسب اختيارك.</p><div class="st-slot"></div><div class="au-err" style="display:none"></div><div class="au-row"><button class="au-go" data-v="y" type="button">حفظ</button><button class="au-lnk" data-v="x" type="button">إلغاء</button></div></div>';
      var pk = studyPicker(cur), er = d.querySelector('.au-err'); d.querySelector('.st-slot').appendChild(pk.el);
      d.onclick = function (e) {
        var v = e.target.getAttribute && e.target.getAttribute('data-v'); if (!v) return;
        if (v === 'x') { d.remove(); return res(null); }
        var m = pk.check(); if (m) { er.textContent = m; er.style.display = ''; return; }
        var val = pk.get(); d.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
        E.updateProfile(val).then(function () { d.remove(); res(val); }, function (x) { d.querySelectorAll('button').forEach(function (b) { b.disabled = false; }); er.textContent = msg(x); er.style.display = ''; });
      };
      document.body.appendChild(d);
    });
  };
  E.studyName = studyName;

  function pwScore(p) {
    var n = 0; if (p.length >= 6) n++; if (p.length >= 9) n++; if (/[A-Za-z]/.test(p) && /\d/.test(p)) n++; if (/[^A-Za-z0-9]/.test(p) || (/[A-Z]/.test(p) && /[a-z]/.test(p))) n++;
    return p ? Math.max(1, n) : 0;
  }
  function pwField(cls, label, ac) {
    return '<label>' + label + '<span class="au-pwr"><input class="' + cls + '" type="password" autocomplete="' + ac + '" dir="ltr"><button type="button" class="au-eye" tabindex="-1" aria-label="إظهار الباسورد"><i class="fa-solid fa-eye"></i></button></span></label>';
  }

  function showLogin(box, alive, done, mode) {
    var sv = E.getSaved(), signup = mode === 'up';
    var card = shell(box,
      '<div class="au-tabs" role="tablist"><button type="button" data-m="in" class="' + (signup ? '' : 'on') + '">تسجيل الدخول</button><button type="button" data-m="up" class="' + (signup ? 'on' : '') + '">حساب جديد</button></div>' +
      '<h2>' + (signup ? 'ابدأ رحلتك' : 'أهلاً بيك') + '</h2>' +
      '<p class="au-sub">' + (signup ? 'اعمل حسابك وهنجهزلك جهازك وملفات كليتك.' : 'سجّل دخولك عشان تفتح جهازك وملفاتك.') + '</p>' +
      (sv && !signup ? '<div class="au-saved"><i class="fa-solid fa-circle-user"></i><span>' + esc(sv.name || sv.email) + '</span></div>' : '') +
      '<button class="au-g" type="button"><svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.4 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.9-4.7l-7.8-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.7-4.1-13.6-9.8l-7.8 6.1C6.5 42.6 14.6 48 24 48z"/></svg><span>المتابعة بحساب جوجل</span></button>' +
      '<div class="au-or"><span>أو بالإيميل</span></div>' +
      '<label>الإيميل<input class="au-em" type="email" autocomplete="email" dir="ltr" placeholder="name@example.com" value="' + esc(!signup && sv ? sv.email : '') + '"></label>' +
      pwField('au-pw', 'الباسورد', signup ? 'new-password' : 'current-password') +
      (signup ? '<div class="au-str" data-s="0"><i></i><i></i><i></i><i></i><span>6 حروف أو أرقام على الأقل</span></div>' + pwField('au-pw2', 'أكّد الباسورد', 'new-password') : '') +
      '<div class="au-err" style="display:none"></div>' +
      '<button class="au-go" type="button">' + (signup ? 'إنشاء الحساب' : 'تسجيل الدخول') + '</button>' +
      (signup ? '' : '<button class="au-lnk" data-a="reset" type="button">نسيت الباسورد؟</button>'), 'login');

    var em = card.querySelector('.au-em'), pw = card.querySelector('.au-pw'), pw2 = card.querySelector('.au-pw2');
    function run(p) {
      setErr(card, ''); busy(card, true);
      p.then(function (r) { if (alive()) after(box, alive, done, r.user); }, function (e) { if (!alive()) return; busy(card, false); setErr(card, msg(e)); });
    }
    card.querySelectorAll('.au-tabs button').forEach(function (b) { b.onclick = function () { var m = b.getAttribute('data-m'); if ((m === 'up') !== signup) showLogin(box, alive, done, m); }; });
    card.querySelectorAll('.au-eye').forEach(function (b) {
      b.onclick = function () {
        var inp = b.previousElementSibling, show = inp.type === 'password'; inp.type = show ? 'text' : 'password';
        b.firstChild.className = 'fa-solid ' + (show ? 'fa-eye-slash' : 'fa-eye'); inp.focus();
      };
    });
    var str = card.querySelector('.au-str');
    if (str) pw.oninput = function () {
      var n = pwScore(pw.value), t = ['6 حروف أو أرقام على الأقل', 'ضعيف', 'مقبول', 'كويس', 'قوي'][n];
      str.setAttribute('data-s', n); str.querySelector('span').textContent = t;
    };
    card.querySelector('.au-g').onclick = function () {
      var pr = new root.firebase.auth.GoogleAuthProvider(); pr.setCustomParameters({ prompt: 'select_account' });
      run(A.signInWithPopup(pr));
    };
    card.querySelector('.au-go').onclick = function () {
      var e = em.value.trim(), p = pw.value;
      if (!e || !p) return setErr(card, 'اكتب الإيميل والباسورد.');
      if (signup) {
        if (p.length < 6) return setErr(card, 'الباسورد لازم يكون 6 حروف أو أرقام على الأقل.');
        if (pw2 && pw2.value !== p) return setErr(card, 'الباسوردين مش زي بعض.');
      }
      run(signup ? A.createUserWithEmailAndPassword(e, p) : A.signInWithEmailAndPassword(e, p));
    };
    pw.onkeydown = em.onkeydown = function (ev) { if (ev.key === 'Enter') card.querySelector('.au-go').click(); };
    if (pw2) pw2.onkeydown = pw.onkeydown;
    var rs = card.querySelector('[data-a="reset"]');
    if (rs) rs.onclick = function () {
      var e = em.value.trim(); if (!e) return setErr(card, 'اكتب الإيميل الأول وبعدين اضغط "نسيت الباسورد".');
      busy(card, true);
      A.sendPasswordResetEmail(e).then(function () { busy(card, false); setErr(card, ''); var s = card.querySelector('.au-sub'); s.textContent = 'بعتنا لك رسالة على ' + e + ' لتغيير الباسورد.'; s.classList.add('ok'); },
        function (er) { busy(card, false); setErr(card, msg(er)); });
    };
  }

  function showProfile(box, alive, done, u, old) {
    var needInfo = !(old && old.name && old.age && old.job), needStudy = !(old && old.study);
    var both = needInfo && needStudy, tmp = null;
    function steps(n) { return both ? '<div class="au-steps"><i class="on"></i><i class="' + (n > 1 ? 'on' : '') + '"></i></div><div class="au-stl">الخطوة ' + n + ' من 2</div>' : ''; }
    function finish(info, pk, card) {
      var m = pk.check(); if (m) return setErr(card, m);
      var st = pk.get(); setErr(card, ''); busy(card, true);
      saveProfile(u, { name: info.name, age: info.age, job: info.job, photo: old && old.photo, createdAt: old && old.createdAt, study: st.study, year: st.year }).then(function (d) {
        if (!alive()) return; E.user = u; E.profile = d; done({ user: u, profile: d });
      }, function (e) { if (!alive()) return; busy(card, false); setErr(card, msg(e)); });
    }
    function stepStudy() {
      var info = tmp || { name: old.name, age: old.age, job: old.job };
      var card = shell(box, steps(2) + '<h2>بتدرس إيه؟</h2><p class="au-sub">' + (needInfo ? 'اختار كليتك أو ثانوية عامة، وهنجهزلك ملفاتك في درايف Your Files.' : 'اختار دراستك عشان نجهزلك ملفاتك في درايف Your Files.') + '</p><div class="st-slot"></div>' +
        '<div class="au-err" style="display:none"></div><button class="au-go" type="button">حفظ وفتح الجهاز</button>' +
        (needInfo ? '<button class="au-lnk" data-a="back" type="button">رجوع</button>' : '<button class="au-lnk" data-a="out" type="button">تسجيل الخروج</button>'));
      var pk = studyPicker(old); card.querySelector('.st-slot').appendChild(pk.el);
      card.querySelector('.au-go').onclick = function () { finish(info, pk, card); };
      var bk = card.querySelector('[data-a="back"]'); if (bk) bk.onclick = stepInfo;
      var ou = card.querySelector('[data-a="out"]'); if (ou) ou.onclick = function () { A.signOut().then(function () { if (alive()) showLogin(box, alive, done, 'in'); }); };
    }
    function stepInfo() {
      var jobs = JOBS.map(function (j) { return '<option>' + j + '</option>'; }).join(''), cur = tmp || old || {};
      var card = shell(box,
        steps(1) + '<h2>كمّل بياناتك</h2><p class="au-sub">' + (both ? 'عرّفنا بيك الأول.' : 'خطوة أخيرة عشان نعرفك.') + '</p>' +
        '<label>الاسم<input class="pf-n" type="text" maxlength="40" autocomplete="name" value="' + esc(cur.name || u.displayName || '') + '"></label>' +
        '<div class="au-two"><label>السن<input class="pf-a" type="number" min="5" max="99" inputmode="numeric" dir="ltr" value="' + esc(cur.age || '') + '"></label>' +
        '<label>شغلك إيه؟<select class="pf-j"><option value="">اختار...</option>' + jobs + '</select></label></div>' +
        '<label class="pf-ow" style="display:none">اكتب شغلك<input class="pf-o" type="text" maxlength="40"></label>' +
        '<div class="au-err" style="display:none"></div>' +
        '<button class="au-go" type="button">' + (both ? 'التالي' : 'حفظ وفتح الجهاز') + '</button>' +
        '<button class="au-lnk" data-a="out" type="button">تسجيل الخروج</button>');
      var j = card.querySelector('.pf-j'), ow = card.querySelector('.pf-ow');
      if (cur.job) { if (JOBS.indexOf(cur.job) >= 0) j.value = cur.job; else { j.value = 'أخرى'; ow.style.display = ''; card.querySelector('.pf-o').value = cur.job; } }
      j.onchange = function () { ow.style.display = j.value === 'أخرى' ? '' : 'none'; };
      card.querySelector('[data-a="out"]').onclick = function () { A.signOut().then(function () { if (alive()) showLogin(box, alive, done, 'in'); }); };
      card.querySelector('.au-go').onclick = function () {
        var n = card.querySelector('.pf-n').value.trim(), a = parseInt(card.querySelector('.pf-a').value, 10), jb = j.value === 'أخرى' ? card.querySelector('.pf-o').value.trim() : j.value;
        if (n.length < 2) return setErr(card, 'اكتب اسمك.');
        if (!(a >= 5 && a <= 99)) return setErr(card, 'اكتب سنك الحقيقي (من 5 لـ 99).');
        if (!jb) return setErr(card, 'قولنا شغلك إيه.');
        tmp = { name: n, age: a, job: jb };
        if (both) { setErr(card, ''); return stepStudy(); }
        /* الدراسة محفوظة قبل كده: نحفظ البيانات بس */
        setErr(card, ''); busy(card, true);
        saveProfile(u, { name: n, age: a, job: jb, photo: old && old.photo, createdAt: old && old.createdAt, study: old && old.study, year: old && old.year }).then(function (d) {
          if (!alive()) return; E.user = u; E.profile = d; done({ user: u, profile: d });
        }, function (e) { if (!alive()) return; busy(card, false); setErr(card, msg(e)); });
      };
    }
    if (needInfo) stepInfo(); else stepStudy();
  }

  function after(box, alive, done, u) {
    E.user = u;
    shell(box, '<div class="au-wait"><i class="fa-solid fa-spinner fa-spin"></i> جاري تحميل حسابك...</div>');
    loadProfile(u.uid).then(function (p) {
      if (!alive()) return;
      if (p && p.name && p.age && p.job && p.study) { E.profile = p; done({ user: u, profile: p }); } else showProfile(box, alive, done, u, p);
    }, function (e) {
      if (!alive()) return;
      var c = shell(box, '<h2>مشكلة في تحميل الحساب</h2><p class="au-sub">' + esc(msg(e)) + '</p><button class="au-go" type="button">حاول تاني</button><button class="au-lnk" data-a="out" type="button">تسجيل الخروج</button>');
      c.querySelector('.au-go').onclick = function () { after(box, alive, done, u); };
      c.querySelector('[data-a="out"]').onclick = function () { A.signOut().then(function () { if (alive()) showLogin(box, alive, done, 'in'); }); };
    });
  }

  E.gate = function (box, alive) {
    alive = alive || function () { return true; }; css();
    return new Promise(function (res, rej) {
      status(box, 'جاري التحقق من الحساب...');
      lib().then(function () {
        if (!alive()) return;
        var first = true, off = A.onAuthStateChanged(function (u) {
          if (!first) return; first = false; off();
          if (!alive()) return;
          if (u) after(box, alive, res, u); else showLogin(box, alive, res, 'in');
        });
      }, function (e) {
        if (!alive()) return;
        var cfg = e && e.code === 'eto/no-database-url';
        var c = shell(box, '<h2>' + (cfg ? 'إعدادات Firebase ناقصة' : 'مش قادر أوصل لـFirebase') + '</h2><p class="au-sub">' + (cfg ? 'حط رابط Realtime Database في <b dir="ltr">databaseURL</b> جوه config.js.' : 'اتأكد من الاتصال بالنت وجرّب تاني.') + '</p><button class="au-go" type="button">حاول تاني</button>');
        c.querySelector('.au-go').onclick = function () { E.gate(box, alive).then(res, rej); };
      });
    });
  };

  E.getSaved = function () { try { return JSON.parse(localStorage.getItem(SAVED)) || null; } catch (e) { return null; } };
  E.forget = function () { try { localStorage.removeItem(SAVED); } catch (e) {} };

  E.signOut = function (onDone) {
    var u = E.user, p = E.profile || {}, d = document.createElement('div');
    d.className = 'au-ov'; d.dir = 'rtl';
    d.innerHTML = '<div class="au-dlg"><h3>تسجيل الخروج</h3><p>تحب نحفظ بيانات تسجيل الدخول على الجهاز ده؟ ' +
      'هنحفظ الإيميل والاسم بس (من غير الباسورد) عشان تدخل أسرع، وتقدر تمسحهم أو تشوفهم في <b>الإعدادات &gt; الحساب</b>.</p>' +
      '<div class="au-row"><button class="au-go" data-v="y">احفظ وسجّل خروج</button><button class="au-sec" data-v="n">سجّل خروج من غير حفظ</button><button class="au-lnk" data-v="x">إلغاء</button></div></div>';
    document.body.appendChild(d);
    d.onclick = function (e) {
      var v = e.target.getAttribute && e.target.getAttribute('data-v'); if (!v) return;
      d.remove(); if (v === 'x') return;
      try { if (v === 'y' && u) localStorage.setItem(SAVED, JSON.stringify({ email: u.email || '', name: p.name || '', photo: p.photo || '' })); else E.forget(); } catch (er) {}
      (A ? A.signOut() : Promise.resolve()).then(function () { E.user = null; E.profile = null; if (onDone) onDone(); });
    };
  };

  root.EtoAuth = E;
})(window);
