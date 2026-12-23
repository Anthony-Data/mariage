// Comportements du site — Yona & Anthony, 5 juillet 2027
// (charge en fin de page : tous les elements HTML existent deja)

// COUNTDOWN
// Jour J a minuit, a l'heure locale du telephone de l'invite
// (minuit en France pour un invite en France, minuit au Portugal pour un invite au Portugal...)
var wedding = new Date(2027, 6, 5, 0, 0, 0);   // les mois commencent a 0 : 6 = juillet
var aubeLever = document.getElementById('aubeLever');
function updateCountdown() {
  var diff = Math.max(0, wedding - new Date());
  var jours = Math.floor(diff / 86400000);
  function deux(n) { return String(n).padStart(2, '0'); }
  function ecrire(id, v) { var el = document.getElementById(id); if (el.textContent !== v) el.textContent = v; }
  ecrire('days', String(jours));
  ecrire('daysLabel', jours > 1 ? 'jours' : 'jour');
  ecrire('hours', deux(Math.floor((diff % 86400000) / 3600000)));
  ecrire('minutes', deux(Math.floor((diff % 3600000) / 60000)));
  ecrire('seconds', deux(Math.floor((diff % 60000) / 1000)));
  // Le soleil gagne en hauteur a mesure que le jour J approche (leve a 0 jour)
  aubeLever.style.setProperty('--lever', Math.round(130 * Math.min(1, diff / 86400000 / 300)) + 'px');
}
updateCountdown();
setInterval(updateCountdown, 1000);

// ICS DOWNLOAD (iOS)
document.getElementById('btnApple').addEventListener('click', function(e) {
  e.preventDefault();
  var ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'CALSCALE:GREGORIAN',
    'PRODID:-//Yona et Anthony//Mariage//FR',
    'BEGIN:VEVENT',
    'UID:mariage-yona-anthony-20270705@mariage-yona-anthony.vercel.app',
    'DTSTAMP:20261205T000000Z',
    'SUMMARY:Mariage Yona & Anthony 🌿',
    // Evenement sur la journee entiere du 5 juillet, sans horaire de fin
    'DTSTART;VALUE=DATE:20270705',
    'DTEND;VALUE=DATE:20270706',
    // Dans un fichier agenda, les virgules du texte s'ecrivent « \, »
    'LOCATION:Quinta dos Amores\\, Rua do Terreiro 22\\, 4580 Mouriz\\, Paredes\\, Portugal',
    'DESCRIPTION:Mariage de Yona et Anthony à la Quinta dos Amores (Mouriz\\, Paredes\\, près de Porto).\\n'
      + 'Itinéraire : https://www.google.com/maps/search/?api=1&query=Quinta+dos+Amores%2C+Mouriz%2C+Paredes',
    'END:VEVENT',
    'END:VCALENDAR'
  ].map(function(line) {
    // lignes longues coupees en morceaux, comme le veut le format agenda
    return line.match(/.{1,60}/gu).join('\r\n ');
  }).join('\r\n');
  var blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'mariage-yona-anthony.ics';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
});

// ===== GLISSEMENT TACTILE COMMUN (galerie et hotels) =====
// Le carrousel suit le doigt pendant le glissement, puis se cale sur l'element
// suivant / precedent au relachement (ou revient en place si le geste est trop court).
// Aux extremites (premier / dernier element), un effet de resistance empeche d'aller plus loin.
function enableSwipe(o) {
  var startX = 0, startY = 0, lastX = 0, startTime = 0, axis = null, base = 0;
  o.viewport.addEventListener('touchstart', function(e){
    if (o.enabled && !o.enabled()) return;
    startX = lastX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    startTime = Date.now();
    axis = null;
    if (o.onTouch) o.onTouch();
  }, {passive: true});

  o.viewport.addEventListener('touchmove', function(e){
    if (o.enabled && !o.enabled()) return;
    var x = e.touches[0].clientX;
    var dx = x - startX;
    var dy = e.touches[0].clientY - startY;
    // On decide une seule fois si le geste est horizontal (carrousel) ou vertical (page)
    if (axis === null && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
      axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (axis === 'x') {
        base = o.shiftFor(o.current());
        o.track.style.transition = 'none';
      }
    }
    if (axis !== 'x') return;
    e.preventDefault();
    lastX = x;
    var cur = o.current(), last = o.count - 1;
    var d = ((cur === 0 && dx > 0) || (cur === last && dx < 0)) ? dx * 0.35 : dx;
    o.track.style.transform = 'translateX(' + (-base + d) + 'px)';
  }, {passive: false});

  function end() {
    if (axis === 'x') {
      o.track.style.transition = '';
      var dx = lastX - startX;
      var quick = Date.now() - startTime < 300 && Math.abs(dx) > 25;
      var passed = Math.abs(dx) > Math.min(80, o.itemWidth() * 0.2);
      var cur = o.current(), next = cur;
      if (passed || quick) {
        if (dx < 0 && cur < o.count - 1) next = cur + 1;
        else if (dx > 0 && cur > 0) next = cur - 1;
      }
      o.goTo(next);
    }
    axis = null;
    if (o.onDone) o.onDone();
  }
  o.viewport.addEventListener('touchend', end);
  o.viewport.addEventListener('touchcancel', end);
}

