/* =====================================================================
   ETE Koutaba — Script commun du site public
   - Injecte l'en-tête et le pied de page (une seule source à maintenir)
   - Menu : fourni par le CMS (pages « affichées dans le menu »), avec un
     menu par défaut si l'API ne répond pas
   - Thème clair / sombre, menu mobile, et ETE.enhance(root) pour les
     animations, compteurs et galeries du contenu affiché par le CMS
   Les icônes utilisent Lucide (chargé avant ce script).
   ===================================================================== */
(function () {
  'use strict';

  // ---- Coordonnées (pied de page) ----
  var SITE = {
    name: 'Paroisse ETE Koutaba',
    phone: '+237 677 007 708',
    phoneHref: 'tel:+237677007708',
    email: 'president@associationete.org',
    address: 'Village Bafole, Koutaba — Département du Noun, Cameroun',
    whatsapp: 'https://wa.me/237677007708',
    // Ajouter ici les liens réels quand ils existent, ex. 'https://facebook.com/...'
    facebook: '',
    youtube: ''
  };

  // Menu par défaut (identique à celui livré dans cms/pages/*.json)
  var DEFAULT_MENU = [
    { slug: 'accueil', href: '/koutaba-index.html', label: 'Accueil' },
    { slug: 'a-propos', href: '/koutaba-about.html', label: 'À propos' },
    { slug: 'programmes', href: '/koutaba-activities.html', label: 'Programmes' },
    { slug: 'cosbazok', href: '/cosbazok.html', label: 'COSBAZOK', icon: 'school', highlight: true },
    { slug: 'evenements', href: '/koutaba-events.html', label: 'Événements' },
    { slug: 'contact', href: '/contact.html', label: 'Contact' }
  ];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function currentSlug() {
    var b = document.body.getAttribute('data-slug');
    if (b) return b;
    var q = new URLSearchParams(location.search).get('p');
    if (q) return q;
    var m = location.pathname.match(/^\/p\/([a-z0-9-]+)/);
    return m ? m[1] : '';
  }
  var current = currentSlug();

  function navLink(item, mobile) {
    var active = item.slug === current;
    var cls = (item.highlight && !mobile ? 'nav-school' : '') + (active ? ' is-active' : '');
    var href = /^(https?:|\/)/.test(item.href || '') ? item.href : '/' + (item.href || '');
    var icon = item.icon ? '<i data-lucide="' + esc(String(item.icon).replace(/[^a-z0-9-]/g, '')) + '" class="icon-sm"></i>' : '';
    return '<a href="' + esc(href) + '"' + (cls.trim() ? ' class="' + cls.trim() + '"' : '') + (active ? ' aria-current="page"' : '') + '>' + icon + esc(item.label) + '</a>';
  }

  var themeBtn =
    '<button type="button" class="icon-btn theme-toggle" data-theme-toggle aria-label="Changer de thème">' +
    '<i data-lucide="moon" class="icon-moon"></i><i data-lucide="sun" class="icon-sun"></i></button>';

  var headerHtml =
    '<header class="site-header">' +
      '<div class="site-header__inner">' +
        '<a href="/koutaba-index.html" class="brand" aria-label="' + SITE.name + ' — Accueil">' +
          '<img src="/assets/images/logo.jpg" alt="" width="40" height="40">' +
          '<span class="brand__text"><span class="brand__name">ETE Koutaba</span><span class="brand__sub">Espoir des Nations</span></span>' +
        '</a>' +
        '<nav class="nav" data-nav-desktop aria-label="Navigation principale"></nav>' +
        '<div class="header-actions">' +
          '<a href="/don.html" class="btn btn-green btn-sm"><i data-lucide="heart" class="icon-sm"></i>Faire un don</a>' +
          themeBtn +
        '</div>' +
        '<button type="button" class="icon-btn burger" data-burger aria-expanded="false" aria-controls="mobile-nav" aria-label="Ouvrir le menu">' +
          '<i data-lucide="menu"></i></button>' +
      '</div>' +
      '<nav id="mobile-nav" class="mobile-nav" aria-label="Navigation mobile">' +
        '<div data-nav-mobile style="display:flex;flex-direction:column;gap:4px"></div>' +
        '<a href="/don.html" class="btn btn-green"><i data-lucide="heart" class="icon-sm"></i>Faire un don</a>' +
        '<div class="mobile-nav__foot"><span>Thème</span>' + themeBtn + '</div>' +
      '</nav>' +
    '</header>';

  var waIcon = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.69.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.31l-.34-.2-3.57.93.95-3.48-.22-.36a9.43 9.43 0 0 1-1.44-5.02c0-5.2 4.24-9.44 9.45-9.44a9.4 9.4 0 0 1 6.68 2.77 9.38 9.38 0 0 1 2.76 6.68c0 5.21-4.24 9.44-9.45 9.44m8.04-17.48A11.3 11.3 0 0 0 12.05.7C5.78.7.68 5.8.68 12.06c0 2 .52 3.96 1.52 5.68L.58 23.7l6.1-1.6a11.33 11.33 0 0 0 5.37 1.37h.01c6.26 0 11.36-5.1 11.37-11.37 0-3.03-1.18-5.89-3.33-8.03"/></svg>';

  function social() {
    var out = '';
    if (SITE.facebook) out += '<a href="' + SITE.facebook + '" target="_blank" rel="noopener noreferrer" aria-label="Facebook"><i data-lucide="facebook"></i></a>';
    if (SITE.youtube) out += '<a href="' + SITE.youtube + '" target="_blank" rel="noopener noreferrer" aria-label="YouTube"><i data-lucide="youtube"></i></a>';
    out += '<a href="' + SITE.whatsapp + '" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">' + waIcon + '</a>';
    out += '<a href="mailto:' + SITE.email + '" aria-label="E-mail"><i data-lucide="mail"></i></a>';
    return out;
  }

  var footerHtml =
    '<footer class="site-footer">' +
      '<div class="container">' +
        '<div class="site-footer__top">' +
          '<div class="footer-brand">' +
            '<img src="/assets/images/logo.jpg" alt="Logo ' + SITE.name + '" width="64" height="64">' +
            '<p><strong style="color:var(--heading);font-weight:600">Ministère ETE — Elpida Thou Ethnos.</strong> Une communauté de foi au service de Dieu et des familles du Noun.</p>' +
          '</div>' +
          '<div class="footer-col"><h3>La paroisse</h3><ul data-footer-menu></ul></div>' +
          '<div class="footer-col"><h3>Agir</h3><ul>' +
            '<li><a href="/cosbazok.html">COSBAZOK</a></li>' +
            '<li><a href="/don.html">Faire un don</a></li>' +
            '<li><a href="/contact.html">Nous écrire</a></li>' +
            '<li><a href="' + SITE.phoneHref + '">Nous appeler</a></li>' +
          '</ul></div>' +
          '<div class="footer-col"><h3>Contact</h3><ul class="footer-contact">' +
            '<li><i data-lucide="map-pin"></i><span>' + SITE.address + '</span></li>' +
            '<li><i data-lucide="phone"></i><a href="' + SITE.phoneHref + '">' + SITE.phone + '</a></li>' +
            '<li><i data-lucide="mail"></i><a href="mailto:' + SITE.email + '">' + SITE.email + '</a></li>' +
          '</ul></div>' +
        '</div>' +
        '<hr>' +
        '<div class="site-footer__bottom">' +
          // Seul le symbole « © » mène (discrètement) à la connexion admin
          '<p class="footer-copy"><a href="/admin/" class="footer-admin" aria-label="Administration">&copy;</a> ' + new Date().getFullYear() + ' ' + SITE.name + '. Tous droits réservés.</p>' +
          '<div class="socials">' + social() + '</div>' +
        '</div>' +
      '</div>' +
    '</footer>' +
    '<button type="button" class="to-top" data-to-top aria-label="Retour en haut"><i data-lucide="arrow-up"></i></button>';

  var h = document.getElementById('site-header');
  if (h) h.outerHTML = headerHtml;
  var f = document.getElementById('site-footer');
  if (f) f.outerHTML = footerHtml;

  // ---- Icônes ----
  function icons() { if (window.lucide) window.lucide.createIcons(); }
  window.ETE = window.ETE || {};
  window.ETE.icons = icons;

  // ---- Menu ----
  function setMenu(menu) {
    menu = Array.isArray(menu) && menu.length ? menu : DEFAULT_MENU;
    var d = document.querySelector('[data-nav-desktop]');
    var m = document.querySelector('[data-nav-mobile]');
    var ft = document.querySelector('[data-footer-menu]');
    if (d) d.innerHTML = menu.map(function (i) { return navLink(i); }).join('');
    if (m) m.innerHTML = menu.map(function (i) { return navLink(i, true); }).join('');
    if (ft) ft.innerHTML = menu.filter(function (i) { return !i.highlight; }).slice(0, 6).map(function (i) {
      return '<li><a href="' + esc(i.href) + '">' + esc(i.label) + '</a></li>';
    }).join('');
    icons();
  }
  window.ETE.setMenu = setMenu;
  setMenu(DEFAULT_MENU);

  // ---- Thème ----
  document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var dark = document.documentElement.classList.toggle('dark');
      try { localStorage.setItem('ete-theme', dark ? 'dark' : 'light'); } catch (e) {}
    });
  });

  // ---- Menu mobile ----
  var burger = document.querySelector('[data-burger]');
  var mnav = document.getElementById('mobile-nav');
  if (burger && mnav) {
    burger.addEventListener('click', function () {
      var open = mnav.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
      burger.innerHTML = '<i data-lucide="' + (open ? 'x' : 'menu') + '"></i>';
      icons();
    });
  }

  // ---- Animations, compteurs, galerie : appliqués à un conteneur ----
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); } });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }) : null;

  function runCounter(el) {
    var target = parseInt(el.getAttribute('data-count'), 10) || 0;
    var suffix = el.getAttribute('data-suffix') || '';
    var start = null, dur = 1400;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      // Pas de séparateur de milliers : « 2022 » doit rester « 2022 » (une année), pas « 2 022 »
      el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3)))) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var co = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { runCounter(e.target); co.unobserve(e.target); } });
  }, { threshold: 0.5 }) : null;

  var lb = null, lbImg = null;
  function lightbox() {
    if (lb) return;
    lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.innerHTML = '<button type="button" class="icon-btn" aria-label="Fermer"><i data-lucide="x"></i></button><img alt="">';
    document.body.appendChild(lb);
    lbImg = lb.querySelector('img');
    lb.addEventListener('click', function (e) { if (e.target !== lbImg) lb.classList.remove('is-open'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') lb.classList.remove('is-open'); });
  }

  function enhance(root) {
    root = root || document;
    root.querySelectorAll('[data-reveal]').forEach(function (el) {
      if (!io) { el.classList.add('is-visible'); return; }
      var d = el.getAttribute('data-delay');
      if (d) el.style.transitionDelay = d + 'ms';
      io.observe(el);
    });
    root.querySelectorAll('[data-count]').forEach(function (c) {
      if (co) co.observe(c); else c.textContent = c.getAttribute('data-count') + (c.getAttribute('data-suffix') || '');
    });
    var items = root.querySelectorAll('[data-lightbox]');
    if (items.length) {
      lightbox();
      items.forEach(function (it) {
        it.setAttribute('tabindex', '0');
        var open = function () {
          var img = it.querySelector('img');
          lbImg.src = img.src; lbImg.alt = img.alt;
          lb.classList.add('is-open');
        };
        it.addEventListener('click', open);
        it.addEventListener('keydown', function (e) { if (e.key === 'Enter') open(); });
      });
    }
    icons();
  }
  window.ETE.enhance = enhance;
  enhance(document);

  // ---- Retour en haut ----
  var tt = document.querySelector('[data-to-top]');
  if (tt) {
    window.addEventListener('scroll', function () { tt.classList.toggle('is-visible', window.scrollY > 600); }, { passive: true });
    tt.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }
})();
