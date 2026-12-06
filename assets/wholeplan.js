/* The whole plan: every form and checklist on the site, filled in or not, as one document.
   Print it, download it (a single .html file that opens in any browser and carries the data
   inside it), or open a saved one to bring a circle's plan back into this browser. */
(function () {
  "use strict";
  var PFX = "star-raft-wb:", PLAN = "star-raft-plan-v1", LISTEN = "star-raft-listen";
  var script = document.currentScript;
  var DEFS_URL = script && script.getAttribute("data-defs");
  var defs = null;
  function get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function loadDefs() {
    if (defs) return Promise.resolve(defs);
    return fetch(DEFS_URL).then(function (r) { return r.json(); }).then(function (d) { defs = d; return d; });
  }
  function collect() {
    var wb = {};
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k && k.indexOf(PFX) === 0) wb[k.slice(PFX.length)] = get(k);
    }
    return { kind: "star-raft-whole-plan", version: 1, saved: new Date().toISOString(), plan: get(PLAN), workbooks: wb };
  }
  function today() { return new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }); }

  function answer(v, rows) {
    if (v && String(v).trim()) return '<div class="ans">' + esc(v).replace(/\n/g, "<br>") + "</div>";
    var h = ""; for (var i = 0; i < Math.max(2, rows || 3); i++) h += '<div class="line"></div>'; return h;
  }
  function render(data, d) {
    var plan = data.plan || { fields: {}, members: [], checks: {} };
    var F = plan.fields || {};
    var name = (F["person.name"] || "").trim();
    var done = 0, total = 0;
    var body = "";
    d.pages.forEach(function (pg) {
      var w = pg.workbook, st = (data.workbooks || {})[pg.url] || { fields: {}, checks: {} };
      body += '<section><h2>' + esc(pg.title) + "</h2>";
      (w.prompts || []).forEach(function (p) {
        var v = p.plan ? F[p.plan] : (st.fields || {})[p.k];
        body += '<div class="q"><h3>' + esc(p.label) + "</h3>" + (p.hint ? '<p class="hint">' + esc(p.hint) + "</p>" : "") + answer(v, p.rows) + "</div>";
      });
      if (w.checks && w.checks.length) {
        body += '<ul class="checks">';
        w.checks.forEach(function (c) {
          var on = !!(st.checks || {})[c.k]; total++; if (on) done++;
          body += "<li>" + (on ? "☑" : "☐") + " " + esc(c.label) + "</li>";
        });
        body += "</ul>";
      }
      body += "</section>";
    });
    // the circle
    var roles = {}; (d.roles || []).forEach(function (r) { roles[r.id] = r; });
    var mem = (plan.members || []).filter(function (m) { return (m.name || "").trim(); });
    body += '<section><h2>Our circle</h2><table><tr><th>Name</th><th>Role</th><th>Carries on board</th><th>Anchored in</th><th>Their own first step</th></tr>';
    if (mem.length) mem.forEach(function (m) {
      var r = roles[m.role] || {};
      body += "<tr><td>" + esc(m.name) + "</td><td>" + esc(r.plain || m.role || "") + (r.nautical ? " <em>(" + esc(r.nautical) + ")</em>" : "") + "</td><td>" + esc(m.brings) + "</td><td>" + esc(m.anchored) + "</td><td>" + esc(m.firstStep) + "</td></tr>";
    });
    for (var i = mem.length; i < Math.max(mem.length + 2, 5); i++) body += "<tr><td>&nbsp;</td><td></td><td></td><td></td><td></td></tr>";
    body += "</table></section>";
    // meeting checklist from the planner
    body += '<section><h2>Circle meeting checklist</h2><ul class="checks">';
    (d.plannerChecks || []).forEach(function (c) { var on = !!(plan.checks || {})[c.k]; total++; if (on) done++; body += "<li>" + (on ? "☑" : "☐") + " " + esc(c.label) + "</li>"; });
    body += "</ul></section>";

    var json = JSON.stringify(data).replace(/</g, "\\u003c");
    return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
      "<title>Star Raft plan" + (name ? " - " + esc(name) : "") + "</title><style>" +
      "body{font:16px/1.5 Georgia,'Source Serif 4',serif;color:#1b1918;background:#f5f0e6;max-width:46rem;margin:2rem auto;padding:0 1.2rem}" +
      "h1{font-size:1.9rem;margin:0}h2{font-size:1.25rem;border-bottom:2px solid #a8261b;padding-bottom:.2rem;margin:2rem 0 .8rem}" +
      "h3{font-size:1rem;margin:.9rem 0 .2rem}.hint{margin:0 0 .3rem;font-style:italic;color:#6b635b;font-size:.9rem}" +
      ".ans{white-space:normal;border-left:3px solid #a8261b;padding:.2rem .7rem;background:rgba(255,255,255,.5)}" +
      ".line{border-bottom:1px solid #b9b0a2;height:1.6rem}.checks{list-style:none;padding:0}.checks li{margin:.25rem 0}" +
      "table{width:100%;border-collapse:collapse;font-size:.9rem}th,td{border:1px solid #b9b0a2;padding:.35rem .45rem;text-align:left;vertical-align:top}" +
      ".meta{color:#6b635b;font-style:italic}.note{background:#fff;border:1px solid #d8cfc1;padding:.6rem .8rem;border-radius:6px;font-size:.9rem}" +
      "@media print{body{background:#fff;margin:0}.note{display:none}section{break-inside:auto}h2{break-after:avoid}}</style></head><body>" +
      "<h1>Star Raft plan" + (name ? " for " + esc(name) : "") + "</h1>" +
      '<p class="meta">Saved ' + esc(today()) + " · " + done + " of " + total + " checklist items done</p>" +
      '<p class="note">To bring this plan back into the website, go to any page on the Star Raft site, open the More menu, choose <strong>Open a saved plan</strong>, and pick this file. It carries everything that was filled in.</p>' +
      body +
      '<p class="meta">The Star Raft is the work of David Wetherow. Shared under CC BY-NC-SA 4.0.</p>' +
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
      a.download = "star-raft-plan" + (nm ? "-" + nm : "") + "-" + new Date().toISOString().slice(0, 10) + ".html";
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
      catch (e) { say("That file isn't a Star Raft plan."); return; }
      var when = pending.saved ? new Date(pending.saved).toLocaleDateString() : "an earlier date";
      say("This will replace the plan saved in this browser with “" + file.name + "” (saved " + when + "). ", true);
    };
    rd.readAsText(file);
  }
  function applyPending() {
    if (!pending) return;
    var keep = localStorage.getItem(LISTEN);
    Object.keys(localStorage).forEach(function (k) { if (k.indexOf(PFX) === 0 || k === PLAN) localStorage.removeItem(k); });
    if (pending.plan) localStorage.setItem(PLAN, JSON.stringify(pending.plan));
    Object.keys(pending.workbooks || {}).forEach(function (u) { localStorage.setItem(PFX + u, JSON.stringify(pending.workbooks[u])); });
    if (keep) localStorage.setItem(LISTEN, keep);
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