// GALLERY SLIDER
var viewport = document.querySelector('.gallery-viewport');
var track = document.getElementById('galleryTrack');
var dotsContainer = document.getElementById('galleryDots');
var slides = document.querySelectorAll('.gallery-slide');
var current = 0;
var autoTimer;
var slideW = 0;
var gap = 12;
var galleryRestart = document.getElementById('galleryRestart');

function computeSlideW() {
  if (slides[0]) slideW = slides[0].offsetWidth;
}
var wideScreen = window.matchMedia('(min-width: 768px)');

computeSlideW();
window.addEventListener('resize', function(){ computeSlideW(); goTo(current); });

slides.forEach(function(_, i) {
  var dot = document.createElement('div');
  dot.className = 'gallery-dot' + (i === 0 ? ' active' : '');
  dot.addEventListener('click', function(){ goTo(i); resetAuto(); });
  dotsContainer.appendChild(dot);
});

function shiftFor(idx) {
  computeSlideW();
  var shift = idx * (slideW + gap);
  // Sur PC, la photo active est centree a l'ecran
  if (wideScreen.matches) shift -= (viewport.clientWidth - slideW) / 2;
  return shift;
}

// Photos en chargement differe : quand la galerie approche, on charge la
// photo affichee et les deux suivantes, pour qu'elles soient pretes a defiler
var galleryNear = false;
function preloadAround(idx) {
  if (!galleryNear) return;
  for (var k = idx; k <= idx + 2 && k < slides.length; k++) {
    var img = slides[k].querySelector('img');
    if (img) img.loading = 'eager';
  }
}

function goTo(idx) {
  current = Math.max(0, Math.min(idx, slides.length - 1));
  preloadAround(current);
  track.style.transform = 'translateX(' + (-shiftFor(current)) + 'px)';
  slides.forEach(function(s, i){ s.classList.toggle('active', i === current); });
  // Bouton « revenir au debut » visible seulement sur la derniere photo
  galleryRestart.classList.toggle('show', current === slides.length - 1);
  dotsContainer.querySelectorAll('.gallery-dot').forEach(function(d, i){
    d.classList.toggle('active', i === current);
  });
}
goTo(0);

document.getElementById('galleryPrev').addEventListener('click', function(){
  goTo(current > 0 ? current - 1 : slides.length - 1); resetAuto();
});
document.getElementById('galleryNext').addEventListener('click', function(){
  goTo(current < slides.length - 1 ? current + 1 : 0); resetAuto();
});

function resetAuto() {
  clearInterval(autoTimer);
  autoTimer = setInterval(function(){
    goTo(current < slides.length - 1 ? current + 1 : 0);
  }, 3500);
}

// Glissement tactile
enableSwipe({
  viewport: viewport,
  track: track,
  count: slides.length,
  current: function(){ return current; },
  shiftFor: shiftFor,
  itemWidth: function(){ return slideW; },
  goTo: goTo,
  onTouch: function(){ clearInterval(autoTimer); },
  onDone: resetAuto
});

galleryRestart.addEventListener('click', function(){ goTo(0); resetAuto(); });

// Revient a la premiere photo sans animation (en arrivant sur la galerie)
function jumpTo(idx) {
  track.style.transition = 'none';
  goTo(idx);
  void track.offsetWidth;
  track.style.transition = '';
}

