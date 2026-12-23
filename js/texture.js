/* Pixel texture spacing (css/texture.css): a whole number of device pixels per
   cell. At 125% or 150% display scaling, or when zoomed, a plain 3px grid falls
   between pixels and shows a second, coarser grid. Runs once, and again only
   when the scaling changes. */
(function () {
  'use strict';
  var last = 0;
  function fit() {
    var d = window.devicePixelRatio || 1;
    if (d === last) return;
    last = d;
    var cells = Math.max(3, Math.round((d < 1.4 ? 3 : 2.5) * d));
    document.documentElement.style.setProperty('--texture-spacing', cells / d + 'px');
  }
  fit();
  window.addEventListener('resize', fit);
})();
