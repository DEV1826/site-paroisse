/* =====================================================================
   ETE Koutaba — Script commun de l'espace admin
   - Construit la coquille (barre du haut, barre latérale, pied de page)
     autour du contenu de chaque page (<div id="admin-content">)
   - Vérifie la session (/api/auth/me) et redirige vers la connexion
   - Utilitaires : apiFetch (CSRF), toast, confirmation, échappement HTML
   ===================================================================== */
(function () {
  'use strict';

  var NAV = [
    { label: 'Pilotage' },
    { id: 'dashboard', href: '/admin/dashboard.html', label: 'Tableau de bord', icon: 'gauge' },
    { id: 'donations', href: '/admin/donations.html', label: 'Dons', icon: 'hand-coins' },
    { id: 'contacts', href: '/admin/contacts.html', label: 'Messages', icon: 'inbox', count: 'contacts' },
    { label: 'Contenu' },
    { id: 'pages', href: '/admin/pages.html', label: 'Pages', icon: 'file-text' },
    { id: 'media', href: '/admin/upload.html', label: 'Médias', icon: 'images' },
    { label: 'Site' },
    { id: 'site', href: '/', label: 'Voir le site', icon: 'external-link', external: true }
  ];

  // ---------- Utilitaires ----------
  // Les champs saisis par les visiteurs sont stockés encodés par PHP (htmlspecialchars) :
  // on décode d'abord les entités, puis on ré-échappe pour un affichage sûr.
  var decoder = document.createElement('textarea');
  function decode(s) {
    s = String(s == null ? '' : s);
    if (s.indexOf('&') === -1) return s;
    decoder.innerHTML = s;
    return decoder.value;
  }
  function esc(s) {
    return decode(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function icons() { if (window.lucide) window.lucide.createIcons(); }

  // L'API est en PHP : un serveur statique (Live Server, python http.server…) ne peut pas l'exécuter.
  var API_DOWN_MSG = 'L\'API PHP ne répond pas. L\'espace admin a besoin d\'un serveur qui exécute PHP et MySQL ' +
    '(l\'hébergement LWS, ou XAMPP/WAMP en local). Live Server ne sait pas exécuter PHP.';
  function isJson(res) { return (res.headers.get('content-type') || '').indexOf('application/json') > -1; }
  function apiDownError() { var e = new Error(API_DOWN_MSG); e.apiDown = true; return e; }

  var csrfToken = '';
  async function ensureCsrfToken() {
    if (csrfToken) return csrfToken;
    var res = await fetch('/api/csrf-token', { credentials: 'same-origin' });
    if (!res.ok || !isJson(res)) throw apiDownError();
    csrfToken = (await res.json()).csrfToken;
    return csrfToken;
  }
  async function api(url, options) {
    options = options || {};
    var method = (options.method || 'GET').toUpperCase();
    var headers = new Headers(options.headers || {});
    if (['GET', 'HEAD', 'OPTIONS'].indexOf(method) === -1) headers.set('x-csrf-token', await ensureCsrfToken());
    if (options.json !== undefined) {
      headers.set('Content-Type', 'application/json');
      options.body = JSON.stringify(options.json);
    }
    var res;
    try {
      res = await fetch(url, { method: method, headers: headers, body: options.body, credentials: 'same-origin' });
    } catch (_) { throw apiDownError(); }
    if (res.status === 401 && !options.allow401) { window.location = '/admin/login.html'; throw new Error('401'); }
    // Réponse non JSON (page 404/405 du serveur, code PHP brut…) : l'API n'est pas exécutée
    if (!isJson(res) && url.indexOf('/export') === -1) throw apiDownError();
    return res;
  }
  async function apiJson(url, options) {
    var res = await api(url, options);
    var data = null;
    try { data = await res.json(); } catch (_) {}
    if (!res.ok) throw new Error((data && data.error) || ('Erreur ' + res.status));
    return data;
  }

  // Bandeau affiché en haut du contenu quand l'API PHP est injoignable
  function showApiDown(target) {
    target = target || document.getElementById('admin-content');
    if (!target || target.querySelector('[data-api-down]')) return;
    var el = document.createElement('div');
    el.className = 'alert alert-error';
    el.setAttribute('data-api-down', '');
    el.setAttribute('role', 'alert');
    el.style.marginBottom = '24px';
    el.innerHTML = '<i data-lucide="server-off"></i><span><strong>Serveur PHP indisponible.</strong> ' + esc(API_DOWN_MSG) + '</span>';
    target.insertBefore(el, target.firstChild);
    icons();
  }

  function toast(msg, type) {
    if (msg === API_DOWN_MSG) { showApiDown(); return; }
    var wrap = document.querySelector('.toasts');
    if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toasts'; wrap.setAttribute('aria-live', 'polite'); document.body.appendChild(wrap); }
    var el = document.createElement('div');
    el.className = 'toast toast--' + (type || 'info');
    var ic = type === 'error' ? 'circle-alert' : type === 'success' ? 'circle-check' : 'info';
    el.innerHTML = '<i data-lucide="' + ic + '"></i><span></span>';
    el.querySelector('span').textContent = msg;
    wrap.appendChild(el);
    icons();
    setTimeout(function () { el.remove(); }, 3500);
  }

  // Fenêtre de confirmation (remplace window.confirm)
  function confirmDialog(opts) {
    return new Promise(function (resolve) {
      var m = document.createElement('div');
      m.className = 'modal is-open';
      m.setAttribute('role', 'alertdialog');
      m.setAttribute('aria-modal', 'true');
      m.innerHTML =
        '<div class="modal__box" style="max-width:440px">' +
          '<div class="modal__body stack" style="padding-top:28px">' +
            '<span class="icon-bubble ' + (opts.danger ? 'icon-bubble--red' : '') + '"><i data-lucide="' + (opts.icon || 'triangle-alert') + '"></i></span>' +
            '<h2 style="font-size:22px;font-weight:600">' + esc(opts.title) + '</h2>' +
            '<p class="text-muted">' + esc(opts.text || '') + '</p>' +
          '</div>' +
          '<div class="modal__foot" style="border-top:0">' +
            '<button type="button" class="btn btn-outline btn-sm" data-r="0">Annuler</button>' +
            '<button type="button" class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + ' btn-sm" data-r="1">' + esc(opts.confirm || 'Confirmer') + '</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(m);
      icons();
      m.querySelector('[data-r="1"]').focus();
      function done(v) { m.remove(); document.removeEventListener('keydown', onKey); resolve(v); }
      function onKey(e) { if (e.key === 'Escape') done(false); }
      document.addEventListener('keydown', onKey);
      m.addEventListener('click', function (e) {
        var b = e.target.closest('[data-r]');
        if (b) done(b.getAttribute('data-r') === '1');
        else if (e.target === m) done(false);
      });
    });
  }

  function fmtDate(str, withTime) {
    if (!str) return '—';
    var d = new Date(String(str).replace(' ', 'T'));
    if (isNaN(d)) return str;
    var o = { day: '2-digit', month: 'short', year: 'numeric' };
    if (withTime) { o.hour = '2-digit'; o.minute = '2-digit'; }
    return d.toLocaleDateString('fr-FR', o);
  }
  function fmtAmount(amount, currency) {
    var n = Number(amount);
    if (isNaN(n)) return '—';
    var c = !currency || currency === 'XAF' ? 'FCFA' : currency;
    return n.toLocaleString('fr-FR') + ' ' + c;
  }
  function methodPill(method) {
    if (!method) return '<span class="pill">—</span>';
    var m = String(method).toLowerCase();
    if (m.indexOf('mtn') > -1 || m === 'momo') return '<span class="pill pill-mtn">MTN MoMo</span>';
    if (m.indexOf('orange') > -1 || m === 'om') return '<span class="pill pill-orange">Orange Money</span>';
    if (m === 'card' || m.indexOf('carte') > -1) return '<span class="pill pill-card">Carte</span>';
    return '<span class="pill">' + esc(method) + '</span>';
  }
  function loaderHtml() { return '<div class="loading"><div class="page-loader" aria-label="Chargement"><i></i><i></i><i></i></div></div>'; }
  function emptyHtml(icon, text) { return '<div class="empty"><i data-lucide="' + icon + '"></i><p>' + esc(text) + '</p></div>'; }

  // ---------- Thème ----------
  function bindTheme(root) {
    root.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
      b.addEventListener('click', function () {
        var dark = document.documentElement.classList.toggle('dark');
        try { localStorage.setItem('ete-theme', dark ? 'dark' : 'light'); } catch (e) {}
      });
    });
  }

  // ---------- Coquille ----------
  function buildShell() {
    var current = document.body.getAttribute('data-admin');
    var content = document.getElementById('admin-content');
    if (!content) return;

    var navHtml = NAV.map(function (n) {
      if (!n.href) return '<p class="admin-nav__label">' + n.label + '</p>';
      var active = n.id === current;
      return '<a href="' + n.href + '"' + (active ? ' class="is-active" aria-current="page"' : '') +
        (n.external ? ' target="_blank" rel="noopener"' : '') + '>' +
        '<i data-lucide="' + n.icon + '"></i>' + n.label +
        (n.count ? '<span class="nav-count" data-count-for="' + n.count + '" hidden></span>' : '') + '</a>';
    }).join('');

    var top = document.createElement('header');
    top.className = 'admin-topbar';
    top.innerHTML =
      '<div class="admin-topbar__inner">' +
        '<div class="row" style="gap:8px;flex-wrap:nowrap;min-width:0">' +
          '<button type="button" class="icon-btn admin-burger" data-admin-burger aria-expanded="false" aria-label="Ouvrir le menu"><i data-lucide="menu"></i></button>' +
          '<a href="/admin/dashboard.html" class="admin-brand"><img src="/assets/images/logo.jpg" alt=""><span class="admin-brand__name">ETE Koutaba</span><span class="admin-tag">Admin</span></a>' +
        '</div>' +
        '<div class="admin-topbar__right">' +
          '<span class="admin-user" data-admin-user hidden><span class="admin-avatar"></span><span class="admin-user__name"></span></span>' +
          '<button type="button" class="icon-btn theme-toggle" data-theme-toggle aria-label="Changer de thème"><i data-lucide="moon" class="icon-moon"></i><i data-lucide="sun" class="icon-sun"></i></button>' +
        '</div>' +
      '</div>';

    var shell = document.createElement('div');
    shell.className = 'admin-shell';
    shell.innerHTML =
      '<aside class="admin-aside" id="admin-aside">' +
        '<nav class="admin-sidebar" aria-label="Navigation admin">' +
          '<div class="admin-sidebar__head"><strong>Paroisse ETE</strong><span>Espace d\'administration</span></div>' +
          '<div class="admin-nav">' + navHtml + '</div>' +
          '<div class="admin-sidebar__foot"><button type="button" class="admin-logout" data-logout><i data-lucide="log-out"></i>Déconnexion</button></div>' +
        '</nav>' +
      '</aside>' +
      '<main class="admin-main" role="main"></main>';
    shell.querySelector('.admin-main').appendChild(content);

    var foot = document.createElement('footer');
    foot.className = 'admin-footer';
    foot.innerHTML = '<span>&copy; ' + new Date().getFullYear() + ' Paroisse ETE Koutaba</span><span>Espace réservé aux administrateurs</span>';

    document.body.insertBefore(foot, document.body.firstChild);
    document.body.insertBefore(shell, foot);
    document.body.insertBefore(top, shell);

    bindTheme(top);

    var burger = top.querySelector('[data-admin-burger]');
    var aside = shell.querySelector('#admin-aside');
    burger.addEventListener('click', function () {
      var open = aside.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.innerHTML = '<i data-lucide="' + (open ? 'x' : 'menu') + '"></i>';
      icons();
    });

    shell.querySelector('[data-logout]').addEventListener('click', async function () {
      try { await api('/api/auth/logout', { method: 'POST', allow401: true }); } catch (_) {}
      window.location = '/admin/login.html';
    });

    icons();
  }

  async function loadSession() {
    try {
      var res = await api('/api/auth/me');
      var j = await res.json();
      var u = (j.user && j.user.username) || '';
      var box = document.querySelector('[data-admin-user]');
      if (box && u) {
        box.hidden = false;
        box.querySelector('.admin-avatar').textContent = u.slice(0, 2).toUpperCase();
        box.querySelector('.admin-user__name').textContent = u;
      }
    } catch (e) {
      if (e && e.apiDown) showApiDown(); // sinon : redirection vers la connexion gérée par api()
    }
  }

  function setCount(key, n) {
    var el = document.querySelector('[data-count-for="' + key + '"]');
    if (!el) return;
    el.textContent = n;
    el.hidden = !n;
  }

  window.Admin = {
    api: api, json: apiJson, toast: toast, confirm: confirmDialog, esc: esc, decode: decode, icons: icons,
    fmtDate: fmtDate, fmtAmount: fmtAmount, methodPill: methodPill,
    loader: loaderHtml, empty: emptyHtml, setCount: setCount, bindTheme: bindTheme,
    showApiDown: showApiDown
  };

  if (document.body.hasAttribute('data-admin')) {
    buildShell();
    loadSession();
    // Nombre de messages dans la barre latérale (sauf sur la page Messages qui le met elle-même à jour)
    if (document.body.getAttribute('data-admin') !== 'contacts') {
      api('/api/contacts').then(function (r) { return r.ok ? r.json() : []; })
        .then(function (rows) { setCount('contacts', Array.isArray(rows) ? rows.length : 0); })
        .catch(function () {});
    }
  }
})();