// L'auto-defilement demarre quand la galerie est bien visible, en partant
// toujours de la premiere photo, et s'arrete quand elle sort de l'ecran
var gallerySection = document.getElementById('galerie');
var galleryShown = false;
if ('IntersectionObserver' in window && gallerySection) {
  var nearObserver = new IntersectionObserver(function(entries){
    if (!entries[0].isIntersecting) return;
    galleryNear = true;
    preloadAround(current);
    nearObserver.disconnect();
  }, { rootMargin: '800px 0px' });
  nearObserver.observe(gallerySection);
  var galleryObserver = new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if (entry.intersectionRatio >= 0.6) {
        if (!galleryShown) { galleryShown = true; jumpTo(0); resetAuto(); }
      } else if (!entry.isIntersecting) {
        galleryShown = false;
        clearInterval(autoTimer);
      }
    });
  }, { threshold: [0, 0.6] });
  galleryObserver.observe(gallerySection);
} else {
  resetAuto();
}

// ENVELOPE : masque le site en arrière-plan
document.getElementById('main-content').style.visibility = 'hidden';
document.getElementById('main-content').style.opacity = '0';
document.body.style.overflow = 'hidden';

// ===== MUSIQUE =====
// Les telephones n'autorisent le son qu'apres un geste de l'utilisateur.
// Au toucher de l'enveloppe, on "deverrouille" la musique (lecture aussitot mise
// en pause, inaudible), puis on la lance vraiment quand le site apparait.
// (Ne pas passer par muted = true puis false : Safari iPhone met alors la
// lecture en pause des qu'on remet le son.)
var music = document.getElementById('bgMusic');
var musicBtn = document.getElementById('musicToggle');
var musicStarted = false;
var musicMutedByUser = false;

function primeMusic() {
  var p = music.play();
  music.pause();
  if (p && p.catch) p.catch(function() {});
}

function setMusicButton(off) {
  musicMutedByUser = off;
  musicBtn.classList.toggle('off', off);
  musicBtn.setAttribute('aria-label', off ? 'Mettre la musique' : 'Couper la musique');
}

function startMusic() {
  if (musicStarted || music.error) return;
  musicStarted = true;
  music.currentTime = 0;
  music.muted = false;
  musicBtn.classList.add('show');
  var p = music.play();
  // Si le telephone refuse quand meme, le bouton propose de lancer la musique
  if (p && p.catch) p.catch(function() { setMusicButton(true); });
}

// Couper / remettre la musique (pause et reprise, ce qui marche partout, iPhone compris)
musicBtn.addEventListener('click', function() {
  if (musicMutedByUser || music.paused) {
    setMusicButton(false);
    music.play().catch(function() { setMusicButton(true); });
  } else {
    setMusicButton(true);
    music.pause();
  }
});

// Fin du morceau ou fichier absent : on retire le bouton
music.addEventListener('ended', function() { musicBtn.classList.remove('show'); });
music.addEventListener('error', function() { musicBtn.classList.remove('show'); });

// Pause quand on quitte l'onglet / l'appli, reprise au retour
document.addEventListener('visibilitychange', function() {
  if (!musicStarted || music.ended) return;
  if (document.hidden) music.pause();
  else if (!musicMutedByUser) music.play().catch(function() {});
});

function revealSite() {
  startMusic();
  var overlay = document.getElementById('env-overlay');
  overlay.classList.add('hide');
  // On s'assure d'arriver en haut de page (le body est le conteneur scrollable)
  function toTop() {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }
  toTop();
  setTimeout(function() {
    overlay.style.display = 'none';
    var mc = document.getElementById('main-content');
    mc.style.visibility = '';
    mc.style.transition = 'opacity 0.8s ease';
    mc.style.opacity = '1';
    document.body.style.overflow = '';
    toTop();
  }, 720);
}

var envVideo   = document.getElementById('env-video');
var envOverlay = document.getElementById('env-overlay');
var envHint    = document.getElementById('env-hint');
var envPoster  = document.getElementById('env-poster');

// Apparition douce du texte peu apres le chargement
setTimeout(function() { envHint.classList.add('show'); }, 600);

function openEnvelope() {
  envOverlay.removeEventListener('click', openEnvelope);
  primeMusic();
  // Le texte d'invite s'efface en fondu
  envHint.classList.remove('show');
  envVideo.addEventListener('ended', revealSite);

  // On fond le poster pour reveler la video une fois la lecture lancee,
  // ce qui masque l'a-coup de demarrage (decodage / saut d'image)
  function fadePoster() { envPoster.style.opacity = '0'; }
  envVideo.addEventListener('playing', fadePoster, { once: true });
  setTimeout(fadePoster, 450); // filet de securite si 'playing' tarde

  var p = envVideo.play();
  if (p && p.catch) { p.catch(function() { revealSite(); }); }
}

