/* The Good Life coach, phase 1.
   A small panel on every page with prepared notes in David's voice (from _data/coach.yml):
   a welcome, starter questions for this page, and the four "where are you?" doors.
   Answers can be read aloud with the browser's own voice (the one chosen in "Listen to this page").
   Nothing is sent anywhere. The chosen door is remembered for this visit only. */
(function () {
  var root = document.querySelector('.coach');
  if (!root) return;
  var data; try { data = JSON.parse(root.querySelector('.coach-data').textContent); } catch (e) { return; }
  var base = root.getAttribute('data-base') || '/';
  var toggle = root.querySelector('.coach-toggle'), panel = root.querySelector('.coach-panel');
  var log = root.querySelector('.coach-log'), asks = root.querySelector('.coach-asks');
  var aloud = root.querySelector('.coach-aloud input'), closeBtn = root.querySelector('.coach-close');
  var synth = window.speechSynthesis;
  var DOOR = 'star-raft-coach-door', PREF = 'star-raft-coach';
  var started = false;

  function url(h) { return h ? base.replace(/\/$/, '') + h : ''; }
  function get(k, store) { try { return (store || sessionStorage).getItem(k); } catch (e) { return null; } }
  function set(k, v, store) { try { (store || sessionStorage).setItem(k, v); } catch (e) {} }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }

  if (!synth) aloud.parentNode.hidden = true;
  aloud.checked = get(PREF, localStorage) === 'aloud';
  aloud.addEventListener('change', function () { set(PREF, aloud.checked ? 'aloud' : '', localStorage); if (!aloud.checked && synth) synth.cancel(); });

  /* ---- speaking, with the voice and speed chosen in "Listen to this page" ---- */
  function speak(text) {
    if (!synth) return;
    synth.cancel();
    var u = new SpeechSynthesisUtterance(text), pref = {};
    try { pref = JSON.parse(localStorage.getItem('star-raft-listen')) || {}; } catch (e) {}
    var name = (pref.voice || '').replace(/^sys:/, '');
    var v = synth.getVoices().filter(function (x) { return x.name === name; })[0]
         || synth.getVoices().filter(function (x) { return /^en/i.test(x.lang) && x.localService; })[0];
    if (v) u.voice = v;
    u.rate = parseFloat(pref.rate) || 1;
    synth.speak(u);
  }

  /* ---- the conversation ---- */
  function say(text, href, label) {
    var b = el('div', 'coach-msg from-coach');
    b.appendChild(el('p', '', text));
    var row = el('p', 'coach-msg-tools');
    if (href) { var a = el('a', 'coach-go', label ? 'Go to: ' + label : 'Read more'); a.href = url(href); row.appendChild(a); }
    if (synth) {
      var h = el('button', 'coach-hear', 'Hear it'); h.type = 'button';
      h.addEventListener('click', function () { speak(text); });
      row.appendChild(h);
    }
    if (row.childNodes.length) b.appendChild(row);
    log.appendChild(b);
    log.scrollTop = log.scrollHeight;
    if (aloud.checked) speak(text);
  }
  function asked(q) { log.appendChild(el('div', 'coach-msg from-you', q)); }

  function group(title, prompts) {
    if (!prompts || !prompts.length) return;
    var g = el('div', 'coach-group');
    g.appendChild(el('p', 'coach-group-head', title));
    prompts.forEach(function (p) {
      var b = el('button', 'coach-ask', p.q); b.type = 'button';
      b.addEventListener('click', function () { asked(p.q); say(p.a, p.href, p.label); b.classList.add('done'); });
      g.appendChild(b);
    });
    asks.appendChild(g);
  }
  function doors() {
    var g = el('div', 'coach-group coach-doors');
    g.appendChild(el('p', 'coach-group-head', 'Where are you in the journey?'));
    var cur = get(DOOR);
    data.doors.forEach(function (d) {
      var b = el('button', 'coach-ask coach-door' + (cur === d.key ? ' current' : ''), d.label); b.type = 'button';
      b.addEventListener('click', function () { choose(d.key, true); });
      g.appendChild(b);
    });
    asks.appendChild(g);
  }
  function draw() {
    asks.textContent = '';
    var k = get(DOOR), note = k && data.notes[k];
    var step = document.querySelector('.boat-no');
    group(step ? 'About this step' : 'About this page', data.page && data.page.prompts);
    if (note) group('For where you are', note.prompts);
    doors();
  }
  function choose(key, talk) {
    set(DOOR, key);
    var d = data.doors.filter(function (x) { return x.key === key; })[0], note = data.notes[key];
    if (talk && d) { asked(d.label); }
    if (note) {
      var here = d && location.pathname.replace(/\/$/, '') === url(d.href).replace(/\/$/, '');
      say(note.intro, here ? '' : d && d.href, d && d.sub ? capital(d.sub) : '');
    }
    draw();
  }
  function capital(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function start() {
    if (started) return; started = true;
    say(data.page && data.page.intro || 'Hello.');
    draw();
  }

  /* ---- opening and closing ---- */
  function open(focus) {
    start();
    panel.hidden = false; toggle.setAttribute('aria-expanded', 'true'); root.classList.add('open');
    if (focus !== false) { var f = asks.querySelector('.coach-ask'); if (f) f.focus(); }
  }
  function close() {
    panel.hidden = true; toggle.setAttribute('aria-expanded', 'false'); root.classList.remove('open');
    if (synth) synth.cancel();
    toggle.focus();
  }
  toggle.addEventListener('click', function () { panel.hidden ? open() : close(); });
  closeBtn.addEventListener('click', close);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) close(); });
  window.SRCoach = { open: open, choose: function (k) { open(false); choose(k, true); } };

  /* ---- a door chosen on the home page arrives as #coach-<door> ---- */
  var m = /^#coach-([a-z]+)$/.exec(location.hash);
  if (m && data.notes[m[1]]) {
    set(DOOR, m[1]);
    history.replaceState(null, '', location.pathname + location.search);
    started = true; open(false);
    var d = data.doors.filter(function (x) { return x.key === m[1]; })[0];
    asked(d.label); say(data.notes[m[1]].intro); draw();
  }
})();
