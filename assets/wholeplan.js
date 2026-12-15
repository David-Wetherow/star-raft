/* The whole plan: everything the circle has written on the site, gathered into one plan.
   Print it, download it (a single .html file that opens in any browser and carries the data
   inside it), or open a saved one to bring a circle's plan back into this browser. */
(function () {
  "use strict";
  var PFX = "star-raft-wb:", PLAN = "star-raft-plan-v1", LISTEN = "star-raft-listen";
  var script = document.currentScript;
  var DEFS_URL = script && script.getAttribute("data-defs");
  var defs = null, font = "";
  function get(k) { try { return JSON.parse(SRStore().getItem(k)); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  // David's printing travels inside the plan file, so the PATH sheet looks like his charts wherever it's opened
  function loadFont(d) {
    if (font) return Promise.resolve();
    return fetch((d.base || "") + "/assets/fonts/david-print.woff2").then(function (r) { return r.arrayBuffer(); }).then(function (b) {
      var u = new Uint8Array(b), bin = ""; for (var i = 0; i < u.length; i += 8192) bin += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
      font = "data:font/woff2;base64," + btoa(bin);
    }).catch(function () {});
  }
  function loadDefs() {
    if (defs) return Promise.resolve(defs);
    return fetch(DEFS_URL).then(function (r) { return r.json(); }).then(function (d) { defs = d; return loadFont(d).then(function () { return d; }); });
  }
  function collect() {
    var wb = {};
    var S = SRStore();
    for (var i = 0; i < S.length; i++) {
      var k = S.key(i);
      if (k && k.indexOf(PFX) === 0) wb[k.slice(PFX.length)] = get(k);
    }
    return { kind: "star-raft-whole-plan", version: 1, saved: new Date().toISOString(), plan: get(PLAN), workbooks: wb };
  }
  /* ---- keeping a copy ----
     The site keeps no copy of a plan, so it keeps track of when the circle last kept one of its own
     (downloaded, printed, sent or opened from a file) and when the plan last changed. Nothing here leaves the browser. */
  var META = "star-raft-meta";
  function meta() { return get(META) || {}; }
  function setMeta(m) { try { SRStore().setItem(META, JSON.stringify(m)); } catch (e) {} }
  function answered() { // how many answers the plan holds, roughly: every non-empty field
    var d = collect(), n = 0;
    function count(o) { Object.keys(o || {}).forEach(function (k) { if (has(o[k])) n++; }); }
    count(d.plan && d.plan.fields); Object.keys(d.workbooks).forEach(function (u) { count((d.workbooks[u] || {}).fields); });
    return n;
  }
  function markKept() { var m = meta(); m.kept = new Date().toISOString(); m.keptCount = answered(); m.snooze = 0; setMeta(m); notify(); }
  function markChanged() { var m = meta(); var now = new Date().toISOString(); if (!m.changed || !unsaved(m)) m.firstUnsaved = now; m.changed = now; setMeta(m); }
  function unsaved(m) { m = m || meta(); return !!m.changed && (!m.kept || m.changed > m.kept); }
  // when to remind: some real work since the last copy (five new answers, or half an hour of changes)
  function due() {
    var m = meta(); if (!unsaved(m)) return false;
    var grown = answered() - (m.keptCount || 0), mins = m.firstUnsaved ? (Date.now() - new Date(m.firstUnsaved)) / 60000 : 0;
    if (m.snooze && Date.now() < m.snooze) return false;
    return grown >= 5 || (grown >= 1 && mins >= 30);
  }
  function ago(iso) {
    if (!iso) return "";
    var mins = Math.round((Date.now() - new Date(iso)) / 60000);
    if (mins < 2) return "just now"; if (mins < 60) return mins + " minutes ago";
    var h = Math.round(mins / 60); if (h < 24) return h === 1 ? "an hour ago" : h + " hours ago";
    var dd = Math.round(h / 24); return dd === 1 ? "yesterday" : dd + " days ago";
  }
  function notify() { try { document.dispatchEvent(new CustomEvent("glc-kept-changed")); } catch (e) {} }
  // ask the browser not to clear this site's data on its own (works in some browsers; never a promise)
  function keepInBrowser() { try { if (SRStoreMode() === "device" && navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {} }

  function today() { return new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }); }

  /* ---- the unified plan ----
     One document, in the order of the journey, showing what the circle has actually written so far.
     Where something hasn't been talked about yet, it says so quietly, as a question to carry into the
     next meeting (with a little room to write, when printed). Nothing is scored, and nothing nags. */
  function has(v) { return v != null && String(v).trim() !== ""; }
  function text(v) { return esc(String(v).trim()).replace(/\n/g, "<br>"); }
  function nice(v, type) {
    if (type === "date" && /^\d{4}-\d{2}-\d{2}$/.test(v)) return new Date(v + "T12:00").toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
    if (type === "datetime-local" && /^\d{4}-\d{2}-\d{2}T/.test(v)) return new Date(v).toLocaleString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
    return v;
  }
  // every prompt on a page, in page order, with the part of the step it belongs to
  function prompts(w) {
    var out = (w.prompts || []).map(function (p) { return { p: p, sub: "" }; });
    (w.substeps || []).forEach(function (s) { (s.prompts || []).forEach(function (p) { out.push({ p: p, sub: s.title }); }); });
    return out;
  }
  function question(p) {
    if (p.ask) return p.ask;
    var l = String(p.label || "").trim(), h = String(p.hint || "").trim();
    if (/\?$/.test(l)) return l;
    if (/\?["”’]?$/.test(h) && !/^[“"]/.test(h)) return l + ": " + h;
    return l;
  }
  // Each group of questions (the person at the center, the eight steps, each meeting, over the years) as one
  // section of the plan. Answers are read from wherever they are kept: the planner, or a page's store.
  function journeyPages(d, F, W, name) {
    var base = d.base || "", url = d.journey.url, when = F["future.date"] ? nice(F["future.date"], "date") : "our waypoint";
    function words(s) { return String(s || "").replace(/\{name\}/g, name || "the person").replace(/\{when\}/g, when); }
    function value(q) { return q.plan ? F[q.plan] : (((W[q.wb ? base + q.wb : url] || {}).fields) || {})[q.k || q.id]; }
    return d.journey.groups.map(function (g) {
      var ans = [], open = [];
      g.questions.forEach(function (q) {
        var main = value(q), extras = (q.extra || []).filter(function (x) { return has(value(x)); });
        var p = { label: words(q.ask), ask: words(q.ask) };
        if (has(main)) ans.push({ p: p, sub: "", v: nice(String(main), q.input) });
        extras.forEach(function (x) { ans.push({ p: { label: words(x.ask) }, sub: "", v: String(value(x)) }); });
        if (!has(main) && !extras.length) open.push(p);
      });
      var tag = g.hub ? "Start" : g.side ? "" : "Step " + g.n;
      return { pg: { url: url + "#q-" + g.questions[0].id, title: g.label, step: g.side ? null : g.n }, gid: g.id, w: {}, ans: ans, open: open, done: [], todo: [],
        tag: tag || "Then", state: !ans.length ? "open" : (!open.length ? "done" : "started") };
    });
  }

  /* ---- the PATH sheet ----
     The first page of the plan, drawn the way David draws a PATH on the wall: the North Star on the right,
     the positive and possible waypoint just before it, and the road from now to the next steps leading in.
     Gifts across the top, what matters to the person underneath. Each step keeps its colour from the site.
     Where nothing is written yet, the step shows its first question, with room to write by hand. */
  var TONES = { s1: ["#8a6d1c", "#f3eacb"], s2: ["#2c6a93", "#d9ecf7"], s3: ["#56625e", "#e3e7e3"], s4: ["#4a5a3e", "#dde5d3"],
    s5: ["#5b7a44", "#e2ebd3"], s6: ["#22446a", "#d6e0ec"], s7: ["#8a4f2a", "#f1dfcf"], s8: ["#2b6b66", "#d4eae6"] };
  var ROAD = [["s3", "Now"], ["s4", "Who’s with us"], ["s5", "Enroll"], ["s6", "Getting stronger"], ["s7", "A bold step"], ["s8", "Next steps"]];
  var PERSON = '<svg class="p-fig" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.9 5.4C16 3.5 14.6 1.4 12.3 1.4 10 1.4 8.7 3.2 9.2 5 9.7 6.6 11.6 7.2 13.1 6.4"/><path d="M3.8 8.2c1.5 3.3 4.6 4.7 8 4.5 3.2-.2 6-1.9 8-4.8"/><path d="M8.1 12.5c-.4 2.4-.5 4.9-.3 7.4.6.1 1 .1 1.3-.2l2.9-3 2.9 3c.3.3.8.3 1.3.2.2-2.6.1-5.2-.4-7.7"/></svg>';
  function journeyIndex(d, F, W, name) {
    var base = d.base || "", url = d.journey.url, when = F["future.date"] ? nice(F["future.date"], "date") : "our waypoint";
    function words(s) { return String(s || "").replace(/\{name\}/g, name || "the person").replace(/\{when\}/g, when); }
    function value(q) { return q.plan ? F[q.plan] : (((W[q.wb ? base + q.wb : url] || {}).fields) || {})[q.k || q.id]; }
    var by = {}, groups = {};
    d.journey.groups.forEach(function (g) {
      groups[g.id] = g;
      g.questions.forEach(function (q) {
        by[q.id] = { ask: words(q.ask), v: has(value(q)) ? nice(String(value(q)).trim(), q.input) : "", g: g.id };
        (q.extra || []).forEach(function (x) { by[x.id] = { ask: words(x.ask), v: has(value(x)) ? String(value(x)).trim() : "", g: g.id, extra: true }; });
      });
    });
    return { by: by, groups: groups, words: words, url: url };
  }
  function pathSheet(d, F, W, name, link) {
    if (!d.journey || !d.journey.groups) return "";
    var J = journeyIndex(d, F, W, name);
    function lines(id, lim) { // one answer, kept short enough for the wall chart
      var a = J.by[id]; if (!a || !a.v) return "";
      var t = a.v.length > lim ? a.v.slice(0, lim).replace(/\s+\S*$/, "") + "…" : a.v;
      return '<p class="p-a">' + text(t) + "</p>";
    }
    var SHOWN_ELSEWHERE = { when: 1, next: 1, where: 1 }; // the waypoint date and the next meeting have their own places
    function cell(gid, lim) { // everything written in one step, or its first question when nothing is
      var g = J.groups[gid]; if (!g) return { html: "", empty: true };
      var ids = []; g.questions.forEach(function (q) { ids.push(q.id); (q.extra || []).forEach(function (x) { ids.push(x.id); }); });
      ids = ids.filter(function (id) { return !SHOWN_ELSEWHERE[id]; });
      var got = ids.filter(function (id) { return J.by[id] && J.by[id].v; });
      if (!got.length) return { html: '<p class="p-q">' + esc(J.by[g.questions[0].id].ask) + '</p><div class="p-room"></div>', empty: true };
      var each = Math.max(60, Math.floor(lim / got.length));
      return { html: got.map(function (id) { return lines(id, each); }).join(""), empty: false };
    }
    function style(gid) { var t = TONES[gid] || ["#1c2321", "#eee"]; return ' style="--tone:' + t[0] + ";--soft:" + t[1] + '"'; }
    var who = name || "the person at the center";
    var dream = cell("s1", 420), way = cell("s2", 380);
    var whenV = J.by.when && J.by.when.v;
    var cols = ROAD.map(function (r) {
      var c = cell(r[0], 300);
      return '<div class="p-col' + (c.empty ? " empty" : "") + '"' + style(r[0]) + '><h3>' + esc(r[1]) + "</h3>" + c.html + "</div>";
    }).join("");
    var gifts = J.by.gifts && J.by.gifts.v;
    function foot(id, label) {
      var a = J.by[id]; if (!a) return "";
      return '<div class="p-f' + (a.v ? "" : " empty") + '"><h4>' + esc(label) + "</h4>" + (a.v ? lines(id, 240) : '<p class="p-q">' + esc(a.ask) + '</p><div class="p-room"></div>') + "</div>";
    }
    var next = J.by.next && J.by.next.v;
    return '<section class="path" aria-label="The PATH, on one page">' +
      '<header class="p-top"><div class="p-name">' + PERSON + "<div><h1>" + esc(name ? name + "’s PATH" : "Our PATH") + '</h1><p class="p-date">' + (J.by.pronouns && J.by.pronouns.v ? esc(J.by.pronouns.v) + " · " : "") + esc(today()) + "</p></div></div>" +
      '<div class="p-gifts"><h4>Gifts: what people love and admire about ' + esc(who) + "</h4>" +
      (gifts ? lines("gifts", 360) : '<div class="p-room"></div>') + "</div></header>" +
      '<div class="p-road">' +
      '<svg class="p-draw" viewBox="0 0 1000 420" preserveAspectRatio="none" aria-hidden="true">' +
      '<path class="p-body" d="M6 62C180 56 420 66 604 58L604 18C690 64 760 130 792 210 760 290 690 356 604 402L604 362C420 356 180 366 6 358C3 260 9 160 6 62Z"/>' +
      '<path class="p-sep" d="M104 64L103 360M204 62L205 358M304 63L303 360M404 61L405 359M504 62L503 361"/>' +
      '<path class="p-sep" d="M604 58L604 362" stroke-dasharray="5 6"/>' +
      '<g class="p-star"><circle cx="900" cy="210" r="96"/></g>' +
      "</svg>" +
      '<div class="p-cols">' + cols + "</div>" +
      '<div class="p-way' + (way.empty ? " empty" : "") + '"' + style("s2") + "><h3>Positive &amp; possible</h3>" + (whenV ? '<p class="p-when">' + esc(whenV) + "</p>" : "") + way.html + "</div>" +
      '<div class="p-north' + (dream.empty ? " empty" : "") + '"' + style("s1") + '><svg class="p-starmark" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2l2.6 6.3 6.8.5-5.2 4.4 1.6 6.6L12 16.4 6.2 20l1.6-6.6L2.6 9l6.8-.5z"/></svg><h3>North Star</h3>' + dream.html + "</div>" +
      "</div>" +
      '<footer class="p-foot">' + foot("to", "Important to " + who) + foot("for", "Important for " + who) + foot("agree", "Our agreements") +
      '<div class="p-f' + (next ? "" : " empty") + '"' + style("s8") + "><h4>We meet next</h4>" + (next ? '<p class="p-a">' + esc(next) + (J.by.where && J.by.where.v ? "<br>" + text(J.by.where.v) : "") + "</p>" : '<div class="p-room"></div>') + "</div>" +
      "</footer></section>";
  }
  var PATH_CSS =
    ".path{page:path;break-after:page;container-type:inline-size;max-width:72rem;margin:0 auto 2.5rem;padding:1.2rem 1.4rem 1rem;background:#fffdf8;border:1px solid #d8cfc1;border-radius:.6rem;box-shadow:0 1px 3px rgba(0,0,0,.06);font-size:clamp(11px,1.12cqi,15px);line-height:1.35}" +
    ".path h1,.path h3,.path h4{font-family:'David Print',Georgia,serif;font-weight:400;letter-spacing:.03em;margin:0}" +
    ".p-top{display:grid;grid-template-columns:auto 1fr;gap:1.4em;align-items:start;margin-bottom:.6em}" +
    ".p-name{display:flex;gap:.6em;align-items:center}.p-name h1{font-size:2.5em;line-height:1;border:0;color:#1c2321}.p-date{margin:.2em 0 0;color:#6b635b;font-style:italic;font-size:.95em}" +
    ".p-fig{width:3.4em;height:3.4em;fill:none;stroke:#a8261b;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:none}" +
    ".p-gifts{border:1.6px solid #1c2321;border-radius:1.2em .8em 1em .9em;padding:.45em .9em .55em;background:#fff6f4;min-height:4.2em}.p-gifts h4{color:#a8261b;font-size:1.05em}" +
    ".p-road{position:relative;aspect-ratio:1000/420;margin:.4em 0}" +
    ".p-draw{position:absolute;inset:0;width:100%;height:100%}" +
    ".p-body{fill:#fbf8f1;stroke:#1c2321;stroke-width:2.2;vector-effect:non-scaling-stroke;stroke-linejoin:round}" +
    ".p-sep{fill:none;stroke:#1c2321;stroke-width:1;vector-effect:non-scaling-stroke;opacity:.55}" +
    ".p-star circle{fill:#f3eacb;stroke:#1c2321;stroke-width:2.2;vector-effect:non-scaling-stroke}" +
    ".p-cols{position:absolute;left:.6%;top:15.5%;width:59.8%;height:70%;display:grid;grid-template-columns:repeat(6,1fr)}" +
    ".p-col{padding:.2em .55em;overflow:hidden;position:relative;background:linear-gradient(var(--soft),transparent 2.6em)}" +
    ".p-col h3,.p-way h3,.p-north h3{color:var(--tone);font-size:1.15em;line-height:1.05;margin-bottom:.35em}" +
    ".p-col::after{content:'';position:absolute;left:0;right:0;bottom:0;height:1.6em;background:linear-gradient(transparent,#fbf8f1)}" +
    ".p-a{margin:0 0 .45em;white-space:normal;word-wrap:break-word}.p-q{margin:0 0 .4em;color:#7a827d;font-style:italic}" +
    ".p-way{position:absolute;left:61.3%;top:27%;width:12.6%;height:48%;overflow:hidden;text-align:left}" +
    ".p-when{margin:0 0 .35em;font-weight:600;color:var(--tone)}" +
    ".p-north{position:absolute;left:81.8%;top:31%;width:16.4%;height:42%;overflow:hidden;text-align:center}" +
    ".p-north .p-a{font-size:.95em}.p-starmark{display:block;width:1.8em;height:1.8em;margin:-.3em auto .1em;fill:#f0c94a;stroke:#1c2321;stroke-width:1.1;stroke-linejoin:round}" +
    ".p-foot{display:grid;grid-template-columns:repeat(4,1fr);gap:.8em;margin-top:.5em}" +
    ".p-f{border-top:1.6px solid #1c2321;padding-top:.3em}.p-f h4{font-size:1em;color:#1c2321;margin-bottom:.2em}.p-f .p-a{margin:0}" +
    ".p-room{height:3.2em;background:repeating-linear-gradient(transparent 0 1.45em,#d6cfc3 1.45em 1.5em)}" +
    ".p-col .p-room{height:12em}.p-way .p-room,.p-north .p-room{height:6em}" +
    "@page path{size:landscape;margin:9mm}" +
    // on a phone the wall chart becomes a list, read from the North Star back to the next steps
    "@container (max-width:560px){.path h1{font-size:2em}.p-road{aspect-ratio:auto;display:flex;flex-direction:column;gap:.5em}.p-draw{display:none}" +
    ".p-cols,.p-way,.p-north{position:static;width:auto;height:auto;overflow:visible}.p-cols{display:flex;flex-direction:column;gap:.5em;order:3}.p-way{order:2}.p-north{order:1;text-align:left}" +
    ".p-col,.p-way,.p-north{background:var(--soft);border-left:4px solid var(--tone);border-radius:.3em;padding:.5em .7em}.p-col::after{display:none}.p-starmark{display:inline-block;margin:0 .3em 0 0;vertical-align:-.25em;width:1.3em;height:1.3em}.p-north h3{display:inline-block}" +
    ".p-col .p-room,.p-way .p-room,.p-north .p-room{height:3em}.path{font-size:15px}.p-foot{grid-template-columns:1fr}}" +
    "@media print{.path{border:0;box-shadow:none;padding:0;margin:0;max-width:none;background:#fffdf8;font-size:10.5px}}" +
    "@media (max-width:640px){.path{padding:.8rem .7rem}.p-top{grid-template-columns:1fr}}";

  function render(data, d) {
    var plan = data.plan || { fields: {}, members: [], checks: {} };
    var F = plan.fields || {}, W = data.workbooks || {};
    var name = (F["person.name"] || "").trim();
    var link = function (u) { try { return new URL(u, d.site || location.href).href; } catch (e) { return u; } };
    var wrote = 0;

    // read each page's answers once
    var pages = d.pages.map(function (pg, i) {
      var w = pg.workbook || {}, st = W[pg.url] || {};
      var ans = [], open = [];
      prompts(w).forEach(function (x) {
        var v = x.p.plan ? F[x.p.plan] : (st.fields || {})[x.p.k];
        if (has(v)) ans.push({ p: x.p, sub: x.sub, v: nice(String(v), x.p.type) }); else open.push(x.p);
      });
      var done = [], todo = [];
      (w.checks || []).forEach(function (c) { ((st.checks || {})[c.k] ? done : todo).push(c); });
      wrote += ans.length;
      var tag = pg.step ? "Step " + pg.step : i === 0 ? "Start" : "";
      return { pg: pg, w: w, ans: ans, open: open, done: done, todo: todo, tag: tag,
        state: !ans.length && !done.length ? "open" : (!open.length && !todo.length ? "done" : "started") };
    });

    // the one-question-at-a-time journey, in David's order, when this site has one
    if (d.journey && d.journey.groups) {
      pages = journeyPages(d, F, W, name);
      wrote = pages.reduce(function (n, x) { return n + x.ans.length; }, 0);
    }

    // where we are on the journey: the person at the center, then the eight steps
    var journey = pages.filter(function (x) { return x.tag; });
    var head = '<ol class="journey">' + journey.map(function (x) {
      var nm = String(x.pg.title || "").replace(/^Step \d+:\s*/, "");
      return '<li class="' + x.state + '"><span class="dot" aria-hidden="true"></span><span class="sr">' + (x.state === "done" ? "(done) " : x.state === "started" ? "(started) " : "(not started) ") + "</span><b>" + esc(x.tag) + "</b> " + esc(nm) + "</li>";
    }).join("") + "</ol>";

    var body = "";
    pages.forEach(function (x) {
      var title = esc(x.pg.title), tone = x.gid && TONES[x.gid] ? ' style="--tone:' + TONES[x.gid][0] + ";--soft:" + TONES[x.gid][1] + '"' : "";
      if (x.state === "open") {
        // not begun: one quiet line, and one question to start with
        if (!x.tag) return; // other forms only appear once something is in them
        var first = x.open[0];
        body += '<section class="quiet"' + tone + '><h2>' + title + '</h2><p class="invite">Not talked about yet.' +
          (first ? ' A question to begin with: <em>' + esc(question(first)) + "</em>" : "") +
          ' <a href="' + esc(link(x.pg.url)) + '">Open this step</a></p><div class="room"></div></section>';
        return;
      }
      body += "<section" + tone + "><h2>" + title + "</h2>";
      var lastSub = null;
      x.ans.forEach(function (a) {
        if (a.sub && a.sub !== lastSub) { body += '<p class="part">' + esc(a.sub) + "</p>"; lastSub = a.sub; }
        body += '<div class="q"><h3>' + esc(a.p.label) + '</h3><div class="ans">' + text(a.v) + "</div></div>";
      });
      if (x.done.length) body += '<ul class="did">' + x.done.map(function (c) { return "<li>✓ " + esc(c.label) + "</li>"; }).join("") + "</ul>";
      if (x.open.length || x.todo.length) {
        body += '<div class="open"><p class="open-head">Still open, whenever the circle is ready:</p><ul>' +
          x.open.map(function (p) { return '<li>' + esc(question(p)) + '<div class="room"></div></li>'; }).join("") +
          (x.todo.length ? '<li class="not-yet">' + (x.todo.length === 1 ? "One thing" : x.todo.length + " things") + " on this step’s checklist still to come back to.</li>" : "") +
          '</ul><p class="go"><a href="' + esc(link(x.pg.url)) + '">Pick this up on the site</a></p></div>';
      }
      body += "</section>";
    });

    // the circle, as the older planner held it (plans saved before the Wayfinder still carry it)
    var roles = {}; (d.roles || []).forEach(function (r) { roles[r.id] = r; });
    var mem = (plan.members || []).filter(function (m) { return has(m.name); });
    var pc = d.plannerChecks || [], pcDone = pc.filter(function (c) { return (plan.checks || {})[c.k]; });
    if (mem.length > 1 || pcDone.length) {
      body += '<section><h2>Our circle</h2>';
      if (mem.length > 1) {
        body += "<table><tr><th>Name</th><th>Role</th><th>Brings</th><th>Has standing in</th><th>Their own first step</th></tr>";
        mem.forEach(function (m) {
          var r = roles[m.role] || {};
          body += "<tr><td>" + esc(m.name) + "</td><td>" + esc(r.plain || m.role || "") + "</td><td>" + esc(m.brings) + "</td><td>" + esc(m.anchored) + "</td><td>" + esc(m.firstStep) + "</td></tr>";
        });
        body += "</table>";
        wrote += mem.length;
      }
      if (pcDone.length) body += '<p class="part">At our meetings</p><ul class="did">' + pcDone.map(function (c) { return "<li>✓ " + esc(c.label) + "</li>"; }).join("") + "</ul>";
      body += "</section>";
    }

    // notes written beside the other pages of the site
    var notes = Object.keys(W).filter(function (u) { var n = W[u] && W[u].notes; return n && Object.keys(n).some(function (k) { return has(n[k].text); }); });
    if (notes.length) {
      body += "<section><h2>Notes from around the site</h2>";
      notes.forEach(function (u) {
        var st = W[u];
        body += '<p class="part"><a href="' + esc(link(u)) + '">' + esc(st.title || u) + "</a></p>";
        Object.keys(st.notes).forEach(function (k) {
          var n = st.notes[k]; if (!has(n.text)) return; wrote++;
          body += '<div class="q">' + (n.label && n.label !== st.title ? "<h3>" + esc(n.label) + "</h3>" : "") + '<div class="ans">' + text(n.text) + "</div></div>";
        });
      });
      body += "</section>";
    }

    // closing: when we meet next, and where we might pick up
    var nextOpen = journey.filter(function (x) { return x.state !== "done"; })[0];
    var close = '<section class="next"><h2>When we meet next</h2>';
    var where = ((W[(d.base || "") + "/plan/first-steps/"] || {}).fields || {}).where;
    close += has(F["steps.nextMeeting"]) ? "<p><strong>" + esc(nice(F["steps.nextMeeting"], "datetime-local")) + "</strong>" + (has(where) ? "<br>" + text(where) : "") + "</p>"
      : '<div class="open"><ul><li>When and where will we meet next, and who is hosting?<div class="room"></div></li></ul></div>';
    close += "<p>Start by celebrating what got done. Then check in on where we thought we’d be by now, and adjust our course." +
      (nextOpen ? ' When you’re ready to go further, <a href="' + esc(link(nextOpen.pg.url)) + '">' + esc(nextOpen.tag + ": " + String(nextOpen.pg.title).replace(/^Step \d+:\s*/, "")) + "</a> is a good place to pick up." : "") + "</p></section>";

    var intro = wrote ? "" : '<p class="invite">Nothing has been written down yet, and that’s fine. Every plan starts with listening. <a href="' + esc(link(journey[0] ? journey[0].pg.url : "/")) + '">Start with the person at the center</a>.</p>';

    var json = JSON.stringify(data).replace(/</g, "\\u003c");
    var sheet = pathSheet(d, F, W, name, link);
    return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
      "<title>Good Life plan" + (name ? " - " + esc(name) : "") + "</title><style>" +
      (font ? "@font-face{font-family:'David Print';src:url(" + font + ") format('woff2')}" : "") +
      "body{font:16px/1.55 Georgia,'Source Serif 4',serif;color:#1c2321;background:#f4f1ea;margin:2rem auto;padding:0 1.2rem;max-width:74rem}" +
      ".doc{max-width:46rem;margin:0 auto}" +
      "a{color:#2f5a86}h1{font:400 2rem/1.1 'David Print',Georgia,serif;letter-spacing:.03em;margin:0}" +
      "h2{font:400 1.35rem/1.2 'David Print',Georgia,serif;letter-spacing:.03em;color:var(--tone,#22446a);border-bottom:2px solid var(--tone,#2f5a86);padding-bottom:.2rem;margin:2rem 0 .8rem}" +
      "h3{font-size:1rem;margin:.9rem 0 .2rem}.part{margin:1.2rem 0 0;font:italic 600 .95rem Georgia,serif;color:var(--tone,#2f5a86)}" +
      ".ans{border-left:3px solid var(--tone,#2f5a86);padding:.2rem .7rem;background:var(--soft,rgba(255,255,255,.55))}" +
      ".did{list-style:none;padding:0;margin:.8rem 0;font-size:.95rem}.did li{margin:.2rem 0}" +
      ".open{margin:1rem 0 .4rem;padding:.5rem .9rem;border-left:2px dotted #9aa39b;color:#4a5452;font-size:.93rem}.open-head{margin:0 0 .2rem;font-style:italic}" +
      ".open ul{margin:.2rem 0;padding-left:1.1rem}.open li{margin:.3rem 0}.not-yet{list-style:none;margin-left:-1.1rem!important;font-size:.88rem;color:#6b635b}.go{margin:.3rem 0 0;font-size:.88rem}" +
      ".quiet h2{border-bottom-style:dotted;opacity:.8}.invite{color:#4a5452;font-size:.95rem}" +
      ".journey{list-style:none;padding:0;margin:1.2rem 0;display:grid;grid-template-columns:repeat(auto-fill,minmax(13rem,1fr));gap:.2rem 1rem;font-size:.9rem}.journey li{display:flex;gap:.45rem;align-items:baseline}.journey .dot{flex:none;width:.7rem;height:.7rem;border-radius:50%;border:1.5px solid #2f5a86;position:relative;top:.05rem}.journey .done .dot{background:#2f5a86}.journey .started .dot{background:linear-gradient(90deg,#2f5a86 50%,transparent 50%)}.journey .open{color:#6b635b;border:0;padding:0;margin:0}.journey .open .dot{border-color:#9aa39b}.sr{position:absolute;left:-9999px}" +
      ".room{display:none}" +
      "table{width:100%;border-collapse:collapse;font-size:.9rem}th,td{border:1px solid #b9b0a2;padding:.35rem .45rem;text-align:left;vertical-align:top}" +
      ".meta{color:#6b635b;font-style:italic}.note{background:#fff;border:1px solid #d8cfc1;padding:.6rem .8rem;border-radius:6px;font-size:.9rem}" +
      PATH_CSS +
      "*{-webkit-print-color-adjust:exact;print-color-adjust:exact}@media print{body{background:#fff;margin:0;max-width:none}.note,.go,.invite a{display:none}a{color:inherit;text-decoration:none}section{break-inside:auto}h2{break-after:avoid}" +
      ".room{display:block;height:3.2rem;background:repeating-linear-gradient(transparent 0 1.55rem,#c9c2b6 1.55rem 1.6rem)}}</style></head><body>" +
      sheet +
      '<div class="doc"><h1>' + (sheet ? "The plan in full" : "Good Life plan" + (name ? " for " + esc(name) : "")) + "</h1>" +
      '<p class="meta">' + (name ? "Good Life plan for " + esc(name) + ". " : "") + "Where we are on " + esc(today()) + "</p>" + head + intro +
      '<p class="note">To bring this plan back into the website, open the Good Life Wayfinder, press <strong>Our plan</strong> (or open the More menu on any other page), choose <strong>Open a saved plan</strong>, and pick this file. It carries everything that was filled in.</p>' +
      body + close +
      '<p class="meta">Good Life Circles is a method by David Wetherow, from the Star Raft Project. Shared under CC BY-NC-SA 4.0.</p></div>' +
      '<script type="application/json" id="star-raft-data">' + json + "</script></body></html>";
  }

  function printWhole() {
    loadDefs().then(function (d) {
      var f = document.createElement("iframe");
      f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
      document.body.appendChild(f);
      f.contentDocument.open(); f.contentDocument.write(render(collect(), d)); f.contentDocument.close();
      setTimeout(function () { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(function () { f.remove(); }, 2000); }, 300);
      markKept();
    });
  }
  function planFile(d) {
    var data = collect(), F = (data.plan && data.plan.fields) || {};
    var name = (F["person.name"] || "").trim(), nm = name.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    var fname = "good-life-plan" + (nm ? "-" + nm : "") + "-" + new Date().toISOString().slice(0, 10) + ".html";
    return { name: name, fname: fname, html: render(data, d) };
  }
  function saveFile(f) {
    var blob = new Blob([f.html], { type: "text/html" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = f.fname;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  function downloadWhole() {
    loadDefs().then(function (d) {
      saveFile(planFile(d)); markKept();
      say("Downloaded. Keep this file somewhere safe, and bring it to your next meeting.");
    });
  }
  /* Send the plan to yourself. On a phone or tablet the share sheet sends the file itself (to email, messages,
     a drive). Elsewhere the file downloads and an email opens, ready for it to be attached. */
  function sendWhole() {
    loadDefs().then(function (d) {
      var f = planFile(d), title = "Good Life plan" + (f.name ? " for " + f.name : "");
      var note = "Our Good Life plan, as of " + today() + ". Open the attached file in any web browser to read or print it. " +
        "To keep planning, open the Good Life Wayfinder, press Our plan, choose Open a saved plan, and pick this file.";
      var file = null;
      try { file = new File([f.html], f.fname, { type: "text/html" }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: title, text: note }).then(function () { markKept(); say("Sent. Keep it somewhere you'll find it at the next meeting."); })
          .catch(function (e) { if (e && e.name !== "AbortError") mailIt(f, title, note); });
        return;
      }
      mailIt(f, title, note);
    });
  }
  function mailIt(f, title, note) {
    saveFile(f); markKept();
    say("The plan has downloaded as “" + f.fname + "”. Attach it to the email that's opening, and send it to yourself.");
    setTimeout(function () { location.href = "mailto:?subject=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(note + "\n\n(Attach the file " + f.fname + " before sending.)"); }, 400);
  }
  function parse(text) {
    var m = text.match(/<script type="application\/json" id="star-raft-data">([\s\S]*?)<\/script>/);
    var obj = JSON.parse(m ? m[1] : text);
    if (obj && obj.kind === "star-raft-whole-plan") return obj;
    if (obj && obj.fields) return { kind: "star-raft-whole-plan", version: 1, saved: null, plan: obj, workbooks: {} }; // older planner file
    throw new Error("not a plan");
  }
  var pending = null;
  function openFile(file) {
    var rd = new FileReader();
    rd.onload = function () {
      try { pending = parse(rd.result); }
      catch (e) { say("That file isn't a Good Life plan."); return; }
      var when = pending.saved ? new Date(pending.saved).toLocaleDateString() : "an earlier date";
      say("This will replace the plan saved in this browser with “" + file.name + "” (saved " + when + "). ", true);
    };
    rd.readAsText(file);
  }
  function applyPending() {
    if (!pending) return;
    var S = SRStore();
    Object.keys(S).forEach(function (k) { if (k.indexOf(PFX) === 0 || k === PLAN) S.removeItem(k); });
    if (pending.plan) S.setItem(PLAN, JSON.stringify(pending.plan));
    Object.keys(pending.workbooks || {}).forEach(function (u) { S.setItem(PFX + u, JSON.stringify(pending.workbooks[u])); });
    pending = null;
    setMeta({ kept: new Date().toISOString(), keptCount: answered() }); // a plan opened from a file already has a copy
    location.reload();
  }
  // messages appear next to whichever whole-plan controls are on the page
  function say(msg, confirm) {
    document.querySelectorAll(".whole-note").forEach(function (n) {
      n.textContent = msg;
      if (confirm) {
        var b = document.createElement("button"); b.type = "button"; b.className = "btn primary"; b.textContent = "Yes, open it";
        b.addEventListener("click", applyPending);
        var c = document.createElement("button"); c.type = "button"; c.className = "btn quiet"; c.textContent = "Cancel";
        c.addEventListener("click", function () { pending = null; say(""); });
        n.appendChild(b); n.appendChild(c);
      }
    });
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-whole]"); if (!t) return;
    var a = t.getAttribute("data-whole");
    if (a === "print") { e.preventDefault(); printWhole(); }
    if (a === "download") { e.preventDefault(); downloadWhole(); }
    if (a === "send") { e.preventDefault(); sendWhole(); }
  });
  document.addEventListener("change", function (e) {
    var t = e.target; if (!t.matches || !t.matches('input[data-whole="open"]')) return;
    if (t.files[0]) openFile(t.files[0]); t.value = "";
  });
  // drop a saved plan file anywhere on the page to open it
  function isFileDrag(e) { return e.dataTransfer && [].indexOf.call(e.dataTransfer.types || [], "Files") >= 0; }
  document.addEventListener("dragover", function (e) { if (isFileDrag(e)) { e.preventDefault(); document.documentElement.classList.add("glc-drop"); } });
  document.addEventListener("dragleave", function (e) { if (!e.relatedTarget) document.documentElement.classList.remove("glc-drop"); });
  document.addEventListener("drop", function (e) {
    document.documentElement.classList.remove("glc-drop");
    if (!isFileDrag(e)) return;
    var t = e.target; if (t && /^(TEXTAREA|INPUT)$/.test(t.tagName) && t.type !== "file") return;
    e.preventDefault();
    var f = e.dataTransfer.files[0]; if (!f) return;
    notifyOpen(); openFile(f);
  });
  function notifyOpen() { try { document.dispatchEvent(new CustomEvent("glc-opening")); } catch (e) {} }
  window.StarRaftWhole = { meta: meta, unsaved: unsaved, due: due, ago: ago, markChanged: markChanged, markKept: markKept, keepInBrowser: keepInBrowser,
    snooze: function () { var m = meta(); m.snooze = Date.now() + 30 * 60000; m.keptCount = Math.max(m.keptCount || 0, answered() - 2); setMeta(m); }, collect: collect, render: function () { return loadDefs().then(function (d) { return render(collect(), d); }); }, parse: parse };
})();