envOverlay.addEventListener('click', openEnvelope);

// ===== RIB : fenetre et bouton Copier =====
(function() {
  var modal = document.getElementById('ribModal');
  var ibanValue = document.getElementById('ibanValue');
  var ibanCopy = document.getElementById('ibanCopy');
  var ibanLoaded = false, ibanLoading = false;

  // IBAN affiche par groupes de 4, en deux moities qui ne se coupent pas
  function showIban(iban) {
    var groups = iban.replace(/\s+/g, '').match(/.{1,4}/g);
    var half = Math.ceil(groups.length / 2);
    ibanValue.innerHTML = '';
    [groups.slice(0, half), groups.slice(half)].forEach(function(part, i) {
      var span = document.createElement('span');
      span.className = 'nb';
      span.textContent = part.join(' ');
      if (i) ibanValue.appendChild(document.createTextNode(' '));
      ibanValue.appendChild(span);
    });
    ibanCopy.setAttribute('data-copy', iban.replace(/\s+/g, ''));
    ibanCopy.disabled = false;
  }

  // Chargement de l'IBAN a la premiere ouverture de la fenetre
  function loadIban() {
    if (ibanLoaded || ibanLoading) return;
    ibanLoading = true;
    ibanValue.textContent = 'Chargement…';
    fetch('data/rib.json', { cache: 'no-store' })
      .then(function(r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function(d) { ibanLoaded = true; showIban(d.iban); })
      .catch(function() { ibanValue.textContent = 'Connexion impossible, fermez et réessayez.'; })
      .then(function() { ibanLoading = false; });
  }

  document.getElementById('ribOpen').addEventListener('click', function() { modal.classList.add('open'); loadIban(); });
  function close() { modal.classList.remove('open'); resetBtns(); }
  document.getElementById('ribModalClose').addEventListener('click', close);
  modal.addEventListener('click', function(e) { if (e.target === modal) close(); });
  document.addEventListener('keydown', function(e) { if (e.key === 'Escape') close(); });

  var copyBtns = document.querySelectorAll('.copy-btn');
  var ICON_COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 012-2h9"/></svg>';
  var ICON_OK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  function resetBtns() {
    copyBtns.forEach(function(b) { b.classList.remove('copied'); b.innerHTML = ICON_COPY + 'Copier'; });
  }
  resetBtns();

  copyBtns.forEach(function(btn) {
    btn.addEventListener('click', function() {
      var value = btn.getAttribute('data-copy');
      function done() {
        resetBtns(); btn.classList.add('copied'); btn.innerHTML = ICON_OK + 'Copié';
        setTimeout(resetBtns, 2500);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(done, fallback);
      } else {
        fallback();
      }
      // Pour les navigateurs sans acces au presse-papiers moderne
      function fallback() {
        var t = document.createElement('textarea');
        t.value = value;
        t.setAttribute('readonly', '');
        t.style.position = 'fixed'; t.style.opacity = '0';
        document.body.appendChild(t);
        t.select();
        try { document.execCommand('copy'); done(); } catch (e) {}
        document.body.removeChild(t);
      }
    });
  });
})();

// ===== Carrousel HEBERGEMENTS (glissement + points) =====
(function() {
  var viewport = document.getElementById('hebViewport');
  var track = document.getElementById('hebTrack');
  if (!viewport || !track) return;
  var wideQuery = window.matchMedia('(min-width: 768px)');
  var prevBtn = document.getElementById('hebPrev');
  var nextBtn = document.getElementById('hebNext');
  var dotsContainer = document.getElementById('hebDots');
  var restart = document.getElementById('hebRestart');
  var slides = track.querySelectorAll('.hotel-slide');
  var current = 0, slideW = 0, gap = 14;

  function computeW() { if (slides[0]) slideW = slides[0].offsetWidth; }
  function shiftFor(idx) { computeW(); return idx * (slideW + gap); }
  computeW();
  window.addEventListener('resize', function(){
    // de retour sur un petit ecran : on repart d'une ligne non defilee
    if (!wideQuery.matches) viewport.scrollLeft = 0;
    goTo(current);
    updateArrows();
  });

  // PC : fleches qui font defiler la ligne d'hotels d'un "ecran" de cartes
  function updateArrows() {
    if (!wideQuery.matches) return;
    var max = viewport.scrollWidth - viewport.clientWidth;
    prevBtn.classList.toggle('is-hidden', viewport.scrollLeft <= 2);
    nextBtn.classList.toggle('is-hidden', viewport.scrollLeft >= max - 2);
  }
  function page() {
    computeW();
    var step = slideW + 20;
    return step * Math.max(1, Math.floor((viewport.clientWidth + 20) / step));
  }
  prevBtn.addEventListener('click', function(){ viewport.scrollBy({ left: -page(), behavior: 'smooth' }); });
  nextBtn.addEventListener('click', function(){ viewport.scrollBy({ left: page(), behavior: 'smooth' }); });
  viewport.addEventListener('scroll', updateArrows, { passive: true });
  window.addEventListener('load', updateArrows);
  updateArrows();

  // Photos des hotels : chargees un peu avant d'arriver sur la section
  // (en carrousel, les cartes cachees sur le cote ne se chargeraient sinon
  // qu'au moment d'apparaitre)
  var hebSection = document.getElementById('hebergement');
  if ('IntersectionObserver' in window && hebSection) {
    var hebIo = new IntersectionObserver(function(entries) {
      if (!entries[0].isIntersecting) return;
      track.querySelectorAll('img').forEach(function(img){ img.loading = 'eager'; });
      hebIo.disconnect();
    }, { rootMargin: '600px 0px' });
    hebIo.observe(hebSection);
  }

  slides.forEach(function(_, i) {
    var dot = document.createElement('div');
    dot.className = 'gallery-dot' + (i === 0 ? ' active' : '');
    dot.addEventListener('click', function(){ goTo(i); });
    dotsContainer.appendChild(dot);
  });

  function goTo(idx) {
    current = Math.max(0, Math.min(idx, slides.length - 1));
    track.style.transform = 'translateX(' + (-shiftFor(current)) + 'px)';
    dotsContainer.querySelectorAll('.gallery-dot').forEach(function(d, i){
      d.classList.toggle('active', i === current);
    });
    restart.classList.toggle('show', current === slides.length - 1);
  }

  // Sur PC les hotels sont affiches cote a cote : pas de glissement
  enableSwipe({
    viewport: viewport,
    track: track,
    count: slides.length,
    current: function(){ return current; },
    shiftFor: shiftFor,
    itemWidth: function(){ return slideW; },
    goTo: goTo,
    enabled: function(){ return !window.matchMedia('(min-width: 768px)').matches; }
  });

  restart.addEventListener('click', function(){ goTo(0); });
})();

// ===== BANDEAU FIXE =====
(function() {
  var bar = document.getElementById('topbar');
  var links = bar.querySelectorAll('.topbar-links a');

  // Ombre sous le bandeau (et medaillon range sur PC) des qu'on a un peu defile
  function onScroll() { bar.classList.toggle('is-scrolled', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Rubrique en cours soulignee
  if (!('IntersectionObserver' in window)) return;
  var byId = {};
  links.forEach(function(a) { byId[a.getAttribute('href').slice(1)] = a; });
  function setCurrent(a) {
    links.forEach(function(l) { l.classList.toggle('is-current', l === a); });
    links.forEach(function(l) { if (l === a) l.setAttribute('aria-current', 'location'); else l.removeAttribute('aria-current'); });
  }
  var spy = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) setCurrent(byId[entry.target.id] || null);
    });
  }, { rootMargin: '-45% 0px -54% 0px' });
  // l'accueil et la galerie n'ont pas de lien : rien de souligne
  ['accueil', 'galerie'].concat(Object.keys(byId)).forEach(function(id) {
    var el = document.getElementById(id);
    if (el) spy.observe(el);
  });
})();

