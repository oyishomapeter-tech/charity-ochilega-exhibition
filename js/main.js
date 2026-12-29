/* A Time Called Human | Charity Ochilega (exhibition)
   Plain JavaScript, no libraries. Wrapped so nothing leaks into the global scope. */
(function () {
  'use strict';

  var photos = window.TCH_PHOTOS || [];
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fineHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var root = document.getElementById('tch');

  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function thumb(f) { return 'images/thumb/' + f + '.jpg'; }
  function large(f) { return 'images/large/' + f + '.jpg'; }
  function photoIndex(f) {
    for (var i = 0; i < photos.length; i++) { if (photos[i].f === f) return i; }
    return -1;
  }
  function fileOf(src) {
    var m = /images\/(?:large|thumb)\/([^\/]+)\.jpg/.exec(src || '');
    return m ? m[1] : null;
  }
  function hex(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function rgb(c) { return 'rgb(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ')'; }

  var vw = 0, vh = 0, maxScroll = 1, scrollY = 0;

  /* ---------- Light: each room has its own soft tone ---------- */
  var air = $('tchAir');
  var rooms = [].map.call(root.querySelectorAll('[data-tone]'), function (el) {
    var t = el.getAttribute('data-tone').split(' ').map(hex);
    return { el: el, mid: 0, top: t[0], bottom: t[1] };
  });
  var worldLinks = [].slice.call(root.querySelectorAll('.tch-worlds a'));
  var worlds = [].map.call(root.querySelectorAll('section[data-world]'), function (el) {
    return { el: el, n: el.getAttribute('data-world'), top: 0, bottom: 0 };
  });

  function measure() {
    vw = window.innerWidth; vh = window.innerHeight;
    scrollY = window.pageYOffset;
    rooms.forEach(function (r) {
      var b = r.el.getBoundingClientRect();
      r.mid = b.top + scrollY + b.height / 2;
    });
    worlds.forEach(function (w) {
      var b = w.el.getBoundingClientRect();
      w.top = b.top + scrollY; w.bottom = b.bottom + scrollY;
    });
    maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
  }

  function paintAir() {
    var c = scrollY + vh / 2, a = rooms[0], b = rooms[0];
    for (var i = 0; i < rooms.length; i++) {
      if (rooms[i].mid <= c) { a = rooms[i]; b = rooms[i + 1] || rooms[i]; }
    }
    var t = b === a ? 0 : clamp((c - a.mid) / (b.mid - a.mid), 0, 1);
    air.style.background = 'linear-gradient(' + rgb(mix(a.top, b.top, t)) + ',' + rgb(mix(a.bottom, b.bottom, t)) + ')';

    var here = null;
    worlds.forEach(function (w) { if (c >= w.top && c < w.bottom) here = w.n; });
    worldLinks.forEach(function (l) {
      var on = l.getAttribute('data-world') === here;
      l.classList.toggle('is-here', on);
      if (on) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
    });
  }

  /* ---------- Poem lines light up word by word ---------- */
  function splitWords(line) {
    var words = [];
    [].slice.call(line.childNodes).forEach(function (node) {
      if (node.nodeType === 3) {
        var frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          var w = document.createElement('span');
          w.textContent = part;
          frag.appendChild(w);
          words.push(w);
        });
        line.replaceChild(frag, node);
      } else if (node.nodeType === 1) {
        words.push(node);
      }
    });
    return words;
  }

  var lines = [].map.call(root.querySelectorAll('.tch-line'), function (el) {
    return { el: el, words: calm ? [] : splitWords(el), live: false };
  });
  if (!calm && 'IntersectionObserver' in window) {
    var lineWatch = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.target.__tchLine.live = e.isIntersecting; });
      requestTick();
    }, { rootMargin: '20% 0px 20% 0px' });
    lines.forEach(function (l) { l.el.__tchLine = l; lineWatch.observe(l.el); });
  }
  function paintLines() {
    lines.forEach(function (l) {
      if (!l.live) return;
      var r = l.el.getBoundingClientRect();
      var p = clamp((vh * 0.94 - r.top) / (vh * 0.42), 0, 1);
      var n = l.words.length, tail = 3;
      for (var i = 0; i < n; i++) {
        var o = clamp(p * (n + tail) - i, 0, tail) / tail;
        l.words[i].style.opacity = (0.12 + o * 0.88).toFixed(3);
      }
    });
  }

  /* ---------- Prints: faded until they reach the light ---------- */
  var prints = [].slice.call(root.querySelectorAll('.tch-print'));
  prints.forEach(function (fig, i) {
    var img = fig.querySelector('img');
    var n = photoIndex(fileOf(img.getAttribute('src')));
    fig.style.setProperty('--tch-tilt', (i % 2 ? 1 : -1) * (0.6 + (i * 0.37) % 1) + 'deg');
    if (n >= 0) {
      fig.style.cursor = 'zoom-in';
      fig.addEventListener('click', function () { openBox(n); });
    }
  });

  if ('IntersectionObserver' in window) {
    var light = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.target.classList.toggle('is-lit', e.isIntersecting); });
    }, { rootMargin: '-28% 0px -28% 0px' });
    prints.forEach(function (el) { light.observe(el); });
  }

  /* ---------- Scroll-linked pieces ---------- */
  var walls = [].slice.call(root.querySelectorAll('[data-wall]'));
  var strip = $('tchStrip'), stripTrack = $('tchStripTrack');
  var stripCards = [], stripLast = 0, stripSway = 0;
  var hourHand = $('tchHourHand'), minHand = $('tchMinHand');

  function paintPieces() {
    var hours = 5 + (scrollY / maxScroll) * 19;
    hourHand.setAttribute('transform', 'rotate(' + (hours * 30).toFixed(1) + ')');
    minHand.setAttribute('transform', 'rotate(' + ((hours % 1) * 360).toFixed(1) + ')');
    if (calm) return;

    walls.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      var p = clamp((vh - r.top) / (vh + r.height * 0.4), 0, 1);
      el.style.setProperty('--tch-inset', ((1 - clamp(p * 1.6, 0, 1)) * 10).toFixed(2) + '%');
      el.style.setProperty('--tch-zoom', (1.12 - p * 0.12).toFixed(3));
      el.style.setProperty('--tch-grey', (1 - clamp((p - 0.35) / 0.4, 0, 1)).toFixed(3));
    });

    if (strip) {
      var sr = strip.getBoundingClientRect();
      if (sr.bottom > 0 && sr.top < vh) {
        var travel = Math.max(0, stripTrack.scrollWidth - vw);
        var sp = clamp(-sr.top / Math.max(1, sr.height - vh), 0, 1);
        var x = -sp * travel;
        stripSway = clamp(stripSway * 0.6 + (x - stripLast) * 0.25, -9, 9);
        stripLast = x;
        stripTrack.style.transform = 'translateX(' + x.toFixed(1) + 'px)';
        stripCards.forEach(function (c, i) {
          c.style.transform = 'rotate(' + (stripSway * (0.8 + (i % 3) * 0.15)).toFixed(2) + 'deg)';
          var cr = c.getBoundingClientRect();
          var mid = cr.left + cr.width / 2;
          c.classList.toggle('is-lit', mid > vw * 0.25 && mid < vw * 0.75);
        });
      }
    }
  }

  var ticking = false;
  function tick() {
    ticking = false;
    scrollY = window.pageYOffset;
    paintAir();
    paintLines();
    paintPieces();
  }
  function requestTick() {
    if (!ticking) { ticking = true; requestAnimationFrame(tick); }
  }
  window.addEventListener('scroll', requestTick, { passive: true });

  var resizeTimer;
  function remeasure() { measure(); layoutThread(); requestTick(); }
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(remeasure, 120);
  });
  window.addEventListener('load', remeasure);
  if (window.ResizeObserver) new ResizeObserver(function () { measure(); requestTick(); }).observe(root);

  /* Fade-ups and struck words */
  var rvEls = [].slice.call(root.querySelectorAll('.tch-rv, .tch-struck'));
  if ('IntersectionObserver' in window && !calm) {
    var rv = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); rv.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    rvEls.forEach(function (el) { rv.observe(el); });
  } else {
    rvEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* Smooth jumps for in-page links */
  root.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  });

  /* ---------- Entrance: prints pegged on a red thread ---------- */
  var threadPicks = ['img_9338', 'img_8601', 'img_9264', 'img_9390', 'img_8652', 'img_9405', 'circle-of-friends', 'img_9314', 'city-lanterns', 'img_9347', 'img_8602', 'img_9380'];
  var thread = $('tchThread'), threadPath = $('tchThreadPath'), printsBox = $('tchPrints'), meltClock = $('tchMeltClock');
  var pegs = [];
  var tw = 0, th = 0, pw = 170, spacing = 240, loop = 2880;
  var offset = 0, offsetVel = 0, dragging = false, dragged = false, startX = 0, lastX = 0, threadVisible = true;

  threadPicks.forEach(function (f, i) {
    var n = photoIndex(f), p = photos[n];
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'tch-peg';
    b.setAttribute('aria-label', 'Open photograph: ' + p.a);
    b.innerHTML = '<span class="tch-peg-paper"><img draggable="false" alt="" src="' + thumb(f) + '"></span>';
    b.addEventListener('click', function () { if (!dragged) openBox(n); });
    printsBox.appendChild(b);
    pegs.push({ el: b, angle: 0, spin: 0, seed: i * 1.7 });
  });

  function threadY(x) {
    var u = x / tw;
    return th * (0.15 - 0.05 * u) + th * 0.25 * 4 * u * (1 - u);
  }
  function layoutThread() {
    tw = thread.clientWidth; th = thread.clientHeight;
    pw = clamp(tw * 0.12, 104, 188);
    spacing = Math.max(pw * 1.45, (tw + pw * 2) / pegs.length);
    loop = spacing * pegs.length;
    printsBox.style.setProperty('--tch-pw', pw + 'px');
    threadPath.parentNode.setAttribute('viewBox', '0 0 ' + tw + ' ' + th);
    var d = 'M' + (-20) + ' ' + threadY(-20).toFixed(1);
    for (var x = 0; x <= tw + 20; x += 20) d += ' L' + x + ' ' + threadY(x).toFixed(1);
    threadPath.setAttribute('d', d);
    var cx = tw * (tw < 700 ? 0.82 : 0.76), cw = meltClock.getBoundingClientRect().width || 90;
    meltClock.style.left = (cx - cw / 2) + 'px';
    meltClock.style.top = (threadY(cx) - cw * 0.06) + 'px';
    drawThread();
  }
  function drawThread() {
    pegs.forEach(function (p, i) {
      var x = ((i * spacing + offset) % loop + loop) % loop - pw;
      var px = x + pw / 2;
      var slope = Math.atan2(threadY(px + 1) - threadY(px - 1), 2) * 180 / Math.PI;
      p.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + (threadY(px) + 2).toFixed(1) + 'px) rotate(' + (p.angle + slope * 0.4).toFixed(2) + 'deg)';
    });
  }

  thread.addEventListener('pointerdown', function (e) {
    dragging = true; dragged = false; startX = lastX = e.clientX; offsetVel = 0;
  });
  window.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    if (!dragged && Math.abs(e.clientX - startX) > 6) { dragged = true; thread.classList.add('is-drag'); }
    if (dragged) {
      var d = e.clientX - lastX;
      offset += d; offsetVel = d; lastX = e.clientX;
    }
  });
  function threadUp() {
    dragging = false; thread.classList.remove('is-drag');
    setTimeout(function () { dragged = false; }, 0);
  }
  window.addEventListener('pointerup', threadUp);
  window.addEventListener('pointercancel', threadUp);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { threadVisible = es[0].isIntersecting; }).observe(thread);
  }
  var windT = 0;
  function threadLoop() {
    if (threadVisible) {
      windT += 0.016;
      if (!dragging) {
        offsetVel *= 0.95;
        offset += offsetVel + (calm ? 0 : 0.22);
      }
      pegs.forEach(function (p) {
        var target = clamp(-offsetVel * 1.4, -16, 16) + (calm ? 0 : Math.sin(windT * 0.9 + p.seed) * 1.6);
        p.spin = (p.spin + (target - p.angle) * 0.05) * 0.9;
        p.angle += p.spin;
      });
      drawThread();
    }
    requestAnimationFrame(threadLoop);
  }

  /* ---------- Our season: prints travel along a thread ---------- */
  ['img_9390', 'img_8644', 'img_9305', 'img_9258', 'img_9273', 'img_9311', 'img_8601', 'img_9267', 'img_9346', 'img_9415', 'img_9283', 'img_9400'].forEach(function (f) {
    var i = photoIndex(f);
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'tch-strip-card';
    b.setAttribute('aria-label', 'Open photograph: ' + photos[i].a);
    b.innerHTML = '<img alt="" loading="lazy" decoding="async" src="' + thumb(f) + '">';
    b.addEventListener('click', function () { openBox(i); });
    stripTrack.appendChild(b);
    stripCards.push(b);
  });

  /* ---------- Words that reveal a photograph ---------- */
  var peekCard = $('tchPeekCard'), peekImg = peekCard.querySelector('img');
  function showPeek(btn, x, y) {
    peekImg.src = thumb(btn.getAttribute('data-peek'));
    peekCard.classList.add('is-on');
    movePeek(x, y);
  }
  function movePeek(x, y) {
    var w = peekCard.offsetWidth, h = peekCard.offsetHeight;
    var px = clamp(x + 24, 12, vw - w - 12);
    var py = clamp(y - h - 24, 12, vh - h - 12);
    peekCard.style.transform = 'translate(' + px + 'px,' + py + 'px)';
  }
  function hidePeek() { peekCard.classList.remove('is-on'); }
  [].forEach.call(root.querySelectorAll('.tch-peek'), function (b) {
    b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') showPeek(b, e.clientX, e.clientY); });
    b.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') movePeek(e.clientX, e.clientY); });
    b.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') hidePeek(); });
    b.addEventListener('focus', function () { var r = b.getBoundingClientRect(); showPeek(b, r.left, r.top); });
    b.addEventListener('blur', hidePeek);
    b.addEventListener('click', function () { hidePeek(); openBox(photoIndex(b.getAttribute('data-peek'))); });
  });
  window.addEventListener('scroll', hidePeek, { passive: true });

  /* ---------- The archive: every photograph not already shown above ---------- */
  var grid = $('tchGrid'), countEl = $('tchCount');
  var boxList = [];
  var cursor = $('tchCursor');

  function shownAbove() {
    var used = {}, archive = $('tch-moments');
    [].forEach.call(root.querySelectorAll('img, video, [data-peek]'), function (el) {
      if (!(el.compareDocumentPosition(archive) & Node.DOCUMENT_POSITION_FOLLOWING)) return;
      var f = el.getAttribute('data-peek') || fileOf(el.getAttribute('src') || el.getAttribute('poster'));
      if (f) used[f] = true;
    });
    return used;
  }

  function renderGrid() {
    var used = shownAbove();
    grid.textContent = '';
    boxList = [];
    photos.forEach(function (p, i) {
      if (used[p.f]) return;
      boxList.push(i);
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tch-shot';
      b.setAttribute('aria-label', 'Open photograph: ' + p.a);
      b.innerHTML = '<img alt="" loading="lazy" decoding="async" width="' + p.w + '" height="' + p.h + '" src="' + thumb(p.f) + '">';
      b.addEventListener('click', function () { openBox(i, true); });
      if (fineHover) {
        b.addEventListener('pointerenter', function () { cursor.classList.add('is-on'); });
        b.addEventListener('pointerleave', function () { cursor.classList.remove('is-on'); });
      }
      grid.appendChild(b);
    });
    countEl.textContent = boxList.length;
  }

  if (fineHover) {
    window.addEventListener('pointermove', function (e) {
      cursor.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)';
    }, { passive: true });
  }

  /* ---------- Photograph viewer ---------- */
  var box = $('tchBox'), boxImg = $('tchBoxImg');
  var viewList = [], viewPos = 0;

  function showShot() {
    var p = photos[viewList[viewPos]];
    boxImg.src = large(p.f);
    boxImg.alt = p.a;
    [viewPos + 1, viewPos - 1].forEach(function (n) {
      var q = photos[viewList[(n + viewList.length) % viewList.length]];
      new Image().src = large(q.f);
    });
  }
  function openBox(index, fromGrid) {
    if (index < 0) return;
    viewList = fromGrid ? boxList.slice() : photos.map(function (_, i) { return i; });
    viewPos = Math.max(0, viewList.indexOf(index));
    showShot();
    cursor.classList.remove('is-on');
    box.showModal();
  }
  function step(d) {
    viewPos = (viewPos + d + viewList.length) % viewList.length;
    showShot();
  }
  $('tchPrev').addEventListener('click', function () { step(-1); });
  $('tchNext').addEventListener('click', function () { step(1); });
  box.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  });
  var swipeX = null;
  box.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') swipeX = e.clientX; });
  box.addEventListener('pointerup', function (e) {
    if (swipeX === null) return;
    var d = e.clientX - swipeX; swipeX = null;
    if (Math.abs(d) > 50) step(d < 0 ? 1 : -1);
  });

  /* Dialog close buttons and clicking the backdrop */
  [box, $('tchReader')].forEach(function (dlg) {
    dlg.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]') || e.target === dlg) dlg.close();
    });
  });

  /* ---------- The whole poem, in one quiet column ---------- */
  var reader = $('tchReader'), readerText = $('tchReaderText');
  [].forEach.call(root.querySelectorAll('[data-stanza]'), function (sec) {
    var p = document.createElement('p');
    p.className = 'tch-reader-stanza';
    [].forEach.call(sec.querySelectorAll('.tch-line'), function (l) {
      var text = l.textContent.replace(/\s+/g, ' ').trim();
      if (l.hasAttribute('data-join') && p.lastChild) { p.lastChild.textContent += ' ' + text; return; }
      var s = document.createElement('span');
      s.textContent = text;
      p.appendChild(s);
    });
    readerText.appendChild(p);
  });
  [].forEach.call(root.querySelectorAll('[data-read-whole]'), function (b) {
    b.addEventListener('click', function () { reader.showModal(); reader.scrollTop = 0; });
  });

  /* ---------- Film slot: wakes up by itself once the video file exists ---------- */
  var video = $('tchVideo'), soon = $('tchFilmSoon'), playBtn = $('tchFilmPlay');
  var videoSource = video.querySelector('source');

  video.addEventListener('loadedmetadata', function () {
    soon.hidden = true;
    video.hidden = false;
    playBtn.hidden = false;
  });
  videoSource.addEventListener('error', function () { soon.hidden = false; });
  playBtn.addEventListener('click', function () {
    video.controls = true;
    playBtn.hidden = true;
    video.play();
  });
  video.addEventListener('ended', function () { playBtn.hidden = false; video.controls = false; });

  function loadFilm() {
    videoSource.src = videoSource.getAttribute('data-src');
    video.load();
  }
  if ('IntersectionObserver' in window) {
    var filmWatch = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { loadFilm(); filmWatch.disconnect(); }
    }, { rootMargin: '600px 0px' });
    filmWatch.observe($('tchFilm'));
  } else {
    loadFilm();
  }

  /* ---------- The shore: ink lines that answer a touch ---------- */
  var ocean = $('tchOcean'), waves = $('tchWaves'), wctx = waves.getContext('2d');
  var wW = 0, wH = 0, ripples = [], oceanVisible = false, waveT = 0, waveCount = 9;

  function sizeWaves() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    wW = waves.clientWidth; wH = waves.clientHeight;
    waves.width = wW * dpr; waves.height = wH * dpr;
    wctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function waveY(x, l) {
    var base = wH * (0.18 + l * 0.085);
    var y = base + Math.sin(x * 0.005 + waveT * (0.6 + l * 0.05) + l * 0.9) * (6 + l * 1.4) + Math.sin(x * 0.013 - waveT * 0.4 + l) * 3;
    for (var i = 0; i < ripples.length; i++) {
      var r = ripples[i], age = waveT - r.t;
      var dist = Math.abs(x - r.x) - age * 100;
      y -= Math.exp(-dist * dist / 4200) * 30 * Math.exp(-age * 0.7) * (1 - l * 0.06);
    }
    return y;
  }
  function drawWaves() {
    wctx.clearRect(0, 0, wW, wH);
    for (var l = 0; l < waveCount; l++) {
      wctx.beginPath();
      for (var x = 0; x <= wW + 10; x += 10) {
        if (x === 0) wctx.moveTo(x, waveY(x, l)); else wctx.lineTo(x, waveY(x, l));
      }
      wctx.strokeStyle = l === 0 ? 'rgba(168,51,43,0.75)' : 'rgba(42,37,34,' + (0.5 - l * 0.045).toFixed(3) + ')';
      wctx.lineWidth = l === 0 ? 1.4 : 1;
      wctx.stroke();
    }
  }
  function waveLoop() {
    if (oceanVisible) {
      waveT += 0.016;
      ripples = ripples.filter(function (r) { return waveT - r.t < 7; });
      drawWaves();
    }
    requestAnimationFrame(waveLoop);
  }
  ocean.addEventListener('pointerdown', function (e) {
    if (e.target.closest('figure')) return;
    ripples.push({ x: e.clientX, t: waveT });
    if (ripples.length > 6) ripples.shift();
    if (calm) drawWaves();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      oceanVisible = es[0].isIntersecting && !calm;
      if (es[0].isIntersecting) { sizeWaves(); drawWaves(); }
    }).observe(ocean);
  }
  window.addEventListener('resize', function () { sizeWaves(); drawWaves(); });

  /* ---------- Start ---------- */
  $('tchYear').textContent = new Date().getFullYear();
  renderGrid();
  measure();
  layoutThread();
  tick();
  threadLoop();
  waveLoop();

  var loader = $('tchLoader'), heroEl = root.querySelector('.tch-hero');
  function wake() {
    loader.classList.add('is-gone');
    heroEl.classList.add('is-awake');
  }
  if (calm) wake(); else setTimeout(wake, 1500);
})();
