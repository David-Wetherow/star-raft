/* Listen to this page: the browser's own voices now, David's recorded voice when a page has `audio:`. */
(function () {
  var box = document.querySelector('.listen');
  if (!box) return;
  var synth = window.speechSynthesis;
  var audioSrc = box.getAttribute('data-audio');
  if (!synth && !audioSrc) return;
  box.hidden = false;

  var play = box.querySelector('.listen-play'), stop = box.querySelector('.listen-stop');
  var label = box.querySelector('.listen-label');
  var vSel = box.querySelector('.listen-voice'), rSel = box.querySelector('.listen-rate');
  var KEY = 'star-raft-listen';
  var pref = {}; try { pref = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ voice: vSel.value, rate: rSel.value })); } catch (e) {} }
  if (pref.rate) rSel.value = pref.rate;

  var voices = [];
  function loadVoices() {
    if (!synth) return;
    var all = synth.getVoices().filter(function (v) { return /^en/i.test(v.lang); });
    if (!all.length) return;
    voices = all;
    Array.prototype.slice.call(vSel.querySelectorAll('option[data-sys]')).forEach(function (o) { o.remove(); });
    // Prefer Canadian, British, then other English voices
    all.sort(function (a, b) { return rank(a) - rank(b); });
    all.forEach(function (v, i) {
      var o = document.createElement('option');
      o.value = 'sys:' + v.name; o.textContent = v.name.replace(/Microsoft |Google /, '') + ' (' + v.lang + ')';
      o.setAttribute('data-sys', ''); vSel.appendChild(o);
    });
    var want = pref.voice || (audioSrc ? 'david' : 'sys:' + all[0].name);
    if (vSel.querySelector('option[value="' + CSS.escape(want) + '"]:not([disabled])')) vSel.value = want;
    else vSel.value = 'sys:' + all[0].name;
  }
  function rank(v) { return /en-CA/i.test(v.lang) ? 0 : /en-GB/i.test(v.lang) ? 1 : /natural|online/i.test(v.name) ? 2 : 3; }
  if (synth) { loadVoices(); synth.onvoiceschanged = loadVoices; }
  if (audioSrc && !pref.voice) vSel.value = 'david';

  // What to read: headings, paragraphs, list items, table cells and hull titles in <main>, skipping form controls.
  function blocks() {
    var main = document.querySelector('main');
    var els = main.querySelectorAll('h1, h2, h3, h4, p, li, td, th, blockquote, .pebble-title, figcaption, .workbook label');
    return Array.prototype.filter.call(els, function (el) {
      if (el.closest('.listen, .wb-print-sheet, .pebble-item.is-story, [hidden], button')) return false;
      if (el.matches('p, li, td') && el.parentElement.closest('li, blockquote, td')) return false; // avoid reading nested twice
      return el.offsetParent !== null && el.textContent.trim();
    });
  }

  var queue = [], idx = 0, playing = false, audio = null, current = null;
  function mark(el) { if (current) current.classList.remove('is-reading'); current = el; if (el) { el.classList.add('is-reading'); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
  function setState(on) {
    playing = on; play.setAttribute('aria-pressed', on ? 'true' : 'false');
    label.textContent = on ? 'Pause' : (idx > 0 && idx < queue.length ? 'Carry on listening' : 'Listen to this page');
    stop.hidden = !on && !(idx > 0 && idx < queue.length) && !(audio && audio.currentTime > 0);
  }
  function speakNext() {
    if (!playing) return;
    if (idx >= queue.length) { mark(null); idx = 0; setState(false); return; }
    var el = queue[idx];
    var u = new SpeechSynthesisUtterance(el.innerText.replace(/\s+/g, ' ').trim());
    var v = voices.filter(function (x) { return 'sys:' + x.name === vSel.value; })[0];
    if (v) { u.voice = v; u.lang = v.lang; }
    u.rate = parseFloat(rSel.value);
    u.onend = function () { if (playing) { idx++; speakNext(); } };
    mark(el); synth.speak(u);
  }
  function stopAll() {
    playing = false; if (synth) synth.cancel();
    if (audio) { audio.pause(); audio.currentTime = 0; }
    idx = 0; mark(null); setState(false);
  }

  play.addEventListener('click', function () {
    if (vSel.value === 'david' && audioSrc) {
      if (!audio) { audio = new Audio(audioSrc); audio.onended = function () { setState(false); }; }
      audio.playbackRate = parseFloat(rSel.value);
      if (playing) { audio.pause(); setState(false); } else { audio.play(); setState(true); }
      return;
    }
    if (playing) { playing = false; synth.cancel(); setState(false); return; } // pause = stop after this block, resume from it
    if (!queue.length || idx === 0) queue = blocks();
    setState(true); speakNext();
  });
  stop.addEventListener('click', stopAll);
  vSel.addEventListener('change', function () { save(); stopAll(); });
  rSel.addEventListener('change', function () { save(); if (audio) audio.playbackRate = parseFloat(rSel.value); });
  window.addEventListener('pagehide', function () { if (synth) synth.cancel(); });
})();