// ===== FORMULAIRE DE REPONSE (RSVP) =====
// Les reponses sont envoyees au formulaire Google : elles arrivent donc dans la
// feuille Google « (réponses) », comme si l'invite avait rempli le formulaire Google.
// Chaque question du formulaire Google a un numero « entry.xxx », et les valeurs
// des choix (value="..." dans index.html) doivent etre EXACTEMENT celles des options
// du formulaire Google : si une option y est renommee, la renommer aussi ici.
(function() {
  var ENTRIES = {
    nom: 'entry.975958334',       // Votre nom et prénom
    presence: 'entry.852751028',  // Serez-vous présent(e) à notre mariage ?
    brunch: 'entry.1909858477',   // Serez-vous présent(e) au brunch le 6 juillet ?
    regime: 'entry.1547509801'    // Régime alimentaire / allergies
  };
  var form = document.getElementById('rsvpForm');
  var thanks = document.getElementById('rsvpThanks');
  var more = document.getElementById('rsvpMore');
  var errorBox = document.getElementById('rsvpError');
  var submit = document.getElementById('rsvpSubmit');
  var nameInput = document.getElementById('rsvpName');

  function checked(name) {
    var el = form.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : '';
  }
  function comes() { return checked('presence').indexOf('Oui') === 0; }

  // Brunch et regime : visibles d'emblee, masques si l'invite ne vient pas
  form.querySelectorAll('input[name="presence"]').forEach(function(r) {
    r.addEventListener('change', function() { more.hidden = !comes(); clearError(r.closest('.rsvp-field')); });
  });
  form.querySelectorAll('input[name="brunch"]').forEach(function(r) {
    r.addEventListener('change', function() { clearError(r.closest('.rsvp-field')); });
  });
  nameInput.addEventListener('input', function() { clearError(nameInput.closest('.rsvp-field')); });

  function clearError(field) {
    field.classList.remove('is-invalid');
    if (!form.querySelector('.is-invalid')) errorBox.textContent = '';
  }
  function fail(field, message, focusEl) {
    field.classList.add('is-invalid');
    errorBox.textContent = message;
    focusEl.focus();
    return false;
  }
  function validate() {
    form.querySelectorAll('.is-invalid').forEach(function(f) { f.classList.remove('is-invalid'); });
    if (!nameInput.value.trim()) return fail(nameInput.closest('.rsvp-field'), 'Merci d’indiquer votre nom et prénom.', nameInput);
    if (!checked('presence')) return fail(document.getElementById('rsvpPresence'), 'Merci d’indiquer si vous serez présent(e) au mariage.', form.querySelector('input[name="presence"]'));
    if (comes() && !checked('brunch')) return fail(document.getElementById('rsvpBrunch'), 'Merci d’indiquer si vous serez présent(e) au brunch.', form.querySelector('input[name="brunch"]'));
    errorBox.textContent = '';
    return true;
  }
  // Regime : etiquettes cochees + precisions, en une seule reponse
  function diet() {
    var parts = [];
    document.querySelectorAll('#rsvpDiet input:checked').forEach(function(c) { parts.push(c.value); });
    var text = document.getElementById('rsvpDietText').value.trim();
    if (text) parts.push(text);
    return parts.length ? parts.join(', ') : 'Aucun';
  }

  form.addEventListener('submit', function(e) {
    e.preventDefault();
    if (!validate()) return;
    var data = new URLSearchParams();
    function add(key, value) { if (ENTRIES[key] && value) data.append(ENTRIES[key], value); }
    add('nom', nameInput.value.trim());
    add('presence', checked('presence'));
    if (comes()) { add('brunch', checked('brunch')); add('regime', diet()); }

    submit.disabled = true;
    submit.textContent = 'Envoi en cours…';
    // Google ne permet pas de lire sa reponse depuis un autre site (mode
    // « no-cors ») : l'envoi est considere comme reussi s'il n'y a pas d'erreur reseau
    // Sur l'adresse de test, rien n'est envoye a Google (pas de fausses reponses)
    var essai = /-git-/.test(location.hostname);
    (essai ? Promise.resolve() : fetch(form.action, { method: 'POST', mode: 'no-cors', body: data }))
      .then(function() {
        if (comes()) setTimeout(function() { lancerPetales(120); }, 350);
        var firstName = nameInput.value.trim().split(/\s+/)[0];
        document.getElementById('rsvpThanksText').textContent = comes()
          ? 'Votre réponse est bien enregistrée, ' + firstName + '. Nous avons hâte de célébrer ce jour avec vous à la Quinta dos Amores\u00a0!'
          : 'Votre réponse est bien enregistrée, ' + firstName + '. Vous allez nous manquer, nous penserons bien à vous le 5 juillet.';
        form.hidden = true;
        thanks.hidden = false;
        thanks.focus({ preventScroll: true });
        thanks.scrollIntoView({ behavior: 'smooth', block: 'center' });
      })
      .catch(function() {
        errorBox.textContent = 'L’envoi n’a pas abouti. Vérifiez votre connexion et réessayez, ou utilisez le lien ci-dessous.';
      })
      .then(function() {
        submit.disabled = false;
        submit.textContent = 'Envoyer ma réponse';
      });
  });

  // Une autre personne du foyer peut repondre a son tour
  document.getElementById('rsvpAgain').addEventListener('click', function() {
    form.reset();
    more.hidden = false;
    thanks.hidden = true;
    form.hidden = false;
    nameInput.focus();
  });
})();

