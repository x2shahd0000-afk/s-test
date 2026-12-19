/* دارك — بيقرا التعديلات من Supabase ويطبّقها على أي صفحة في الموقع */
(function () {
  var CFG = window.DARAK_SB;
  if (!CFG || !CFG.url || CFG.url.indexOf('https://lybbjoyyqfpffotkvayi.supabase.co') > -1) return;

  var LS = 'darak_overrides_v1';
  var data = {};            // key -> {key, kind, value}
  var applying = false;
  var SKIP = /^(SCRIPT|STYLE|NOSCRIPT|SVG|I|OPTION|SELECT|TEXTAREA|INPUT|PATH|BR|HR)$/i;

  function page() {
    var p = location.pathname.split('/').pop();
    return p || 'index.html';
  }
  function pathOf(el) {
    var parts = [];
    while (el && el.nodeType === 1 && el !== document.body) {
      if (el.id) { parts.unshift('#' + el.id); break; }
      var p = el.parentElement; if (!p) break;
      var n = 1;
      for (var i = 0; i < p.children.length; i++) {
        var s = p.children[i];
        if (s === el) break;
        if (s.tagName === el.tagName) n++;
      }
      parts.unshift(el.tagName.toLowerCase() + ':' + n);
      el = p;
    }
    return parts.join('>');
  }
  function pkey(el) { return 'p:' + page() + '|' + pathOf(el); }
  function resolve(path) {
    if (!path) return null;
    var parts = path.split('>'), el, i = 0;
    if (parts[0].charAt(0) === '#') { el = document.getElementById(parts[0].slice(1)); i = 1; }
    else el = document.body;
    for (; i < parts.length && el; i++) {
      var t = parts[i].split(':'), tag = t[0], n = +t[1], c = 0, found = null;
      for (var j = 0; j < el.children.length; j++) {
        var ch = el.children[j];
        if (ch.tagName.toLowerCase() === tag) { c++; if (c === n) { found = ch; break; } }
      }
      el = found;
    }
    return el;
  }
  function isEditable(el) {
    if (!el || el.nodeType !== 1 || SKIP.test(el.tagName)) return false;
    if (el.closest('script,style,noscript,svg,#showSmallAdOnScroll')) return false;
    if (el.hasAttribute('data-lang')) return !!el.textContent.trim();
    return el.children.length === 0 && !!el.textContent.trim();
  }
  function setText(el, val, html) {
    if (el.dataset.cmsOrig === undefined) el.dataset.cmsOrig = html ? el.innerHTML : el.textContent;
    if (html) el.innerHTML = val; else el.textContent = val;
  }
  function setImg(el, url) {
    if (el.dataset.cmsOrigSrc === undefined) el.dataset.cmsOrigSrc = el.getAttribute('src') || '';
    el.removeAttribute('srcset'); el.removeAttribute('data-srcset');
    el.setAttribute('loading', 'eager');
    el.setAttribute('src', url);
  }
  function fmt(n) { var x = Number(n); return isNaN(x) ? n : x.toLocaleString('en-US'); }
  function lang() { return document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'ar'; }
  function esc(s) { return String(s).replace(/["\\]/g, '\\$&'); }

  function applyProduct(k, field, v) {
    var btns = document.querySelectorAll('[data-key="' + esc(k) + '"]');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (field === 'price') b.setAttribute('data-price', v);
      if (field === 'image') b.setAttribute('data-image', v);
      if (field === 'name_ar') b.setAttribute('data-name-ar', v);
      if (field === 'name_en') b.setAttribute('data-name-en', v);
      var box = b.closest('[data-product]') || b.closest('article') || b.closest('.piece-card');
      if (!box) continue;
      if (field === 'price') {
        var ps = box.querySelectorAll('[data-mc-price]');
        for (var j = 0; j < ps.length; j++) {
          ps[j].setAttribute('data-mc-price', v);
          var t = ps[j].textContent;
          ps[j].textContent = /[0-9]/.test(t) ? t.replace(/[0-9][0-9.,]*/, fmt(v)) : fmt(v);
        }
      }
      if (field === 'image') {
        var im = box.querySelector('img');
        if (im) setImg(im, v);
        var pic = box.querySelector('picture source'); if (pic) pic.removeAttribute('srcset');
      }
      if (field === 'name_ar' || field === 'name_en') {
        var l = field === 'name_ar' ? 'ar' : 'en';
        var ns = box.querySelectorAll('h3[data-' + l + '],h3 [data-lang="' + l + '"]');
        for (var m = 0; m < ns.length; m++) {
          ns[m].setAttribute('data-' + l, v);
          if (lang() === l || !ns[m].hasAttribute('data-ar')) ns[m].textContent = v;
        }
      }
    }
  }

  function applySetting(name, v) {
    var i, els;
    if (name === 'title') {
      document.title = v;
      var sel = 'meta[property="og:title"],meta[property="og:site_name"],meta[name="twitter:title"],meta[itemprop="name"]';
      els = document.querySelectorAll(sel);
      for (i = 0; i < els.length; i++) els[i].setAttribute('content', v);
    } else if (name === 'description') {
      els = document.querySelectorAll('meta[name="description"],meta[property="og:description"],meta[name="twitter:description"],meta[itemprop="description"]');
      for (i = 0; i < els.length; i++) els[i].setAttribute('content', v);
    } else if (name === 'phone_display') {
      els = document.querySelectorAll('[data-fill="phoneDisplay"],a[href^="tel:"]');
      for (i = 0; i < els.length; i++) if (els[i].hasAttribute('data-fill') || /[0-9]{3}/.test(els[i].textContent)) els[i].textContent = v;
    } else if (name === 'phone_e164') {
      els = document.querySelectorAll('a[href^="tel:"],[data-fill-href="phoneHref"]');
      for (i = 0; i < els.length; i++) els[i].setAttribute('href', 'tel:' + v);
    } else if (name === 'instapay') {
      els = document.querySelectorAll('[data-fill="instapay"]');
      for (i = 0; i < els.length; i++) els[i].textContent = v;
    } else if (name === 'whatsapp') {
      els = document.querySelectorAll('a[href*="wa.me"]');
      for (i = 0; i < els.length; i++) fixWa(els[i], v);
    }
  }
  function fixWa(a, num) {
    var cur = a.getAttribute('href') || '', q = cur.indexOf('?') > -1 ? cur.slice(cur.indexOf('?')) : '';
    var msg = a.getAttribute('data-wa-msg-' + lang()) || '';
    a.setAttribute('href', 'https://wa.me/' + num + (q || (msg ? '?text=' + encodeURIComponent(msg) : '')));
  }

  function apply() {
    if (applying) return;
    applying = true;
    if (observer) observer.disconnect();
    try {
      var keys = Object.keys(data), cur = page(), i, k, r;
      // 1) تعديلات "كل الأماكن بنفس النص"
      var matches = keys.filter(function (x) { return x.indexOf('m:') === 0; });
      if (matches.length) {
        var all = document.body.querySelectorAll('*');
        for (i = 0; i < all.length; i++) {
          var el = all[i];
          if (!isEditable(el) || el.children.length) continue;
          var o = (el.dataset.cmsOrig !== undefined ? el.dataset.cmsOrig : el.textContent).trim();
          var hit = data['m:' + o];
          if (hit && hit.value != null) setText(el, hit.value, false);
        }
      }
      // 2) باقي التعديلات
      for (i = 0; i < keys.length; i++) {
        k = keys[i]; r = data[k];
        if (r.value == null) continue;
        if (k.indexOf('p:') === 0) {
          var rest = k.slice(2), bar = rest.indexOf('|');
          if (rest.slice(0, bar) !== cur) continue;
          var t = resolve(rest.slice(bar + 1));
          if (!t) continue;
          if (r.kind === 'image') setImg(t, r.value);
          else setText(t, r.value, r.kind === 'html');
        } else if (k.indexOf('prod:') === 0) {
          var pr = k.slice(5), c = pr.lastIndexOf(':');
          applyProduct(pr.slice(0, c), pr.slice(c + 1), r.value);
        } else if (k.indexOf('s:') === 0) {
          applySetting(k.slice(2), r.value);
        }
      }
    } catch (e) { console.warn('darak overrides', e); }
    applying = false;
    if (observer) observer.observe(document.body, { childList: true, subtree: true });
  }

  var observer = null, timer = null;
  function watch() {
    if (!window.MutationObserver) return;
    observer = new MutationObserver(function () {
      clearTimeout(timer); timer = setTimeout(apply, 250);
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function setData(rows) {
    data = {};
    (rows || []).forEach(function (r) { data[r.key] = r; });
    apply();
  }

  function load() {
    try { var c = JSON.parse(localStorage.getItem(LS) || 'null'); if (c) setData(c); } catch (e) {}
    fetch(CFG.url + '/rest/v1/site_overrides?select=key,kind,value', { headers: { apikey: CFG.key } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (rows) {
        if (!rows) return;
        try { localStorage.setItem(LS, JSON.stringify(rows)); } catch (e) {}
        setData(rows);
      }).catch(function () {});
  }

  // لينك واتساب يتظبط لحظة الضغط
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="wa.me"]');
    var n = data['s:whatsapp'];
    if (a && n && n.value) fixWa(a, n.value);
  }, true);

  window.DarakCMS = { page: page, pathOf: pathOf, pkey: pkey, resolve: resolve, isEditable: isEditable, apply: apply, setData: setData, getData: function () { return data; } };

  function start() { watch(); load(); [700, 1800, 4000].forEach(function (ms) { setTimeout(apply, ms); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.addEventListener('load', function () { setTimeout(apply, 100); });
})();
