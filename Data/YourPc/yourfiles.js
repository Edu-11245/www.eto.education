/* ===== Your Files (E:) =====
   درايف للقراءة فقط بيتبني أوتوماتيك من نفس بيانات المواد اللي الموقع بيستخدمها (ETO_FACULTIES + ETO_CONTENT).
   - أي ملف يتضاف في content.js بيظهر هنا لوحده، من غير ما تضيفه مرتين.
   - لو حطيت فولدر درايف للمادة (driveFolder في content.js) أو فولدر رئيسي للكلية (ETO_CONFIG.drive.roots)،
     محتوى الفولدر بيتسحب live من Google Drive، فأي ملف ترفعه على الدرايف يظهر هنا من غير أي تعديل في الكود.
   - الملفات نفسها ما بتتحملش غير لما الطالب يفتحها (معاينة) أو يدوس تحميل. */
(function (root) {
  var CFG = (root.ETO_CONFIG && root.ETO_CONFIG.drive) || {};
  var KEY = CFG.apiKey || 'AIzaSyAW-1NjuH9vEf9eB0a_TM8kJEaGOiC86gc';
  var API = 'https://www.googleapis.com/drive/v3/files';
  var META_KEY = 'eto_yf_meta_v1', LIST_KEY = 'eto_yf_list_v1', LIST_TTL = 10 * 60 * 1000;
  var FOLDER = 'application/vnd.google-apps.folder';
  var MIME_EXT = {
    'application/pdf': 'pdf', 'application/vnd.google-apps.presentation': 'gslides', 'application/vnd.google-apps.document': 'gdoc',
    'application/vnd.google-apps.spreadsheet': 'gsheet', 'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
    'image/png': 'png', 'image/jpeg': 'jpg', 'video/mp4': 'mp4', 'text/plain': 'txt'
  };
  var KIND_EXT = { pdf: 'pdf', ppt: 'pptx', pptx: 'pptx', doc: 'docx', docx: 'docx', xls: 'xlsx', xlsx: 'xlsx', img: 'png', image: 'png', video: 'mp4', html: 'html', link: 'url', txt: 'txt' };

  var nodes = {}, seq = 0, state = null, metaC = {}, listC = {};
  try { metaC = JSON.parse(localStorage.getItem(META_KEY) || '{}') || {}; } catch (e) { metaC = {}; }
  try { listC = JSON.parse(localStorage.getItem(LIST_KEY) || '{}') || {}; } catch (e) { listC = {}; }
  function save(k, o) { try { localStorage.setItem(k, JSON.stringify(o)); } catch (e) {} }

  function safe(n) { return String(n == null ? '' : n).replace(/[\\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim() || 'Untitled'; }
  function driveId(url) {
    var u = String(url || '');
    var m = u.match(/drive\.google\.com\/file\/d\/([\w-]+)/) || u.match(/drive\.google\.com\/(?:open|uc)\?(?:[^#]*&)?id=([\w-]+)/) ||
      u.match(/docs\.google\.com\/(?:document|presentation|spreadsheets)\/d\/([\w-]+)/);
    return m ? m[1] : '';
  }
  function termName(f) {
    var t = String((f && f.term) || ''), y = (t.match(/\d{4}\s*\/\s*\d{4}/) || ['2026/2027'])[0].replace(/\s+/g, '');
    var n = /الثاني/.test(t) ? 'Second' : /الأول|الاول/.test(t) ? 'First' : 'First';
    return n + ' Term ' + y;
  }
  function extOf(name) { var m = String(name).match(/\.([A-Za-z0-9]{1,5})$/); return m ? m[1].toLowerCase() : ''; }

  function mk(parent, o) {
    var id = (o.k === 'dir' ? 'd' : 'f') + (++seq);
    var n = { id: id, p: parent ? parent.id : null, k: o.k, name: o.name, url: o.url || '', did: o.did || '', mime: o.mime || '', size: o.size || 0, ext: o.ext || '', live: o.live || null, kids: o.k === 'dir' ? [] : null, loaded: !o.live };
    nodes[id] = n; if (parent) parent.kids.push(n); return n;
  }
  function fileNode(parent, f, fallbackKind) {
    var url = f.url || '', did = driveId(url), kind = f.kind || fallbackKind || '';
    var base = safe(f.title || f.name || 'File'), ext = extOf(base) ? '' : (KIND_EXT[kind] || (did ? 'pdf' : /github\.com|\.html?(\?|$)/i.test(url) ? 'html' : 'url'));
    var name = ext ? base + '.' + ext : base;
    return mk(parent, { k: 'file', name: name, url: url, did: did, ext: extOf(name) });
  }
  function addList(parent, list, kind) {
    var groups = {}, order = [];
    (list || []).forEach(function (f) {
      var g = f && f.group ? safe(f.group) : '';
      if (!g) { fileNode(parent, f, kind); return; }
      if (!groups[g]) { groups[g] = mk(parent, { k: 'dir', name: g }); order.push(g); }
      fileNode(groups[g], f, kind);
    });
  }

  /* ---------- Google Drive (live) ---------- */
  function apiList(folderId) {
    var c = listC[folderId];
    if (c && Date.now() - c.t < LIST_TTL) return Promise.resolve(c.v);
    var q = "'" + folderId + "' in parents and trashed=false";
    var url = API + '?q=' + encodeURIComponent(q) + '&fields=' + encodeURIComponent('files(id,name,mimeType,size,shortcutDetails)') +
      '&orderBy=' + encodeURIComponent('folder,name_natural') + '&pageSize=1000&supportsAllDrives=true&includeItemsFromAllDrives=true&key=' + encodeURIComponent(KEY);
    return fetch(url).then(function (r) { if (!r.ok) throw new Error('drive ' + r.status); return r.json(); }).then(function (d) {
      var v = (d.files || []).map(function (x) { return { id: x.id, name: x.name, mime: x.mimeType, size: +x.size || 0 }; });
      listC[folderId] = { t: Date.now(), v: v }; save(LIST_KEY, listC); return v;
    });
  }
  function fillLive(n) {
    return apiList(n.live).then(function (items) {
      n.kids = []; n.loaded = true;
      items.forEach(function (x) {
        if (x.mime === FOLDER) mk(n, { k: 'dir', name: safe(x.name), live: x.id });
        else {
          var ext = extOf(x.name) || MIME_EXT[x.mime] || '';
          mk(n, { k: 'file', name: safe(x.name) + (extOf(x.name) || !ext ? '' : '.' + ext), did: x.id, mime: x.mime, size: x.size, ext: ext,
            url: /google-apps\.(presentation|document|spreadsheet)/.test(x.mime) ? 'https://docs.google.com/' + ({ presentation: 'presentation', document: 'document', spreadsheet: 'spreadsheets' })[x.mime.split('.').pop()] + '/d/' + x.id + '/edit' : 'https://drive.google.com/file/d/' + x.id + '/view' });
        }
      });
      return n;
    });
  }

  /* ---------- بناء الشجرة ---------- */
  function subjectNode(parent, f, s, ex) {
    var d = mk(parent, { k: 'dir', name: safe(s.code + ' - ' + (s.en || s.ar)) });
    d.subject = s.code; d.sub = s;
    if (ex.driveFolder) { d.live = ex.driveFolder; d.loaded = false; return d; }
    addList(d, ex.files || s.files, 'pdf');
    [['summaries', 'Summaries'], ['assignments', 'Assignments'], ['questions', 'Questions'], ['videos', 'Videos']].forEach(function (x) {
      var list = ex[x[0]] || s[x[0]] || [];
      if (!list.length) return;
      var folder = mk(d, { k: 'dir', name: x[1] });
      addList(folder, list, x[0] === 'videos' ? 'video' : x[0] === 'summaries' ? 'html' : 'pdf');
    });
    return d;
  }
  function build(profile) {
    nodes = {}; seq = 0;
    var r = mk(null, { k: 'dir', name: 'Your Files' }); r.id = 'r'; nodes.r = r; delete nodes.d1; r.p = null;
    var study = profile && profile.study || '';
    if (!study) { r.hint = 'none'; return r; }
    if (study === 'secondary') { r.hint = 'secondary'; var sd = mk(r, { k: 'dir', name: 'ثانوية عامة' }); sd.hint = 'secondary'; return r; }
    var fac = (root.ETO_FACULTIES || []).filter(function (f) { return f.id === study; })[0];
    if (!fac) { r.hint = 'none'; return r; }
    var content = ((root.ETO_CONTENT || {})[fac.id] || {}).subjects || {};
    var term = mk(r, { k: 'dir', name: termName(fac) });
    var years = fac.years.filter(function (y) { return !profile.year || y.id === profile.year; });
    var rootFolder = (CFG.roots || {})[fac.id];
    years.forEach(function (y) {
      y.subjects.forEach(function (s) { subjectNode(term, fac, s, content[s.code] || {}); });
    });
    r.fac = fac; term.faculty = fac.id;
    if (rootFolder) term.rootFolder = rootFolder; /* فولدر رئيسي بالكلية: بنوصل كل مادة بفولدرها بالكود */
    return r;
  }
  function mapRoot(term) {
    if (!term.rootFolder || term.mapped) return Promise.resolve();
    term.mapped = true;
    return apiList(term.rootFolder).then(function (items) {
      var folders = items.filter(function (x) { return x.mime === FOLDER; });
      term.kids.forEach(function (sn) {
        if (sn.live || !sn.sub) return;
        var code = sn.sub.code.toLowerCase(), en = String(sn.sub.en || '').toLowerCase(), ar = String(sn.sub.ar || '');
        var hit = folders.filter(function (x) { var nm = x.name.toLowerCase(); return nm.indexOf(code) >= 0 || (en && nm.indexOf(en) >= 0) || (ar && x.name.indexOf(ar) >= 0); })[0];
        if (hit) { sn.live = hit.id; sn.loaded = false; sn.kids = []; }
      });
    }).catch(function () {});
  }

  /* ---------- واجهة للمحاكي ---------- */
  var YF = {
    init: function (profile) { state = build(profile || {}); return state; },
    root: function () { return state || (state = build({})); },
    get: function (id) { return nodes[id] || null; },
    kids: function (id) {
      var n = nodes[id]; if (!n || !n.kids) return [];
      return n.kids.slice().sort(function (a, b) { return a.k !== b.k ? (a.k === 'dir' ? -1 : 1) : a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }); });
    },
    /* بيجيب محتوى الفولدر من درايف لو متربط (ويرجع Promise)، وبيرجع true لو اتغير حاجة */
    load: function (id) {
      var n = nodes[id]; if (!n || n.k !== 'dir') return Promise.resolve(false);
      var pre = n.rootFolder ? mapRoot(n) : Promise.resolve();
      return pre.then(function () {
        if (!n.live || n.loaded || n.loading) return !!n.rootFolder;
        n.loading = true;
        return fillLive(n).then(function () { n.loading = false; return true; }, function () { n.loading = false; n.loaded = true; n.err = 1; return false; });
      });
    },
    path: function (id) { var o = [], n = nodes[id]; while (n) { o.unshift(n); n = n.p ? nodes[n.p] : null; } return o; },
    /* حجم واسم الملف الحقيقي من درايف (بيتخزن في المتصفح) */
    meta: function (n) {
      if (!n || !n.did) return Promise.resolve(null);
      if (metaC[n.did]) return Promise.resolve(metaC[n.did]);
      return fetch(API + '/' + n.did + '?fields=name,size,mimeType,modifiedTime&supportsAllDrives=true&key=' + encodeURIComponent(KEY))
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) { if (!d) return null; var m = { name: d.name, size: +d.size || 0, mime: d.mimeType, mod: d.modifiedTime }; metaC[n.did] = m; save(META_KEY, metaC); return m; })
        .catch(function () { return null; });
    },
    /* بيحمّل الملف نفسه (PDF) كـ Blob عشان يتعرض جوه الجهاز */
    blob: function (n) {
      return fetch(API + '/' + n.did + '?alt=media&supportsAllDrives=true&key=' + encodeURIComponent(KEY)).then(function (r) {
        if (!r.ok) throw new Error('drive ' + r.status); return r.blob();
      }).then(function (b) { return new Blob([b], { type: 'application/pdf' }); });
    },
    cachedMeta: function (n) { return n && n.did ? metaC[n.did] || null : null; },
    previewUrl: function (n) {
      if (n.did) {
        if (/docs\.google\.com\/presentation/.test(n.url)) return 'https://docs.google.com/presentation/d/' + n.did + '/preview';
        if (/docs\.google\.com\/document/.test(n.url)) return 'https://docs.google.com/document/d/' + n.did + '/preview';
        if (/docs\.google\.com\/spreadsheets/.test(n.url)) return 'https://docs.google.com/spreadsheets/d/' + n.did + '/preview';
        return 'https://drive.google.com/file/d/' + n.did + '/preview';
      }
      return '';
    },
    downloadUrl: function (n) {
      if (!n.did) return n.url;
      if (/docs\.google\.com\/presentation/.test(n.url)) return 'https://docs.google.com/presentation/d/' + n.did + '/export/pptx';
      if (/docs\.google\.com\/document/.test(n.url)) return 'https://docs.google.com/document/d/' + n.did + '/export?format=docx';
      if (/docs\.google\.com\/spreadsheets/.test(n.url)) return 'https://docs.google.com/spreadsheets/d/' + n.did + '/export?format=xlsx';
      return 'https://drive.google.com/uc?export=download&id=' + n.did;
    },
    count: function (id) {
      var n = nodes[id], c = 0; if (!n) return 0;
      (function w(x) { (x.kids || []).forEach(function (k) { if (k.k === 'file') c++; else w(k); }); })(n); return c;
    }
  };
  root.EtoYF = YF;
})(window);
