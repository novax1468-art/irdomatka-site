/* Ирдоматка — сцена, залы, галерея, лайтбокс. Без зависимостей. */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  root.classList.add('js');

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. сцена: смена фонового кадра по главам ---------- */
  var stageFigs = Array.prototype.slice.call(doc.querySelectorAll('.stage__img'));
  var stageSections = Array.prototype.slice.call(doc.querySelectorAll('[data-stage]'));
  var heroVid = doc.querySelector('.stage__vid');

  function setStage(i) {
    stageFigs.forEach(function (f, k) { f.classList.toggle('is-active', k === i); });
    if (heroVid && heroVid.getAttribute('src')) {
      if (i === 0) {
        var pr = heroVid.play();
        if (pr && pr.catch) pr.catch(function () {});
      } else {
        heroVid.pause();
      }
    }
  }
  setStage(0);

  /* ---------- 1b. hero-видео: грузим после load, только на широком экране ---------- */
  if (heroVid && !reduce && matchMedia('(min-width:701px)').matches && heroVid.play) {
    var startVid = function () {
      if (heroVid.getAttribute('src')) return;
      heroVid.setAttribute('src', heroVid.getAttribute('data-src'));
      heroVid.load();
      var p2 = heroVid.play();
      if (p2 && p2.catch) p2.catch(function () {});
      heroVid.addEventListener('playing', function () { heroVid.classList.add('is-on'); });
    };
    var idleStart = function () {
      if ('requestIdleCallback' in window) requestIdleCallback(startVid, { timeout: 2500 });
      else setTimeout(startVid, 600);
    };
    if (doc.readyState === 'complete') idleStart();
    else window.addEventListener('load', idleStart);
  }

  /* ---------- 2. шапка ---------- */
  var header = doc.querySelector('.header');
  function onScroll() {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 40);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 3. галерея: фильтры ---------- */
  var photos = Array.prototype.slice.call(doc.querySelectorAll('.ph'));
  var chips = Array.prototype.slice.call(doc.querySelectorAll('.chip'));
  function applyFilter(f) {
    photos.forEach(function (p) {
      p.hidden = !(f === 'all' || p.getAttribute('data-cat') === f);
    });
    chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-filter') === f)); });
  }
  chips.forEach(function (c) {
    c.addEventListener('click', function () { applyFilter(c.getAttribute('data-filter')); });
  });

  /* ---------- 4. лайтбокс ---------- */
  var lb = doc.getElementById('lb');
  var lbImg = lb && lb.querySelector('img');
  var lbCap = lb && lb.querySelector('.lb__cap');
  var lbNum = lb && lb.querySelector('.lb__n');
  var idx = 0;
  var list = [];

  function visiblePhotos() {
    return photos.filter(function (p) { return !p.hidden; });
  }
  function show(k) {
    if (!list.length) return;
    idx = (k + list.length) % list.length;
    var p = list[idx];
    var img = p.querySelector('img');
    lbImg.src = p.getAttribute('data-full');
    lbImg.width = img.getAttribute('width');
    lbImg.height = img.getAttribute('height');
    lbImg.alt = img.alt;
    lbCap.textContent = p.getAttribute('data-cap') || img.alt;
    lbNum.textContent = (idx + 1) + ' / ' + list.length;
  }
  function openLb(p) {
    list = visiblePhotos();
    show(list.indexOf(p));
    if (typeof lb.showModal === 'function') lb.showModal(); else lb.setAttribute('open', '');
    doc.body.style.overflow = 'hidden';
  }
  function closeLb() {
    if (typeof lb.close === 'function') lb.close(); else lb.removeAttribute('open');
    doc.body.style.overflow = '';
  }
  photos.forEach(function (p) {
    p.addEventListener('click', function () { openLb(p); });
  });
  if (lb) {
    lb.querySelector('.lb__close').addEventListener('click', closeLb);
    lb.querySelector('.lb__btn--prev').addEventListener('click', function () { show(idx - 1); });
    lb.querySelector('.lb__btn--next').addEventListener('click', function () { show(idx + 1); });
    lb.addEventListener('close', function () { doc.body.style.overflow = ''; });
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
    doc.addEventListener('keydown', function (e) {
      if (!lb.open) return;
      if (e.key === 'ArrowRight') { show(idx + 1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { show(idx - 1); e.preventDefault(); }
    });
  }

  /* ---------- 5. залы: пиннинг на десктопе ---------- */
  var hallSection = doc.querySelector('.halls');
  var steps = Array.prototype.slice.call(doc.querySelectorAll('.hstep'));
  var slides = Array.prototype.slice.call(doc.querySelectorAll('.halls__media img'));
  var dots = Array.prototype.slice.call(doc.querySelectorAll('.halls__dots span'));
  var hallIndex = -1;

  function setHall(i) {
    if (i === hallIndex) return;
    hallIndex = i;
    steps.forEach(function (s, k) { s.classList.toggle('is-active', k === i); });
    slides.forEach(function (s, k) { s.classList.toggle('is-active', k === i); });
    dots.forEach(function (d, k) { d.classList.toggle('on', k === i); });
  }
  setHall(0);

  /* ---------- 5b. пакет 1: прогресс, индикатор глав, счётчики ---------- */
  var bar = doc.createElement('div');
  bar.className = 'progress';
  bar.setAttribute('aria-hidden', 'true');
  doc.body.appendChild(bar);
  var ticking = false;
  function updBar() {
    ticking = false;
    var max = doc.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ')';
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(updBar); }
  }, { passive: true });
  window.addEventListener('resize', updBar);
  updBar();

  var chLinks = Array.prototype.slice.call(doc.querySelectorAll('.chapters a'));
  if (chLinks.length && 'IntersectionObserver' in window) {
    var chIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        chLinks.forEach(function (a) {
          if (a.getAttribute('data-ch') === e.target.id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    chLinks.forEach(function (a) {
      var t = doc.getElementById(a.getAttribute('data-ch'));
      if (t) chIo.observe(t);
    });
  }

  var counters = Array.prototype.slice.call(doc.querySelectorAll('[data-count]'));
  function runCount(el) {
    var to = parseInt(el.getAttribute('data-count'), 10);
    var t0 = null, dur = 1400;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if (!reduce && counters.length && 'IntersectionObserver' in window) {
    counters.forEach(function (el) { el.textContent = '0'; });
    var cIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { runCount(e.target); cIo.unobserve(e.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cIo.observe(el); });
  }

  /* маска-раскрытие: общий наблюдатель для фото и панелей */
  var clipEls = Array.prototype.slice.call(doc.querySelectorAll('.frame.reveal, .halls__media, .panel.reveal'));
  if (reduce || !('IntersectionObserver' in window)) {
    clipEls.forEach(function (n) { n.classList.add('clip-in'); });
  } else {
    var clipIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('clip-in'); clipIo.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
    clipEls.forEach(function (n) { clipIo.observe(n); });
  }

  /* ---------- 6. движение ---------- */
  if (reduce || !('IntersectionObserver' in window)) {
    doc.querySelectorAll('.reveal').forEach(function (n) { n.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    doc.querySelectorAll('.reveal').forEach(function (n) { io.observe(n); });
  }

  if ('IntersectionObserver' in window) {
    var io2 = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) setStage(stageSections.indexOf(e.target));
      });
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
    stageSections.forEach(function (s) { io2.observe(s); });
  }

  /* залы: на широком экране секция липкая (CSS sticky), шаг зависит от прокрутки; на узком — по пересечению */
  var wide = matchMedia('(min-width:1061px)');
  function hallsScroll() {
    if (!hallSection || !wide.matches) return;
    var r = hallSection.getBoundingClientRect();
    var span = r.height - window.innerHeight;
    if (span <= 0) return;
    var p = Math.min(0.999, Math.max(0, -r.top / span));
    setHall(Math.floor(p * steps.length));
  }
  window.addEventListener('scroll', hallsScroll, { passive: true });
  window.addEventListener('resize', hallsScroll);
  hallsScroll();
  if ('IntersectionObserver' in window) {
    var io3 = new IntersectionObserver(function (entries) {
      if (wide.matches) return;
      entries.forEach(function (e) {
        if (e.isIntersecting) setHall(steps.indexOf(e.target));
      });
    }, { rootMargin: '-40% 0px -40% 0px', threshold: 0 });
    steps.forEach(function (s) { io3.observe(s); });
  }
})();
