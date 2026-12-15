/* The whole plan: everything the circle has written on the site, gathered into one plan.
   Print it, download it (a single .html file that opens in any browser and carries the data
   inside it), or open a saved one to bring a circle's plan back into this browser. */
(function () {
  "use strict";
  var PFX = "star-raft-wb:", PLAN = "star-raft-plan-v1", LISTEN = "star-raft-listen";
  var script = document.currentScript;
  var DEFS_URL = script && script.getAttribute("data-defs");
  var defs = null;
  function get(k) { try { return JSON.parse(SRStore().getItem(k)); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function loadDefs() {
    if (defs) return Promise.resolve(defs);
    return fetch(DEFS_URL).then(function (r) { return r.json(); }).then(function (d) { defs = d; return d; });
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
      return { pg: { url: url + "#q-" + g.questions[0].id, title: g.label, step: g.side ? null : g.n }, w: {}, ans: ans, open: open, done: [], todo: [],
        tag: tag || "Then", state: !ans.length ? "open" : (!open.length ? "done" : "started") };
    });
  }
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
    if (d.journey && d.journey.groups) pages = journeyPages(d, F, W, name);

    // where we are on the journey: the person at the center, then the eight steps
    var journey = pages.filter(function (x) { return x.tag; });
    var head = '<ol class="journey">' + journey.map(function (x) {
      var nm = String(x.pg.title || "").replace(/^Step \d+:\s*/, "");
      return '<li class="' + x.state + '"><span class="dot" aria-hidden="true"></span><span class="sr">' + (x.state === "done" ? "(done) " : x.state === "started" ? "(started) " : "(not started) ") + "</span><b>" + esc(x.tag) + "</b> " + esc(nm) + "</li>";
    }).join("") + "</ol>";

    var body = "";
    pages.forEach(function (x) {
      var title = esc(x.pg.title);
      if (x.state === "open") {
        // not begun: one quiet line, and one question to start with
        if (!x.tag) return; // other forms only appear once something is in them
        var first = x.open[0];
        body += '<section class="quiet"><h2>' + title + '</h2><p class="invite">Not talked about yet.' +
          (first ? ' A question to begin with: <em>' + esc(question(first)) + "</em>" : "") +
          ' <a href="' + esc(link(x.pg.url)) + '">Open this step</a></p><div class="room"></div></section>';
        return;
      }
      body += "<section><h2>" + title + "</h2>";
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

    // the circle, as the planner holds it
    var roles = {}; (d.roles || []).forEach(function (r) { roles[r.id] = r; });
    var mem = (plan.members || []).filter(function (m) { return has(m.name); });
    body += '<section><h2>Our circle</h2>';
    if (mem.length) {
      body += "<table><tr><th>Name</th><th>Role</th><th>Brings</th><th>Has standing in</th><th>Their own first step</th></tr>";
      mem.forEach(function (m) {
        var r = roles[m.role] || {};
        body += "<tr><td>" + esc(m.name) + "</td><td>" + esc(r.plain || m.role || "") + "</td><td>" + esc(m.brings) + "</td><td>" + esc(m.anchored) + "</td><td>" + esc(m.firstStep) + "</td></tr>";
      });
      body += "</table>";
      wrote += mem.length;
    }
    var circleQ = mem.length === 0 ? "Who is already in here with us? Write each person into the planner, with the role they’re taking."
      : mem.length === 1 ? "Who else might the person at the center invite? Someone they already know and trust is a good start."
      : mem.some(function (m) { return !has(m.firstStep); }) ? "Has everyone declared their own first step?" : "";
    if (circleQ) body += '<div class="open"><ul><li>' + esc(circleQ) + '<div class="room"></div></li></ul><p class="go"><a href="' + esc(link((d.base || "") + "/planner/")) + '">Open the planner</a></p></div>';
    var pc = d.plannerChecks || [], pcDone = pc.filter(function (c) { return (plan.checks || {})[c.k]; });
    if (pcDone.length) body += '<p class="part">At our meetings</p><ul class="did">' + pcDone.map(function (c) { return "<li>✓ " + esc(c.label) + "</li>"; }).join("") + "</ul>";
    body += "</section>";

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
    return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
      "<title>Good Life plan" + (name ? " - " + esc(name) : "") + "</title><style>" +
      "body{font:16px/1.55 Georgia,'Source Serif 4',serif;color:#1c2321;background:#f4f6f3;max-width:46rem;margin:2rem auto;padding:0 1.2rem}" +
      "a{color:#2f5a86}h1{font-size:1.9rem;margin:0}h2{font-size:1.25rem;border-bottom:2px solid #2f5a86;padding-bottom:.2rem;margin:2rem 0 .8rem}" +
      "h3{font-size:1rem;margin:.9rem 0 .2rem}.part{margin:1.2rem 0 0;font:italic 600 .95rem Georgia,serif;color:#2f5a86}" +
      ".ans{border-left:3px solid #2f5a86;padding:.2rem .7rem;background:rgba(255,255,255,.55)}" +
      ".did{list-style:none;padding:0;margin:.8rem 0;font-size:.95rem}.did li{margin:.2rem 0}" +
      ".open{margin:1rem 0 .4rem;padding:.5rem .9rem;border-left:2px dotted #9aa39b;color:#4a5452;font-size:.93rem}.open-head{margin:0 0 .2rem;font-style:italic}" +
      ".open ul{margin:.2rem 0;padding-left:1.1rem}.open li{margin:.3rem 0}.not-yet{list-style:none;margin-left:-1.1rem!important;font-size:.88rem;color:#6b635b}.go{margin:.3rem 0 0;font-size:.88rem}" +
      ".quiet h2{border-bottom-style:dotted;border-color:#9aa39b;color:#4a5452}.invite{color:#4a5452;font-size:.95rem}" +
      ".journey{list-style:none;padding:0;margin:1.2rem 0;display:grid;grid-template-columns:repeat(auto-fill,minmax(13rem,1fr));gap:.2rem 1rem;font-size:.9rem}.journey li{display:flex;gap:.45rem;align-items:baseline}.journey .dot{flex:none;width:.7rem;height:.7rem;border-radius:50%;border:1.5px solid #2f5a86;position:relative;top:.05rem}.journey .done .dot{background:#2f5a86}.journey .started .dot{background:linear-gradient(90deg,#2f5a86 50%,transparent 50%)}.journey .open{color:#6b635b;border:0;padding:0;margin:0}.journey .open .dot{border-color:#9aa39b}.sr{position:absolute;left:-9999px}" +
      ".room{display:none}" +
      "table{width:100%;border-collapse:collapse;font-size:.9rem}th,td{border:1px solid #b9b0a2;padding:.35rem .45rem;text-align:left;vertical-align:top}" +
      ".meta{color:#6b635b;font-style:italic}.note{background:#fff;border:1px solid #d8cfc1;padding:.6rem .8rem;border-radius:6px;font-size:.9rem}" +
      "*{-webkit-print-color-adjust:exact;print-color-adjust:exact}@media print{body{background:#fff;margin:0}.note,.go,.invite a{display:none}a{color:inherit;text-decoration:none}section{break-inside:auto}h2{break-after:avoid}" +
      ".room{display:block;height:3.2rem;background:repeating-linear-gradient(transparent 0 1.55rem,#c9c2b6 1.55rem 1.6rem)}}</style></head><body>" +
      "<h1>Good Life plan" + (name ? " for " + esc(name) : "") + "</h1>" +
      '<p class="meta">Where we are on ' + esc(today()) + "</p>" + head + intro +
      '<p class="note">To bring this plan back into the website, open the Good Life Wayfinder, press <strong>Our plan</strong> (or open the More menu on any other page), choose <strong>Open a saved plan</strong>, and pick this file. It carries everything that was filled in.</p>' +
      body + close +
      '<p class="meta">Good Life Circles is a method by David Wetherow, from the Star Raft Project. Shared under CC BY-NC-SA 4.0.</p>' +
      '<script type="application/json" id="star-raft-data">' + json + "</script></body></html>";
  }

  function printWhole() {
    loadDefs().then(function (d) {
      var f = document.createElement("iframe");
      f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
      document.body.appendChild(f);
      f.contentDocument.open(); f.contentDocument.write(render(collect(), d)); f.contentDocument.close();
      setTimeout(function () { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(function () { f.remove(); }, 2000); }, 300);
    });
  }
  function downloadWhole() {
    loadDefs().then(function (d) {
      var data = collect(), F = (data.plan && data.plan.fields) || {};
      var nm = (F["person.name"] || "").trim().replace(/[^a-z0-9]+/gi, "-").toLowerCase();
      var blob = new Blob([render(data, d)], { type: "text/html" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "good-life-plan" + (nm ? "-" + nm : "") + "-" + new Date().toISOString().slice(0, 10) + ".html";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      say("Downloaded. Keep this file somewhere safe, and bring it to your next meeting.");
    });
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
  });
  document.addEventListener("change", function (e) {
    var t = e.target; if (!t.matches || !t.matches('input[data-whole="open"]')) return;
    if (t.files[0]) openFile(t.files[0]); t.value = "";
  });
  window.StarRaftWhole = { collect: collect, render: function () { return loadDefs().then(function (d) { return render(collect(), d); }); }, parse: parse };
})();
