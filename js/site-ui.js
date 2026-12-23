/* ==================================================================
   Site UI — navigation, landing text, chapter text, scroll guide and
   colour mode. Text fades in and out with the frames it belongs to
   (it reads window.FrameScroll), so it is always in sync with the
   animation, forwards and backwards.

   Nav bar: shown on the landing page; everywhere else it stays out of
   the way and slides in when the pointer reaches the top edge. On touch
   screens, which have no pointer, it stays in view.

   Scroll guide: while you approach the laptop or the camera, a slim bar
   at the right edge shows how far you are from the point where it opens.
   ================================================================== */
(function () {
  'use strict';

  var FS = window.FrameScroll;
  var root = document.documentElement;
  var TOUCH = window.matchMedia && matchMedia('(hover: none)').matches;

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function clamp01(t) { return t < 0 ? 0 : t > 1 ? 1 : t; }

  /* ---------- colour mode (remembered on this device) ---------- */
  function setMode(m) {
    if (m !== 'light') m = 'dark';
    root.setAttribute('data-mode', m);
    var t = document.querySelector('.mode-toggle');
    if (t) {
      t.setAttribute('aria-pressed', m === 'light' ? 'true' : 'false');
      t.setAttribute('aria-label', m === 'light' ? 'Switch to dark mode' : 'Switch to light mode');
    }
    store('fs-mode', m);
    placeInd();
  }

  /* ---------- where things are on the scroll ---------- */
  function sectionOf(key) { return document.querySelector('.frame-seq[data-seq="' + key + '"]'); }
  function docTop(el) { return el.getBoundingClientRect().top + window.scrollY; }
  function sectionSpan(key) {
    var s = sectionOf(key), next = s && s.nextElementSibling;
    var top = docTop(s);
    var bottom = next && next.classList.contains('frame-seq') ? docTop(next)
      : docTop(FS.root()) + FS.root().offsetHeight - window.innerHeight;
    return { top: top, len: bottom - top };
  }
  function pauseOf(key) {
    if (key === '2' && window.LaptopScreen) return LaptopScreen.pause();
    if (key === '3' && window.CameraScreen) return CameraScreen.pause();
    return null;
  }
  // Scroll Y (document px) where `frame` of a sequence is on screen.
  function frameY(key, frame) {
    var sp = sectionSpan(key), n = FS.config[key].count, pz = pauseOf(key);
    if (!pz) return sp.top + sp.len * (frame - 1) / Math.max(1, n - 1);
    var rest = Math.max(1, sp.len - pz.enterPx - pz.exitPx);
    var before = pz.enterFrame - 1, after = n - pz.exitFrame;
    var pre = rest * before / Math.max(1, before + after);
    if (frame <= pz.enterFrame) return sp.top + pre * (frame - 1) / Math.max(1, before);
    return sp.top + pre + pz.enterPx + pz.exitPx + (rest - pre) * (frame - pz.exitFrame) / Math.max(1, after);
  }
  function albumSpan() {
    var a = document.querySelector('.album-scroll'), st = window.AlbumSection && AlbumSection.state();
    if (!a || !st) return null;
    return { top: docTop(a), hand: st.handPx, len: st.albumPx };
  }
  // the contact scene begins with a fade over the book; its words start here
  function contactY() { var c = document.querySelector('.end-scene'); return c ? docTop(c) : 0; }
  function targetY(name) {
    var p, al;
    switch (name) {
      case 'top': return 0;
      case 'about': return frameY('1', 190);
      case 'work': return pauseOf('2') ? frameY('2', 62) : 0;   // the whole laptop, before its screen fills the view
      case 'photography': p = pauseOf('3'); return p ? FS.pauseScrollY('3') - p.enterPx - 2 : 0;
      case 'art': al = albumSpan(); return al ? al.top + al.hand + 4 : 0;
      case 'contact': return contactY();
    }
    return 0;
  }

  /* ---------- the camera and the sketchbook load when they are needed ----------
     Both carry a lot of pictures, so they start after the room is on screen:
     once the page has settled, or as soon as the visitor heads their way. */
  function wake(sel) {
    var f = document.querySelector(sel);
    if (f && !f.src && f.dataset.src) f.src = f.dataset.src;
  }
  function wakeAll() { wake('.camera-screen__frame'); wake('.album-stage__frame'); }
  function wireLazy() {
    var near = function () {
      if (window.scrollY < window.innerHeight * 2) return;
      window.removeEventListener('scroll', near); wakeAll();
    };
    window.addEventListener('scroll', near, { passive: true });
    window.addEventListener('load', function () { setTimeout(wake, 6000, '.camera-screen__frame'); });
  }

  /* ---------- jumps from the nav bar ---------- */
  // While jumping, the laptop and camera do not catch the scroll on the way.
  var jumpingUntil = 0;
  // Navigation goes straight to its place: no frames play in between
  // (the animation only runs while scrolling).
  function jumpTo(name) {
    if (name !== 'top' && name !== 'about') wakeAll();
    if (name === 'work') finder('projects');
    closeMenu();
    var y = Math.max(0, Math.round(targetY(name)));
    if (window.LaptopScreen && LaptopScreen.isLocked()) LaptopScreen.exit(0);
    if (window.CameraScreen && CameraScreen.isLocked()) CameraScreen.exit(0);
    jumpingUntil = performance.now() + 400;
    window.scrollTo({ top: y, behavior: 'instant' });
    var snap = function () {
      if (FS && FS.snap) FS.snap();
      if (window.AlbumSection && AlbumSection.snap) AlbumSection.snap();
    };
    snap();
    requestAnimationFrame(function () { snap(); requestAnimationFrame(snap); });
  }
  // Tell the Finder where to be. Anything that names a destination ("Explore
  // projects", the Projects link, the tour) asks for it; simply returning to
  // the laptop does not, so an open folder is still there.
  function finder(m) {
    var f = document.querySelector('.laptop-screen__frame');
    try { f.contentWindow.postMessage({ finder: m }, '*'); } catch (e) {}
  }
  // Explore projects: straight to the laptop, full screen, with Projects open
  function openCases() { finder('projects'); openLaptop(); }
  function openLaptop() {
    if (tour) stopTour();
    var py = FS && FS.pauseScrollY('2');
    if (py == null || !window.LaptopScreen) { jumpTo('work'); return; }
    if (window.CameraScreen && CameraScreen.isLocked()) CameraScreen.exit(0);
    jumpingUntil = performance.now() + 400;
    window.scrollTo({ top: Math.round(py), behavior: 'instant' });
    if (FS.snap) FS.snap();
    LaptopScreen.enter();
    requestAnimationFrame(function () { if (FS.snap) FS.snap(); });
  }
  // Photography: straight onto the camera's screen, like the case studies
  function openCamera() {
    if (tour) stopTour();
    if (!window.CameraScreen || !CameraScreen.enter) { jumpTo('photography'); return; }
    if (window.LaptopScreen && LaptopScreen.isLocked()) LaptopScreen.exit(0);
    wakeAll();
    jumpingUntil = performance.now() + 400;
    CameraScreen.enter();
    if (FS && FS.snap) FS.snap();
    requestAnimationFrame(function () { if (FS && FS.snap) FS.snap(); });
  }

  /* ---------- resume viewer ---------- */
  var cv = null, cvReturn = null;
  function openResume() {
    if (tour) stopTour();
    cv = cv || document.getElementById('cv');
    if (!cv || cv.open) return;
    cvReturn = document.activeElement;
    if (typeof cv.showModal === 'function') cv.showModal(); else cv.setAttribute('open', '');
    root.classList.add('cv-open');
    var sc = cv.querySelector('.cv__scroll'); if (sc) sc.scrollTop = 0;
  }
  function closeResume() {
    if (!cv || !cv.open) return;
    if (typeof cv.close === 'function') cv.close(); else cv.removeAttribute('open');
  }
  function wireResume() {
    cv = document.getElementById('cv');
    document.querySelectorAll('[data-resume]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.preventDefault(); openResume(); });
    });
    if (!cv) return;
    cv.addEventListener('close', function () {
      root.classList.remove('cv-open');
      if (cvReturn && cvReturn.focus) { try { cvReturn.focus({ preventScroll: true }); } catch (e) {} }
    });
    cv.addEventListener('click', function (e) { if (e.target === cv) closeResume(); });   // the backdrop
    var x = cv.querySelector('[data-cv-close]'); if (x) x.addEventListener('click', closeResume);
    // while it is open, the wheel scrolls the resume and never the animation behind it
    window.addEventListener('wheel', function (e) {
      if (!cv.open) return;
      var sc = cv.querySelector('.cv__scroll');
      if (!sc || !sc.contains(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, { passive: false, capture: true });
    window.addEventListener('keydown', function (e) {
      if (!cv.open) return;
      var sc = cv.querySelector('.cv__scroll'), step = { ArrowDown: 60, ArrowUp: -60, PageDown: 0.9, PageUp: -0.9, ' ': 0.9 }[e.key];
      if (!sc || step == null || (e.target && e.target.closest && e.target.closest('a,button') && e.key === ' ')) return;
      e.preventDefault(); e.stopImmediatePropagation();
      sc.scrollBy({ top: Math.abs(step) < 1 ? step * sc.clientHeight : step, behavior: 'smooth' });
    }, true);
  }

  // back to the first shot: the soft room fades in, the page jumps behind it, the room comes into focus
  function returnHome() {
    var c = document.querySelector('[data-curtain]');
    if (!c || matchMedia('(prefers-reduced-motion: reduce)').matches) { jumpTo('top'); return; }
    c.classList.add('is-on');
    setTimeout(function () {
      jumpTo('top');
      setTimeout(function () { c.classList.remove('is-on'); var b = document.querySelector('.site-nav__brand'); if (b) b.focus({ preventScroll: true }); }, 160);
    }, 440);
  }

  // the dock on the laptop's screen asks for these
  function wireDock() {
    window.addEventListener('message', function (ev) {
      var d = ev.data; if (!d || typeof d.portfolioGo !== 'string') return;
      var lf = document.querySelector('.laptop-screen__frame');
      if (!lf || ev.source !== lf.contentWindow) return;
      switch (d.portfolioGo) {
        case 'resume': openResume(); break;
        case 'photography': openCamera(); break;
        case 'about': case 'art': case 'contact': stopTour(); jumpTo(d.portfolioGo); break;
      }
    });
  }

  window.addEventListener('scroll', function () {
    if (jumpingUntil && performance.now() < jumpingUntil) jumpingUntil = Math.max(jumpingUntil, performance.now() + 150);
  }, { passive: true });

  /* ---------- frame-synced text ---------- */
  var SHOW = {
    landing:     [['1', 1, 14]],
    about:       [['1', 128, 250]],
    work:        [['2', 30, 79]],
    photography: [['2', 236, 300], ['3', 1, 6]]
  };
  var els = {};
  function inRange(st, list) {
    if (!st || st.phase) return false;
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (st.seq === r[0] && st.frame >= r[1] && st.frame <= r[2]) return true;
    }
    return false;
  }
  function albumOn() { return (root.getAttribute('data-album-state') || 'ANIMATION') !== 'ANIMATION'; }
  function currentSection(st) {
    var c = document.querySelector('.end-scene');
    if (c && c.getBoundingClientRect().top < window.innerHeight * 0.5) return 'contact';
    if (albumOn()) return 'art';
    if (!st) return null;
    if (st.seq === '3' && st.frame > 40) return 'art';
    if (st.seq === '3' || (st.seq === '2' && st.frame > 200)) return 'photography';
    if (st.seq === '2') return 'work';
    if (st.seq === '1' && st.frame > 60) return 'about';
    return null;
  }

  /* ---------- sketchbook label ----------
     Fixed from the first clear shot of the book to its last page. The album
     says which chapter is open; only that line and the count change here. */
  var chapterEl = null, artFirst = 0, nav = null;
  function syncChapter(st) {
    if (!chapterEl) return;
    var end = document.querySelector('.site-end'), film = inRange(st, [['3', 96, 136]]);
    var on = (film || albumOn()) && !(end && end.getBoundingClientRect().top < window.innerHeight * 0.62);
    chapterEl.classList.toggle('is-on', on);
  }
  function wireChapter() {
    chapterEl = document.querySelector('[data-chapter]'); if (!chapterEl) return;
    var name = chapterEl.querySelector('[data-chapter-name]'), count = chapterEl.querySelector('[data-chapter-count]'), open = chapterEl.querySelector('[data-view-art]');
    window.addEventListener('message', function (ev) {
      var d = ev.data, f = document.querySelector('.album-stage__frame');
      if (!d || !f || ev.source !== f.contentWindow) return;
      if (d.album === 'open') { openArt(d.i); return; }
      if (d.album !== 'chapter' || !d.chapter) return;
      var c = d.chapter;
      if (name.textContent !== c.label) {
        name.textContent = c.label;
        if (name.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) name.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
      }
      count.hidden = open.hidden = !c.n;
      if (c.n) { count.textContent = '0' + c.n + ' / 0' + c.of; artFirst = c.first; }
    });
    open.addEventListener('click', function () { openArt(artFirst); });
  }

  /* ---------- one drawing, enlarged ---------- */
  var art = null, artI = 0, artReturn = null;
  function artFile(i) { return 'album/assets/artwork/' + encodeURIComponent(SITE_CONTENT.media.drawings[i]); }
  function showArt(i) {
    var L = SITE_CONTENT.media.drawings, img = art.querySelector('img');
    if (i < 0 || i >= L.length) return;
    artI = i; zoomArt(false);
    img.src = artFile(i); img.alt = SITE_CONTENT.describe[L[i]] || 'Drawing ' + (i + 1);
    art.querySelector('[data-art-count]').textContent = 'Drawing ' + (i + 1) + ' of ' + L.length;
    art.querySelector('[data-art-prev]').disabled = i === 0;
    art.querySelector('[data-art-next]').disabled = i === L.length - 1;
    if (L[i + 1]) new Image().src = artFile(i + 1);
  }
  // at 2.5× the picture is panned by scrolling its own box, so it works with a finger, wheel or keys
  function zoomArt(on, x, y) {
    var s = art.querySelector('[data-art-stage]'), img = s.querySelector('img'), b = art.querySelector('[data-art-zoom]');
    var was = img.getBoundingClientRect(), fx = x == null ? .5 : (x - was.left) / was.width, fy = y == null ? .5 : (y - was.top) / was.height;
    if (on) img.style.width = Math.round(was.width * 2.5) + 'px'; else img.style.width = '';
    s.classList.toggle('is-zoomed', on);
    b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Zoom out' : 'Zoom in');
    if (on) { s.scrollLeft = img.offsetLeft + img.offsetWidth * fx - s.clientWidth / 2; s.scrollTop = img.offsetTop + img.offsetHeight * fy - s.clientHeight / 2; }
  }
  function openArt(i) {
    if (!art || art.open || !window.SITE_CONTENT) return;
    if (tour) stopTour();
    artReturn = document.activeElement;
    root.classList.add('cv-open');
    art.showModal(); showArt(i | 0);
  }
  function wireArt() {
    art = document.getElementById('art-view'); if (!art) return;
    var s = art.querySelector('[data-art-stage]'), down = null;
    var zoomed = function () { return s.classList.contains('is-zoomed'); };
    art.querySelector('[data-art-prev]').addEventListener('click', function () { showArt(artI - 1); });
    art.querySelector('[data-art-next]').addEventListener('click', function () { showArt(artI + 1); });
    art.querySelector('[data-art-zoom]').addEventListener('click', function () { zoomArt(!zoomed()); });
    art.querySelector('[data-art-close]').addEventListener('click', function () { art.close(); });
    art.addEventListener('close', function () {
      root.classList.remove('cv-open');
      if (artReturn && artReturn.focus) { try { artReturn.focus({ preventScroll: true }); } catch (e) {} }
    });
    s.addEventListener('pointerdown', function (e) { down = e.isPrimary ? { x: e.clientX, y: e.clientY } : null; });
    s.addEventListener('pointerup', function (e) {          // a sideways swipe turns to the next drawing
      if (!down || zoomed()) return;
      var dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { showArt(artI + (dx < 0 ? 1 : -1)); down = { used: true }; }
    });
    s.addEventListener('click', function (e) {
      if (down && down.used) { down = null; return; }
      if (e.target.tagName === 'IMG') zoomArt(!zoomed(), e.clientX, e.clientY); else if (!zoomed()) art.close();
    });
    art.addEventListener('wheel', function (e) { if (!zoomed()) e.preventDefault(); }, { passive: false });
    window.addEventListener('keydown', function (e) {
      if (!art.open) return;
      if (/^(Page|Home|End)/.test(e.key) || (/^Arrow/.test(e.key) && !zoomed())) { e.preventDefault(); e.stopImmediatePropagation(); }
      if (zoomed()) return;
      if (e.key === 'ArrowLeft') showArt(artI - 1); else if (e.key === 'ArrowRight') showArt(artI + 1);
    }, true);
  }

  /* ---------- about: the rest of it on request ---------- */
  function setAbout(v) {
    var p = document.querySelector('[data-about]'), b = document.querySelector('[data-about-more]');
    if (!p || !b || p.classList.contains('is-open') === v) return;
    p.classList.toggle('is-open', v); root.classList.toggle('about-open', v);
    b.setAttribute('aria-expanded', String(v)); b.querySelector('span').textContent = v ? 'Show less' : 'More about me';
    if (!v) p.scrollTop = 0;
  }
  function wireAbout() {
    var b = document.querySelector('[data-about-more]');
    if (b) b.addEventListener('click', function () { setAbout(b.getAttribute('aria-expanded') !== 'true'); });
  }

  /* ---------- nav bar visibility ---------- */
  var onLanding = true, hovering = false, hoverTimer = 0;
  function setHover(v) {
    clearTimeout(hoverTimer);
    if (v) { hovering = true; syncNav(); }
    else hoverTimer = setTimeout(function () { hovering = false; syncNav(); }, 350);
  }
  // On the way into (and out of) a screen the bar steps aside before that
  // screen's own controls reach it, and comes back once the view is clear.
  // where the Finder window's top edge is on the page (its layout is in laptop/finder-screen.html)
  function finderTop() {
    var q = window.LaptopScreen && LaptopScreen.screenQuad(), f = document.querySelector('.laptop-screen__frame');
    if (!q || !f || !f.offsetHeight) return Infinity;
    var h = f.offsetHeight, top = Math.min(q[0][1], q[1][1]), tall = Math.min(q[2][1], q[3][1]) - top;
    return top + tall * (44 + Math.max(0, (h - 792) / 2)) / h;
  }
  var moving = false;
  function syncNav() {
    root.classList.toggle('nav-show', onLanding || hovering || TOUCH || menuOpen);
    root.classList.toggle('nav-clear', moving);
  }

  /* ---------- menu on small screens ---------- */
  var menuOpen = false;
  function setMenu(v) {
    var m = document.getElementById('site-menu'), b = document.querySelector('[data-menu]');
    if (!m || !b || v === menuOpen) return;
    menuOpen = v;
    m.classList.toggle('is-on', v);
    b.setAttribute('aria-expanded', String(v));
    b.setAttribute('aria-label', v ? 'Close menu' : 'Menu');
    syncNav();
  }
  function closeMenu() { setMenu(false); }
  function wireMenu() {
    var b = document.querySelector('[data-menu]'); if (!b) return;
    b.addEventListener('click', function () { setMenu(!menuOpen); });
    document.addEventListener('pointerdown', function (e) {
      if (menuOpen && !e.target.closest('#site-menu,[data-menu]')) closeMenu();
    }, true);
    window.addEventListener('scroll', function () { if (menuOpen) closeMenu(); }, { passive: true });
    window.addEventListener('keydown', function (e) { if (menuOpen && e.key === 'Escape') { closeMenu(); b.focus(); } });
  }

  /* ---------- leaving the laptop or the camera ----------
     Scrolling still leaves, as before. These buttons do the same for
     touch and keyboard, and step aside while a case study, photo or film
     is open (those have their own way back). */
  var inner = { laptop: false, camera: false }, finderLive = false;
  function syncLeave() {
    var el = document.querySelector('[data-leave]'); if (!el) return;
    var l = !!(window.LaptopScreen && LaptopScreen.isLocked()), c = !!(window.CameraScreen && CameraScreen.isLocked());
    el.classList.toggle('is-on', (l && !inner.laptop) || (c && !inner.camera));
    // the Finder window looks inactive (grey buttons) until it can be used
    if (l !== finderLive) { finderLive = l; finder(l ? 'live' : 'idle'); }
  }
  function wireLeave() {
    document.querySelectorAll('[data-leave-dir]').forEach(function (b) {
      b.addEventListener('click', function () {
        var d = +b.getAttribute('data-leave-dir');
        if (window.LaptopScreen && LaptopScreen.isLocked()) LaptopScreen.exit(d);
        else if (window.CameraScreen && CameraScreen.isLocked()) CameraScreen.leave(d);
      });
    });
    window.addEventListener('message', function (ev) {
      var d = ev.data; if (!d || typeof d.screenOpen !== 'boolean') return;
      var lf = document.querySelector('.laptop-screen__frame'), cf = document.querySelector('.camera-screen__frame');
      if (lf && ev.source === lf.contentWindow) inner.laptop = d.screenOpen;
      else if (cf && ev.source === cf.contentWindow) inner.camera = d.screenOpen;
      syncLeave();
    });
  }

  /* ---------- the devices themselves can be clicked on the way in ---------- */
  function deviceAt(x, y) {
    if (root.classList.contains('frame-scroll-locked') || tour) return null;
    var hit = function (q) {
      if (!q) return false;
      for (var i = 0, s = 0; i < 4; i++) {
        var a = q[i], b = q[(i + 1) % 4], c = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
        if (!s) s = c > 0 ? 1 : -1; else if ((c > 0 ? 1 : -1) !== s) return false;
      }
      return true;
    };
    if (root.getAttribute('data-laptop-state') === 'LAPTOP_APPROACH' && els.work && els.work.classList.contains('is-on') && hit(LaptopScreen.screenQuad())) return 'laptop';
    if (root.getAttribute('data-camera-state') === 'CAMERA_APPROACH' && els.photography && els.photography.classList.contains('is-on') && hit(CameraScreen.screenQuad())) return 'camera';
    return null;
  }
  function wireDevices() {
    var st = document.querySelector('.frame-scroll'); if (!st) return;
    st.addEventListener('click', function (e) {
      var d = deviceAt(e.clientX, e.clientY);
      if (d === 'laptop') openLaptop(); else if (d === 'camera') openCamera();
    });
    if (!TOUCH) st.addEventListener('mousemove', function (e) { st.style.cursor = deviceAt(e.clientX, e.clientY) ? 'pointer' : ''; }, { passive: true });
  }

  /* ---------- scroll guide ---------- */
  var ICONS = {
    laptop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"><rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19h20"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"><path d="M3 8h4l2-2.5h6L17 8h4v11H3z"/><circle cx="12" cy="13.5" r="3.5"/></svg>'
  };
  var guide, gFill, gIcon, gKind = '';

  function guideFor(y, st) {
    var vh = window.innerHeight;
    if (root.classList.contains('frame-scroll-locked')) return null;
    var al = albumSpan();
    if (al && y >= al.top - 2) return null;   // the sketchbook has its own index
    if (!st || st.phase === 'exit') return null;
    // laptop / camera approach: from the first close view to the moment it is entered
    var devs = [
      { kind: 'laptop', key: '2', from: frameY('2', 30) },
      { kind: 'camera', key: '3', from: frameY('2', 236) }
    ];
    for (var d = 0; d < devs.length; d++) {
      var dv = devs[d], to = FS.pauseScrollY(dv.key);
      if (to == null || y < dv.from || y > to + 2) continue;
      if (dv.key === '2' && st.seq !== '2') continue;
      var q = clamp01((y - dv.from) / (to - dv.from));
      return { kind: dv.kind, p: q };
    }
    return null;
  }

  function renderGuide(g) {
    if (!guide) return;
    guide.classList.toggle('is-on', !!g);
    if (!g) return;
    if (g.kind !== gKind) { gKind = g.kind; gIcon.innerHTML = ICONS[g.kind]; }
    gFill.style.height = (g.p * 100).toFixed(2) + '%';
  }

  /* ---------- per-frame update ---------- */
  var lastSt = null;
  function update(st) {
    if (st) lastSt = st; else st = lastSt;
    var y = window.scrollY;
    var locked = root.classList.contains('frame-scroll-locked');
    Object.keys(SHOW).forEach(function (k) {
      var on = !albumOn() && !locked && inRange(st, SHOW[k]);
      if (k !== 'landing' && tour && st && st.phase) on = false;
      if (k === 'landing' && y < 4) on = true;
      if (els[k]) els[k].classList.toggle('is-on', on);
    });
    root.classList.toggle('at-about', !!(els.about && els.about.classList.contains('is-on')));
    if (els.about && !els.about.classList.contains('is-on')) setAbout(false);
    onLanding = !!(els.landing && els.landing.classList.contains('is-on'));
    moving = !!(st && !albumOn() && (st.phase || (root.getAttribute('data-laptop-state') === 'LAPTOP_APPROACH' && finderTop() < 68)));
    if (moving && menuOpen) closeMenu();
    syncNav();
    var cur = currentSection(st);
    syncChapter(st);
    // how strong the pixel texture is depends on what is in view (css/texture.css)
    var scene = { about: 'portrait', work: 'laptop', photography: 'camera', art: 'desk' }[cur] || 'studio';
    if (cur !== 'contact' && root.getAttribute('data-scene') !== scene) root.setAttribute('data-scene', scene);
    // over the footage, which is dark in both modes, the bar uses the dark tokens
    if (!nav) nav = document.querySelector('.site-nav');
    if (nav) nav.classList.toggle('on-film', !onLanding && cur !== 'contact');
    document.querySelectorAll('.site-nav__links a, .site-menu a[data-go]').forEach(function (a) {
      var isCur = a.dataset.go === cur;
      a.classList.toggle('is-current', isCur);
      if (isCur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    renderGuide(tour ? null : guideFor(y, st));
    syncLeave();
    root.classList.toggle('at-contact', cur === 'contact');
    placeInd();
  }


  /* ---------- auto tour ----------
     Started by the slide-to-start control on the landing page. Scrolls
     the whole page by itself — about, into the laptop, into the camera,
     every album spread, then the footer — holding at each stop. Any
     wheel, key, click or touch from the visitor (or the Stop button)
     hands control straight back. */
  var tour = null;
  function easeIO(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function tourStops() {
    var vh = window.innerHeight, stops = [], al = albumSpan(), c = document.querySelector('.end-scene');
    stops.push({ y: frameY('1', 190), hold: 1000 });
    if (FS.pauseScrollY('2') != null) stops.push({ y: FS.pauseScrollY('2'), hold: 1000 });
    if (FS.pauseScrollY('3') != null) stops.push({ y: FS.pauseScrollY('3'), hold: 1000 });
    if (al) {
      stops.push({ y: al.top + al.hand, hold: 1000 });
      [0.2, 0.39, 0.58, 0.763, 0.895].forEach(function (p) { stops.push({ y: al.top + al.hand + p * al.len, hold: 1000 }); });
      stops.push({ y: al.top + al.hand + al.len, hold: 1000 });
    }
    if (c) stops.push({ y: docTop(c), hold: 0 });
    return stops;
  }
  function tourOn() { return !!tour; }
  function stopTour() {
    if (!tour) return;
    cancelAnimationFrame(tour.raf);
    tour = null;
    root.classList.remove('is-touring');
    var t = document.querySelector('[data-tour]'); if (t) t.classList.remove('is-on');
    jumpingUntil = performance.now() + 300;
  }
  function startTour() {
    stopTour();
    wakeAll();
    finder('projects');
    if (window.LaptopScreen && LaptopScreen.isLocked()) LaptopScreen.exit(0);
    if (window.CameraScreen && CameraScreen.isLocked()) CameraScreen.exit(0);
    // One continuous move through every checkpoint. Speed ramps down as the
    // view reaches a checkpoint (it slows almost to a crawl but never stops),
    // then ramps back up on the way to the next one.
    var stops = tourStops(), vh = window.innerHeight;
    var vMax = vh * 1.4, vMin = vh * 0.2, zone = vh * 0.5, rampIn = 0.9;
    var marks = stops.slice(0, -1).map(function (s) { return s.y; });
    var end = stops[stops.length - 1].y;
    tour = { y: window.scrollY, t0: performance.now(), last: performance.now(), raf: 0 };
    root.classList.add('is-touring');
    var t = document.querySelector('[data-tour]'); if (t) t.classList.add('is-on');
    function smooth(x) { x = clamp01(x); return x * x * (3 - 2 * x); }
    function speedAt(y, now) {
      var d = Infinity;
      for (var i = 0; i < marks.length; i++) d = Math.min(d, Math.abs(marks[i] - y));
      d = Math.min(d, end - y);                                  // ease into the final stop too
      var v = vMin + (vMax - vMin) * smooth(d / zone);
      return v * (0.25 + 0.75 * smooth((now - tour.t0) / 1000 / rampIn));   // gentle start
    }
    function step(now) {
      if (!tour) return;
      var dt = Math.min(0.05, (now - tour.last) / 1000); tour.last = now;
      tour.y += speedAt(tour.y, now) * dt;
      if (tour.y >= end - 0.5) { window.scrollTo(0, Math.round(end)); stopTour(); return; }
      window.scrollTo(0, Math.round(tour.y));
      tour.raf = requestAnimationFrame(step);
    }
    tour.raf = requestAnimationFrame(step);
  }
  function wireTourStops() {
    var stopIf = function (e) {
      if (!tour) return;
      if (e.target && e.target.closest && e.target.closest('[data-tour]')) return;
      stopTour();
    };
    window.addEventListener('wheel', stopIf, { passive: true, capture: true });
    window.addEventListener('touchstart', stopIf, { passive: true, capture: true });
    window.addEventListener('mousedown', stopIf, true);
    window.addEventListener('keydown', stopIf, true);
    window.addEventListener('message', function (ev) {   // scrolling inside a device screen or the album
      var d = ev.data; if (tour && d && (d.frameScroll === 'wheel' || d.album === 'wheel')) stopTour();
    });
    var b = document.querySelector('.ui-tour__stop');
    if (b) b.addEventListener('click', stopTour);
  }

  /* ---------- slide to start ---------- */
  function wireSlider() {
    var el = document.querySelector('[data-slide]');
    if (!el) return;
    var knob = el.querySelector('.ui-slide__knob'), fill = el.querySelector('.ui-slide__fill');
    var x = 0, max = 0, startX = 0, downX = 0, moved = false, dragging = false, done = false;
    el.classList.add('is-hint');
    function measure() { max = el.clientWidth - knob.offsetWidth - 2 * knob.offsetLeft; }
    function set(v) {
      x = Math.max(0, Math.min(max, v));
      knob.style.transform = 'translateX(' + x + 'px)';
      fill.style.width = (x + knob.offsetWidth + 2 * knob.offsetLeft) + 'px';
      el.querySelector('.ui-slide__label').style.opacity = String(1 - Math.min(1, x / (max * 0.6)));
    }
    function complete() {
      measure(); done = true;
      el.classList.add('is-snap', 'is-done'); el.classList.remove('is-hint');
      set(max);
      setTimeout(startTour, 380);
    }
    function reset() {
      done = false;
      el.classList.add('is-snap'); el.classList.remove('is-done');
      set(0);
      el.querySelector('.ui-slide__label').style.opacity = '';
    }
    el.addEventListener('pointerdown', function (e) {   // grab anywhere on the slider
      if (done) return;
      measure(); dragging = true; moved = false; downX = e.clientX; startX = e.clientX - x;
      el.classList.add('is-drag');
      el.classList.remove('is-snap', 'is-hint');
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
    });
    el.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      if (Math.abs(e.clientX - downX) > 6) moved = true;
      set(e.clientX - startX);
    });
    function end(e) {
      if (!dragging) return;
      dragging = false; el.classList.remove('is-drag');
      // a full slide starts the tour; so does a plain tap or click
      if (x > max * 0.7 || (!moved && e.type === 'pointerup')) complete(); else { el.classList.add('is-snap'); set(0); el.querySelector('.ui-slide__label').style.opacity = ''; el.classList.add('is-hint'); }
    }
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    knob.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); if (!done) complete(); }
    });
    // ready again once the visitor is back at the start and no tour is running
    window.addEventListener('scroll', function () { if (done && !tour && window.scrollY < 4) reset(); }, { passive: true });
    setInterval(function () { if (done && !tour && window.scrollY < 4) reset(); }, 1000);
  }

  /* ---------- nav highlight that slides between links ---------- */
  var navInd = null, navHover = null;
  function placeInd() {
    if (!navInd) return;
    var a = navHover || document.querySelector('.site-nav__links a.is-current');
    if (!a) { navInd.style.opacity = '0'; return; }
    navInd.style.opacity = '1';
    navInd.style.width = a.offsetWidth + 'px';
    navInd.style.transform = 'translateX(' + a.offsetLeft + 'px)';
  }

  /* ---------- setup ---------- */

  /* ---------- copy email ---------- */
  var toastTimer = 0;
  function toast(msg) {
    var t = document.querySelector('[data-toast]'); if (!t) return;
    t.textContent = msg; t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, 2600);
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  }
  function legacyCopy(text) {
    return new Promise(function (ok, fail) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var done = false; try { done = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      done ? ok() : fail();
    });
  }
  function wireCopyEmail() {
    document.querySelectorAll('[data-copy-email]').forEach(function (a) {
      a.classList.add('glass'); a.textContent = 'Copy email'; a.setAttribute('aria-live', 'polite');
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var mail = a.getAttribute('data-copy-email');
        copyText(mail).then(function () {
          if (a.tagName === 'BUTTON' && !a.classList.contains('is-done')) {
            var was = a.textContent; a.textContent = 'Copied ✓'; a.classList.add('is-done');
            setTimeout(function () { a.textContent = was; a.classList.remove('is-done'); }, 2000);
          }
        },
                            function () { toast('Couldn’t copy. Email: ' + mail); });
      });
    });
  }

  /* ---------- portfolio view count ----------
     A free public counter (abacus.jasoncameron.dev). Only the live site
     adds a view, once per browser session; everywhere else just reads it.
     If the counter can't be reached, nothing is shown. */
  var VIEWS_URL = 'https://abacus.jasoncameron.dev';
  var VIEWS_KEY = 'sachin-ballari-3d-portfolio/views';
  var LIVE_HOST = /(^|\.)3d-portfolio-nine-ecru\.vercel\.app$/;
  // Visits before the counter went live on 20 Oct 2026 (Sachin's figure); every
  // visit since then is counted by the service and added on top.
  var VIEWS_BEFORE_COUNTER = 32;
  function showViews(n) {
    var box = document.querySelector('[data-views]'), num = document.querySelector('[data-views-num]');
    if (!box || !num || typeof n !== 'number') return;
    num.textContent = (n + VIEWS_BEFORE_COUNTER).toLocaleString('en-IN');
    box.hidden = false;
  }
  function fetchViews(add) {
    return fetch(VIEWS_URL + (add ? '/hit/' : '/get/') + VIEWS_KEY, { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw r.status; return r.json(); })
      .then(function (d) { showViews(d.value); })
      .catch(function () {
        // Off the live site (review page, local file) keep the spot visible so
        // the layout can be checked; on the live site an outage just hides it.
        if (!LIVE_HOST.test(location.hostname)) { var b = document.querySelector('[data-views]'); if (b) b.hidden = false; }
      });
  }
  function wireViews() {
    var seen = false; try { seen = sessionStorage.getItem('fs-viewed-session') === '1'; } catch (e) {}
    var add = LIVE_HOST.test(location.hostname) && !seen;
    if (add) { try { sessionStorage.setItem('fs-viewed-session', '1'); } catch (e) {} }
    fetchViews(add);
    setInterval(function () { if (window.scrollY < window.innerHeight && !document.hidden) fetchViews(false); }, 30000);
  }

  // project, photo, film and drawing counts come from js/site-content.js
  function wireCounts() {
    var C = window.SITE_CONTENT; if (!C) return;
    var n = { projects: C.projects.length, photos: C.media.photos.length, films: C.media.films.length, drawings: C.media.drawings.length };
    document.querySelectorAll('[data-count]').forEach(function (e) { var v = n[e.getAttribute('data-count')]; if (v != null) e.textContent = v; });
  }

  function init() {
    navInd = document.querySelector('.site-nav__ind');
    document.querySelectorAll('.site-nav__links a').forEach(function (a) {
      a.addEventListener('mouseenter', function () { navHover = a; placeInd(); });
      a.addEventListener('mouseleave', function () { navHover = null; placeInd(); });
    });
    wireSlider();
    wireTourStops();
    wireCopyEmail();
    wireViews();
    document.querySelectorAll('[data-cases]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.preventDefault(); openCases(); });
    });
    document.querySelectorAll('[data-camera]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.preventDefault(); openCamera(); });
    });
    wireResume();
    var home = document.querySelector('[data-return]'); if (home) home.addEventListener('click', returnHome);
    var yr = document.querySelector('[data-year]'); if (yr) yr.textContent = new Date().getFullYear();
    wireDock();
    wireMenu();
    wireLeave();
    wireDevices();
    wireLazy();
    wireCounts();
    wireChapter();
    wireArt();
    wireAbout();
    // Home / End go to the top and the footer directly, past the screens
    window.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target && e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
      if (e.key === 'End') { e.preventDefault(); jumpTo('contact'); }
      else if (e.key === 'Home') { e.preventDefault(); jumpTo('top'); }
    });
    setMode(store('fs-mode') || 'dark');
    document.querySelectorAll('[data-show]').forEach(function (el) { els[el.dataset.show] = el; });

    guide = document.querySelector('[data-guide]');
    if (guide) {
      gFill = guide.querySelector('.ui-guide__fill');
      gIcon = guide.querySelector('.ui-guide__icon');
    }

    var mt = document.querySelector('.mode-toggle');
    if (mt) mt.addEventListener('click', function () { setMode(root.getAttribute('data-mode') === 'light' ? 'dark' : 'light'); });

    document.querySelectorAll('[data-go]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        stopTour();
        jumpTo(a.dataset.go, a.dataset.smooth === 'true');
      });
    });

    // nav bar: comes in at the top edge, stays while the pointer is on it
    var zone = document.querySelector('.site-nav-zone'); nav = document.querySelector('.site-nav');
    if (zone) zone.addEventListener('mouseenter', function () { setHover(true); });
    if (nav) {
      nav.addEventListener('mouseenter', function () { setHover(true); });
      nav.addEventListener('mouseleave', function () { setHover(false); });
    }
    window.addEventListener('mousemove', function (e) {
      if (e.clientY < 24) setHover(true);
      else if (hovering && e.clientY > 110 && !(nav && nav.matches(':hover'))) setHover(false);
    }, { passive: true });

    if (FS) FS.onRender(update);
    window.addEventListener('scroll', function () { update(null); }, { passive: true });
    window.addEventListener('resize', function () { gKind = ''; update(null); });
    new MutationObserver(function () { update(null); }).observe(root, { attributes: true, attributeFilter: ['class', 'data-album-state'] });
    update(FS && FS.state());
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.SiteUI = {
    jumping: function () { return !!tour || performance.now() < jumpingUntil; },
    startTour: function () { startTour(); },
    stopTour: function () { stopTour(); },
    touring: function () { return !!tour; },
    setMode: setMode,
    jumpTo: jumpTo,
    openResume: openResume,
    openCamera: openCamera
  };
})();
