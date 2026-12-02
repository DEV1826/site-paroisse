/* =====================================================================
   ETE Koutaba — Description des types de sections du CMS
   Chaque type déclare ses champs : l'éditeur admin génère les formulaires
   à partir de cette description. Le rendu est fait par /assets/js/cms.js.
   Types de champs : text, textarea, md, image, icon, tone, select,
   number, checkbox, link, list (éléments répétables), group.
   ===================================================================== */
(function () {
  'use strict';

  var ICONS = [
    'heart', 'hand-heart', 'hand-coins', 'heart-handshake', 'gift', 'church', 'cross', 'book-open', 'book-open-text', 'scroll-text',
    'school', 'graduation-cap', 'presentation', 'users', 'user', 'baby', 'shield-check', 'handshake', 'sprout', 'droplets',
    'stethoscope', 'hammer', 'lightbulb', 'megaphone', 'globe', 'anchor', 'compass', 'telescope', 'target', 'rocket',
    'star', 'sparkles', 'calendar', 'calendar-days', 'calendar-heart', 'calendar-check', 'clock', 'sun', 'sunrise', 'moon-star',
    'map-pin', 'phone', 'mail', 'message-circle', 'send', 'info', 'circle-check', 'layers', 'languages', 'door-open',
    'building-2', 'house', 'clipboard-list', 'calculator', 'coins', 'chart-no-axes-column-increasing', 'history', 'image', 'camera', 'music',
    'mountain', 'flame', 'utensils-crossed', 'party-popper', 'tent'
  ];
  var TONES = [['primary', 'Bleu'], ['gold', 'Or'], ['green', 'Vert'], ['red', 'Rouge']];
  var BTN_STYLES = [['primary', 'Bleu'], ['green', 'Vert'], ['gold', 'Or'], ['outline', 'Contour'], ['ghost', 'Transparent (sur fond foncé)']];
  var BG = { key: 'background', label: 'Fond de la section', type: 'select', options: [['default', 'Blanc'], ['muted', 'Gris clair']], advanced: true };
  var ANCHOR = { key: 'anchor', label: 'Ancre (pour un lien #ancre)', type: 'text', placeholder: 'ex. besoins', advanced: true };
  var BADGE = [
    { key: 'badge', label: 'Étiquette (petit texte au-dessus du titre)', type: 'text' },
    { key: 'badgeIcon', label: 'Icône de l\'étiquette', type: 'icon' },
    { key: 'badgeTone', label: 'Couleur de l\'étiquette', type: 'select', options: [['primary', 'Bleu'], ['gold', 'Or'], ['green', 'Vert']] }
  ];
  var BUTTON_FIELDS = [
    { key: 'label', label: 'Texte du bouton', type: 'text' },
    { key: 'href', label: 'Lien', type: 'link' },
    { key: 'icon', label: 'Icône', type: 'icon' },
    { key: 'style', label: 'Couleur', type: 'select', options: BTN_STYLES }
  ];
  var BUTTONS = { key: 'buttons', label: 'Boutons', type: 'list', itemLabel: 'Bouton', titleKey: 'label', max: 3, fields: BUTTON_FIELDS, empty: { label: 'Nouveau bouton', href: '/contact.html', style: 'primary' } };
  var MD_HELP = 'Mise en forme : **gras**, *italique*, [texte du lien](/contact.html), ligne vide = nouveau paragraphe, lignes commençant par « - » = liste.';

  var TYPES = {
    'page-header': {
      label: 'En-tête de page', icon: 'heading', desc: 'Grand titre centré en haut d\'une page.',
      fields: BADGE.concat([{ key: 'title', label: 'Titre', type: 'text' }, { key: 'text', label: 'Sous-titre', type: 'md', rows: 2 }]),
      defaults: { title: 'Titre de la page', text: 'Une phrase pour présenter la page.' }
    },
    hero: {
      label: 'Bandeau d\'accueil', icon: 'panel-top', desc: 'Grand titre, texte, boutons et photo, comme en haut de l\'accueil.',
      fields: BADGE.concat([
        { key: 'title', label: 'Titre', type: 'text' },
        { key: 'titleAccent', label: 'Fin du titre en couleur or', type: 'text' },
        { key: 'subtitle', label: 'Sous-titre', type: 'text' },
        { key: 'text', label: 'Texte', type: 'md', rows: 4 },
        { key: 'meta', label: 'Lieu (avec icône)', type: 'text' },
        { key: 'image', label: 'Photo', type: 'image' },
        { key: 'imageAlt', label: 'Description de la photo (accessibilité)', type: 'text' },
        { key: 'chips', label: 'Pastilles sur la photo', type: 'list', itemLabel: 'Pastille', titleKey: 'title', max: 2,
          fields: [{ key: 'icon', label: 'Icône', type: 'icon' }, { key: 'tone', label: 'Couleur', type: 'tone' }, { key: 'title', label: 'Texte en gras', type: 'text' }, { key: 'text', label: 'Texte', type: 'text' }],
          empty: { icon: 'star', tone: 'gold', title: 'Titre', text: 'détail' } },
        BUTTONS
      ]),
      defaults: { title: 'Un grand titre', text: 'Quelques phrases de présentation.', buttons: [{ label: 'Nous contacter', href: '/contact.html', icon: 'mail', style: 'primary' }] }
    },
    intro: {
      label: 'Introduction centrée', icon: 'align-center', desc: 'Titre et paragraphe centrés, avec une phrase mise en valeur.',
      fields: BADGE.concat([{ key: 'title', label: 'Titre', type: 'text' }, { key: 'text', label: 'Texte', type: 'md', rows: 4 }, { key: 'highlight', label: 'Phrase mise en valeur', type: 'md', rows: 2 }, BUTTONS, BG, ANCHOR]),
      defaults: { title: 'Titre', text: 'Votre texte.' }
    },
    text: {
      label: 'Texte libre', icon: 'text', desc: 'Un ou plusieurs paragraphes, avec listes et liens.',
      fields: BADGE.concat([{ key: 'title', label: 'Titre', type: 'text' }, { key: 'body', label: 'Texte', type: 'md', rows: 8, help: MD_HELP },
        { key: 'align', label: 'Alignement', type: 'select', options: [['left', 'À gauche'], ['center', 'Centré']] }, BUTTONS, BG, ANCHOR]),
      defaults: { title: 'Titre', body: 'Votre texte ici.' }
    },
    features: {
      label: 'Grille avec icônes', icon: 'layout-grid', desc: 'Programmes, projets, réalisations : une icône, un titre, un texte.',
      fields: BADGE.concat([
        { key: 'title', label: 'Titre', type: 'text' }, { key: 'subtitle', label: 'Sous-titre', type: 'text' },
        { key: 'layout', label: 'Présentation', type: 'select', options: [['list', 'Liste aérée'], ['boxed', 'Petites cartes'], ['cards', 'Grandes cartes']] },
        { key: 'columns', label: 'Colonnes', type: 'select', options: [['2', '2 colonnes'], ['3', '3 colonnes']] },
        { key: 'items', label: 'Éléments', type: 'list', itemLabel: 'Élément', titleKey: 'title', max: 24,
          fields: [{ key: 'icon', label: 'Icône', type: 'icon' }, { key: 'tone', label: 'Couleur', type: 'tone' }, { key: 'title', label: 'Titre', type: 'text' },
            { key: 'text', label: 'Texte', type: 'md', rows: 3 }, { key: 'href', label: 'Lien (facultatif)', type: 'link' }, { key: 'linkLabel', label: 'Texte du lien (grandes cartes)', type: 'text' }],
          empty: { icon: 'star', tone: 'primary', title: 'Nouvel élément', text: 'Description.' } },
        { key: 'button', label: 'Bouton sous la grille', type: 'group', fields: [
          { key: 'label', label: 'Texte du bouton', type: 'text' }, { key: 'href', label: 'Lien', type: 'link' }, { key: 'icon', label: 'Icône', type: 'icon' },
          { key: 'style', label: 'Style', type: 'select', options: [['link', 'Lien avec flèche']].concat(BTN_STYLES) }] },
        BG, ANCHOR
      ]),
      defaults: { title: 'Titre', layout: 'cards', columns: '3', items: [{ icon: 'star', tone: 'primary', title: 'Élément 1', text: 'Description.' }, { icon: 'heart', tone: 'gold', title: 'Élément 2', text: 'Description.' }, { icon: 'sprout', tone: 'green', title: 'Élément 3', text: 'Description.' }] }
    },
    'text-image': {
      label: 'Texte + photo', icon: 'image', desc: 'Un texte à côté d\'une photo (histoire, école, pasteur…).',
      fields: BADGE.concat([
        { key: 'title', label: 'Titre', type: 'text' }, { key: 'body', label: 'Texte', type: 'md', rows: 8, help: MD_HELP },
        { key: 'image', label: 'Photo', type: 'image' }, { key: 'imageAlt', label: 'Description de la photo', type: 'text' },
        { key: 'imageSide', label: 'Position de la photo', type: 'select', options: [['left', 'À gauche'], ['right', 'À droite']] },
        { key: 'bullets', label: 'Points clés (avec icône)', type: 'list', itemLabel: 'Point', titleKey: 'text', max: 10,
          fields: [{ key: 'icon', label: 'Icône', type: 'icon' }, { key: 'text', label: 'Texte', type: 'md', rows: 2 }], empty: { icon: 'circle-check', text: 'Nouveau point' } },
        BUTTONS, BG, ANCHOR
      ]),
      defaults: { title: 'Titre', body: 'Votre texte.', imageSide: 'left' }
    },
    timeline: {
      label: 'Frise chronologique', icon: 'milestone', desc: 'Les grandes dates, avec jusqu\'à 3 photos.',
      fields: BADGE.concat([
        { key: 'title', label: 'Titre', type: 'text' }, { key: 'intro', label: 'Texte d\'introduction', type: 'md', rows: 3 },
        { key: 'items', label: 'Dates', type: 'list', itemLabel: 'Date', titleKey: 'year', max: 20,
          fields: [{ key: 'year', label: 'Année / date', type: 'text' }, { key: 'title', label: 'Titre', type: 'text' }, { key: 'text', label: 'Texte', type: 'md', rows: 2 }],
          empty: { year: '2026', title: 'Nouvelle étape', text: '' } },
        { key: 'outro', label: 'Texte de conclusion', type: 'md', rows: 2 },
        { key: 'images', label: 'Photos (3 max)', type: 'list', itemLabel: 'Photo', titleKey: 'alt', max: 3,
          fields: [{ key: 'src', label: 'Photo', type: 'image' }, { key: 'alt', label: 'Description', type: 'text' }], empty: { src: '', alt: '' } },
        BG, ANCHOR
      ]),
      defaults: { title: 'Notre histoire', items: [{ year: '2016', title: 'Les débuts', text: '' }] }
    },
    stats: {
      label: 'Chiffres clés', icon: 'chart-no-axes-column-increasing', desc: 'Des chiffres animés (élèves, salles, bénévoles…).',
      fields: [{ key: 'title', label: 'Titre (facultatif)', type: 'text' }, { key: 'subtitle', label: 'Sous-titre', type: 'text' },
        { key: 'items', label: 'Chiffres', type: 'list', itemLabel: 'Chiffre', titleKey: 'label', max: 8,
          fields: [{ key: 'value', label: 'Valeur', type: 'text', help: 'Un nombre seul est animé (ex. 120).' }, { key: 'suffix', label: 'Suffixe (ex. +)', type: 'text' },
            { key: 'label', label: 'Libellé', type: 'text' }, { key: 'hint', label: 'Précision', type: 'text' }, { key: 'icon', label: 'Icône (facultatif)', type: 'icon' }, { key: 'tone', label: 'Couleur', type: 'tone' }],
          empty: { value: '10', label: 'Libellé' } }, BG, ANCHOR],
      defaults: { items: [{ value: '120', label: 'Enfants aidés' }, { value: '8', label: 'Salles construites' }, { value: '45', label: 'Bénévoles' }] }
    },
    'cards-media': {
      label: 'Cartes avec photo', icon: 'gallery-horizontal', desc: 'Des cartes illustrées d\'une photo, avec titre et texte.',
      fields: [{ key: 'title', label: 'Titre', type: 'text' }, { key: 'subtitle', label: 'Sous-titre', type: 'text' },
        { key: 'items', label: 'Cartes', type: 'list', itemLabel: 'Carte', titleKey: 'title', max: 12,
          fields: [{ key: 'image', label: 'Photo', type: 'image' }, { key: 'imageAlt', label: 'Description de la photo', type: 'text' }, { key: 'title', label: 'Titre', type: 'text' }, { key: 'text', label: 'Texte', type: 'md', rows: 3 }],
          empty: { image: '', title: 'Nouvelle carte', text: '' } }, BG, ANCHOR],
      defaults: { items: [{ image: '', title: 'Carte 1', text: 'Description.' }] }
    },
    highlight: {
      label: 'Encadré bleu', icon: 'square', desc: 'Un message mis en avant sur fond bleu (ex. notre mission).',
      fields: [{ key: 'icon', label: 'Icône', type: 'icon' }, { key: 'title', label: 'Titre', type: 'text' }, { key: 'text', label: 'Texte', type: 'md', rows: 4 }, BUTTONS, BG, ANCHOR],
      defaults: { icon: 'compass', title: 'Notre mission', text: 'Votre texte.' }
    },
    checklist: {
      label: 'Liste à puces', icon: 'list-checks', desc: 'Une liste cochée dans une carte (ex. nos valeurs).',
      fields: [{ key: 'title', label: 'Titre', type: 'text' },
        { key: 'items', label: 'Points', type: 'list', itemLabel: 'Point', titleKey: 'title', max: 20,
          fields: [{ key: 'title', label: 'Mot en gras', type: 'text' }, { key: 'text', label: 'Texte', type: 'md', rows: 2 }], empty: { title: 'Point', text: '' } }, BG, ANCHOR],
      defaults: { title: 'Nos valeurs', items: [{ title: 'Valeur', text: 'explication' }] }
    },
    schedule: {
      label: 'Horaires', icon: 'clock', desc: 'Les horaires par jour (cultes, prières, réunions).',
      fields: [{ key: 'title', label: 'Titre', type: 'text' }, { key: 'subtitle', label: 'Sous-titre', type: 'text' },
        { key: 'items', label: 'Cartes', type: 'list', itemLabel: 'Carte', titleKey: 'day', max: 7,
          fields: [{ key: 'icon', label: 'Icône', type: 'icon' }, { key: 'tone', label: 'Couleur', type: 'tone' }, { key: 'day', label: 'Jour / titre', type: 'text' },
            { key: 'lines', label: 'Horaires', type: 'list', itemLabel: 'Horaire', titleKey: 'time', max: 8,
              fields: [{ key: 'time', label: 'Heure (en gras)', type: 'text' }, { key: 'label', label: 'Activité', type: 'text' }], empty: { time: '9h00', label: 'Activité' } },
            { key: 'place', label: 'Lieu (facultatif)', type: 'text' }],
          empty: { icon: 'calendar-days', tone: 'primary', day: 'Jour', lines: [{ time: '9h00', label: 'Activité' }] } },
        { key: 'note', label: 'Note en bas', type: 'md', rows: 2 }, BG, ANCHOR],
      defaults: { title: 'Nos horaires', items: [{ icon: 'sun', tone: 'gold', day: 'Dimanche', lines: [{ time: '9h00 – 12h00', label: 'Culte' }] }] }
    },
    events: {
      label: 'Événements', icon: 'calendar-heart', desc: 'Une liste d\'événements avec leur date.',
      fields: [{ key: 'title', label: 'Titre', type: 'text' },
        { key: 'collapsible', label: 'Liste repliable (fermée par défaut, s\'ouvre au clic) — idéal pour les événements passés', type: 'checkbox' },
        { key: 'button', label: 'Bouton à côté du titre', type: 'group', fields: BUTTON_FIELDS },
        { key: 'items', label: 'Événements', type: 'list', itemLabel: 'Événement', titleKey: 'title', max: 30,
          fields: [{ key: 'day', label: 'Jour (ex. 31)', type: 'text' }, { key: 'month', label: 'Mois (ex. Déc)', type: 'text' }, { key: 'title', label: 'Titre', type: 'text' },
            { key: 'badge', label: 'Catégorie', type: 'text' }, { key: 'badgeIcon', label: 'Icône de la catégorie', type: 'icon' }, { key: 'tone', label: 'Couleur', type: 'select', options: [['primary', 'Bleu'], ['gold', 'Or'], ['green', 'Vert']] },
            { key: 'time', label: 'Horaire', type: 'text' }, { key: 'place', label: 'Lieu', type: 'text' }, { key: 'text', label: 'Description', type: 'md', rows: 3 },
            { key: 'image', label: 'Photo (facultatif)', type: 'image' }, { key: 'imageAlt', label: 'Description de la photo', type: 'text' },
            { key: 'highlight', label: 'Mettre en valeur (bordure or)', type: 'checkbox' },
            { key: 'past', label: 'Événement terminé (date grisée)', type: 'checkbox' },
            { key: 'buttonLabel', label: 'Bouton (texte)', type: 'text' }, { key: 'buttonHref', label: 'Bouton (lien)', type: 'link' }],
          empty: { day: '1', month: 'Jan', title: 'Nouvel événement', badge: 'Événement', tone: 'primary', time: '', place: 'Koutaba', text: '' } }, BG, ANCHOR],
      defaults: { title: 'Événements à venir', items: [{ day: '1', month: 'Jan', title: 'Nouvel événement', badge: 'Événement', tone: 'primary', place: 'Koutaba', text: 'Description.' }] }
    },
    'cost-cards': {
      label: 'Besoins chiffrés', icon: 'wallet', desc: 'Des cartes de besoins avec montants et barre de progression.',
      fields: BADGE.concat([{ key: 'title', label: 'Titre', type: 'text' }, { key: 'subtitle', label: 'Sous-titre', type: 'text' },
        { key: 'items', label: 'Besoins', type: 'list', itemLabel: 'Besoin', titleKey: 'title', max: 8,
          fields: [{ key: 'icon', label: 'Icône', type: 'icon' }, { key: 'tone', label: 'Couleur', type: 'tone' }, { key: 'title', label: 'Titre', type: 'text' }, { key: 'text', label: 'Texte', type: 'md', rows: 3 },
            { key: 'progressLabel', label: 'Progression : libellé', type: 'text' }, { key: 'progressValue', label: 'Progression : valeur actuelle', type: 'number' },
            { key: 'progressMax', label: 'Progression : objectif', type: 'number' }, { key: 'progressText', label: 'Progression : texte affiché', type: 'text' },
            { key: 'boxes', label: 'Montants', type: 'list', itemLabel: 'Montant', titleKey: 'label', max: 4,
              fields: [{ key: 'label', label: 'Libellé', type: 'text' }, { key: 'value', label: 'Montant', type: 'text' }, { key: 'tone', label: 'Couleur', type: 'select', options: [['', 'Gris'], ['primary', 'Bleu'], ['green', 'Vert'], ['gold', 'Or']] }],
              empty: { label: 'Coût', value: '0 FCFA', tone: '' } },
            { key: 'note', label: 'Note', type: 'text' }],
          empty: { icon: 'target', tone: 'primary', title: 'Nouveau besoin', text: '' } }, BG, ANCHOR]),
      defaults: { title: 'Nos besoins', items: [{ icon: 'target', tone: 'primary', title: 'Besoin', text: 'Description.', boxes: [{ label: 'Coût', value: '0 FCFA' }] }] }
    },
    table: {
      label: 'Tableau', icon: 'table', desc: 'Un tableau (budget, tarifs…). La 1re colonne est le libellé.',
      fields: [{ key: 'title', label: 'Titre', type: 'text' }, { key: 'icon', label: 'Icône', type: 'icon' },
        { key: 'columns', label: 'Colonnes (séparées par |)', type: 'csv' },
        { key: 'rows', label: 'Lignes', type: 'list', itemLabel: 'Ligne', titleKey: 'cells', max: 40, fields: [{ key: 'cells', label: 'Cellules (séparées par |)', type: 'csv' }], empty: { cells: [] } },
        { key: 'highlightLast', label: 'Mettre en valeur la dernière ligne (total)', type: 'checkbox' },
        { key: 'note', label: 'Note sous le tableau', type: 'text' }, BG, ANCHOR],
      defaults: { title: 'Budget', columns: ['Poste', 'FCFA'], rows: [{ cells: ['Exemple', '0'] }] }
    },
    gallery: {
      label: 'Galerie photos', icon: 'images', desc: 'Une grille de photos qui s\'agrandissent au clic.',
      fields: [{ key: 'title', label: 'Titre', type: 'text' }, { key: 'subtitle', label: 'Sous-titre', type: 'text' },
        { key: 'images', label: 'Photos', type: 'list', itemLabel: 'Photo', titleKey: 'caption', max: 48,
          fields: [{ key: 'src', label: 'Photo', type: 'image' }, { key: 'caption', label: 'Légende', type: 'text' }, { key: 'alt', label: 'Description (accessibilité)', type: 'text' }], empty: { src: '', caption: '' } },
        BG, ANCHOR],
      defaults: { title: 'Galerie', images: [] }
    },
    cta: {
      label: 'Appel à l\'action', icon: 'megaphone', desc: 'Grand encadré bleu avec boutons (contact, don).',
      fields: [{ key: 'title', label: 'Titre', type: 'text' }, { key: 'text', label: 'Texte', type: 'md', rows: 3 },
        { key: 'quote', label: 'Citation (facultatif)', type: 'md', rows: 3 }, { key: 'quoteAuthor', label: 'Auteur de la citation', type: 'text' },
        BUTTONS, { key: 'footnote', label: 'Petite ligne en bas', type: 'md', rows: 1 }, BG, ANCHOR],
      defaults: { title: 'Rejoignez-nous', text: 'Votre texte.', buttons: [{ label: 'Nous contacter', href: '/contact.html', icon: 'mail', style: 'gold' }, { label: 'Faire un don', href: '/don.html', icon: 'heart', style: 'ghost' }] }
    },
    contact: {
      label: 'Formulaire de contact', icon: 'mail', desc: 'Le formulaire de contact et les coordonnées.', single: true,
      fields: [{ key: 'title', label: 'Titre du formulaire', type: 'text' }, { key: 'text', label: 'Texte sous le titre', type: 'text' },
        { key: 'asideTitle', label: 'Titre des coordonnées', type: 'text' }, { key: 'asideText', label: 'Texte des coordonnées', type: 'text' },
        { key: 'address', label: 'Adresse', type: 'text' }, { key: 'phone', label: 'Téléphone', type: 'text' }, { key: 'email', label: 'E-mail', type: 'text' },
        { key: 'whatsapp', label: 'Numéro WhatsApp (chiffres, avec indicatif)', type: 'text', placeholder: '237677007708' },
        { key: 'hours', label: 'Horaires', type: 'list', itemLabel: 'Horaire', titleKey: 'label', max: 7, fields: [{ key: 'label', label: 'Jour', type: 'text' }, { key: 'value', label: 'Heures', type: 'text' }], empty: { label: 'Jour', value: '' } },
        BG, ANCHOR],
      defaults: { title: 'Envoyez-nous un message', asideTitle: 'Nos coordonnées', phone: '+237 677 007 708', email: 'president@associationete.org' }
    },
    donation: {
      label: 'Formulaire de don', icon: 'hand-coins', desc: 'Le formulaire de don SharePay (MTN / Orange Money) et la campagne.', single: true,
      fields: [{ key: 'title', label: 'Titre du formulaire', type: 'text' }, { key: 'verse', label: 'Verset', type: 'text' },
        { key: 'sharepayLink', label: 'Lien de collecte SharePay', type: 'link', help: 'Adresse de la page de collecte créée dans le tableau de bord SharePay.' },
        { key: 'campaign', label: 'Campagne mise en avant', type: 'group', fields: [
          { key: 'badge', label: 'Étiquette', type: 'text' }, { key: 'title', label: 'Titre', type: 'text' }, { key: 'text', label: 'Texte', type: 'md', rows: 3 },
          { key: 'stats', label: 'Chiffres', type: 'list', itemLabel: 'Chiffre', titleKey: 'label', max: 3, fields: [{ key: 'value', label: 'Valeur', type: 'text' }, { key: 'label', label: 'Libellé', type: 'text' }], empty: { value: '0', label: 'Libellé' } },
          { key: 'goalLabel', label: 'Libellé de l\'objectif', type: 'text' }, { key: 'goal', label: 'Objectif', type: 'text' }, { key: 'goalNote', label: 'Précision', type: 'text' },
          { key: 'linkLabel', label: 'Lien « en savoir plus » : texte', type: 'text' }, { key: 'linkHref', label: 'Lien « en savoir plus » : adresse', type: 'link' },
          { key: 'donateLabel', label: 'Bouton de don : texte', type: 'text' },
          { key: 'donatePick', label: 'Bouton de don : type présélectionné', type: 'select', options: [['ecole', 'COSBAZOK'], ['bourse', 'Bourses'], ['temple', 'Temple'], ['forage', 'Forage'], ['agriculture', 'Agriculture'], ['mariage', 'Mariage précoce'], ['offrande', 'Offrande'], ['dime', 'Dîme']] }] },
        { key: 'projects', label: 'Autres projets (cartes)', type: 'list', itemLabel: 'Projet', titleKey: 'title', max: 8,
          fields: [{ key: 'icon', label: 'Icône', type: 'icon' }, { key: 'tone', label: 'Couleur', type: 'tone' }, { key: 'title', label: 'Titre', type: 'text' }, { key: 'text', label: 'Texte', type: 'text' },
            { key: 'pick', label: 'Type de don présélectionné', type: 'select', options: [['temple', 'Temple'], ['forage', 'Forage'], ['agriculture', 'Agriculture'], ['mariage', 'Mariage précoce'], ['ecole', 'COSBAZOK'], ['bourse', 'Bourses'], ['offrande', 'Offrande'], ['dime', 'Dîme']] }],
          empty: { icon: 'heart', tone: 'primary', title: 'Projet', text: '', pick: 'offrande' } },
        BG, ANCHOR],
      defaults: { title: 'Effectuer un don', sharepayLink: 'https://sharepay-api.te-sea.com/collect/don-paroisse-ete-koutaba-f99364' }
    }
  };

  // Ordre d'affichage dans le catalogue « Ajouter une section »
  var ORDER = ['page-header', 'hero', 'text', 'text-image', 'features', 'intro', 'stats', 'cards-media', 'gallery', 'timeline', 'events', 'schedule',
    'highlight', 'checklist', 'cost-cards', 'table', 'cta', 'contact', 'donation'];

  window.CMS_SCHEMA = { types: TYPES, order: ORDER, icons: ICONS, tones: TONES, mdHelp: MD_HELP };
})();