// ===== CONTACT WHATSAPP =====
// Les numeros ne sont pas ecrits en clair dans la page (robots qui collectent
// les numeros) : data-wa contient le numero international a l'envers, encode
// en base64. Le lien WhatsApp est reconstitue ici, avec un message pre-rempli.
document.querySelectorAll('.contact-card[data-wa]').forEach(function(card) {
  var number = atob(card.getAttribute('data-wa')).split('').reverse().join('');
  var text = 'Bonjour ' + card.getAttribute('data-name') + ' ! J’ai une question au sujet du mariage : ';
  card.href = 'https://wa.me/' + number + '?text=' + encodeURIComponent(text);
});

// ===== APPARITION DES SECTIONS AU DEFILEMENT =====
// Le contenu de chaque section (hors accueil) apparait en fondu en entrant a l'ecran.
(function() {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  function show(el) { el.classList.add('is-visible'); io.unobserve(el); }

  // L'element apparait des qu'il est un peu entre dans l'ecran (8 % depuis le bas) :
  // le fondu reste visible sans avoir a trop defiler pour decouvrir la suite
  var io = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) show(entry.target);
    });
  }, { threshold: 0, rootMargin: '0px 0px -8% 0px' });

  // Tout en bas de la page, les derniers elements n'atteignent jamais cette
  // zone : on les affiche quand on arrive au bout
  window.addEventListener('scroll', function() {
    var doc = document.documentElement;
    if (window.scrollY + window.innerHeight >= doc.scrollHeight - 40) {
      document.querySelectorAll('.reveal:not(.is-visible)').forEach(show);
    }
  }, { passive: true });

  var groups = document.querySelectorAll('.section:not(.gift-note), .gallery-section, .rsvp-section');
  groups.forEach(function(section) {
    Array.prototype.forEach.call(section.children, function(el, i) {
      // elements masques a cette taille d'ecran (ex. points des hotels sur PC) : pas d'effet
      if (!el.getClientRects().length) return;
      // elements poses en absolu (ex. credit photo) : pas d'effet, ils seraient
      // decales hors de la section et ne s'afficheraient jamais
      if (getComputedStyle(el).position === 'absolute') return;
      el.classList.add('reveal');
      // leger decalage entre les elements d'une meme section
      el.style.transitionDelay = (Math.min(i, 4) * 90) + 'ms';
      // une fois apparu, l'element retrouve ses propres transitions (survols, etc.)
      el.addEventListener('transitionend', function done(e) {
        if (e.target !== el || !el.classList.contains('is-visible')) return;
        el.classList.remove('reveal', 'is-visible');
        el.style.transitionDelay = '';
        el.removeEventListener('transitionend', done);
      });
      io.observe(el);
    });
  });
})();

