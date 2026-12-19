(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) return;

  var targets = document.querySelectorAll(
    '.about-text>.eyebrow,.about-text>.section-heading,.values>*,.about-text>.button,.invitation,' +
    '.event-heading>*,.event,.no-events,.contact>*,#membership-form,.foot-wrap>*'
  );

  var io = new IntersectionObserver(function (entries) {
    var i = 0;
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.style.setProperty('--d', (i++ * 80) + 'ms');
      en.target.classList.add('in');
      io.unobserve(en.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

  targets.forEach(function (el) {
    var r = el.getBoundingClientRect();
    if (r.height && r.top > innerHeight * 0.92) {   // only hide what is below the fold
      el.classList.add('rv');
      io.observe(el);
    }
  });

  // replay the entrance when the event filter changes
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-filter]')) return;
    setTimeout(function () {
      var shown = document.querySelectorAll('.event:not([hidden])');
      shown.forEach(function (el) {
        el.classList.add('rv');
        el.classList.remove('in');
        el.style.setProperty('--d', '0ms');
      });
      void document.body.offsetWidth;
      requestAnimationFrame(function () {
        shown.forEach(function (el, i) {
          el.style.setProperty('--d', (i * 90) + 'ms');
          el.classList.add('in');
        });
      });
    }, 0);
  });
})();
