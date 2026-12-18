/* ==========================================================================
   Manjeet Singh Rathore — personal site
   Progressive enhancements only: the page works without JavaScript.
   1. Mobile navigation
   2. Footer year
   3. Experience tenure (whole years + months since March 2015)
   4. "Throughline" — an SVG signal path linking the page's key nodes,
      drawing as you scroll (static when reduced motion is requested)
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Footer year ---------- */
  var yearEl = doc.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Experience tenure ---------- */
  // Career starts March 2015 (matches the first role in the Career path
  // timeline). Whole calendar months to today are written into every
  // [data-tenure] slot, so "Eleven years" / "more than eleven years"
  // become e.g. "11 years 9 months" without manual edits.
  var TENURE_START_YEAR = 2015;
  var TENURE_START_MONTH = 2; // 0-indexed: March

  (function () {
    var now = new Date();
    var totalMonths = (now.getFullYear() - TENURE_START_YEAR) * 12 + (now.getMonth() - TENURE_START_MONTH);
    if (totalMonths < 0) return; // clock earlier than the start date: keep static HTML

    var years = Math.floor(totalMonths / 12);
    var months = totalMonths % 12;
    var parts = [];
    if (years > 0) parts.push(years + (years === 1 ? ' year' : ' years'));
    if (months > 0) parts.push(months + (months === 1 ? ' month' : ' months'));
    var phrase = parts.length ? parts.join(' ') : 'less than a month';

    var slots = doc.querySelectorAll('[data-tenure]');
    for (var i = 0; i < slots.length; i++) slots[i].textContent = phrase;

    // Keep the "11+ years" badge in metadata/JSON-LD in step with the computed
    // whole years (crawlers that don't run JS still read a true static value).
    if (years > 0) {
      var badge = /\d+\+ years/;
      var plusYears = years + '+ years';
      var metas = doc.querySelectorAll('meta[name="description"], meta[property="og:description"]');
      for (var j = 0; j < metas.length; j++) {
        var content = metas[j].getAttribute('content');
        if (content) metas[j].setAttribute('content', content.replace(badge, plusYears));
      }
      var ld = doc.querySelector('script[type="application/ld+json"]');
      if (ld && ld.textContent) ld.textContent = ld.textContent.replace(badge, plusYears);
    }
  })();

  /* ---------- Mobile navigation ---------- */
  var toggle = doc.querySelector('.nav-toggle');
  var nav = doc.getElementById('site-nav');

  if (toggle && nav) {
    var setOpen = function (open) {
      toggle.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
      toggle.textContent = open ? 'Close' : 'Menu';
    };

    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });

    nav.addEventListener('click', function (event) {
      if (event.target instanceof Element && event.target.closest('a')) setOpen(false);
    });

    doc.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        setOpen(false);
        toggle.focus();
      }
    });

    doc.addEventListener('click', function (event) {
      if (!nav.classList.contains('is-open')) return;
      if (!(event.target instanceof Element)) return;
      if (event.target.closest('.site-nav') || event.target.closest('.nav-toggle')) return;
      setOpen(false);
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 860 && nav.classList.contains('is-open')) setOpen(false);
    });
  }

  /* ---------- Throughline ---------- */
  var main = doc.getElementById('main');
  var rail = main ? main.querySelector('.rail') : null;
  var nodeEls = main ? Array.prototype.slice.call(main.querySelectorAll('[data-node]')) : [];

  if (!main || !rail || nodeEls.length < 2) return;

  var svg = null;
  var path = null;
  var totalLength = 0;
  var leadLength = 0;
  var nodes = [];
  var introRunning = false;
  var introPlayed = false;
  var scrollRaf = null;
  var rebuildRaf = null;

  function fmt(n) {
    return Math.round(n * 10) / 10;
  }

  function lengthAtY(y) {
    if (!path || !totalLength) return 0;
    var first = path.getPointAtLength(0);
    var last = path.getPointAtLength(totalLength);
    if (y <= first.y) return 0;
    if (y >= last.y) return totalLength;

    var lo = 0;
    var hi = totalLength;
    for (var i = 0; i < 18; i++) {
      var mid = (lo + hi) / 2;
      var pt = path.getPointAtLength(mid);
      if (pt.y < y) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }

  /* Smooth curve through all node points (Catmull-Rom converted to cubic Béziers) */
  function smoothPath(points) {
    if (points.length < 2) return '';
    var d = 'M ' + fmt(points[0].x) + ' ' + fmt(points[0].y);
    var k = 0.92 / 6;

    for (var i = 0; i < points.length - 1; i++) {
      var p0 = points[i - 1] || points[i];
      var p1 = points[i];
      var p2 = points[i + 1];
      var p3 = points[i + 2] || p2;

      var c1x = p1.x + (p2.x - p0.x) * k;
      var c1y = p1.y + (p2.y - p0.y) * k;
      var c2x = p2.x - (p3.x - p1.x) * k;
      var c2y = p2.y - (p3.y - p1.y) * k;

      d += ' C ' + fmt(c1x) + ' ' + fmt(c1y) + ', ' + fmt(c2x) + ' ' + fmt(c2y) + ', ' + fmt(p2.x) + ' ' + fmt(p2.y);
    }
    return d;
  }

  function makeSvgEl(name, attrs) {
    var el = doc.createElementNS(SVG_NS, name);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        el.setAttribute(key, attrs[key]);
      });
    }
    return el;
  }

  function targetLength() {
    if (reduceMotion.matches) return totalLength;
    var mainTopDoc = main.getBoundingClientRect().top + window.scrollY;
    var referenceY = window.scrollY + window.innerHeight * 0.78 - mainTopDoc;
    /* Always reveal a short lead from the first node, even in short viewports */
    return Math.max(lengthAtY(referenceY), leadLength);
  }

  function setVisible(length) {
    if (!path) return;
    var clamped = Math.max(0, Math.min(totalLength, length));
    path.style.strokeDashoffset = String(totalLength - clamped);

    for (var i = 0; i < nodes.length; i++) {
      nodes[i].el.classList.toggle('is-visible', clamped >= nodes[i].length - 1.5);
    }
  }

  function updateProgress() {
    setVisible(targetLength());
  }

  function runIntro() {
    var goal = targetLength();
    var duration = 1500;
    var start = null;
    introRunning = true;

    function frame(now) {
      if (start === null) start = now;
      var t = Math.min(1, (now - start) / duration);
      var eased = 1 - Math.pow(1 - t, 3);
      setVisible(goal * eased);

      if (t < 1) {
        window.requestAnimationFrame(frame);
      } else {
        introRunning = false;
        updateProgress();
      }
    }

    window.requestAnimationFrame(frame);
  }

  function build(playIntro) {
    if (!main) return;
    if (svg && svg.parentNode) svg.parentNode.removeChild(svg);

    var mainRect = main.getBoundingClientRect();
    var width = main.offsetWidth;
    var height = main.offsetHeight;
    if (!width || !height) return;

    var railRect = rail.getBoundingClientRect();
    var railX = railRect.left - mainRect.left + railRect.width / 2;
    var count = nodeEls.length;
    var points = [];

    nodeEls.forEach(function (el, i) {
      var r = el.getBoundingClientRect();
      var y = r.top - mainRect.top;
      if (el.hasAttribute('data-node-center')) y += r.height / 2;

      var wobble = (i === 0 || i === count - 1) ? 0 : Math.sin(i * 1.9 + 0.4) * 5;
      points.push({ x: railX + wobble, y: y, el: el });
    });

    /* Build SVG */
    svg = makeSvgEl('svg', {
      'class': 'throughline',
      'viewBox': '0 0 ' + width + ' ' + height,
      'aria-hidden': 'true',
      'focusable': 'false'
    });

    var defs = makeSvgEl('defs');
    var gradient = makeSvgEl('linearGradient', {
      'id': 'tl-gradient',
      'gradientUnits': 'userSpaceOnUse',
      'x1': '0', 'y1': '0', 'x2': '0', 'y2': String(height)
    });

    var contact = doc.getElementById('contact');
    var split = 0.86;
    if (contact) {
      var contactTop = contact.getBoundingClientRect().top - mainRect.top;
      split = Math.max(0.02, Math.min(0.98, contactTop / height));
    }

    [
      { offset: '0', color: '#1C4638' },
      { offset: String(Math.max(0, split - 0.002)), color: '#1C4638' },
      { offset: String(Math.min(1, split + 0.004)), color: '#F2C57C' },
      { offset: '1', color: '#F2C57C' }
    ].forEach(function (stop) {
      gradient.appendChild(makeSvgEl('stop', {
        'offset': stop.offset,
        'stop-color': stop.color
      }));
    });

    defs.appendChild(gradient);
    svg.appendChild(defs);

    path = makeSvgEl('path', {
      'class': 'tl-path',
      'd': smoothPath(points),
      'stroke': 'url(#tl-gradient)'
    });
    svg.appendChild(path);

    totalLength = path.getTotalLength();
    path.style.strokeDasharray = String(totalLength);
    path.style.strokeDashoffset = String(totalLength);

    leadLength = lengthAtY(points[0].y + 110);

    /* Nodes sit above the line */
    nodes = points.map(function (p) {
      var g = makeSvgEl('g', {
        'class': 'tl-node' + (p.el.closest('.contact') ? ' tl-node--final' : '')
      });
      g.appendChild(makeSvgEl('circle', { 'class': 'tl-node-outer', 'cx': fmt(p.x), 'cy': fmt(p.y), 'r': '8.5' }));
      g.appendChild(makeSvgEl('circle', { 'class': 'tl-node-inner', 'cx': fmt(p.x), 'cy': fmt(p.y), 'r': '3.75' }));
      svg.appendChild(g);
      return { el: g, length: lengthAtY(p.y) };
    });

    main.appendChild(svg);

    if (playIntro && !reduceMotion.matches && !introPlayed) {
      introPlayed = true;
      runIntro();
    } else {
      introRunning = false;
      updateProgress();
    }
  }

  function scheduleBuild() {
    if (rebuildRaf) return;
    rebuildRaf = window.requestAnimationFrame(function () {
      rebuildRaf = null;
      build(false);
    });
  }

  function onScroll() {
    if (introRunning || scrollRaf) return;
    scrollRaf = window.requestAnimationFrame(function () {
      scrollRaf = null;
      if (!introRunning) updateProgress();
    });
  }

  /* First paint */
  build(true);

  /* Re-measure when fonts arrive or the layout changes */
  if (doc.fonts && doc.fonts.ready && typeof doc.fonts.ready.then === 'function') {
    doc.fonts.ready.then(scheduleBuild);
  }
  window.addEventListener('load', scheduleBuild);
  window.addEventListener('resize', scheduleBuild);
  window.addEventListener('scroll', onScroll, { passive: true });

  if (typeof ResizeObserver === 'function') {
    var ro = new ResizeObserver(scheduleBuild);
    ro.observe(main);
  }

  /* React if the user flips the reduced-motion preference */
  var onMotionChange = function () {
    if (reduceMotion.matches) {
      introRunning = false;
      setVisible(totalLength);
    } else {
      updateProgress();
    }
  };
  if (typeof reduceMotion.addEventListener === 'function') {
    reduceMotion.addEventListener('change', onMotionChange);
  } else if (typeof reduceMotion.addListener === 'function') {
    reduceMotion.addListener(onMotionChange);
  }
})();
