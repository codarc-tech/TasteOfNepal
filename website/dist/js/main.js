/* Taste Of Nepal Agro Foods And Packing Pvt. Ltd. - site scripts (vanilla JS, no libraries)
   Website by CODARC - https://codarc.com.np */
(function () {
  'use strict';
  var doc = document;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };

  /* ---- header: shadow on scroll + mobile menu ---- */
  var header = $('[data-header]');
  var burger = $('[data-burger]');
  function onScroll() { if (header) header.classList.toggle('is-scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  function setMenu(open) {
    if (!header || !burger) return;
    header.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  if (burger) {
    burger.addEventListener('click', function () { setMenu(!header.classList.contains('is-open')); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && header.classList.contains('is-open')) { setMenu(false); burger.focus(); } });
    $$('.nav a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    doc.addEventListener('click', function (e) { if (header.classList.contains('is-open') && !header.contains(e.target)) setMenu(false); });
    window.matchMedia('(min-width:1020px)').addEventListener('change', function (m) { if (m.matches) setMenu(false); });
  }

  /* ---- scroll reveal (respects reduced motion via CSS) ---- */
  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---- products: category filter ---- */
  var filterBox = $('[data-filters]');
  var grid = $('[data-grid]');
  if (filterBox && grid) {
    var count = $('[data-count]');
    var cards = $$('li[data-cat]', grid);
    filterBox.addEventListener('click', function (e) {
      var b = e.target.closest('[data-filter]');
      if (!b) return;
      var f = b.getAttribute('data-filter');
      $$('[data-filter]', filterBox).forEach(function (x) {
        var on = x === b;
        x.classList.toggle('is-on', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      var n = 0;
      cards.forEach(function (c) {
        var show = f === 'all' || c.getAttribute('data-cat') === f;
        c.hidden = !show;
        if (show) { n++; c.classList.add('is-in'); }
      });
      if (count) count.textContent = (count.getAttribute('data-template') || '{n}').replace('{n}', n);
    });
  }

  /* ---- product details dialogs ---- */
  function openDialog(d) {
    if (!d) return;
    if (typeof d.showModal === 'function') { if (!d.open) d.showModal(); } else d.setAttribute('open', '');
    doc.documentElement.style.overflow = 'hidden';
  }
  function closeDialog(d) {
    if (d.open && typeof d.close === 'function') d.close(); else d.removeAttribute('open');
  }
  $$('dialog').forEach(function (d) {
    d.addEventListener('close', function () { doc.documentElement.style.overflow = ''; });
  });
  doc.addEventListener('click', function (e) {
    var opener = e.target.closest('[data-modal]');
    if (opener) { openDialog(doc.getElementById(opener.getAttribute('data-modal'))); return; }
    var closer = e.target.closest('[data-close]');
    if (closer) { closeDialog(closer.closest('dialog')); return; }
    if (e.target.tagName === 'DIALOG' && e.target.classList.contains('modal')) closeDialog(e.target);
  });
  function openFromHash() {
    var id = decodeURIComponent((location.hash || '').slice(1));
    if (id) { var d = doc.getElementById('m-' + id); if (d && d.tagName === 'DIALOG') openDialog(d); }
  }
  if ($('dialog.modal')) { openFromHash(); window.addEventListener('hashchange', openFromHash); }

  /* ---- gallery lightbox: click, keyboard (arrows, Esc), swipe ---- */
  var lb = $('#lightbox');
  var links = $$('a[data-lightbox]');
  if (lb && links.length) {
    var img = $('.lb__img', lb), text = $('[data-lb-text]', lb), counter = $('[data-lb-count]', lb);
    var tpl = lb.getAttribute('data-photo-of') || '{n} / {total}';
    var cur = 0;
    var show = function (i) {
      cur = (i + links.length) % links.length;
      var a = links[cur], thumb = $('img', a);
      img.style.opacity = '.35';
      img.onload = function () { img.style.opacity = ''; };
      img.src = a.getAttribute('href');
      img.alt = thumb ? thumb.alt : '';
      text.textContent = a.getAttribute('data-caption') || '';
      counter.textContent = tpl.replace('{n}', cur + 1).replace('{total}', links.length);
      [cur + 1, cur - 1].forEach(function (k) { var p = new Image(); p.src = links[(k + links.length) % links.length].getAttribute('href'); });
    };
    links.forEach(function (a, i) {
      a.addEventListener('click', function (e) { e.preventDefault(); show(i); openDialog(lb); });
    });
    $('[data-lb-prev]', lb).addEventListener('click', function () { show(cur - 1); });
    $('[data-lb-next]', lb).addEventListener('click', function () { show(cur + 1); });
    $('[data-lb-close]', lb).addEventListener('click', function () { closeDialog(lb); });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(cur - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); show(cur + 1); }
    });
    lb.addEventListener('click', function (e) {
      if (e.target === lb || e.target.classList.contains('lb__fig')) closeDialog(lb);
    });
    var sx = 0, sy = 0, tracking = false;
    var fig = $('.lb__fig', lb);
    fig.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') return; tracking = true; sx = e.clientX; sy = e.clientY; });
    fig.addEventListener('pointerup', function (e) {
      if (!tracking) return; tracking = false;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) show(cur + (dx < 0 ? 1 : -1));
    });
    fig.addEventListener('pointercancel', function () { tracking = false; });
  }

  /* ---- map: show a friendly card when the visitor is offline ---- */
  $$('[data-map]').forEach(function (m) {
    function sync() { if (navigator.onLine === false) m.setAttribute('data-offline', ''); else m.removeAttribute('data-offline'); }
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    sync();
  });
})();