// ===== DECOMPTE : lever du soleil a l'arrivee sur la section, halos en pause hors ecran =====
(function() {
  var section = document.getElementById('decompte');
  if (!('IntersectionObserver' in window)) { section.classList.add('en-vue'); return; }
  var calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!calme) aubeLever.classList.add('est-couche');
  new IntersectionObserver(function(entries) {
    var vu = entries[0].isIntersecting;
    section.classList.toggle('en-vue', vu);
    if (vu) aubeLever.classList.remove('est-couche');
  }, { threshold: 0.35 }).observe(section);
})();

// ===== LIEU : les photos s'ouvrent comme un rideau =====
(function() {
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // on observe le parent : une photo entierement masquee peut etre ignoree par l'observateur
  var photos = [].slice.call(document.querySelectorAll('.lieu-photo'));
  photos.forEach(function(p) { p.classList.add('rideau'); });
  function voir() {
    photos = photos.filter(function(p) {
      var r = p.getBoundingClientRect();
      if (r.top > window.innerHeight * 0.88) return true;
      p.classList.add('est-ouvert');
      return false;
    });
    if (!photos.length) window.removeEventListener('scroll', voir);
  }
  window.addEventListener('scroll', voir, { passive: true });
})();

// ===== PROGRAMME : le ciel prend la couleur de l'etape en cours de lecture =====
(function() {
  var section = document.getElementById('programme');
  var etapes = [].slice.call(section.querySelectorAll('.etape'));
  var prevu = false;
  section.classList.add('js-ciel');
  function maj() {
    prevu = false;
    var zone = section.getBoundingClientRect();
    if (zone.bottom < 0 || zone.top > window.innerHeight) return;
    var repere = window.innerHeight * 0.62, lue = etapes[0];
    etapes.forEach(function(e) { if (e.getBoundingClientRect().top < repere) lue = e; });
    if (section.getAttribute('data-ciel') !== lue.getAttribute('data-ciel')) section.setAttribute('data-ciel', lue.getAttribute('data-ciel'));
    etapes.forEach(function(e) { e.classList.toggle('est-lue', e === lue); });
  }
  function demander() { if (!prevu) { prevu = true; requestAnimationFrame(maj); } }
  window.addEventListener('scroll', demander, { passive: true });
  window.addEventListener('resize', demander);
  maj();
})();

