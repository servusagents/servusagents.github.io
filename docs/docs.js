/* The documentation page: two conveniences, and the page reads the same without them. */
(function () {
  'use strict';

  // A screenshot link opens the image of the scheme that is shown.
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    Array.prototype.forEach.call(document.querySelectorAll('a[data-dark]'), function (a) { a.href = a.getAttribute('data-dark'); });
  }

  // The table of contents marks the section that is being read.
  var links = {};
  Array.prototype.forEach.call(document.querySelectorAll('.toc a[href^="#"]'), function (a) { links[a.getAttribute('href').slice(1)] = a; });
  var marks = Array.prototype.filter.call(document.querySelectorAll('.doc section[id], .doc h3[id]'), function (el) { return links[el.id]; });
  if (!marks.length || !window.requestAnimationFrame) return;
  var current = null, queued = false;
  function mark() {
    queued = false;
    var now = marks[0];
    for (var i = 0; i < marks.length; i++) if (marks[i].getBoundingClientRect().top <= 120) now = marks[i];
    if (now === current) return;
    if (current) links[current.id].removeAttribute('aria-current');
    current = now;
    links[current.id].setAttribute('aria-current', 'true');
  }
  window.addEventListener('scroll', function () { if (!queued) { queued = true; window.requestAnimationFrame(mark); } }, { passive: true });
  mark();
})();
