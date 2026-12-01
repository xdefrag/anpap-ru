(function () {
  'use strict';

  var cache = new Map();
  var pop = null;
  var showTimer = null;
  var hideTimer = null;
  var seq = 0;
  var current = null;

  function parse(link) {
    var ref = link.getAttribute('data-bible-ref');
    return ref && ref.trim() ? ref.trim() : null;
  }

  function apiUrl(ref) {
    return 'https://bible-api.com/' + encodeURIComponent(ref) + '?translation=synodal';
  }

  function load(ref) {
    if (cache.has(ref)) return cache.get(ref);
    var p = fetch(apiUrl(ref), { headers: { Accept: 'application/json' }, mode: 'cors' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.text) return null;
        return { reference: d.reference || ref, text: d.text };
      })
      .catch(function () { return null; });
    cache.set(ref, p);
    return p;
  }

  function makePop() {
    if (pop) return pop;
    pop = document.createElement('div');
    pop.className = 'bible-preview';
    pop.setAttribute('role', 'tooltip');
    pop.hidden = true;
    pop.innerHTML =
      '<div class="bible-preview-ref"></div>' +
      '<p class="bible-preview-text"></p>' +
      '<div class="bible-preview-source">Синодальный перевод</div>';
    document.body.appendChild(pop);
    return pop;
  }

  function position(link) {
    if (!pop || pop.hidden) return;
    var r = link.getBoundingClientRect();
    var vw = document.documentElement.clientWidth;
    var vh = document.documentElement.clientHeight;
    var width = Math.min(380, vw - 24);
    pop.style.width = width + 'px';
    var h = pop.offsetHeight;
    var left = Math.max(12, Math.min(r.left, vw - width - 12));
    var top = r.top - h - 10;
    if (top < 12) top = r.bottom + 10;
    if (top + h > vh - 12) top = Math.max(12, vh - h - 12);
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }

  function show(link, data) {
    makePop();
    pop.querySelector('.bible-preview-ref').textContent = data.reference;
    pop.querySelector('.bible-preview-text').textContent = data.text;
    pop.hidden = false;
    current = link;
    requestAnimationFrame(function () { position(link); });
  }

  function hide() {
    clearTimeout(showTimer);
    clearTimeout(hideTimer);
    seq += 1;
    if (pop) pop.hidden = true;
    current = null;
  }

  function schedule(link) {
    var ref = parse(link);
    if (!ref) return;
    clearTimeout(showTimer);
    clearTimeout(hideTimer);
    var my = ++seq;
    showTimer = setTimeout(function () {
      load(ref).then(function (data) {
        if (my !== seq || !data) return;
        show(link, data);
      });
    }, 220);
  }

  function init() {
    var links = document.querySelectorAll('.book-article a.bible-ref');
    Array.prototype.forEach.call(links, function (link) {
      link.addEventListener('mouseenter', function () { schedule(link); });
      link.addEventListener('mouseleave', function () { hideTimer = setTimeout(hide, 120); });
      link.addEventListener('focus', function () { schedule(link); });
      link.addEventListener('blur', hide);
    });
  }

  function reposition() {
    if (!pop || pop.hidden || !current) return;
    var r = current.getBoundingClientRect();
    if (r.bottom < 0 || r.top > document.documentElement.clientHeight) {
      pop.hidden = true;
      return;
    }
    position(current);
  }

  document.addEventListener('scroll', reposition, { passive: true });
  window.addEventListener('resize', reposition);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
