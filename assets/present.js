/* Presentation view.
   On a wide landscape screen (an iPad on its side, a presentation board, a laptop on a projector) a page can be shown
   as a run of screen-sized panels, like David's slideshow: nothing scrolls, and you move on with a swipe, the arrow
   keys, the space bar, a clicker, or the buttons at the bottom. At the end of a page, "next" goes on to the next page.
   Phones and narrow or portrait screens always scroll as usual.

   How it works: the page is laid out exactly as it always is. We measure it, find places to cut it into panels
   (never through a paragraph, a form question or a boat), then show one slice at a time by sliding the page up
   and clipping away everything above and below that slice. Nothing in the page is moved or rebuilt, so forms,
   checklists, the coach and the read-aloud all work as they do when scrolling.

   The choice is remembered in this browser ("star-raft-present": "on" or "off"). With no choice made, it switches
   on by itself on touch screens that are wide and on their side. ?present=1 or ?present=0 in the address also sets it. */
(function () {
  var KEY = 'star-raft-present', doc = document.documentElement;
  var main = document.querySelector('main'), foot = document.querySelector('.site-footer');
  var header = document.querySelector('.site-header'), bar = document.querySelector('.present-bar');
  if (!main || !bar) return;
  var data = {}; try { data = JSON.parse(document.getElementById('present-data').textContent); } catch (e) {}
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---- the person's choice ---- */
  function pref() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function setPref(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  var q = /[?&]present=([01]|on|off)/.exec(location.search);
  if (q) setPref(q[1] === '1' || q[1] === 'on' ? 'on' : 'off');
  function fits() { var w = window.innerWidth, h = window.innerHeight; return w >= 900 && h >= 520 && w > h * 1.15; }
  function wanted() {
    var p = pref();
    if (p === 'on') return true;
    if (p === 'off') return false;
    return window.matchMedia('(pointer: coarse)').matches && window.matchMedia('(hover: none)').matches;
  }

  /* ---- the page sequence, for going on from the last panel ---- */
  var order = (data.order || []).filter(Boolean).map(function (s) { var i = s.indexOf('|'); return { url: s.slice(0, i), title: s.slice(i + 1) }; });
  var here = -1; order.forEach(function (o, i) { if (o.url === data.here) here = i; });
  function pageUrl(o) { return (data.base || '') + o.url; }
  var prevPage = here > 0 ? order[here - 1] : null, nextPage = here >= 0 && here < order.length - 1 ? order[here + 1] : null;

  /* ---- measuring the page and finding where to cut it ---- */
  var on = false, panels = [0], cur = 0, avail = 600, topY = 0, pad = 14;
  var SKIP = /^(SCRIPT|STYLE|TEMPLATE|LINK|META|BR)$/;
  var WHOLE = /^(IMG|SVG|svg|CANVAS|VIDEO|IFRAME|TEXTAREA|INPUT|SELECT|BUTTON|H1|H2|H3|H4|H5|H6|P|LI|DT|DD|TR|FIGURE|BLOCKQUOTE|PRE|SUMMARY|LABEL)$/;
  function base() { return main.getBoundingClientRect().top; } // main's top, as laid out (we measure with no shift applied)
  function units() {
    var out = [], b = base();
    function visit(el) {
      if (SKIP.test(el.tagName)) return;
      var cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.position === 'fixed' || cs.position === 'absolute') return;
      var r = el.getBoundingClientRect();
      if (r.height < 1 && r.width < 1) return;
      var kids = Array.prototype.filter.call(el.children, function (c) { return !SKIP.test(c.tagName); });
      var top = r.top - b, bot = r.bottom - b;
      if (r.height <= avail || !kids.length || el.classList.contains('raft') || el.classList.contains('present-whole')) {
        // fits on one panel, or can't be split by its parts: keep it whole (a very tall one is cut between lines)
        out.push({ el: el, top: top, bot: bot, tall: r.height > avail, line: parseFloat(cs.lineHeight) || 28, head: /^H[1-6]$/.test(el.tagName) });
        return;
      }
      // too tall: cut between its parts. If the parts sit side by side, the cut still falls between whole rows.
      kids.forEach(visit);
    }
    Array.prototype.forEach.call(main.children, visit);
    if (foot) visit(foot);
    return out.sort(function (a, b) { return a.top - b.top || a.bot - b.bot; });
  }
  function cut() {
    var hh = header ? header.getBoundingClientRect().height : 0;
    topY = hh + pad;
    avail = Math.max(240, window.innerHeight - topY - bar.offsetHeight - 22);
    doc.style.setProperty('--pv', avail + 'px');
    var u = units(); if (!u.length) { panels = [0]; return; }
    var end = 0; u.forEach(function (x) { end = Math.max(end, x.bot); });
    // places we may cut: the top of anything, never through something kept whole
    var cand = [];
    u.forEach(function (x) {
      cand.push(x.top);
      if (x.tall) for (var y = x.top + x.line; y < x.bot; y += x.line) cand.push(y);
    });
    cand = cand.filter(function (y) {
      return !u.some(function (x) { return !x.tall && x.top < y - 1 && x.bot > y + 1; });
    }).sort(function (a, b) { return a - b; });
    // a page can ask for a new panel at a given place: data-panel on any element (for sub-steps)
    var b0 = base(), forced = Array.prototype.map.call(main.querySelectorAll('[data-panel]'), function (el) { return el.getBoundingClientRect().top - b0; })
      .filter(function (y) { return y > u[0].top + 4; }).sort(function (a, b) { return a - b; });
    var out = [], start = u[0].top;
    while (start < end - 4 && out.length < 200) {
      out.push(start);
      var limit = start + avail, pick = null;
      for (var i = 0; i < cand.length; i++) { if (cand[i] > start + 4 && cand[i] <= limit) pick = cand[i]; if (cand[i] > limit) break; }
      var f = forced.filter(function (y) { return y > start + 4 && y <= limit + 1; })[0];
      if (f != null) { start = f; continue; }
      if (limit >= end) break;
      if (pick == null) { pick = limit; } // nothing fits: cut cleanly at the edge
      else {
        // don't leave a heading alone at the foot of a panel: take it on to the next one
        var last = null; u.forEach(function (x) { if (x.bot <= pick + 1 && x.top >= start && (!last || x.bot > last.bot)) last = x; });
        // (unless what follows it is so tall the heading would sit alone on a panel of its own)
        if (last && last.head && last.top > start + 4) {
          var after = null; u.forEach(function (x) { if (!after && x.top >= last.bot - 1 && x.el !== last.el && !last.el.contains(x.el)) after = x; });
          if (!after || after.bot - last.top <= avail) pick = last.top;
        }
      }
      start = pick;
    }
    panels = out.length ? out : [0];
  }

  /* ---- showing one panel ---- */
  function shift(y) {
    var t = Math.round(topY - base0 - y);
    doc.style.setProperty('--pt', t + 'px');
    var lo = Math.max(0, y), hi = panels[cur + 1] != null ? panels[cur + 1] - 3 : 1e6;
    doc.style.setProperty('--pc-top', lo + 'px'); doc.style.setProperty('--pc-bot', hi + 'px');
    if (foot) {
      var f = foot.offsetTop - main.offsetTop; // footer's top within the same frame as main
      doc.style.setProperty('--pf-top', (lo - f) + 'px'); doc.style.setProperty('--pf-bot', (hi - f) + 'px');
    }
  }
  var base0 = 0;
  function measure() {
    doc.classList.add('present-measure');      // lay the page out with no shift and no clip
    window.scrollTo(0, 0);
    base0 = base();
    cut();
    doc.classList.remove('present-measure');
  }
  function show(i, quiet) {
    i = Math.max(0, Math.min(panels.length - 1, i));
    var moved = i !== cur; cur = i;
    var go = function () { shift(panels[cur]); drawBar(); };
    if (moved && !quiet && !reduce.matches) {
      doc.classList.add('present-fade');
      setTimeout(function () { go(); requestAnimationFrame(function () { doc.classList.remove('present-fade'); }); }, 140);
    } else go();
    if (!quiet) { try { sessionStorage.setItem('sr-present-at:' + location.pathname, String(cur)); } catch (e) {} }
  }
  function panelOf(y) { var k = 0; for (var i = 0; i < panels.length; i++) if (panels[i] <= y + 2) k = i; return k; }
  function yOf(el) { var r = el.getBoundingClientRect(); return r.top - (base0 + parseFloat(getComputedStyle(doc).getPropertyValue('--pt') || 0)); }
  function reveal(el) {
    if (!on || !el || !(main.contains(el) || (foot && foot.contains(el)))) return false;
    unscroll();
    var k = panelOf(yOf(el)); if (k !== cur) show(k); return true;
  }
  function next() {
    if (cur < panels.length - 1) return show(cur + 1);
    if (nextPage) location.href = pageUrl(nextPage);
  }
  function prev() {
    if (cur > 0) return show(cur - 1);
    if (prevPage) { try { sessionStorage.setItem('sr-present-at:' + new URL(pageUrl(prevPage), location.href).pathname, 'last'); } catch (e) {} location.href = pageUrl(prevPage); }
  }

  /* ---- the bar at the foot of the screen ---- */
  var bPrev = bar.querySelector('.pb-prev'), bNext = bar.querySelector('.pb-next'), dots = bar.querySelector('.pb-dots'), status = bar.querySelector('.pb-status');
  function drawBar() {
    var atEnd = cur === panels.length - 1, atStart = cur === 0;
    bNext.querySelector('.pb-label').textContent = atEnd ? (nextPage ? 'Next page: ' + nextPage.title : '') : 'Next';
    bNext.disabled = atEnd && !nextPage; bNext.classList.toggle('to-page', atEnd && !!nextPage);
    bPrev.querySelector('.pb-label').textContent = atStart ? (prevPage ? prevPage.title : '') : 'Back';
    bPrev.disabled = atStart && !prevPage;
    if (dots.children.length !== panels.length) {
      dots.innerHTML = '';
      panels.forEach(function (_, i) {
        var d = document.createElement('button'); d.type = 'button'; d.className = 'pb-dot';
        d.setAttribute('aria-label', 'Panel ' + (i + 1) + ' of ' + panels.length);
        d.addEventListener('click', function () { show(i); });
        dots.appendChild(d);
      });
    }
    Array.prototype.forEach.call(dots.children, function (d, i) { d.classList.toggle('current', i === cur); if (i === cur) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); });
    dots.hidden = panels.length < 2;
    status.textContent = 'Panel ' + (cur + 1) + ' of ' + panels.length;
  }
  bNext.addEventListener('click', next);
  bPrev.addEventListener('click', prev);
  bar.querySelector('.pb-off').addEventListener('click', function () { setPref('off'); update(); });
  document.querySelectorAll('[data-present-toggle]').forEach(function (b) {
    b.addEventListener('click', function () { setPref(on ? 'off' : 'on'); update(); var d = b.closest('details'); if (d) d.open = false; });
  });

  /* ---- switching on and off ---- */
  var anchorEl = null;
  function relayout() {
    if (!on) return;
    var keep = anchorEl || null, y0 = keep ? yOf(keep) : null;
    measure();
    var k = keep ? panelOf(yOf(keep)) : Math.min(cur, panels.length - 1);
    cur = -1; show(k, true);
  }
  function startAt() {
    var h = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (h && (main.contains(h))) return panelOf(yOf(h));
    var s = null; try { s = sessionStorage.getItem('sr-present-at:' + location.pathname); } catch (e) {}
    if (s === 'last') { try { sessionStorage.removeItem('sr-present-at:' + location.pathname); } catch (e) {} return panels.length - 1; } // stepping back from the next page lands on this page's end, once
    // Coming in fresh (from the landing page, a link, a boat) always starts at the beginning.
    // Only a reload, or the browser's Back and Forward buttons, picks up where you were.
    var nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
    if (nav.type !== 'reload' && nav.type !== 'back_forward') return 0;
    return s ? Math.min(+s || 0, panels.length - 1) : 0;
  }
  function update() {
    var want = wanted() && fits();
    document.querySelectorAll('[data-present-toggle]').forEach(function (b) { b.setAttribute('aria-pressed', want ? 'true' : 'false'); b.hidden = !fits(); });
    if (want === on) { if (on) relayout(); return; }
    on = want;
    doc.classList.toggle('present', on);
    bar.hidden = !on;
    if (on) { measure(); cur = -1; show(startAt(), true); }
    else { ['--pt', '--pc-top', '--pc-bot', '--pf-top', '--pf-bot', '--pv'].forEach(function (p) { doc.style.removeProperty(p); }); }
  }
  // keep the same words on screen when the page changes size (a form grows, a section opens, the screen turns)
  function noteAnchor() {
    if (!on) return;
    var y = panels[cur], best = null;
    main.querySelectorAll('h1,h2,h3,p,li,label,.hull,.stone,.pebble-item').forEach(function (el) {
      if (best) return; var t = yOf(el); if (t >= y - 2) best = el;
    });
    anchorEl = best;
  }
  var t = null;
  function soon() { clearTimeout(t); t = setTimeout(function () { noteAnchor(); update(); }, 120); }
  window.addEventListener('resize', soon);
  window.addEventListener('orientationchange', soon);
  if (window.ResizeObserver) new ResizeObserver(function () { if (on) soon(); }).observe(main);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (on) { noteAnchor(); relayout(); } });
  window.addEventListener('load', function () { if (on) { noteAnchor(); relayout(); } });

  /* ---- moving through: keys, clickers, swipes, the wheel ---- */
  function typing(el) {
    return el && (/^(INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY|AUDIO|VIDEO)$/.test(el.tagName) || el.isContentEditable);
  }
  function inPanel(el) { return el && el.closest && el.closest('.more-panel, .coach-panel, .listen'); }
  document.addEventListener('keydown', function (e) {
    if (!on || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
    var k = e.key, tgt = e.target;
    if (typing(tgt) || inPanel(tgt) || document.querySelector('details.more[open]')) return;
    if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.shiftKey)) { e.preventDefault(); next(); }
    else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp' || (k === ' ' && e.shiftKey)) { e.preventDefault(); prev(); }
    else if (k === 'Home') { e.preventDefault(); show(0); }
    else if (k === 'End') { e.preventDefault(); show(panels.length - 1); }
  });
  var wheelSum = 0, wheelAt = 0;
  window.addEventListener('wheel', function (e) {
    if (!on || inPanel(e.target) || e.ctrlKey) return;
    e.preventDefault();
    var now = Date.now(); if (now - wheelAt < 550) return;
    wheelSum += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (Math.abs(wheelSum) > 50) { wheelAt = now; if (wheelSum > 0) next(); else prev(); wheelSum = 0; }
  }, { passive: false });
  var tx = null;
  window.addEventListener('touchstart', function (e) {
    if (!on || e.touches.length !== 1 || inPanel(e.target)) { tx = null; return; }
    tx = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), field: typing(e.target) };
  }, { passive: true });
  window.addEventListener('touchmove', function (e) {
    if (on && e.touches.length === 1 && !inPanel(e.target) && !(e.target.tagName === 'TEXTAREA' && e.target.scrollHeight > e.target.clientHeight)) e.preventDefault();
  }, { passive: false });
  window.addEventListener('touchend', function (e) {
    if (!on || !tx) return;
    var c = e.changedTouches[0], dx = c.clientX - tx.x, dy = c.clientY - tx.y, ax = Math.abs(dx), ay = Math.abs(dy);
    var s = tx; tx = null;
    if (Date.now() - s.t > 900 || Math.max(ax, ay) < 55 || (s.field && ax < ay)) return;
    if (ax > ay) { if (dx < 0) next(); else prev(); } else { if (dy < 0) next(); else prev(); }
  }, { passive: true });

  /* ---- the mark and name in the top left (and "The circle (home)") always open the landing page at its start ---- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.brand, a.more-home'); if (!a) return;
    var home = new URL(a.href, location.href).pathname;
    try { sessionStorage.removeItem('sr-present-at:' + home); } catch (x) {}
    if (on && home === location.pathname) { e.preventDefault(); show(0); var d = a.closest('details'); if (d) d.open = false; }
  });

  /* ---- links and focus inside the page land on the right panel ---- */
  document.addEventListener('click', function (e) {
    if (!on) return;
    var a = e.target.closest && e.target.closest('a[href*="#"]'); if (!a) return;
    var u = new URL(a.href, location.href);
    if (u.pathname !== location.pathname || !u.hash) return;
    var el = document.getElementById(decodeURIComponent(u.hash.slice(1)));
    if (el && reveal(el)) { e.preventDefault(); history.replaceState(null, '', u.hash); }
  });
  // the browser scrolls to whatever gets focus (tabbing, a form field): undo that, and turn to its panel instead
  function unscroll() { if (window.scrollY || window.scrollX) window.scrollTo(0, 0); if (document.body.scrollTop) document.body.scrollTop = 0; }
  document.addEventListener('focusin', function (e) {
    if (!on) return;
    unscroll(); reveal(e.target);
    requestAnimationFrame(unscroll);
  });
  window.addEventListener('scroll', function () { if (on) unscroll(); }, true);

  window.SRPresent = { reveal: reveal, isOn: function () { return on; }, next: next, prev: prev };
  update();
})();
