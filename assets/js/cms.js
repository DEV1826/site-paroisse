/* =====================================================================
   ETE Koutaba — Moteur d'affichage des pages (CMS par sections)
   Une page = { title, meta, menu, sections: [{ id, type, hidden, data }] }
   Utilisé par le site public ET par l'aperçu de l'admin : un seul code.
   Tout le texte est échappé ; les liens sont filtrés (http(s), mailto, tel,
   chemins relatifs, ancres).
   ===================================================================== */
(function () {
  'use strict';

  // ---------- Utilitaires ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function safeUrl(u) {
    u = String(u == null ? '' : u).trim();
    if (!u) return '';
    if (/^(https?:|mailto:|tel:)/i.test(u)) return u;
    if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return ''; // javascript:, data:… refusés
    return u; // relatif, /absolu, #ancre
  }
  function imgSrc(u) {
    u = String(u == null ? '' : u).trim();
    if (!u) return '';
    if (/^https?:\/\//i.test(u)) return u;
    if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return '';
    // Chemin du site : toujours absolu (fonctionne aussi pour /p/slug)
    return '/' + u.replace(/^\/+/, '').split('/').map(function (p) {
      try { p = decodeURIComponent(p); } catch (_) {}
      return encodeURIComponent(p);
    }).join('/');
  }
  function icon(name, cls) {
    name = String(name || '').replace(/[^a-z0-9-]/g, '');
    return name ? '<i data-lucide="' + name + '"' + (cls ? ' class="' + cls + '"' : '') + '></i>' : '';
  }
  var TONES = { primary: '', gold: ' icon-bubble--gold', green: ' icon-bubble--green', red: ' icon-bubble--red' };
  function bubble(ic, tone, size) {
    if (!ic) return '';
    return '<span class="icon-bubble' + (TONES[tone] || '') + (size ? ' icon-bubble--' + size : '') + '">' + icon(ic) + '</span>';
  }
  var BADGE_TONES = { primary: '', gold: ' badge-gold', green: ' badge-green' };
  function badge(text, ic, tone) {
    if (!text) return '';
    return '<span class="badge' + (BADGE_TONES[tone] || '') + '">' + icon(ic) + esc(text) + '</span>';
  }
  var BTN = { primary: 'btn-primary', green: 'btn-green', gold: 'btn-gold', outline: 'btn-outline', ghost: 'btn-ghost-light' };
  function button(b, size) {
    if (!b || !b.label) return '';
    var href = safeUrl(b.href) || '#';
    var ext = /^https?:/i.test(href) && href.indexOf(location.host) === -1;
    return '<a href="' + esc(href) + '" class="btn ' + (BTN[b.style] || 'btn-primary') + (size ? ' btn-' + size : '') + '"' +
      (ext ? ' target="_blank" rel="noopener noreferrer"' : '') + (b.pick ? ' data-pick="' + esc(b.pick) + '"' : '') + '>' +
      icon(b.icon) + esc(b.label) + '</a>';
  }
  function buttons(list, size, extraClass) {
    list = (list || []).filter(function (b) { return b && b.label; });
    if (!list.length) return '';
    return '<div class="row ' + (extraClass || '') + '">' + list.map(function (b) { return button(b, size); }).join('') + '</div>';
  }

  // Markdown simplifié : **gras**, *italique*, [lien](url), listes « - », paragraphes
  function inline(s) {
    s = esc(s);
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, t, u) {
      var url = safeUrl(u.replace(/&amp;/g, '&'));
      return url ? '<a href="' + esc(url) + '" class="text-link">' + t + '</a>' : t;
    });
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    return s.replace(/\n/g, '<br>');
  }
  function md(src) {
    src = String(src == null ? '' : src).replace(/\r\n/g, '\n').trim();
    if (!src) return '';
    return src.split(/\n{2,}/).map(function (block) {
      var lines = block.split('\n');
      if (lines.every(function (l) { return /^\s*[-•]\s+/.test(l); })) {
        return '<ul class="check-list">' + lines.map(function (l) {
          return '<li>' + icon('circle-check') + '<span>' + inline(l.replace(/^\s*[-•]\s+/, '')) + '</span></li>';
        }).join('') + '</ul>';
      }
      return '<p>' + inline(block) + '</p>';
    }).join('');
  }
  function head(d, extra) {
    if (!d.title && !d.subtitle && !d.badge) return '';
    return '<div class="section-head" data-reveal="down">' + badge(d.badge, d.badgeIcon, d.badgeTone) +
      (d.title ? '<h2 class="section-title">' + esc(d.title) + '</h2>' : '') +
      (d.subtitle ? '<p class="section-subtitle">' + esc(d.subtitle) + '</p>' : '') + (extra || '') + '</div>';
  }
  function delay(i, step) { return i % 3 ? ' data-delay="' + (i % 3) * (step || 100) + '"' : ''; }
  function isNum(v) { return /^\d+$/.test(String(v || '').replace(/\s/g, '')); }
  function sectionWrap(s, inner, opts) {
    opts = opts || {};
    var d = s.data || {};
    var cls = 'section' + (opts.small ? ' section-sm' : '') + (d.background === 'muted' ? ' section-muted' : '');
    var id = d.anchor ? ' id="' + esc(String(d.anchor).replace(/[^a-z0-9-]/gi, '')) + '" style="scroll-margin-top:72px"' : '';
    return '<section class="' + cls + '"' + id + ' data-section="' + esc(s.id || '') + '">' + inner + '</section>';
  }

  // ---------- Rendu des sections ----------
  var R = {};

  R['page-header'] = function (s) {
    var d = s.data || {};
    return '<section class="page-hero" data-section="' + esc(s.id || '') + '"><div class="hero__glow" aria-hidden="true"></div>' +
      '<div class="container page-hero__inner" data-reveal="up">' + badge(d.badge, d.badgeIcon, d.badgeTone) +
      '<h1>' + esc(d.title) + '</h1>' + (d.text ? '<p>' + inline(d.text) + '</p>' : '') + '</div></section>';
  };

  R.hero = function (s) {
    var d = s.data || {};
    var title = esc(d.title) + (d.titleAccent ? ' <span class="accent">' + esc(d.titleAccent) + '</span>' : '');
    var chips = (d.chips || []).slice(0, 2).map(function (c, i) {
      return '<div class="hero__chip hero__chip--' + (i ? 'bl' : 'tr') + '">' + bubble(c.icon, c.tone, 'sm') +
        '<span><strong>' + esc(c.title) + '</strong>' + esc(c.text) + '</span></div>';
    }).join('');
    return '<section class="hero" data-section="' + esc(s.id || '') + '"><div class="hero__glow" aria-hidden="true"></div>' +
      '<div class="container container-narrow"><div class="hero__grid">' +
        '<div class="stack-lg" data-reveal="left">' + badge(d.badge, d.badgeIcon, d.badgeTone || 'gold') +
          '<h1 class="hero__title">' + title + '</h1>' +
          (d.subtitle ? '<p class="hero__subtitle">' + esc(d.subtitle) + '</p>' : '') +
          (d.text ? '<p class="hero__text">' + inline(d.text) + '</p>' : '') +
          (d.meta ? '<p class="hero__meta">' + icon('map-pin') + esc(d.meta) + '</p>' : '') +
          buttons(d.buttons, 'lg', 'mt-sm') +
        '</div>' +
        (d.image ? '<div class="hero__visual" data-reveal="zoom"><img class="hero__img" src="' + esc(imgSrc(d.image)) + '" alt="' + esc(d.imageAlt) + '">' + chips + '</div>' : '') +
      '</div></div></section>';
  };

  R.intro = function (s) {
    var d = s.data || {};
    return sectionWrap(s, '<div class="container container-tight"><div class="section-head" style="margin-bottom:0" data-reveal="up">' +
      badge(d.badge, d.badgeIcon, d.badgeTone) + (d.title ? '<h2 class="section-title">' + esc(d.title) + '</h2>' : '') +
      (d.text ? '<p class="section-subtitle">' + inline(d.text) + '</p>' : '') +
      (d.highlight ? '<p class="intro-highlight">' + inline(d.highlight) + '</p>' : '') + buttons(d.buttons, '', 'row-center') +
      '</div></div>', { small: true });
  };

  R.text = function (s) {
    var d = s.data || {};
    var center = d.align === 'center';
    return sectionWrap(s, '<div class="container container-tight"><div class="stack-lg' + (center ? ' text-center' : '') + '" data-reveal="up"' + (center ? ' style="align-items:center"' : '') + '>' +
      badge(d.badge, d.badgeIcon, d.badgeTone) + (d.title ? '<h2 class="section-title" style="font-size:clamp(30px,4vw,44px)">' + esc(d.title) + '</h2>' : '') +
      '<div class="prose">' + md(d.body) + '</div>' + buttons(d.buttons, '', center ? 'row-center' : '') + '</div></div>');
  };

  R.features = function (s) {
    var d = s.data || {};
    var cards = d.layout === 'cards';
    var cols = String(d.columns) === '2' ? 'grid-2' : 'grid-3';
    var items = (d.items || []).map(function (it, i) {
      var tag = it.href ? 'a href="' + esc(safeUrl(it.href) || '#') + '"' : 'div';
      var end = it.href ? 'a' : 'div';
      if (cards) {
        return '<' + tag + ' class="card card-lg card-hover stack" data-reveal="up"' + delay(i) + '>' + bubble(it.icon, it.tone) +
          '<h3>' + esc(it.title) + '</h3>' + (it.text ? '<div class="card-text">' + md(it.text) + '</div>' : '') +
          (it.href && it.linkLabel ? '<span class="link-arrow">' + esc(it.linkLabel) + icon('arrow-right', 'icon-sm') + '</span>' : '') + '</' + end + '>';
      }
      return '<' + tag + ' class="feature' + (d.layout === 'boxed' ? ' card card-hover' : '') + '" data-reveal="up"' + delay(i, 120) + '>' + bubble(it.icon, it.tone) +
        '<div><h3>' + esc(it.title) + '</h3>' + (it.text ? '<div class="feature-text">' + md(it.text) + '</div>' : '') + '</div></' + end + '>';
    }).join('');
    var gridCls = cards || d.layout === 'boxed' ? 'grid ' + cols : 'grid ' + cols + ' gap-xl';
    var foot = '';
    if (d.button && d.button.label) {
      foot = '<div class="text-center mt-xl" data-reveal="up">' + (d.button.style === 'link'
        ? '<a href="' + esc(safeUrl(d.button.href) || '#') + '" class="link-arrow">' + esc(d.button.label) + icon('arrow-right', 'icon-sm') + '</a>'
        : button(d.button, 'lg')) + '</div>';
    }
    return sectionWrap(s, '<div class="container' + (cols === 'grid-2' && !cards ? ' container-narrow' : '') + '">' + head(d) + '<div class="' + gridCls + '">' + items + '</div>' + foot + '</div>');
  };

  R['text-image'] = function (s) {
    var d = s.data || {};
    var left = d.imageSide !== 'right';
    var img = d.image ? '<div data-reveal="' + (left ? 'left' : 'right') + '"><img class="media-img" src="' + esc(imgSrc(d.image)) + '" alt="' + esc(d.imageAlt) + '" loading="lazy"></div>' : '';
    var bullets = (d.bullets || []).filter(function (b) { return b && b.text; });
    var text = '<div class="stack-lg" data-reveal="' + (left ? 'right' : 'left') + '">' + badge(d.badge, d.badgeIcon, d.badgeTone) +
      (d.title ? '<h2 class="section-title" style="font-size:clamp(30px,4vw,44px)">' + esc(d.title) + '</h2>' : '') +
      '<div class="prose">' + md(d.body) + '</div>' +
      (bullets.length ? '<ul class="check-list">' + bullets.map(function (b) { return '<li>' + icon(b.icon || 'circle-check') + '<span>' + inline(b.text) + '</span></li>'; }).join('') + '</ul>' : '') +
      buttons(d.buttons) + '</div>';
    return sectionWrap(s, '<div class="container container-narrow"><div class="grid grid-2 gap-lg items-center">' + (left ? img + text : text + img) + '</div></div>');
  };

  R.timeline = function (s) {
    var d = s.data || {};
    var imgs = (d.images || []).filter(function (i) { return i && i.src; }).slice(0, 3);
    var collage = imgs.length ? '<div data-reveal="left"><div class="gallery collage collage-' + imgs.length + '">' + imgs.map(function (im) {
      return '<figure class="gallery__item" data-lightbox><img src="' + esc(imgSrc(im.src)) + '" alt="' + esc(im.alt) + '" loading="lazy"></figure>';
    }).join('') + '</div></div>' : '';
    var tl = '<div class="stack-lg" data-reveal="right">' + badge(d.badge, d.badgeIcon, d.badgeTone) +
      (d.title ? '<h2 class="section-title" style="font-size:clamp(30px,4vw,44px)">' + esc(d.title) + '</h2>' : '') +
      (d.intro ? '<div class="prose">' + md(d.intro) + '</div>' : '') +
      '<div class="timeline">' + (d.items || []).map(function (it) {
        return '<div class="timeline__item"><span class="timeline__year">' + esc(it.year) + '</span><h4>' + esc(it.title) + '</h4>' + (it.text ? '<p>' + inline(it.text) + '</p>' : '') + '</div>';
      }).join('') + '</div>' + (d.outro ? '<div class="lead">' + md(d.outro) + '</div>' : '') + '</div>';
    return sectionWrap(s, '<div class="container container-narrow"><div class="grid ' + (collage ? 'grid-2 ' : '') + 'gap-lg items-center">' + collage + tl + '</div></div>');
  };

  R.stats = function (s) {
    var d = s.data || {};
    var items = d.items || [];
    var cols = items.length >= 4 ? 'grid-4' : 'grid-3';
    return sectionWrap(s, '<div class="container">' + head(d) + '<div class="grid ' + cols + '">' + items.map(function (it, i) {
      var v = esc(it.value) + esc(it.suffix || '');
      var val = isNum(it.value) ? '<span class="stat__value' + (it.icon ? ' mt-sm' : '') + '" data-count="' + esc(String(it.value).replace(/\s/g, '')) + '"' + (it.suffix ? ' data-suffix="' + esc(it.suffix) + '"' : '') + '>' + v + '</span>'
        : '<span class="stat__value' + (it.icon ? ' mt-sm' : '') + '">' + v + '</span>';
      return '<div class="card card-lg stat' + (it.icon ? '' : ' text-center') + '" data-reveal="up"' + delay(i) + '>' + bubble(it.icon, it.tone, 'sm') + val +
        '<span class="stat__label">' + esc(it.label) + '</span>' + (it.hint ? '<span class="stat__hint">' + esc(it.hint) + '</span>' : '') + '</div>';
    }).join('') + '</div></div>', { small: !d.title });
  };

  R['cards-media'] = function (s) {
    var d = s.data || {};
    return sectionWrap(s, '<div class="container">' + head(d) + '<div class="grid grid-3">' + (d.items || []).map(function (it, i) {
      return '<article class="card card-media card-hover" data-reveal="up"' + delay(i) + '>' +
        (it.image ? '<img src="' + esc(imgSrc(it.image)) + '" alt="' + esc(it.imageAlt || it.title) + '" loading="lazy">' : '') +
        '<div class="card-media__body"><h3>' + esc(it.title) + '</h3>' + (it.text ? '<p>' + inline(it.text) + '</p>' : '') + '</div></article>';
    }).join('') + '</div></div>');
  };

  R.highlight = function (s) {
    var d = s.data || {};
    return sectionWrap(s, '<div class="container container-tight"><div class="panel-brand" style="padding:clamp(28px,5vw,48px)" data-reveal="zoom"><div class="panel-grid" aria-hidden="true"></div>' +
      '<div class="stack">' + (d.icon ? '<span class="icon-bubble" style="background:rgba(255,255,255,.18);color:var(--gold)">' + icon(d.icon) + '</span>' : '') +
      (d.title ? '<h3 style="font-size:clamp(24px,3vw,30px)">' + esc(d.title) + '</h3>' : '') +
      '<div class="prose prose-light">' + md(d.text) + '</div>' + buttons(d.buttons) + '</div></div></div>', { small: true });
  };

  R.checklist = function (s) {
    var d = s.data || {};
    return sectionWrap(s, '<div class="container container-tight"><div class="card card-lg stack" data-reveal="up">' +
      (d.title ? '<h3 style="font-size:26px">' + esc(d.title) + '</h3>' : '') +
      '<ul class="check-list">' + (d.items || []).map(function (it) {
        return '<li>' + icon('circle-check') + '<span>' + (it.title ? '<strong>' + esc(it.title) + '</strong>' + (it.text ? ' — ' : '') : '') + inline(it.text || '') + '</span></li>';
      }).join('') + '</ul></div></div>', { small: true });
  };

  R.schedule = function (s) {
    var d = s.data || {};
    var items = d.items || [];
    var cols = items.length === 2 ? 'grid-2' : 'grid-3';
    return sectionWrap(s, '<div class="container container-narrow">' + head(d) + '<div class="grid ' + cols + '">' + items.map(function (it, i) {
      return '<div class="card card-lg stack" data-reveal="up"' + delay(i) + '><div class="row">' + bubble(it.icon, it.tone) + '<h3>' + esc(it.day) + '</h3></div>' +
        '<ul class="stack-sm schedule-lines">' + (it.lines || []).map(function (l) {
          return '<li><strong>' + esc(l.time) + '</strong>' + (l.label ? ' · ' + esc(l.label) : '') + '</li>';
        }).join('') + '</ul>' + (it.place ? '<p class="hero__meta">' + icon('map-pin') + esc(it.place) + '</p>' : '') + '</div>';
    }).join('') + '</div>' + (d.note ? '<div class="alert alert-info mt-lg" data-reveal="up">' + icon('info') + '<span>' + inline(d.note) + '</span></div>' : '') + '</div>');
  };

  R.events = function (s) {
    var d = s.data || {};
    var list = (d.items || []).map(function (ev) {
      var bullets = (ev.bullets || []).filter(Boolean);
      return '<article class="card card-lg card-hover event' + (ev.past ? ' event--past' : '') + '" data-reveal="up"' + (ev.highlight ? ' style="border-color:var(--gold)"' : '') + '>' +
        '<div class="event__date' + (ev.highlight ? ' event__date--gold' : '') + '"><strong' + (String(ev.day || '').length > 2 ? ' style="font-size:24px"' : '') + '>' + esc(ev.day) + '</strong><span>' + esc(ev.month) + '</span></div>' +
        '<div class="stack-sm">' + badge(ev.badge, ev.badgeIcon, ev.tone) + '<h3>' + esc(ev.title) + '</h3>' +
          ((ev.time || ev.place) ? '<div class="event__meta">' + (ev.time ? '<span>' + icon('clock') + esc(ev.time) + '</span>' : '') + (ev.place ? '<span>' + icon('map-pin') + esc(ev.place) + '</span>' : '') + '</div>' : '') +
          (ev.text ? '<div class="card-text">' + md(ev.text) + '</div>' : '') +
          (bullets.length ? '<ul class="check-list">' + bullets.map(function (b) { return '<li>' + icon('circle-check') + '<span>' + inline(b) + '</span></li>'; }).join('') + '</ul>' : '') +
          (ev.buttonLabel ? '<div>' + button({ label: ev.buttonLabel, href: ev.buttonHref, icon: 'heart', style: 'green' }) + '</div>' : '') +
        '</div>' +
        (ev.image ? '<figure class="event__img" data-lightbox><img src="' + esc(imgSrc(ev.image)) + '" alt="' + esc(ev.imageAlt || ev.title) + '" loading="lazy"></figure>' : '') +
        '</article>';
    }).join('');
    // Option « liste repliable » : fermée par défaut, s'ouvre au clic (ex. événements passés)
    if (d.collapsible) {
      var count = (d.items || []).length;
      return sectionWrap(s, '<div class="container container-narrow"><details class="events-fold" data-reveal="up">' +
        '<summary><span class="events-fold__title">' + esc(d.title || 'Événements') + '</span>' +
        '<span class="events-fold__count">' + count + '</span>' + icon('chevron-down', 'events-fold__chev') + '</summary>' +
        '<div class="stack-lg events-fold__body">' + list + '</div></details></div>');
    }
    var top = (d.title || (d.button && d.button.label)) ? '<div class="row" style="justify-content:space-between" data-reveal="up">' +
      (d.title ? '<h2 style="font-size:32px;font-weight:600">' + esc(d.title) + '</h2>' : '<span></span>') + button(d.button, 'sm') + '</div>' : '';
    return sectionWrap(s, '<div class="container container-narrow"><div class="stack-lg">' + top + list + '</div></div>');
  };

  R['cost-cards'] = function (s) {
    var d = s.data || {};
    var BOX = { primary: 'var(--primary-soft)', green: 'var(--green-soft)', gold: 'var(--gold-soft)' };
    var COL = { primary: 'var(--primary)', green: 'var(--green)', gold: 'var(--gold-strong)' };
    return sectionWrap(s, '<div class="container container-narrow">' + head(d) + '<div class="grid grid-2">' + (d.items || []).map(function (it, i) {
      var pv = Number(it.progressValue), pm = Number(it.progressMax);
      var progress = pm > 0 ? '<div class="stack-sm"><div class="row" style="justify-content:space-between;font-size:15px"><span>' + esc(it.progressLabel) + '</span><strong style="color:var(--heading)">' + esc(it.progressText || (pv + ' / ' + pm)) + '</strong></div>' +
        '<div class="progress" role="progressbar" aria-valuenow="' + pv + '" aria-valuemin="0" aria-valuemax="' + pm + '" aria-label="' + esc(it.progressLabel) + '"><div class="progress__bar" style="width:' + Math.max(0, Math.min(100, pv / pm * 100)) + '%"></div></div></div>' : '';
      return '<article class="card card-lg stack-lg" data-reveal="up"' + delay(i, 120) + '><div class="row">' + bubble(it.icon, it.tone) + '<h3 style="flex:1">' + esc(it.title) + '</h3></div>' +
        '<div class="card-text">' + md(it.text) + '</div>' + progress +
        ((it.boxes || []).length ? '<div class="grid" style="grid-template-columns:1fr 1fr;gap:12px">' + it.boxes.map(function (b) {
          return '<div style="padding:16px;border-radius:14px;background:' + (BOX[b.tone] || 'var(--muted)') + '"><p style="font-size:14px">' + esc(b.label) + '</p><p style="font-size:22px;font-weight:700;color:' + (COL[b.tone] || 'var(--heading)') + '">' + esc(b.value) + '</p></div>';
        }).join('') + '</div>' : '') + (it.note ? '<p style="font-size:15px" class="text-muted">' + esc(it.note) + '</p>' : '') + '</article>';
    }).join('') + '</div></div>');
  };

  R.table = function (s) {
    var d = s.data || {};
    var cols = d.columns || [];
    var rows = d.rows || [];
    return sectionWrap(s, '<div class="container container-narrow"><div class="card card-lg" data-reveal="up">' +
      (d.title ? '<h3 class="row" style="margin-bottom:20px">' + bubble(d.icon || 'calculator', 'gold', 'sm') + esc(d.title) + '</h3>' : '') +
      '<div class="table-wrap"><table class="table"><thead><tr>' + cols.map(function (c, i) { return '<th' + (i ? ' class="num"' : '') + '>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r, ri) {
        var total = d.highlightLast && ri === rows.length - 1;
        return '<tr' + (total ? ' class="total"' : '') + '>' + cols.map(function (c, i) { return '<td' + (i ? ' class="num"' : '') + '>' + esc((r.cells || [])[i]) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>' + (d.note ? '<p class="text-muted mt-md" style="font-size:14px">' + esc(d.note) + '</p>' : '') + '</div></div>', { small: true });
  };

  R.gallery = function (s) {
    var d = s.data || {};
    return sectionWrap(s, '<div class="container">' + head(d) + '<div class="gallery" data-reveal="up">' + (d.images || []).filter(function (i) { return i && i.src; }).map(function (im) {
      return '<figure class="gallery__item" data-lightbox style="margin:0"><img src="' + esc(imgSrc(im.src)) + '" alt="' + esc(im.alt || im.caption) + '" loading="lazy">' + (im.caption ? '<figcaption>' + esc(im.caption) + '</figcaption>' : '') + '</figure>';
    }).join('') + '</div></div>');
  };

  R.cta = function (s) {
    var d = s.data || {};
    return sectionWrap(s, '<div class="container container-narrow"><div class="panel-brand" style="padding:clamp(32px,6vw,72px)" data-reveal="zoom"><div class="panel-grid" aria-hidden="true"></div>' +
      '<div class="stack-lg" style="align-items:center;text-align:center">' + (d.title ? '<h2 class="section-title">' + esc(d.title) + '</h2>' : '') +
      (d.text ? '<p class="lead" style="color:rgba(255,255,255,.85);max-width:640px">' + inline(d.text) + '</p>' : '') +
      (d.quote ? '<blockquote class="quote" style="max-width:600px;text-align:left;margin:8px 0;color:rgba(255,255,255,.9)">' + inline(d.quote) + (d.quoteAuthor ? '<cite>— ' + esc(d.quoteAuthor) + '</cite>' : '') + '</blockquote>' : '') +
      buttons(d.buttons, 'lg', 'row-center') + (d.footnote ? '<p class="cta-footnote">' + inline(d.footnote) + '</p>' : '') + '</div></div></div>');
  };

  // --- Bloc formulaire de contact ---
  R.contact = function (s) {
    var d = s.data || {};
    var tel = String(d.phone || '').replace(/[^\d+]/g, '');
    var wa = String(d.whatsapp || '').replace(/[^\d]/g, '');
    return sectionWrap(s, '<div class="container container-narrow"><div class="grid grid-2 gap-lg">' +
      '<div class="card card-lg" data-reveal="left"><h2 style="font-size:28px;font-weight:600">' + esc(d.title || 'Envoyez-nous un message') + '</h2>' +
        (d.text ? '<p class="text-muted mt-sm">' + esc(d.text) + '</p>' : '') +
        '<form class="stack-lg mt-lg" data-contact-form novalidate>' +
          '<div class="field"><label for="c-name">Nom complet</label><div class="input-wrap"><input id="c-name" name="name" type="text" class="input" placeholder="Jean Dupont" required maxlength="255" autocomplete="name">' + icon('user') + '</div></div>' +
          '<div class="field"><label for="c-email">E-mail</label><div class="input-wrap"><input id="c-email" name="email" type="email" class="input" placeholder="votre@exemple.com" maxlength="255" autocomplete="email">' + icon('mail') + '</div></div>' +
          '<div class="field"><label for="c-message">Message</label><textarea id="c-message" name="message" class="input" rows="6" required maxlength="5000" placeholder="Votre message…"></textarea></div>' +
          '<div data-form-alert aria-live="polite"></div>' +
          '<button type="submit" class="btn btn-primary btn-lg btn-block">' + icon('send') + 'Envoyer le message</button>' +
        '</form></div>' +
      '<aside class="panel-brand" style="padding:clamp(28px,4vw,44px)" data-reveal="right"><div class="panel-grid" aria-hidden="true"></div><div class="stack-lg">' +
        '<div class="stack-sm"><h2 style="font-size:28px;font-weight:600">' + esc(d.asideTitle || 'Nos coordonnées') + '</h2>' + (d.asideText ? '<p>' + esc(d.asideText) + '</p>' : '') + '</div>' +
        '<ul class="stack">' +
          (d.address ? '<li class="glass-item"><span class="icon-bubble">' + icon('map-pin') + '</span>' + esc(d.address) + '</li>' : '') +
          (d.phone ? '<li><a class="glass-item" href="tel:' + esc(tel) + '"><span class="icon-bubble">' + icon('phone') + '</span>' + esc(d.phone) + '</a></li>' : '') +
          (d.email ? '<li><a class="glass-item" href="mailto:' + esc(d.email) + '" style="word-break:break-all"><span class="icon-bubble">' + icon('mail') + '</span>' + esc(d.email) + '</a></li>' : '') +
          (wa ? '<li><a class="glass-item" href="https://wa.me/' + esc(wa) + '" target="_blank" rel="noopener noreferrer"><span class="icon-bubble">' + icon('message-circle') + '</span>Écrire sur WhatsApp</a></li>' : '') +
        '</ul>' +
        ((d.hours || []).length ? '<div class="stack-sm"><h3 style="font-size:20px;font-weight:600">Horaires</h3>' + d.hours.map(function (h) {
          return '<p><strong style="color:#fff;font-weight:600">' + esc(h.label) + ' :</strong> ' + esc(h.value) + '</p>';
        }).join('') + '</div>' : '') +
      '</div></aside></div></div>');
  };

  // --- Bloc don (formulaire SharePay + campagne) ---
  var DON_TYPES = [
    ['dime', 'Dîme', 'hand-coins'], ['offrande', 'Offrande', 'gift'], ['ecole', 'COSBAZOK', 'school'], ['bourse', 'Bourses scolaires', 'graduation-cap'],
    ['temple', 'Temple', 'church'], ['forage', 'Forage', 'droplets'], ['agriculture', 'Agriculture', 'sprout'], ['mariage', 'Mariage précoce', 'shield-check']
  ];
  R.donation = function (s) {
    var d = s.data || {};
    var c = d.campaign || {};
    var types = DON_TYPES.map(function (t) {
      return '<label class="choice"><input type="radio" name="donType" value="' + t[0] + '"><span>' + icon(t[2]) + esc(t[1]) + '</span></label>';
    }).join('');
    var stats = (c.stats || []).map(function (st) {
      return '<div class="glass-item" style="flex-direction:column;align-items:flex-start;gap:2px"><strong style="font-size:28px;line-height:1">' + esc(st.value) + '</strong><span style="font-size:14px;opacity:.85">' + esc(st.label) + '</span></div>';
    }).join('');
    var projects = (d.projects || []).map(function (p) {
      return '<a href="#formulaire" data-pick="' + esc(p.pick) + '" class="card card-hover stack-sm">' + bubble(p.icon, p.tone, 'sm') + '<h4>' + esc(p.title) + '</h4><p style="font-size:15px">' + esc(p.text) + '</p></a>';
    }).join('');
    return sectionWrap(s,
      '<div class="container container-narrow"><div class="grid gap-lg" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,460px),1fr));align-items:start">' +
        '<div class="card card-lg" id="formulaire" data-reveal="left" style="scroll-margin-top:80px">' +
          '<h2 style="font-size:30px;font-weight:600">' + esc(d.title || 'Effectuer un don') + '</h2>' +
          (d.verse ? '<p class="text-muted mt-sm" style="font-style:italic">' + esc(d.verse) + '</p>' : '') +
          '<form class="stack-lg mt-lg" data-donation-form data-sharepay="' + esc(safeUrl(d.sharepayLink)) + '" novalidate>' +
            '<fieldset style="border:0;margin:0;padding:0" class="stack"><legend style="font-size:15px;font-weight:500;margin-bottom:10px">Type de don</legend><div class="choice-grid">' + types + '</div></fieldset>' +
            '<div class="field"><label for="prayerIntention">Intention de prière <span class="text-muted" style="font-weight:400">(facultatif)</span></label>' +
              '<textarea id="prayerIntention" class="input" rows="3" maxlength="1000" placeholder="Partagez votre intention de prière, une action de grâce ou un besoin particulier…"></textarea></div>' +
            '<div data-don-alert aria-live="polite"></div>' +
            '<div class="field"><label for="payMethod">Moyen de paiement</label>' +
              '<div class="pay-select">' +
                '<span class="pay-select__logo" data-pay-logo aria-hidden="true">' + icon('smartphone') + '</span>' +
                '<select id="payMethod" name="method" class="input" required>' +
                  '<option value="" selected disabled>— Choisissez votre moyen de paiement —</option>' +
                  '<option value="mtn">MTN Mobile Money</option>' +
                  '<option value="orange">Orange Money</option>' +
                '</select>' +
              '</div></div>' +
            '<p class="pay-note">' + icon('shield-check') + '<span>Paiement sécurisé par <strong>SharePay</strong> : vous saisirez le montant et votre numéro sur leur page, puis vous validerez avec votre code sur votre téléphone.</span></p>' +
            '<button type="submit" class="btn btn-green btn-lg btn-block" data-don-submit>' + icon('heart') + 'Faire un don</button>' +
          '</form>' +
        '</div>' +
        '<div class="stack-lg" data-reveal="right">' +
          (c.title ? '<article class="panel-brand" style="padding:32px"><div class="panel-grid" aria-hidden="true"></div><div class="stack-lg">' +
            (c.badge ? '<span class="badge" style="background:var(--gold);color:#1a3a52">' + icon('star') + esc(c.badge) + '</span>' : '') +
            '<h2 style="font-size:28px;font-weight:600">' + esc(c.title) + '</h2>' + (c.text ? '<p>' + inline(c.text) + '</p>' : '') +
            (stats ? '<div class="grid" style="grid-template-columns:repeat(3,1fr);gap:10px">' + stats + '</div>' : '') +
            (c.goal ? '<div><p style="font-size:14px;letter-spacing:.06em;text-transform:uppercase">' + esc(c.goalLabel || 'Objectif de campagne') + '</p><p style="font-size:34px;font-weight:700;color:var(--gold);line-height:1.1">' + esc(c.goal) + '</p>' + (c.goalNote ? '<p style="font-size:15px">' + esc(c.goalNote) + '</p>' : '') + '</div>' : '') +
            '<div class="row">' + (c.linkLabel ? button({ label: c.linkLabel, href: c.linkHref, icon: 'info', style: 'ghost' }) : '') +
              (c.donateLabel ? button({ label: c.donateLabel, href: '#formulaire', icon: 'heart', style: 'gold', pick: c.donatePick }) : '') + '</div>' +
          '</div></article>' : '') +
          (projects ? '<div class="grid" style="grid-template-columns:1fr 1fr;gap:12px">' + projects + '</div>' : '') +
        '</div>' +
      '</div></div>' + RECEIPT_MODAL);
  };

  var RECEIPT_MODAL =
    '<div class="modal" id="receiptModal" role="dialog" aria-modal="true" aria-labelledby="receiptTitle"><div class="modal__box">' +
      '<div class="modal__head"><h2 id="receiptTitle" class="row"><span class="icon-bubble icon-bubble--sm icon-bubble--green"><i data-lucide="receipt"></i></span>Reçu de don</h2>' +
      '<button type="button" class="icon-btn" data-close-modal aria-label="Fermer"><i data-lucide="x"></i></button></div>' +
      '<div class="modal__body"><div class="stack-sm text-center" style="align-items:center;margin-bottom:16px"><img src="/assets/images/logo.jpg" alt="" width="56" height="56" style="border-radius:999px;border:2px solid var(--gold)"><h3 style="font-size:22px">Paroisse ETE Koutaba</h3><span class="badge">Reçu de don</span></div>' +
        '<div id="receiptStatus" style="margin-bottom:12px"></div>' +
        '<div class="receipt-row"><span>N° transaction</span><span id="receiptTxId" style="font-family:ui-monospace,monospace">—</span></div>' +
        '<div class="receipt-row"><span>Date</span><span id="receiptDate">—</span></div>' +
        '<div class="receipt-row"><span>Donateur</span><span id="receiptDonor">—</span></div>' +
        '<div class="receipt-row"><span>Type de don</span><span id="receiptType">—</span></div>' +
        '<div class="receipt-row"><span>Moyen de paiement</span><span id="receiptMethod">—</span></div>' +
        '<div class="receipt-amount"><small>MONTANT TOTAL</small><strong id="receiptAmount">—</strong></div>' +
        '<p class="text-center text-muted" style="font-style:italic">« Que Dieu vous bénisse abondamment pour votre générosité »</p>' +
        '<p class="text-center text-muted mt-sm" style="font-size:14px">Reçu généré le <span id="receiptTimestamp"></span></p></div>' +
      '<div class="modal__foot"><button type="button" class="btn btn-outline btn-sm" id="shareBtn"><i data-lucide="share-2" class="icon-sm"></i>Partager</button>' +
      '<button type="button" class="btn btn-primary btn-sm" id="printBtn"><i data-lucide="printer" class="icon-sm"></i>Imprimer / PDF</button></div>' +
    '</div></div>';

  // ---------- Comportements des blocs interactifs ----------
  function alertHtml(type, text) {
    var ic = type === 'error' ? 'circle-alert' : type === 'success' ? 'circle-check' : 'info';
    return '<div class="alert alert-' + type + '" role="' + (type === 'error' ? 'alert' : 'status') + '">' + icon(ic) + '<span>' + esc(text) + '</span></div>';
  }
  function refreshIcons() { if (window.ETE && window.ETE.icons) window.ETE.icons(); }

  var csrfToken = '';
  async function csrf() {
    if (csrfToken) return csrfToken;
    var res = await fetch('/api/csrf-token', { credentials: 'same-origin' });
    if (!res.ok) throw new Error('csrf');
    csrfToken = (await res.json()).csrfToken;
    return csrfToken;
  }

  function initContact(form) {
    var box = form.querySelector('[data-form-alert]');
    var show = function (t, m) { box.innerHTML = alertHtml(t, m); refreshIcons(); };
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (form.dataset.preview) return show('info', 'Aperçu : l\'envoi est désactivé.');
      var name = form.name.value.trim(), email = form.email.value.trim(), message = form.message.value.trim();
      if (!name || !message) return show('error', 'Merci d\'indiquer votre nom et votre message.');
      if (email && !form.email.checkValidity()) return show('error', 'L\'adresse e-mail ne semble pas valide.');
      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      try {
        var resp = await fetch('/api/contacts', {
          method: 'POST', credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', 'x-csrf-token': await csrf() },
          body: JSON.stringify({ name: name, email: email, message: message })
        });
        if (resp.ok) { form.reset(); show('success', 'Message envoyé. Merci, nous revenons vers vous très vite !'); }
        else { var j = {}; try { j = await resp.json(); } catch (_) {} show('error', j.error || 'Une erreur est survenue lors de l\'envoi. Réessayez plus tard.'); }
      } catch (err) { show('error', 'Impossible de contacter le serveur. Vérifiez votre connexion.'); }
      finally { btn.disabled = false; }
    });
    csrf().catch(function () {});
  }

  var DON_LABELS = {
    dime: 'Dîme', offrande: 'Offrande', ecole: 'Soutien COSBAZOK (Complexe Scolaire)', temple: 'Construction du temple',
    forage: 'Forage d\'eau potable', agriculture: 'Agriculture communautaire', mariage: 'Lutte contre le mariage précoce', bourse: 'Bourses scolaires'
  };
  var DEFAULT_SHAREPAY = 'https://sharepay-api.te-sea.com/collect/don-paroisse-ete-koutaba-f99364';

  function initDonation(form, root) {
    var alertBox = form.querySelector('[data-don-alert]');
    var modal = root.querySelector('#receiptModal');
    var show = function (box, t, m) { box.innerHTML = alertHtml(t, m); refreshIcons(); };
    var link = form.getAttribute('data-sharepay') || DEFAULT_SHAREPAY;

    // Logo coloré à côté de la liste déroulante selon l'opérateur choisi
    var paySel = form.querySelector('#payMethod');
    var payLogo = form.querySelector('[data-pay-logo]');
    if (paySel && payLogo) paySel.addEventListener('change', function () {
      alertBox.innerHTML = ''; // efface le message « choisissez un moyen de paiement »
      payLogo.className = 'pay-select__logo' + (paySel.value ? ' pay-select__logo--' + paySel.value : '');
      payLogo.innerHTML = paySel.value === 'mtn' ? 'MTN' : paySel.value === 'orange' ? 'OM' : icon('smartphone');
      refreshIcons();
    });

    root.querySelectorAll('[data-pick]').forEach(function (a) {
      a.addEventListener('click', function () {
        var r = form.querySelector('input[value="' + a.getAttribute('data-pick') + '"]');
        if (r) r.checked = true;
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var picked = form.querySelector('input[name="donType"]:checked');
      if (!picked) { show(alertBox, 'error', 'Veuillez d\'abord choisir un type de don (Dîme, Offrande, COSBAZOK…).'); alertBox.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      if (form.dataset.preview) return show(alertBox, 'info', 'Aperçu : la redirection vers SharePay est désactivée.');
      var btn = form.querySelector('[data-don-submit]');
      var sel = form.querySelector('#payMethod');
      if (!sel.value) {
        show(alertBox, 'error', 'Veuillez choisir votre moyen de paiement : MTN Mobile Money ou Orange Money.');
        sel.focus();
        return;
      }
      var method = sel.value === 'orange' ? 'Orange Money' : 'MTN Mobile Money';
      var prayer = form.querySelector('#prayerIntention').value.trim();
      try {
        sessionStorage.setItem('don_type', DON_LABELS[picked.value] || picked.value);
        sessionStorage.setItem('don_method', method);
        if (prayer) sessionStorage.setItem('don_prayer', prayer); else sessionStorage.removeItem('don_prayer');
      } catch (_) {}
      btn.disabled = true;
      btn.innerHTML = icon('loader-circle') + 'Redirection vers SharePay…';
      refreshIcons();
      window.location.href = link;
    });
    // Retour arrière depuis SharePay : réactiver le bouton
    window.addEventListener('pageshow', function (ev) {
      if (!ev.persisted) return;
      var btn = form.querySelector('[data-don-submit]');
      btn.disabled = false;
      btn.innerHTML = icon('heart') + 'Faire un don';
      refreshIcons();
    });

    if (!modal) return;
    var latest = null;
    function closeModal() { modal.classList.remove('is-open'); }
    modal.addEventListener('click', function (e) { if (e.target === modal || e.target.closest('[data-close-modal]')) closeModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });

    function showReceipt() {
      var d = latest || {};
      var now = new Date();
      var g = function (id) { return modal.querySelector('#' + id); };
      g('receiptTxId').textContent = d.ref || (d.id ? 'DON-' + String(d.id).padStart(6, '0') : '—');
      g('receiptDate').textContent = now.toLocaleDateString('fr-FR');
      g('receiptTimestamp').textContent = now.toLocaleString('fr-FR');
      g('receiptDonor').textContent = d.name || '—';
      g('receiptType').textContent = d.type || '—';
      g('receiptMethod').textContent = d.method || 'SharePay';
      g('receiptAmount').textContent = d.amount ? Number(d.amount).toLocaleString('fr-FR') + ' FCFA' : '—';
      if (d.confirmed) show(g('receiptStatus'), 'success', 'Paiement confirmé par SharePay. Merci pour votre générosité !');
      else show(g('receiptStatus'), 'info', 'Merci ! La confirmation du paiement est en cours. Ce reçu deviendra définitif une fois le paiement validé par SharePay.');
      modal.classList.add('is-open');
    }

    modal.querySelector('#printBtn').addEventListener('click', function () {
      var g = function (id) { return esc(modal.querySelector('#' + id).textContent); };
      var win = window.open('', '_blank', 'width=700,height=900');
      if (!win) { show(modal.querySelector('#receiptStatus'), 'error', 'Autorisez les fenêtres pop-up pour imprimer le reçu.'); return; }
      var row = function (l, v, mono) { return '<div class="rw"><span class="l">' + l + '<\/span><span class="v"' + (mono ? ' style="font-family:monospace"' : '') + '>' + v + '<\/span><\/div>'; };
      win.document.open();
      win.document.write(
        '<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><title>Reçu de don — Paroisse ETE Koutaba<\/title>' +
        '<style>body{font-family:"Segoe UI",Arial,sans-serif;margin:0;padding:40px;color:#212529}' +
        '.h{text-align:center;border-bottom:3px solid #1a3a52;padding-bottom:20px;margin-bottom:24px}.h h1{color:#1a3a52;font-size:22px;margin:8px 0 4px}.h p{color:#6c757d;margin:0;font-size:13px}' +
        '.rw{display:flex;justify-content:space-between;margin-bottom:10px;border-bottom:1px solid #eee;padding-bottom:10px;font-size:14px}.l{color:#6c757d}.v{font-weight:600}' +
        '.a{background:#1a3a52;color:#fff;text-align:center;padding:20px;border-radius:12px;margin:24px 0}.a div{font-size:32px;font-weight:700}' +
        '.f{text-align:center;color:#6c757d;font-size:12px;margin-top:32px;border-top:1px solid #eee;padding-top:16px}@media print{button{display:none}}<\/style><\/head><body>' +
        '<div class="h"><div style="font-size:32px;color:#b8860b">&#x271D;<\/div><h1>Paroisse ETE Koutaba<\/h1><p>Congrégation Baptiste Camerounaise — Koutaba, Département du Noun<\/p><\/div>' +
        row('N° transaction', g('receiptTxId'), true) + row('Date', g('receiptDate')) + row('Donateur', g('receiptDonor')) + row('Type de don', g('receiptType')) + row('Moyen de paiement', g('receiptMethod')) +
        '<div class="a"><small>MONTANT TOTAL<\/small><div>' + g('receiptAmount') + '<\/div><\/div>' +
        '<p style="text-align:center;font-style:italic;color:#1a3a52">« Que Dieu vous bénisse abondamment pour votre générosité »<\/p>' +
        '<div class="f">Reçu généré le ' + g('receiptTimestamp') + '<br>president@associationete.org · +237 677 007 708<\/div>' +
        '<p style="text-align:center"><button onclick="window.print()" style="background:#1a3a52;color:#fff;border:0;padding:10px 28px;border-radius:999px;font-size:15px;cursor:pointer">Imprimer / Enregistrer en PDF<\/button><\/p>' +
        '<\/body><\/html>');
      win.document.close();
      win.focus();
    });
    modal.querySelector('#shareBtn').addEventListener('click', function () {
      var amount = modal.querySelector('#receiptAmount').textContent;
      var text = 'J\'ai soutenu la Paroisse ETE Koutaba' + (amount !== '—' ? ' (' + amount + ')' : '') + '. Rejoignez-moi : ' + location.origin + '/don.html';
      if (navigator.share) navigator.share({ title: 'Don — Paroisse ETE Koutaba', text: text }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { show(modal.querySelector('#receiptStatus'), 'info', 'Texte copié dans le presse-papier.'); });
    });

    // Retour depuis SharePay
    (async function () {
      var params = new URLSearchParams(window.location.search);
      var status = params.get('payment');
      if (!status || form.dataset.preview) return;
      var keep = new URLSearchParams(window.location.search);
      ['payment', 'reference', 'ref', 'tx', 'transaction_id'].forEach(function (k) { keep.delete(k); });
      window.history.replaceState({}, '', window.location.pathname + (keep.toString() ? '?' + keep : ''));
      if (status === 'cancel') { show(alertBox, 'info', 'Paiement annulé. Vous pouvez réessayer quand vous le souhaitez.'); form.scrollIntoView(); return; }
      if (status !== 'success') return;
      var ref = params.get('reference') || params.get('ref') || params.get('tx') || params.get('transaction_id') || '';
      var type = 'Don', chosen = '';
      try { type = sessionStorage.getItem('don_type') || 'Don'; chosen = sessionStorage.getItem('don_method') || ''; } catch (_) {}
      var result = {};
      try {
        var resp = await fetch('/api/sharepay-verify' + (ref ? '?ref=' + encodeURIComponent(ref) : ''), { credentials: 'same-origin' });
        result = await resp.json();
      } catch (_) {}
      latest = { confirmed: result.status === 'COMPLETED', id: result.id || null, name: result.name || 'Donateur', amount: result.amount || null, method: result.method || chosen || 'SharePay', type: type, ref: ref || result.ref || '' };
      try { ['don_type', 'don_prayer', 'don_method'].forEach(function (k) { sessionStorage.removeItem(k); }); } catch (_) {}
      showReceipt();
    })();
  }

  // ---------- Rendu d'une page ----------
  function renderSections(sections) {
    return (sections || []).filter(function (s) { return s && !s.hidden && R[s.type]; }).map(function (s) {
      try { return R[s.type](s); } catch (e) { console.error('Section', s.type, e); return ''; }
    }).join('');
  }

  function mount(root, page, opts) {
    opts = opts || {};
    root.innerHTML = renderSections(page.sections);
    if (opts.preview) root.querySelectorAll('form').forEach(function (f) { f.dataset.preview = '1'; });
    root.querySelectorAll('[data-contact-form]').forEach(initContact);
    root.querySelectorAll('[data-donation-form]').forEach(function (f) { initDonation(f, root); });
    if (window.ETE && window.ETE.enhance) window.ETE.enhance(root);
    var hash = location.hash && location.hash.length > 1 ? document.getElementById(location.hash.slice(1)) : null;
    if (hash) setTimeout(function () { hash.scrollIntoView(); }, 50);
  }

  // ---------- Chargement ----------
  function slugFromPage() {
    var b = document.body;
    if (b.getAttribute('data-slug')) return b.getAttribute('data-slug');
    var q = new URLSearchParams(location.search).get('p');
    if (q) return q;
    var m = location.pathname.match(/^\/p\/([a-z0-9-]+)\/?$/);
    return m ? m[1] : '';
  }

  async function fetchJson(url) {
    var res = await fetch(url, { credentials: 'same-origin' });
    var ct = res.headers.get('content-type') || '';
    if (ct.indexOf('json') === -1) return { status: 0 };
    return { status: res.status, data: await res.json() };
  }

  async function load() {
    var root = document.getElementById('cms-root');
    if (!root) return;
    var slug = slugFromPage().replace(/[^a-z0-9-]/g, '');
    var params = new URLSearchParams(location.search);
    var page = null, menu = null;

    // Aperçu depuis l'admin (brouillon non enregistré, stocké localement)
    if (params.get('preview') === '1') {
      try { page = JSON.parse(localStorage.getItem('ete-cms-preview') || 'null'); } catch (_) {}
      if (page) {
        var bar = document.createElement('div');
        bar.className = 'preview-bar';
        bar.innerHTML = icon('eye') + '<span>Aperçu — cette version n\'est pas encore enregistrée.</span>';
        document.body.appendChild(bar);
      }
    }

    if (!page && slug) {
      // 1) API PHP (contenu modifié dans l'admin)
      try {
        var r = await fetchJson('/api/cms/page/' + encodeURIComponent(slug));
        if (r.status === 200 && r.data && r.data.page) { page = r.data.page; menu = r.data.menu; }
        else if (r.status === 404) page = 'notfound';
      } catch (_) {}
      // 2) Contenu par défaut livré avec le site (API indisponible, ex. Live Server)
      if (!page) {
        try {
          var r2 = await fetchJson('/cms/pages/' + encodeURIComponent(slug) + '.json');
          if (r2.status === 200) page = r2.data;
        } catch (_) {}
      }
    }

    if (!page || page === 'notfound') {
      root.innerHTML = '<section class="page-hero" style="min-height:60vh"><div class="hero__glow" aria-hidden="true"></div><div class="container page-hero__inner">' +
        '<h1>Page introuvable</h1><p>Cette page n\'existe pas ou n\'est pas encore publiée.</p>' +
        '<a href="/koutaba-index.html" class="btn btn-primary btn-lg">' + icon('house') + 'Retour à l\'accueil</a></div></section>';
      if (window.ETE) window.ETE.enhance(root);
      return;
    }

    if (page.title) document.title = page.title + (/ETE Koutaba/.test(page.title) ? '' : ' — Paroisse ETE Koutaba');
    var desc = page.meta && page.meta.description;
    if (desc) {
      var m = document.querySelector('meta[name="description"]');
      if (!m) { m = document.createElement('meta'); m.name = 'description'; document.head.appendChild(m); }
      m.content = desc;
    }
    if (menu && window.ETE && window.ETE.setMenu) window.ETE.setMenu(menu);
    mount(root, page, { preview: params.get('preview') === '1' });
  }

  window.CMS = { render: renderSections, mount: mount, md: md, esc: esc, imgSrc: imgSrc, types: Object.keys(R) };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load); else load();
})();