// ===== TENUE : essayage des couleurs =====
(function() {
  var section = document.getElementById('tenue');
  var portant = document.getElementById('portant');
  var nom = document.getElementById('teinteNom');
  var teintes = [].slice.call(section.querySelectorAll('.teinte'));
  var defile = null, io = null;
  function choisir(btn, balancer) {
    teintes.forEach(function(t) { t.setAttribute('aria-pressed', String(t === btn)); });
    section.style.setProperty('--teinte', btn.style.getPropertyValue('--c').trim());
    nom.textContent = btn.getAttribute('data-nom');
    if (!balancer) return;
    portant.classList.remove('balance');
    void portant.offsetWidth;
    portant.classList.add('balance');
  }
  function arreter() { clearInterval(defile); defile = null; nom.setAttribute('aria-live', 'polite'); }
  teintes.forEach(function(t) { t.addEventListener('click', function() { if (io) io.disconnect(); arreter(); choisir(t, true); }); });

  // A l'arrivee, les couleurs defilent une seule fois pour montrer le principe
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  io = new IntersectionObserver(function(entries) {
    if (!entries[0].isIntersecting) return;
    io.disconnect();
    nom.setAttribute('aria-live', 'off');
    var i = 0;
    defile = setInterval(function() {
      choisir(teintes[i], i === 0);
      if (++i === teintes.length) arreter();
    }, 850);
  }, { threshold: 0.6 });
  io.observe(portant);
})();

// ===== PETALES aux couleurs du dress code (confirmation de presence) =====
function lancerPetales(nombre) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var toile = document.createElement('canvas'), ctx = toile.getContext('2d');
  var couleurs = ['#ecca6e', '#e07a2f', '#c0392b', '#7e2d36', '#4a7fd4', '#ab80b6', '#f3cfae'];
  var L = window.innerWidth, H = window.innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
  toile.className = 'petales';
  toile.width = L * dpr; toile.height = H * dpr;
  ctx.scale(dpr, dpr);
  document.body.appendChild(toile);
  var petales = [];
  for (var i = 0; i < nombre; i++) {
    petales.push({
      x: Math.random() * L, y: -20 - Math.random() * H * 0.9,
      t: 8 + Math.random() * 9, v: 110 + Math.random() * 120,
      onde: 18 + Math.random() * 30, phase: Math.random() * 6.3, tour: (Math.random() - 0.5) * 4,
      c: couleurs[i % couleurs.length]
    });
  }
  var debut = null, avant = 0;
  function image(ms) {
    if (debut === null) { debut = ms; avant = ms; }
    var s = (ms - debut) / 1000, dt = Math.min(0.05, (ms - avant) / 1000), reste = false;
    avant = ms;
    ctx.clearRect(0, 0, L, H);
    petales.forEach(function(p) {
      p.y += p.v * dt;
      if (p.y > H + 30) return;
      reste = true;
      ctx.save();
      ctx.translate(p.x + Math.sin(s * 1.6 + p.phase) * p.onde, p.y);
      ctx.rotate(p.phase + s * p.tour);
      ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(s * 2 + p.phase)));   // le petale se retourne
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.moveTo(0, -p.t);
      ctx.bezierCurveTo(p.t * 0.9, -p.t * 0.6, p.t * 0.7, p.t * 0.7, 0, p.t);
      ctx.bezierCurveTo(-p.t * 0.7, p.t * 0.7, -p.t * 0.9, -p.t * 0.6, 0, -p.t);
      ctx.fill();
      ctx.restore();
    });
    if (reste && s < 12) requestAnimationFrame(image); else toile.remove();
  }
  requestAnimationFrame(image);
}
