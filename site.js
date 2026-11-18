/* ============================================================================
   site.js — page behaviour for Rightway v2.1 ("Grow with us").
   The scroll-craft engine and student.js run on their own; this file only adds
   the parent-facing features: reading settings, Tamil toggle, nav, the day
   clock, stage tabs, filters, carousel, events (.ics), class finder, the
   WhatsApp enquiry form, FAQ search, quick actions and the preview notice.
   No dependencies. Nothing is sent anywhere except links the visitor taps.
   ========================================================================== */
(function () {
  'use strict';

  var doc = document, root = doc.documentElement, win = window;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var reduce = win.matchMedia('(prefers-reduced-motion: reduce)').matches || root.classList.contains('calm');
  var GLIDE = reduce ? 'auto' : 'smooth';                      // scroll behaviour for page-initiated moves
  var SCHOOL = win.RW_SCHOOL;                                 // contact details, set once in index.html <head>
  var FROM_SCHOOL = SCHOOL.name + ', ' + SCHOOL.place;
  var VISIT = 'book a campus visit';                           // value of the enquiry form's visit purpose
  // wa.me link with a prefilled message: to the school's number, or (no number) a chat the visitor picks
  function waLink(text, to) { return 'https://wa.me/' + (to || '') + '?text=' + encodeURIComponent(text); }
  var TODAY = new Date(); TODAY.setHours(0, 0, 0, 0);

  /* ------------------------------------------------------------ prefs --- */
  var prefs = {};
  try { prefs = JSON.parse(localStorage.getItem('rw-prefs') || '{}') || {}; } catch (e) {}
  function savePrefs() { try { localStorage.setItem('rw-prefs', JSON.stringify(prefs)); } catch (e) {} }

  var yearEl = $('#year'); if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* restore scroll after a Calm-mode reload */
  try {
    var back = sessionStorage.getItem('rw-restore');
    if (back) {
      sessionStorage.removeItem('rw-restore');
      win.addEventListener('load', function () { setTimeout(function () { win.scrollTo(0, +back); }, 60); });
    }
  } catch (e) {}

  /* ------------------------------------------------ reading settings ---- */
  var prefBtn = $('#prefBtn'), prefPanel = $('#prefPanel');
  function openPref(open) {
    if (!prefBtn) return;
    prefPanel.hidden = !open;
    prefBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  if (prefBtn) {
    prefBtn.addEventListener('click', function (e) { e.stopPropagation(); openPref(prefPanel.hidden); });
    doc.addEventListener('click', function (e) { if (!prefPanel.hidden && !prefPanel.contains(e.target)) openPref(false); });
  }
  function syncPressed(sel, attr, val) {
    $$(sel).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute(attr) === val ? 'true' : 'false'); });
  }
  syncPressed('[data-size-pick]', 'data-size-pick', prefs.size || '');
  $$('[data-size-pick]').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = b.getAttribute('data-size-pick');
      prefs.size = v; savePrefs();
      if (v) root.setAttribute('data-size', v); else root.removeAttribute('data-size');
      syncPressed('[data-size-pick]', 'data-size-pick', v);
      win.dispatchEvent(new Event('resize'));
    });
  });
  var calmToggle = $('#calmToggle');
  if (calmToggle) {
    calmToggle.checked = !!prefs.calm;
    calmToggle.addEventListener('change', function () {
      prefs.calm = calmToggle.checked; savePrefs();
      try { sessionStorage.setItem('rw-restore', String(win.scrollY)); } catch (e) {}
      location.reload();   // the engine reads motion preference once, at mount
    });
  }

  /* ------------------------------------------------------- Tamil toggle -- */
  var TA = {
    'skip': 'கதையைத் தவிர்த்து சேர்க்கைப் பகுதிக்குச் செல்ல',
    'nav.home': 'முகப்பு', 'nav.about': 'எங்களைப் பற்றி', 'nav.learning': 'கல்வி', 'nav.day': 'ஒரு நாள்',
    'nav.values': 'நற்பண்புகள்', 'nav.facilities': 'வசதிகள்', 'nav.achievements': 'சாதனைகள்',
    'nav.events': 'நிகழ்வுகள்', 'nav.admissions': 'சேர்க்கை',
    'pref.size': 'எழுத்து அளவு', 'pref.calm': 'அமைதி முறை', 'pref.calmSub': 'குறைவான அசைவுகள் — படிக்க எளிது', 'pref.lang': 'மொழி',
    'cta.visit': 'வருகை முன்பதிவு', 'cta.visitLong': 'பள்ளியைப் பார்வையிட முன்பதிவு', 'cta.day': 'ஒரு பள்ளி நாளைப் பாருங்கள்', 'cta.wa': 'வாட்ஸ்அப்பில் பேசுங்கள்',
    'quick.h': 'விரைவுப் பதில்கள்', 'quick.fees': 'கட்டணம்', 'quick.timings': 'நேரம்', 'quick.transport': 'போக்குவரத்து',
    'quick.age': 'வயது & வகுப்பு', 'quick.docs': 'ஆவணங்கள்', 'quick.location': 'இருப்பிடம்',
    'hero.eyebrow': 'அவனியாபுரம், மதுரை · LKG முதல் 10ஆம் வகுப்பு வரை',
    'hero.h': 'ஒவ்வொரு பயணமும் இங்கே தொடங்குகிறது.',
    'hero.sub': 'வலுவான மாநிலப் பாடத்திட்டம், இஸ்லாமிய நற்பண்புகள், அன்பான ஆசிரியர்கள் — அறிவில் கூர்மையும் குணத்தில் மென்மையும் கொண்டு குழந்தைகள் வளர.',
    'hero.pick': 'இந்தப் பயணத்தில் உடன் வருபவர்:', 'hero.girl': 'மகள்', 'hero.boy': 'மகன்', 'hero.scroll': 'கீழே உருட்டி எங்களுடன் வளருங்கள்',
    'about.label': '2011 முதல் · அல்ஹிதாயா கல்வி அறக்கட்டளை', 'about.h': 'பெரிய மனம் கொண்ட நம் ஊர்ப் பள்ளி.', 'about.principal': 'முதல்வர்',
    'facts.students': 'மாணவர்கள்', 'facts.teachers': 'ஆசிரியர்கள் & பணியாளர்கள்', 'facts.ratio': 'ஒரு வகுப்பில் அதிகபட்சக் குழந்தைகள்',
    'facts.clubs': 'விளையாட்டு & கலைக் குழுக்கள்', 'facts.hours': 'பள்ளி நேரம்', 'facts.medium': 'பயிற்று மொழி', 'facts.where': 'இடம்', 'facts.call': 'அழைக்க',
    'ac.label': 'ரைட்வேயில் கல்வி', 'ac.h': 'நான்கு நிலைகள், ஒரே சீரான வளர்ச்சி.', 'ac.finder': 'என் குழந்தை எந்த வகுப்பில் சேரலாம்?',
    'day.label': 'காலை 8:50 → மாலை 4:10', 'day.h': 'ரைட்வேயில் ஒரு நாள்',
    'va.label': 'நற்பண்புகளுடன் கல்வி', 'va.h': 'வீட்டுக்கும் கொண்டு செல்லும் நற்பண்புகள்.',
    'fa.label': 'மாலை 3:20 · குழுக்கள் & விளையாட்டு', 'fa.h': 'ஒவ்வொரு குழந்தையிடமும் கண்டறியக் காத்திருக்கும் திறமை உண்டு.',
    'ca.label': 'வளாகம் & பராமரிப்பு', 'ca.h': 'பாதுகாப்பாக, அக்கறையுடன், கற்கத் தயாராக.',
    'ach.label': 'சாதனைகளைக் கொண்டாடுவோம்', 'ach.h': 'ஒன்றாக ஈட்டிய பெருமைமிகு தருணங்கள்.',
    'vo.label': 'பெற்றோர் & ஆசிரியர்கள்', 'vo.h': 'அவர்களின் வார்த்தைகளில்.', 'vo.teachers': 'எங்கள் ஆசிரியர்கள் சிலரைச் சந்தியுங்கள்',
    'ev.label': 'வரவிருப்பவை · 2026–27', 'ev.h': 'வளாகத்தில் எங்களுடன் இணையுங்கள்.', 'ev.add': 'நாட்காட்டியில் சேர்', 'ev.share': 'பகிர்',
    'ad.open': '2027–28 சேர்க்கை தொடங்கியது · LKG முதல் 9ஆம் வகுப்பு வரை', 'ad.h': 'ரைட்வேயில் சேர்வது எளிது.',
    'ad.docs': 'கொண்டு வர வேண்டிய ஆவணங்கள்', 'ad.faq': 'பெற்றோர் அடிக்கடி கேட்பவை',
    'cf.h': 'என் குழந்தை எந்த வகுப்பில் சேரலாம்?', 'cf.dob': 'குழந்தையின் பிறந்த தேதி', 'cf.year': 'சேரும் ஆண்டு', 'cf.go': 'வகுப்பைக் கண்டறிக',
    'en.h': 'வருகை முன்பதிவு அல்லது கேள்வி', 'en.pname': 'உங்கள் பெயர்', 'en.mobile': 'கைபேசி (வாட்ஸ்அப்)', 'en.cname': 'குழந்தையின் பெயர்',
    'en.class': 'வகுப்பு', 'en.purpose': 'நான் விரும்புவது', 'en.p1': 'பள்ளியைப் பார்வையிட', 'en.p2': 'கட்டண விவரம் அறிய', 'en.p3': 'கேள்வி கேட்க',
    'en.slot': 'விருப்பமான வருகை நாள்', 'en.msg': 'செய்தி', 'en.send': 'வாட்ஸ்அப்பில் அனுப்புக', 'en.mail': 'மின்னஞ்சலில் அனுப்புக',
    'fu.label': 'பயணம் தொடர்கிறது', 'fu.h': 'ரைட்வேயின் ஒரு காலைப் பொழுதைக் காண வாருங்கள்.',
    'co.addr': 'முகவரி · வழி காட்டுக', 'co.phone': 'தொலைபேசி', 'co.mail': 'மின்னஞ்சல்', 'co.hours': 'பள்ளி நேரம்',
    'co.share': 'ரைட்வேயை உங்கள் குடும்பத்தினருக்கு வாட்ஸ்அப்பில் அனுப்புங்கள்',
    'about.lede': 'ரைட்வே மூன்று வகுப்பறைகள், இருபத்தாறு குழந்தைகள், ஒரு வாக்குறுதியுடன் தொடங்கியது: நன்றாகக் கற்பிப்போம், நல்ல மனிதர்களை உருவாக்குவோம்.',
    'ac.lede': 'ஆங்கில வழிக் கல்வி, தமிழ்நாடு மாநிலப் பாடத்திட்டம் (மெட்ரிகுலேஷன்); LKG முதல் தமிழ், வாரந்தோறும் அரபி மற்றும் இஸ்லாமியக் கல்வி.',
    'day.intro': 'கீழே உருட்டினால் கடிகாரம் நகரும். ஒரு செவ்வாய்க்கிழமை இப்படித்தான் இருக்கும்.',
    'va.lede': 'நம்பிக்கையும் நல்லொழுக்கமும் இங்கே தனிப் பாடம் அல்ல. குழந்தைகள் வணக்கம் சொல்வதிலும், பகிர்வதிலும், கவனிப்பதிலும், சொன்ன சொல்லைக் காப்பதிலும் ஒவ்வொரு நாளும் வெளிப்படுகின்றன.',
    'fa.lede': 'ஒவ்வொரு மாலையும் பள்ளி முற்றம் பயிற்சிக் களமாக மாறுகிறது. தொடர்ந்து உருட்டுங்கள் — ஆறு குழுக்களையும் கடந்து செல்லுங்கள்.',
    'ach.lede': 'தேசியப் போட்டிகள் முதல் அறிவியல் கண்காட்சிகள் வரை — ஒவ்வொரு வெற்றியும் பயிற்சியாளர்கள், ஆசிரியர்கள், குடும்பங்களுடன் பகிரப்படுகிறது.',
    'ev.lede': 'பெற்றோர் எப்போதும் வரவேற்கப்படுகிறார்கள். ஒரே தொடுதலில் தேதியை உங்கள் கைபேசி நாட்காட்டியில் சேமியுங்கள்.',
    'ad.lede': 'சேர்க்கையை நாங்கள் தனிப்பட்ட முறையில் நடத்துகிறோம். பள்ளிக்கு வாருங்கள், ஆசிரியர்களைச் சந்தியுங்கள்; ஒவ்வொரு படியிலும் உங்களுக்கு வழிகாட்டுவோம்.',
    'fu.lede': 'வளாகத்தைச் சுற்றிப் பாருங்கள், ஆசிரியர்களைச் சந்தியுங்கள், காலைக் கூட்டத்தைக் காணுங்கள். பெரும்பாலான குடும்பங்கள் பத்து நிமிடங்களில் இதுவே சரியான இடம் என்று உணர்கின்றன.',
    'qa.call': 'அழைக்க', 'qa.wa': 'வாட்ஸ்அப்', 'qa.dir': 'வழி', 'qa.enq': 'விசாரணை'
  };
  var lang = prefs.lang === 'ta' ? 'ta' : 'en';
  function applyLang(l) {
    lang = l;
    $$('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      if (el.__en == null) el.__en = el.innerHTML;
      if (l === 'ta' && TA[k]) { el.textContent = TA[k]; el.setAttribute('lang', 'ta'); }
      else { el.innerHTML = el.__en; el.removeAttribute('lang'); }
    });
    root.lang = 'en';
    root.classList.toggle('lang-ta', l === 'ta');
    syncPressed('[data-lang-pick]', 'data-lang-pick', l);
    syncQuick();
  }
  var langQuick = $('#langQuick');
  function syncQuick() {
    if (!langQuick) return;
    // the switch names the language you can change TO, in that language's own script
    // the visible word is the accessible name (voice users say what they see)
    if (lang === 'ta') { langQuick.textContent = 'English'; langQuick.setAttribute('lang', 'en'); }
    else { langQuick.textContent = 'தமிழ்'; langQuick.setAttribute('lang', 'ta'); }
  }
  function pickLang(l) { prefs.lang = l; savePrefs(); applyLang(l); win.dispatchEvent(new Event('resize')); }
  if (lang === 'ta') applyLang('ta'); else { syncPressed('[data-lang-pick]', 'data-lang-pick', 'en'); syncQuick(); }
  $$('[data-lang-pick]').forEach(function (b) {
    b.addEventListener('click', function () { pickLang(b.getAttribute('data-lang-pick')); });
  });
  if (langQuick) langQuick.addEventListener('click', function () { pickLang(lang === 'ta' ? 'en' : 'ta'); });

  /* ------------------------------------------------------ hero auto-fit -- */
  // The journey band (with the gate) is painted above the hero stage, so the copy
  // must end before it. Long Tamil text or A++ size steps the copy down.
  var hero = $('.hero');
  function fitHero() { if (hero && win.rwFitHero) win.rwFitHero(); }
  fitHero();
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(fitHero);
  win.addEventListener('resize', fitHero);
  // text spacing, zoom or a late font can change the copy's height without a resize
  if (hero && 'ResizeObserver' in win) {
    var heroH = 0, heroRO = new ResizeObserver(function () {
      var h = hero.querySelector('.hero__h'), now = h ? h.offsetHeight + h.offsetWidth : 0;
      if (now !== heroH) { heroH = now; fitHero(); }
    });
    heroRO.observe(hero.querySelector('.hero__h') || hero);
  }

  /* ------------------------------------------------- bar, tone, active --- */
  var bar = $('#siteBar');
  var actions = $('#actions');
  var linkMap = {}; $$('[data-link]').forEach(function (a) { linkMap[a.getAttribute('data-link')] = a; });
  var ALIAS = { campus: 'facilities', voices: 'achievements', future: 'admissions', home: '' };
  var sections = $$('main > section[id]'), lastSec = null;
  // the section under a probe line just below the bar decides tone + active link
  function sectionAtProbe() {
    var probe = (bar ? bar.offsetHeight : 76) + 12;
    for (var i = 0; i < sections.length; i++) {
      var r = sections[i].getBoundingClientRect();
      if (r.top <= probe && r.bottom > probe) return sections[i];
    }
    return null;
  }
  function syncActive(cur) {
    if (!cur || cur === lastSec) return;
    lastSec = cur;
    root.setAttribute('data-tone', cur.getAttribute('data-tone') || 'dark');
    var key = ALIAS[cur.id] != null ? ALIAS[cur.id] : cur.id;
    Object.keys(linkMap).forEach(function (k) { linkMap[k].classList.toggle('is-active', k === key); });
  }

  /* --------------------------------------------------------- drawer ------ */
  var burger = $('#burger'), drawer = $('#drawer');
  function openDrawer(open) {
    if (!drawer) return;
    drawer.classList.toggle('is-open', open);
    bar.classList.toggle('is-open', open);
    if (open) drawer.removeAttribute('inert'); else drawer.setAttribute('inert', '');
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    doc.body.style.overflow = open ? 'hidden' : '';
    if (open) { var f = $('nav a', drawer); if (f) f.focus(); } else if (doc.activeElement && drawer.contains(doc.activeElement)) burger.focus();
  }
  if (burger) burger.addEventListener('click', function () { openDrawer(!drawer.classList.contains('is-open')); });
  if (drawer) {
    drawer.addEventListener('click', function (e) { if (e.target === drawer) openDrawer(false); });
    $$('a', drawer).forEach(function (a) { a.addEventListener('click', function () { openDrawer(false); }); });
  }
  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      // Escape closes the innermost thing first: the menu or settings, else the preview notice
      var layered = (drawer && drawer.classList.contains('is-open')) || (prefPanel && !prefPanel.hidden);
      openDrawer(false); openPref(false);
      if (!layered) closeNotice();
    }
    if (e.key === 'Tab' && drawer && drawer.classList.contains('is-open')) {
      // keep focus inside the open menu (its links + the close button)
      var f = [burger].concat($$('a, button', drawer)), i = f.indexOf(doc.activeElement);
      e.preventDefault();
      var j = i < 0 ? 0 : (i + (e.shiftKey ? -1 : 1) + f.length) % f.length;
      f[j].focus();
    }
  });

  /* --------------------------------------------------- pinned scenes --- */
  // A pinned section scrolls `span` px while its stage stays on screen; p runs 0 → 1 over that travel.
  function pinGeo(el) {
    var r = el.getBoundingClientRect(), span = r.height - win.innerHeight;
    return { top: r.top + win.scrollY, span: span, p: span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0 };
  }
  // jump (or glide) to progress p of a pinned section; nudge (px) lands safely inside a step
  function scrollToPin(el, p, nudge) {
    var g = pinGeo(el);
    win.scrollTo({ top: Math.ceil(g.top + g.span * p + (nudge || 0)), behavior: GLIDE });
  }

  /* ------------------------------------------- learning stages (scroll) --- */
  var acad = $('#academics'), aPanels = $$('[data-stage-panel]'), aTabs = $$('[data-stage-go]'), aIdx = -1, aF = -1;
  function updateAcad(p) {
    if (!acad || !aPanels.length) return;
    var n = aPanels.length, f = Math.min(n - 1e-6, p * n), i = Math.floor(f);
    if (f === aF) return;
    aF = f;
    if (i !== aIdx) {
      aIdx = i;
      aPanels.forEach(function (x, j) { x.classList.toggle('is-on', j === i); x.classList.toggle('is-past', j < i); });
      aTabs.forEach(function (b, j) { if (j === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    }
    aTabs.forEach(function (b, j) { b.style.setProperty('--fill', j < i ? '1' : j === i ? (f - i).toFixed(3) : '0'); });
  }
  aTabs.forEach(function (b, j) {
    b.addEventListener('click', function () { scrollToPin(acad, (j + 0.04) / aPanels.length); });
  });

  /* ------------------------------------------------------- day clock ----- */
  var day = $('#day'), moments = $$('.moment'), dayTicks = $$('.day__ticks button');
  var T = moments.map(function (m) { return +m.getAttribute('data-t'); });
  var SKY = [[530, [220, 235, 245]], [630, [238, 245, 250]], [750, [246, 241, 228]], [870, [244, 228, 193]], [970, [233, 168, 106]]];
  var ticksG = $('.clock__ticks');
  if (ticksG) {
    var NS = 'http://www.w3.org/2000/svg';
    for (var k = 0; k < 60; k++) {
      var l = doc.createElementNS(NS, 'line'), hr = k % 5 === 0, a = k * 6 * Math.PI / 180;
      var r1 = hr ? 76 : 82, r2 = 88;
      l.setAttribute('x1', 100 + Math.sin(a) * r1); l.setAttribute('y1', 100 - Math.cos(a) * r1);
      l.setAttribute('x2', 100 + Math.sin(a) * r2); l.setAttribute('y2', 100 - Math.cos(a) * r2);
      if (hr) l.setAttribute('class', 'is-hour');
      ticksG.appendChild(l);
    }
  }
  function skyAt(m) {
    for (var i = 0; i < SKY.length - 1; i++) {
      if (m <= SKY[i + 1][0]) {
        var t = (m - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0]), a = SKY[i][1], b = SKY[i + 1][1];
        return 'rgb(' + [0, 1, 2].map(function (j) { return Math.round(a[j] + (b[j] - a[j]) * t); }).join(' ') + ')';
      }
    }
    return 'rgb(' + SKY[SKY.length - 1][1].join(' ') + ')';
  }
  var dayIdx = -1, lastMin = -1, lastP = -1;
  var dayStage = day ? $('.stage--day', day) : null;
  var clockHr = $('#clockHr'), clockMin = $('#clockMin'), dayTime = $('#dayTime'), dayAmPm = $('#dayAmPm');
  function updateDay(p) {
    if (!day || !T.length || p === lastP) return;
    lastP = p;
    var n = T.length;
    var f = Math.min(n - 1e-6, p * n), i = Math.floor(f), q = f - i;
    var M = i < n - 1 ? T[i] + (T[i + 1] - T[i]) * q : T[n - 1];
    if (i !== dayIdx) {
      dayIdx = i;
      moments.forEach(function (m, j) { m.classList.toggle('is-on', j === i); });
      dayTicks.forEach(function (b, j) { b.classList.toggle('is-on', j === i); b.classList.toggle('is-past', j < i); });
    }
    var mm = Math.round(M);
    if (mm !== lastMin) {
      lastMin = mm;
      clockMin.style.setProperty('--min', (M * 6) + 'deg');
      clockHr.style.setProperty('--hr', (M * 0.5) + 'deg');
      var h = Math.floor(mm / 60), mi = mm % 60, h12 = ((h + 11) % 12) + 1;
      dayTime.textContent = h12 + ':' + (mi < 10 ? '0' : '') + mi;
      dayAmPm.textContent = h < 12 ? 'AM' : 'PM';
      dayStage.style.setProperty('--day-sky', skyAt(M));
    }
    dayStage.style.setProperty('--day-p', p.toFixed(3));
  }
  dayTicks.forEach(function (b, j) {
    b.addEventListener('click', function () { scrollToPin(day, j / T.length, 0.5); });
  });

  /* ---------------------------------------------- scroll-driven chrome --- */
  var enquireVisible = false, ticking = false;
  function onFrame() {
    ticking = false;
    // read layout first (one pass), then write: interleaving forced up to three layouts a frame
    var y = win.scrollY, phone = win.innerWidth <= 720;
    var dayP = day && pinGeo(day).p, acadP = acad && pinGeo(acad).p, sec = sectionAtProbe();
    if (bar) bar.classList.toggle('is-solid', y > 40);
    if (actions) actions.classList.toggle('is-on', phone ? y > win.innerHeight * 0.45 : (y > win.innerHeight * 0.9 && !enquireVisible));
    updateDay(dayP);
    updateAcad(acadP);
    syncActive(sec);
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(onFrame); } }
  win.addEventListener('scroll', onScroll, { passive: true });
  win.addEventListener('resize', onScroll, { passive: true });
  onFrame();
  var enq = $('#enquire');
  if (enq && 'IntersectionObserver' in win) {
    new IntersectionObserver(function (es) { enquireVisible = es[0].isIntersecting; onScroll(); }, { threshold: 0.15 }).observe(enq);
  }

  /* ------------------------------------------------- achievements -------- */
  var filters = $$('[data-filter]'), wins = $$('#wall .win');
  filters.forEach(function (f) {
    f.addEventListener('click', function () {
      var v = f.getAttribute('data-filter');
      filters.forEach(function (x) { x.setAttribute('aria-pressed', x === f ? 'true' : 'false'); });
      wins.forEach(function (w) { w.classList.toggle('is-hidden', v !== 'all' && w.getAttribute('data-cat') !== v); });
    });
  });

  /* ---------------------------------------------------- testimonials ----- */
  $$('[data-carousel]').forEach(function (c) {
    var track = $('.quotes__track', c), items = $$('.quote', c), count = $('.quotes__count b', c);
    function idx() {
      if (track.scrollLeft >= track.scrollWidth - track.clientWidth - 2) return items.length - 1;
      var x = track.scrollLeft, best = 0, bd = Infinity;
      items.forEach(function (it, i) { var d = Math.abs(it.offsetLeft - track.offsetLeft - x); if (d < bd) { bd = d; best = i; } });
      return best;
    }
    $$('[data-dir]', c).forEach(function (b) {
      b.addEventListener('click', function () {
        var i = Math.max(0, Math.min(items.length - 1, idx() + (+b.getAttribute('data-dir'))));
        track.scrollTo({ left: items[i].offsetLeft - track.offsetLeft, behavior: GLIDE });
      });
    });
    var t = 0;
    track.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(function () { count.textContent = String(idx() + 1); }, 80); }, { passive: true });
  });

  /* ---------------------------------------------------------- events ----- */
  function ymd(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function icsDate(d) { return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); }
  function foldIcs(line) {
    // RFC 5545: fold content lines at 75 octets (UTF-8 aware)
    var enc = new TextEncoder(), out = '', cur = '', n = 0;
    for (var ch of line) {
      var b = enc.encode(ch).length;
      if (n + b > 75) { out += cur + '\r\n '; cur = ''; n = 1; }
      cur += ch; n += b;
    }
    return out + cur;
  }
  function icsEsc(s) { return String(s).replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n'); }
  var shown = 0;
  $$('.event').forEach(function (ev) {
    var start = ymd(ev.getAttribute('data-date')), endAttr = ev.getAttribute('data-end');
    var last = endAttr ? ymd(endAttr) : start;
    if (last < TODAY) { ev.hidden = true; return; }
    shown++;
    var title = ev.getAttribute('data-title'), loc = ev.getAttribute('data-loc'), desc = ev.getAttribute('data-desc');
    var ics = $('[data-ics]', ev);
    if (ics) ics.addEventListener('click', function () {
      var endEx = new Date(last); endEx.setDate(endEx.getDate() + 1);
      var body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//' + SCHOOL.name + '//Events//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
        'UID:' + icsDate(start) + '-' + title.replace(/\W+/g, '-').toLowerCase() + '@rightway',
        'DTSTAMP:' + icsDate(new Date()) + 'T000000Z',
        'DTSTART;VALUE=DATE:' + icsDate(start), 'DTEND;VALUE=DATE:' + icsDate(endEx),
        'SUMMARY:' + icsEsc(title + ' · Rightway'), 'LOCATION:' + icsEsc(loc + ', ' + FROM_SCHOOL),
        'DESCRIPTION:' + icsEsc(desc),
        'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(title), 'END:VALARM',
        'END:VEVENT', 'END:VCALENDAR'].map(foldIcs).join('\r\n');
      var a = doc.createElement('a');
      a.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar' }));
      a.download = 'rightway-' + title.replace(/\W+/g, '-').toLowerCase().replace(/^-|-$/g, '') + '.ics';
      doc.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    });
    var sh = $('[data-share]', ev);
    if (sh) {
      var when = start.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
      sh.href = waLink(title + ' — ' + when + ' at ' + FROM_SCHOOL + '. ' + desc);
      sh.target = '_blank'; sh.rel = 'noopener';
    }
  });
  var evEmpty = $('.events__empty'); if (evEmpty && !shown) evEmpty.hidden = false;

  /* ---------------------------------------------------- class finder ----- */
  var CLASSES = ['LKG', 'UKG', 'Class I', 'Class II', 'Class III', 'Class IV', 'Class V', 'Class VI', 'Class VII', 'Class VIII', 'Class IX', 'Class X'];
  function stageColour(i) { return i <= 1 ? 'var(--rw-red-ink)' : i <= 6 ? 'var(--rw-blue)' : i <= 9 ? 'var(--rw-emerald)' : 'var(--rw-gold-ink)'; }
  function acYear(y) { return y + '–' + String(y + 1).slice(2); }   // 2027 → "2027–28"
  var finder = $('#finderForm'), out = $('#finderOut');
  if (finder) finder.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('#dob').value, ay = +$('#ay').value;
    if (!v) { out.innerHTML = '<div class="result result--warn"><p>Please choose your child’s date of birth.</p></div>'; return; }
    var dob = ymd(v);
    if (dob > TODAY) { out.innerHTML = '<div class="result result--warn"><p>That date is in the future. Please check the date of birth.</p></div>'; return; }
    var cut = new Date(ay, 6, 31);
    var months = (cut.getFullYear() - dob.getFullYear()) * 12 + (cut.getMonth() - dob.getMonth()) - (cut.getDate() < dob.getDate() ? 1 : 0);
    var age = months / 12, yrs = Math.floor(months / 12), mos = months % 12;
    var ageTxt = yrs + ' years' + (mos ? ' ' + mos + ' month' + (mos > 1 ? 's' : '') : '');
    var yearTxt = acYear(ay);
    if (age < 3.5) {
      var need = Math.ceil((42 - months) / 12), y2 = ay + need;
      out.innerHTML = '<div class="result" style="--rc:var(--rw-blue)"><p>A little early! Your child will be <b>' + ageTxt + '</b> on 31 July ' + ay + '.</p>' +
        '<strong class="big">LKG in June ' + y2 + '</strong><p>We’d love to meet you before then. Come for a visit any time.</p>' +
        '<button type="button" class="btn btn--navy" data-pick-class="LKG" data-pick-year="' + acYear(y2) + '">Enquire about LKG ' + acYear(y2) + '</button></div>';
    } else {
      var i = Math.floor(age - 3.5);
      if (i > 11) {
        out.innerHTML = '<div class="result result--warn"><p>Rightway runs LKG to Class X. Please <a href="tel:' + SCHOOL.tel + '">call us</a> to talk about admission for an older child.</p></div>';
        return;
      }
      var k = months - 42 - 12 * i, near = (k === 0 || k === 11);
      var cls = CLASSES[i];
      out.innerHTML = '<div class="result" style="--rc:' + stageColour(i) + '"><p>Your child will be <b>' + ageTxt + '</b> on 31 July ' + ay + '.</p>' +
        '<strong class="big">Ready for ' + cls + '</strong><p>in the ' + yearTxt + ' academic year.' +
        (near ? ' <b>Close to the cut-off:</b> the office will confirm.' : '') +
        (i === 11 ? ' For Class X, please call the office.' : '') + '</p>' +
        (i <= 10 ? '<button type="button" class="btn btn--navy" data-pick-class="' + cls + '" data-pick-year="' + yearTxt + '">Enquire for ' + cls + '</button>' : '') + '</div>';
    }
  });
  if (out) out.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pick-class]'); if (!b) return;
    var sel = $('#cclass'); if (sel) { sel.value = b.getAttribute('data-pick-class'); }
    setYear(b.getAttribute('data-pick-year') || '');
    if (sel) sel.dispatchEvent(new Event('change', { bubbles: true }));
    var t = $('#enquire'); if (t) { t.scrollIntoView({ behavior: GLIDE, block: 'start' }); setTimeout(function () { var f = $('#pname'); if (f) f.focus({ preventScroll: true }); }, reduce ? 0 : 600); }
  });

  /* ---------------------------------------------------- enquiry form ----- */
  var slots = $('#slots');
  if (slots) {
    var d = new Date(TODAY), made = 0;
    while (made < 6) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() === 0) continue;  // no Sunday visits
      var label = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
      var lab = doc.createElement('label');
      lab.innerHTML = '<input type="radio" name="slot" value="' + label + ', 10 AM – 1 PM"' + (made === 0 ? ' checked' : '') + '><span>' + label + '<small>10 AM – 1 PM</small></span>';
      slots.appendChild(lab); made++;
    }
  }
  var form = $('#enquiryForm'), done = $('#enquiryDone'), slotField = $('#slotField'), mailAlt = $('#mailAlt');
  var yearSel = $('#cyear'), errSum = $('#enquiryErrors');
  function setYear(y) {
    if (!yearSel || !y) return;
    var has = $$('option', yearSel).some(function (o) { return o.value === y; });
    if (!has) { var o = doc.createElement('option'); o.value = y; o.textContent = y; yearSel.appendChild(o); }
    yearSel.value = y;
  }
  function purpose() { var r = $('input[name="purpose"]:checked'); return r ? r.value : 'ask a question'; }
  function message() {
    var name = $('#pname').value.trim(), mob = $('#pmobile').value.replace(/\D/g, '').slice(-10);
    var cls = $('#cclass').value, msg = $('#pmsg').value.trim(), yr = yearSel ? yearSel.value : '';
    var slot = $('input[name="slot"]:checked');
    var lines = ['Assalamu alaikum / Hello Rightway,',
      'I’m ' + (name || '-') + ' (mobile ' + (mob || '-') + '). I’d like to ' + purpose() + ' for my child' + (cls ? ', ' + cls : '') + (yr ? ' (joining ' + yr + ')' : '') + '.'];
    if (purpose() === VISIT && slot) lines.push('Preferred visit: ' + slot.value + '.');
    if (msg) lines.push(msg);
    lines.push('(Sent from the school website)');
    return lines.join('\n');
  }
  function syncForm() {
    if (slotField) slotField.hidden = purpose() !== VISIT;
    if (mailAlt) mailAlt.href = 'mailto:' + SCHOOL.email + '?subject=' + encodeURIComponent('Admission enquiry') + '&body=' + encodeURIComponent(message());
  }
  function setErr(input, bad) {
    var f = input.closest('.field'), e = f && $('.err', f);
    input.classList.toggle('is-bad', bad);
    if (bad) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    if (e) {
      e.hidden = !bad; if (!e.id) e.id = input.id + '-err';
      if (bad) input.setAttribute('aria-describedby', e.id); else input.removeAttribute('aria-describedby');
    }
    // keep the summary in step: drop a line as soon as its field is fixed
    if (!bad && errSum && !errSum.hidden) {
      var li = $('a[href="#' + input.id + '"]', errSum); if (li) li.parentNode.remove();
      if (!$('li', errSum)) errSum.hidden = true;
    }
  }
  var CHECK = {
    pname: function (v) { return !!v.trim(); },
    pmobile: function (v) { return /^[6-9]\d{9}$/.test(v.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '')); },
    cclass: function (v) { return !!v; }
  };
  var DRAFT_FIELDS = Object.keys(CHECK).concat('pmsg');          // pname, pmobile, cclass, pmsg
  function validate(focus) {
    var bad = Object.keys(CHECK).map(function (k) { var el = $('#' + k); return [el, !CHECK[k](el.value)]; });
    bad.forEach(function (x) { setErr(x[0], x[1]); });
    bad = bad.filter(function (x) { return x[1]; }).map(function (x) { return x[0]; });
    if (errSum) {
      // error summary (GOV.UK pattern): one link per problem, same words as the message by the field
      $('ul', errSum).innerHTML = bad.map(function (el) {
        var e = doc.getElementById(el.id + '-err');
        return '<li><a href="#' + el.id + '">' + (e ? e.textContent : el.id) + '</a></li>';
      }).join('');
      errSum.hidden = !bad.length;
      if (bad.length && focus) { errSum.focus(); return false; }
    }
    if (bad.length && focus) bad[0].focus();
    return !bad.length;
  }
  if (errSum) errSum.addEventListener('click', function (e) {
    var a = e.target.closest('a'); if (!a) return;
    e.preventDefault(); e.stopPropagation();
    var el = doc.getElementById(a.getAttribute('href').slice(1)); if (!el) return;
    var lab = el.closest('.field'); if (lab) lab.scrollIntoView({ block: 'center' });
    el.focus({ preventScroll: true });
  });
  if (form) {
    // restore a draft so nothing typed is lost
    try {
      // drafts now live for this tab only; carry over one left by the earlier version, then forget it
      var draft = JSON.parse(sessionStorage.getItem('rw-draft') || localStorage.getItem('rw-draft') || 'null');
      try { localStorage.removeItem('rw-draft'); } catch (e2) {}
      if (draft) {
        DRAFT_FIELDS.forEach(function (k) { if (draft[k] && $('#' + k)) $('#' + k).value = draft[k]; });
        if (draft.cyear) setYear(draft.cyear);
        ['purpose', 'slot'].forEach(function (k) {
          if (!draft[k]) return;
          $$('input[name="' + k + '"]').forEach(function (r) { if (r.value === draft[k]) r.checked = true; });
        });
      }
    } catch (e) {}
    var saveDraft = function () {
      syncForm();
      var dft = {}; DRAFT_FIELDS.forEach(function (k) { dft[k] = $('#' + k).value; });
      var pr = $('input[name="purpose"]:checked'), sl = $('input[name="slot"]:checked');
      dft.purpose = pr ? pr.value : ''; dft.slot = sl ? sl.value : ''; dft.cyear = yearSel ? yearSel.value : '';
      try { sessionStorage.setItem('rw-draft', JSON.stringify(dft)); } catch (e) {}
    };
    form.addEventListener('input', saveDraft);
    form.addEventListener('change', saveDraft);
    Object.keys(CHECK).forEach(function (k) {
      var el = $('#' + k);
      // check only the field being left; clear its error as soon as it becomes valid
      el.addEventListener('blur', function () { if (el.value) setErr(el, !CHECK[k](el.value)); });
      var recheck = function () { if (el.getAttribute('aria-invalid') === 'true' && CHECK[k](el.value)) setErr(el, false); };
      el.addEventListener('input', recheck); el.addEventListener('change', recheck);
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validate(true)) return;
      win.open(waLink(message(), SCHOOL.wa), '_blank', 'noopener');
      try { sessionStorage.removeItem('rw-draft'); } catch (er) {}
      form.hidden = true; done.hidden = false; done.focus();
    });
    syncForm();
  }
  var again = $('#enquiryAgain');
  if (again) again.addEventListener('click', function () { form.reset(); if (errSum) errSum.hidden = true; form.hidden = false; done.hidden = true; syncForm(); $('#pname').focus(); });

  /* ------------------------------------------------- in-page links ------ */
  // html has scroll-behavior:auto (so keyboard focus is never left off-screen
  // while a smooth scroll travels). Links glide here instead, only over short
  // distances and never under reduced motion, then focus moves to the target so
  // keyboard and screen-reader users continue from there.
  doc.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
    var id = decodeURIComponent(a.getAttribute('href').slice(1)); if (!id) return;
    var t = doc.getElementById(id); if (!t) return;
    e.preventDefault();
    if (a.getAttribute('data-purpose') === 'visit') {
      var v = $('input[name="purpose"][value="' + VISIT + '"]');
      if (v && !v.checked) { v.checked = true; v.dispatchEvent(new Event('change', { bubbles: true })); }
    }
    var pinned = t.hasAttribute('data-sc-act') && t.getAttribute('data-sc-act') !== 'flow';
    var top = t.getBoundingClientRect().top, how = reduce || Math.abs(top) > win.innerHeight * 2.5 ? 'auto' : 'smooth';
    if (pinned) win.scrollTo({ top: Math.ceil(top + win.scrollY), behavior: how }); else t.scrollIntoView({ behavior: how, block: 'start' });
    try { history.pushState(null, '', '#' + id); } catch (er) {}
    if (/^faq-/.test(id) && t.tagName === 'DETAILS') t.open = true;
    var focusable = /^(A|BUTTON|INPUT|SELECT|TEXTAREA|SUMMARY)$/.test(t.tagName);
    if (!focusable && !t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
    t.focus({ preventScroll: true });
  });

  // Keyboard focus inside a pinned scene: the browser scrolls the control only
  // just into view, where the scene has not pinned yet, so it can sit under the
  // bars. Settle the scene in its pinned position instead (instant, not smooth).
  doc.addEventListener('focusin', function (e) {
    var el = e.target; if (!el || !el.closest) return;
    var act = el.closest('[data-sc-act="pin"], [data-sc-act="pan"]'); if (!act) return;
    var stage = $('[data-sc-stage]', act); if (!stage || !stage.contains(el)) return;
    var r = el.getBoundingClientRect(), top = (bar ? bar.offsetHeight : 76), bottom = win.innerHeight - 8;
    if (r.top >= top && r.bottom <= bottom) return;
    var g = pinGeo(act);
    win.scrollTo({ top: Math.ceil(Math.min(Math.max(win.scrollY, g.top), g.top + Math.max(0, g.span))), behavior: 'instant' });
  });

  /* ------------------------------------------------------------ FAQ ------ */
  var faqSearch = $('#faqSearch'), faqItems = $$('#faqList details'), faqNone = $('.faq__none'), faqAsk = $('#faqAsk');
  if (faqSearch) faqSearch.addEventListener('input', function () {
    var q = faqSearch.value.trim().toLowerCase(), hits = 0;
    var syn = { van: 'transport', vans: 'transport', bus: 'transport', fee: 'fees', cost: 'fees', time: 'timings', dress: 'uniform', food: 'lunch', arabic: 'languages', tamil: 'languages', cctv: 'safe' };
    var stop = { the: 1, a: 1, is: 1, do: 1, you: 1, of: 1, for: 1, school: 1, my: 1, what: 1, how: 1, are: 1 };
    var words = q.split(/\s+/).filter(function (w) { return w && !stop[w]; });
    faqItems.forEach(function (d) {
      var t = d.textContent.toLowerCase();
      var ok = !words.length || words.every(function (w) { return t.indexOf(w) > -1 || (syn[w] && t.indexOf(syn[w]) > -1); });
      d.classList.toggle('is-hidden', !ok); if (ok) hits++;
      if (!q && d.__byQuery) { d.open = false; d.__byQuery = false; }
      if (q && ok && hits === 1 && !d.open) { d.open = true; d.__byQuery = true; }
    });
    faqNone.hidden = hits > 0;
    if (faqAsk) faqAsk.href = waLink('Hello Rightway, I have a question: ' + faqSearch.value.trim(), SCHOOL.wa);
  });
  function openHashFaq() {
    var h = location.hash; if (!/^#faq-/.test(h)) return;
    var d = doc.getElementById(h.slice(1)); if (d && d.tagName === 'DETAILS') d.open = true;
  }
  win.addEventListener('hashchange', openHashFaq); openHashFaq();
  // on a fresh load the engine sizes pinned sections after the browser's first anchor jump,
  // so land the hash target again once layout has settled
  if (location.hash.length > 1) {
    win.addEventListener('load', function () {
      var go = function () { var t = doc.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView({ block: 'start', behavior: 'instant' }); };
      requestAnimationFrame(go); setTimeout(go, 400);
    });
  }

  /* ------------------------------------------- journey window on phones -- */
  // On small screens the floating window would cover reading content, so after
  // the hero it tucks into the round avatar pill (class badge still updates).
  // One tap on the pill opens it for the rest of the visit.
  var jHost = $('#journey'), phoneMQ = win.matchMedia('(max-width: 1179px)');   // phones + tablets
  function syncPill() {
    if (!jHost) return;
    var want = phoneMQ.matches && !jHost.hasAttribute('data-auto-pill-off');
    if (want !== jHost.hasAttribute('data-auto-pill')) {
      if (want) jHost.setAttribute('data-auto-pill', ''); else jHost.removeAttribute('data-auto-pill');
    }
  }
  syncPill();
  if (phoneMQ.addEventListener) phoneMQ.addEventListener('change', syncPill);

  /* ------------------------------------------------- share with family -- */
  var share = $('#shareFamily');
  if (share) share.href = waLink('Have a look at ' + FROM_SCHOOL + ' (LKG to Class X). Admissions are open for 2027–28. ' + location.href.split('#')[0]);

  /* ------------------------------------------------- preview notice ----- */
  // Shown once the visitor starts moving (scroll, tap or key), never over the
  // first paint: it is a larger text block than the headline, so showing it on a
  // timer made it the page's LCP on slow phones. The footer carries the same note. While it is open its height joins the scroll padding, so keyboard
  // focus never lands underneath it (WCAG 2.4.11). Escape or the button dismiss it.
  var notice = $('#notice');
  function noticePad() {
    var open = notice && !notice.hidden, r = open ? notice.getBoundingClientRect() : null;
    var top = open && r.top < win.innerHeight / 2, h = open ? Math.ceil(r.height + 12) + 'px' : '0px';
    root.style.setProperty('--rw-notice-top', top ? h : '0px');
    root.style.setProperty('--rw-notice-bottom', open && !top ? h : '0px');
  }
  function closeNotice() {
    if (!notice || notice.hidden) return;
    notice.hidden = true; noticePad();
    try { localStorage.setItem('rw-notice', '1'); } catch (e) {}
  }
  try {
    if (notice && !localStorage.getItem('rw-notice')) {
      var noticeShown = false, showNotice = function () {
        if (noticeShown) return; noticeShown = true;
        notice.hidden = false; noticePad();
      };
      win.addEventListener('scroll', showNotice, { passive: true, once: true });
      win.addEventListener('keydown', showNotice, { once: true });
      win.addEventListener('pointerdown', showNotice, { once: true });
      win.addEventListener('resize', noticePad, { passive: true });
      $('#noticeClose').addEventListener('click', closeNotice);
    }
  } catch (e) {}
})();
