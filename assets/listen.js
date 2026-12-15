/* Listen to this page.
   Reads <main> top to bottom, word by word, with a highlight on the word being spoken.
   Uses the browser's own voices; pages with `audio:` in front matter can also play David's recording.
   The player sticks under the header. It can pause after each step, and it pauses itself
   when someone clicks into a box to write, so people can listen, think and answer. */
(function () {
  var box = document.querySelector('.listen');
  if (!box) return;
  var synth = window.speechSynthesis;
  var audioSrc = box.getAttribute('data-audio');
  if (!synth && !audioSrc) return;
  box.hidden = false;

  var $ = function (s) { return box.querySelector(s); };
  var play = $('.listen-play'), stop = $('.listen-stop'), back = $('.listen-back'), next = $('.listen-next');
  var label = $('.listen-label'), where = $('.listen-where');
  var vSel = $('.listen-voice'), rSel = $('.listen-rate'), stepBox = $('.listen-steps input');
  var main = document.querySelector('main');
  var hasHL = !!(window.CSS && CSS.highlights && window.Highlight);

  /* ---- keep the player tucked under the sticky header ---- */
  var header = document.querySelector('.site-header');
  function setHdr() { document.documentElement.style.setProperty('--hdr', (header ? header.offsetHeight : 0) + 'px'); }
  setHdr(); window.addEventListener('resize', setHdr);
  if (window.ResizeObserver && header) new ResizeObserver(setHdr).observe(header);

  /* ---- preferences ---- */
  var KEY = 'star-raft-listen', pref = {};
  try { pref = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ voice: vSel.value, rate: rSel.value, steps: pref.steps })); } catch (e) {} }
  if (pref.rate) rSel.value = pref.rate;
  var stepsDefault = box.getAttribute('data-steps') === 'on';
  stepBox.checked = pref.steps && pref.steps[location.pathname] !== undefined ? pref.steps[location.pathname] : stepsDefault;
  stepBox.addEventListener('change', function () { pref.steps = pref.steps || {}; pref.steps[location.pathname] = stepBox.checked; save(); });

  /* ---- voices: local voices first (they report each word, so the highlight can follow) ---- */
  var voices = [];
  function rank(v) { return (v.localService ? 0 : 10) + (/en-CA/i.test(v.lang) ? 0 : /en-GB/i.test(v.lang) ? 1 : 2); }
  function loadVoices() {
    if (!synth) return;
    var all = synth.getVoices().filter(function (v) { return /^en/i.test(v.lang); });
    if (!all.length) return;
    all.sort(function (a, b) { return rank(a) - rank(b); });
    voices = all;
    Array.prototype.slice.call(vSel.querySelectorAll('option[data-sys]')).forEach(function (o) { o.remove(); });
    all.forEach(function (v) {
      var o = document.createElement('option');
      o.value = 'sys:' + v.name; o.setAttribute('data-sys', '');
      o.textContent = v.name.replace(/^(Microsoft|Google) /, '') + ' (' + v.lang + ')';
      vSel.appendChild(o);
    });
    var want = pref.voice || (audioSrc ? 'david' : 'sys:' + all[0].name);
    var opt = Array.prototype.filter.call(vSel.options, function (o) { return o.value === want && !o.disabled; })[0];
    vSel.value = opt ? want : 'sys:' + all[0].name;
  }
  if (synth) { loadVoices(); synth.onvoiceschanged = loadVoices; }
  if (audioSrc && !pref.voice) vSel.value = 'david';

  /* ---- what to read: every visible text in <main>, in page order, grouped by its block ---- */
  var SKIP = '.listen, script, style, textarea, select, option, button, input, svg, [hidden], [aria-hidden="true"], .wb-print-sheet, .pebble-item.is-story, .progress-dot, .no-read';
  var BLOCK = 'h1,h2,h3,h4,h5,p,li,dt,dd,td,th,blockquote,figcaption,legend,small,.pebble-title,.pebble-note,label,.hint,summary,div,section,main';
  function visible(el) { return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length); }
  function buildSegments() {
    var segs = [], cur = null;
    var w = document.createTreeWalker(main, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!n.nodeValue.trim()) return NodeFilter.FILTER_SKIP;
        var p = n.parentElement;
        if (!p || p.closest(SKIP) || !visible(p)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var n;
    while ((n = w.nextNode())) {
      var blk = n.parentElement.closest(BLOCK);
      if (!cur || cur.el !== blk) {
        if (cur) finish(cur);
        cur = { el: blk, text: '', map: [], step: /^H[1-3]$/.test(blk.tagName) };
        segs.push(cur);
      }
      var v = n.nodeValue;
      for (var i = 0; i < v.length; i++) {
        var c = v[i];
        if (/\s/.test(c)) { if (!cur.text || cur.text.slice(-1) === ' ') continue; c = ' '; }
        cur.text += c; cur.map.push([n, i]);
      }
      if (cur.text && cur.text.slice(-1) !== ' ') { cur.text += ' '; cur.map.push([n, v.length]); }
    }
    if (cur) finish(cur);
    return segs.filter(function (s) { return s.text; });
  }
  function finish(s) { s.text = s.text.replace(/ +$/, ''); s.map.length = s.text.length; }

  /* ---- highlight ---- */
  var curEl = null;
  function markBlock(el) {
    if (curEl) curEl.classList.remove('is-reading');
    curEl = el;
    if (!el) return;
    el.classList.add('is-reading');
    if (window.SRPresent && window.SRPresent.isOn()) { window.SRPresent.reveal(el); return; } // presentation view: turn to the panel instead of scrolling
    var r = el.getBoundingClientRect(), top = box.getBoundingClientRect().bottom + 10;
    if (r.top < top || r.bottom > window.innerHeight - 30) {
      window.scrollTo({ top: window.scrollY + r.top - top - 40, behavior: 'smooth' });
    }
  }
  function markWord(seg, start) {
    if (!hasHL) return;
    if (start == null) { CSS.highlights.delete('sr-word'); return; }
    var m = /\S+/.exec(seg.text.slice(start));
    if (!m) return;
    var s = start + m.index, e = s + m[0].length - 1;
    var a = seg.map[s], b = seg.map[e];
    if (!a || !b) return;
    try {
      var rg = new Range(); rg.setStart(a[0], a[1]); rg.setEnd(b[0], b[1] + 1);
      CSS.highlights.set('sr-word', new Highlight(rg));
    } catch (err) {}
  }

  /* ---- player state ---- */
  var segs = [], idx = 0, offset = 0, lastWord = 0, playing = false, started = false, token = 0, audio = null;

  function stepTitle(i) {
    for (var j = Math.min(i, segs.length - 1); j >= 0; j--) if (segs[j].step) return segs[j].text;
    return '';
  }
  function stepCount() { return segs.filter(function (s) { return s.step && s.el.tagName !== 'H1'; }).length; }
  function stepNo(i) { var n = 0; for (var j = 0; j <= i && j < segs.length; j++) if (segs[j].step && segs[j].el.tagName !== 'H1') n++; return n; }

  function ui() {
    play.setAttribute('aria-pressed', playing ? 'true' : 'false');
    box.classList.toggle('is-active', started);
    document.body.classList.toggle('is-listening', started);
    label.textContent = playing ? 'Pause' : started ? 'Carry on' : 'Listen to this page';
    stop.hidden = back.hidden = next.hidden = !started;
    if (started && segs.length) {
      var t = stepTitle(idx), n = stepCount();
      where.textContent = t ? (n > 1 && stepNo(idx) ? 'Step ' + stepNo(idx) + ' of ' + n + ': ' : '') + t.replace(/^\d+\s+/, '') : '';
    } else where.textContent = '';
  }

  function speak() {
    if (!playing) return;
    if (idx >= segs.length) { stopAll(); return; }
    var seg = segs[idx], my = ++token;
    var text = seg.text.slice(offset);
    var u = new SpeechSynthesisUtterance(text);
    var v = voices.filter(function (x) { return 'sys:' + x.name === vSel.value; })[0];
    if (v) { u.voice = v; u.lang = v.lang; }
    u.rate = parseFloat(rSel.value);
    var base = offset;
    lastWord = offset;
    u.onboundary = function (e) {
      if (my !== token || e.name && e.name !== 'word') return;
      lastWord = base + e.charIndex; markWord(seg, lastWord);
    };
    u.onend = function () {
      if (my !== token || !playing) return;
      markWord(null); idx++; offset = 0;
      if (idx < segs.length && segs[idx].step && stepBox.checked && segs[idx].el.tagName !== 'H1' && idx > 1) {
        playing = false; markBlock(segs[idx].el); ui(); return; // wait at the next step
      }
      speak();
    };
    markBlock(seg.el); markWord(seg, offset); ui();
    synth.speak(u);
  }

  function pause() {
    token++; playing = false;
    if (synth) synth.cancel();
    offset = Math.max(0, lastWord); // carry on from the word we stopped on
    ui();
  }
  function stopAll() {
    token++; playing = false; started = false;
    if (synth) synth.cancel();
    if (audio) { audio.pause(); audio.currentTime = 0; }
    idx = 0; offset = 0; markBlock(null); markWord(null); ui();
  }
  function jump(to) {
    var was = playing; token++; if (synth) synth.cancel();
    idx = Math.max(0, Math.min(segs.length - 1, to)); offset = 0; markWord(null);
    markBlock(segs[idx].el); ui();
    if (was) { playing = true; speak(); }
  }
  // Back/next move a whole step when steps are on, otherwise one section (paragraph, item, heading).
  function prevIndex() {
    if (!stepBox.checked) return idx - 1;
    for (var j = idx - 1; j > 0; j--) if (segs[j].step) return j;
    return 0;
  }
  function nextIndex() {
    if (!stepBox.checked) return idx + 1;
    for (var j = idx + 1; j < segs.length; j++) if (segs[j].step) return j;
    return segs.length - 1;
  }

  play.addEventListener('click', function () {
    if (vSel.value === 'david' && audioSrc) {
      if (!audio) { audio = new Audio(audioSrc); audio.onended = function () { playing = false; started = false; ui(); }; }
      audio.playbackRate = parseFloat(rSel.value);
      if (playing) { audio.pause(); playing = false; } else { audio.play(); playing = true; started = true; }
      ui(); return;
    }
    if (playing) { pause(); return; }
    if (!started) { segs = buildSegments(); idx = 0; offset = 0; started = true; }
    playing = true; speak();
  });
  stop.addEventListener('click', stopAll);
  back.addEventListener('click', function () { jump(offset > 0 ? idx : prevIndex()); });
  next.addEventListener('click', function () { jump(nextIndex()); });
  vSel.addEventListener('change', function () { save(); stopAll(); });
  rSel.addEventListener('change', function () { save(); if (audio) audio.playbackRate = parseFloat(rSel.value); if (playing) { pause(); playing = true; speak(); } });

  // Clicking into a box to write pauses the reading.
  main.addEventListener('focusin', function (e) {
    if (playing && e.target.matches('textarea, input, select') && !box.contains(e.target)) pause();
  });
  // While the player is open, clicking on any text moves the reading there.
  main.addEventListener('click', function (e) {
    if (!started || box.contains(e.target) || e.target.closest('a, button, input, textarea, select, label')) return;
    var blk = e.target.closest(BLOCK);
    for (var j = 0; j < segs.length; j++) if (segs[j].el === blk || blk && blk.contains(segs[j].el)) { jump(j); return; }
  });
  window.addEventListener('pagehide', function () { if (synth) synth.cancel(); });
})();
