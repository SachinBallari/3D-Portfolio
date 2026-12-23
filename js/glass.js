/* ==================================================================
   Glass: two small touches the CSS material cannot do alone.

   1. The light on a control gathers under the pointer (--mx, --my).
   2. On [data-lens] controls the picture bends at the rim, like the
      edge of a real lens. The browser needs a displacement map in the
      control's exact shape, drawn once per size here. Only Chromium can
      use an SVG filter behind an element; other browsers keep the plain
      blur from css/tokens.css. It is a web approximation of Apple's
      Liquid Glass, not the native material.
   ================================================================== */
(function () {
  'use strict';
  document.addEventListener('pointermove', function (e) {
    var g = e.target && e.target.closest && e.target.closest('.glass');
    if (!g || e.pointerType === 'touch') return;
    var r = g.getBoundingClientRect();
    g.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px');
    g.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
  }, { passive: true });

  var brands = navigator.userAgentData && navigator.userAgentData.brands || [];
  var chromium = brands.some(function (b) { return b.brand === 'Chromium'; });
  var calm = matchMedia('(prefers-reduced-transparency: reduce)').matches;
  var small = (navigator.hardwareConcurrency || 4) < 4 || matchMedia('(pointer: coarse)').matches;
  var forced = /[?&]lens\b/.test(location.search);
  if (!chromium || calm || (small && !forced) || !window.ResizeObserver) return;

  var NS = 'http://www.w3.org/2000/svg', BEZEL = 15, BEND = 34, n = 0;
  var defs = document.createElementNS(NS, 'svg');
  defs.setAttribute('width', 0); defs.setAttribute('height', 0); defs.setAttribute('aria-hidden', 'true');
  defs.style.cssText = 'position:absolute;pointer-events:none';
  document.body.appendChild(defs);

  // red = sideways push, green = up/down push, 128 = none
  function mapFor(w, h) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d'), im = x.createImageData(w, h), d = im.data, r = h / 2;
    for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) {
      var cx = i < r ? r : i > w - r ? w - r : i, dx = i + .5 - cx, dy = j + .5 - r;
      var len = Math.hypot(dx, dy) || 1, t = Math.max(0, 1 - (r - len) / BEZEL), k = len > r ? 0 : t * t;
      var o = (j * w + i) * 4;
      d[o] = 128 - 127 * k * dx / len; d[o + 1] = 128 - 127 * k * dy / len; d[o + 2] = 128; d[o + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    return c.toDataURL();
  }
  function lens(el) {
    var id = 'lens-' + (++n), size = '';
    new ResizeObserver(function () {
      var w = el.offsetWidth, h = el.offsetHeight; if (!w || !h || size === w + 'x' + h) return;
      size = w + 'x' + h;
      var old = document.getElementById(id); if (old) old.remove();
      var f = document.createElementNS(NS, 'filter');
      f.id = id;
      [['filterUnits', 'userSpaceOnUse'], ['x', 0], ['y', 0], ['width', w], ['height', h], ['color-interpolation-filters', 'sRGB']].forEach(function (a) { f.setAttribute(a[0], a[1]); });
      f.innerHTML = '<feImage href="' + mapFor(w, h) + '" x="0" y="0" width="' + w + '" height="' + h + '" result="m"/>' +
        '<feGaussianBlur in="SourceGraphic" stdDeviation="3.5" result="s"/>' +
        '<feDisplacementMap in="s" in2="m" scale="' + BEND + '" xChannelSelector="R" yChannelSelector="G"/>';
      defs.appendChild(f);
      el.style.backdropFilter = 'url(#' + id + ') saturate(170%) brightness(1.05)';
    }).observe(el);
  }
  document.querySelectorAll('[data-lens]').forEach(lens);
})();
