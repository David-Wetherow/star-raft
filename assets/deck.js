/* A planning track, one question per screen.
   - Every answer saves as it is typed, in the same places the older step pages and the planner use,
     so a plan saved before this page existed still opens here, and the whole-plan print sees it all.
   - Flick (or scroll, or arrow keys) to move through the questions. Past the end you come round to the start.
   - The rail of boats follows you; slide a thumb along it to see where you'll land, and let go to go there. */
(function () {
  "use strict";
  var PFX = "star-raft-wb:", PLAN = "star-raft-plan-v1";
  var TRACK = window.GLC_TRACK || {}, BASE = (TRACK.url || "/").replace(/\/journey\/.*$/, "");
  var deck = document.querySelector(".dk-deck"), rail = document.querySelector(".dk-rail");
  var pages = [].slice.call(deck.querySelectorAll(".dk-pg[data-q]"));
  var ids = pages.map(function (p) { return p.dataset.q; });
  var S = function () { return window.SRStore ? SRStore() : localStorage; };
  function get(k) { try { return JSON.parse(S().getItem(k)); } catch (e) { return null; } }
  function put(k, v) { try { S().setItem(k, JSON.stringify(v)); } catch (e) {} }
  function blankPlan() { return { fields: {}, members: [{ name: "", role: "center", brings: "", anchored: "", firstStep: "" }], checks: {} }; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function has(v) { return v != null && String(v).trim() !== ""; }

  /* ---------- reading and writing answers ---------- */
  // answers that also lived on the old "person at the center" page, read from there if nothing newer is written
  var ALT = { name: "name", gifts: "gifts", dream: "dream" };
  function read(el) {
    var v;
    if (el.dataset.plan) { var p = get(PLAN); v = p && p.fields ? p.fields[el.dataset.plan] : ""; }
    else { var w = get(PFX + el.dataset.wb); v = w && w.fields ? w.fields[el.dataset.k] : ""; }
    if (!has(v) && ALT[el.dataset.qid]) { var o = get(PFX + BASE + "/roles/person-at-center/"); v = o && o.fields ? o.fields[ALT[el.dataset.qid]] : ""; }
    return v || "";
  }
  function write(el) {
    if (el.dataset.plan) {
      var p = get(PLAN) || blankPlan(); p.fields = p.fields || {}; p.fields[el.dataset.plan] = el.value; put(PLAN, p);
    } else {
      var key = PFX + el.dataset.wb, w = get(key) || { fields: {}, checks: {} };
      w.fields = w.fields || {}; w.fields[el.dataset.k] = el.value; w.visited = true; put(key, w);
    }
  }
  var asked = false;
  var inputs = [].slice.call(deck.querySelectorAll("[data-qid]"));
  var byQ = {};
  inputs.forEach(function (el) {
    if (!el.dataset.extra) byQ[el.dataset.qid] = el;
    el.value = read(el);
    var t;
    el.addEventListener("input", function () {
      write(el); refresh();
      if (window.StarRaftWhole) { StarRaftWhole.markChanged(); if (!asked) { asked = true; StarRaftWhole.keepInBrowser(); } remindSoon(); }
      var n = el.closest(".dk-pg").querySelector(".dk-saved");
      if (n) { n.textContent = "Saved to our plan."; clearTimeout(t); t = setTimeout(function () { n.textContent = ""; }, 1500); }
    });
  });
  function val(id) { var el = byQ[id]; return el ? el.value : ""; }
  function filled(id) {
    if (has(val(id))) return true;
    return inputs.some(function (x) { return x.dataset.extra === id && has(x.value); });
  }
  // the short form of each question, as the rail shows it (with the person's name filled in)
  var short = new Proxy({}, { get: function (o, id) { var li = rail.querySelector('.dk-subs li[data-to="' + id + '"]'); return li ? li.textContent.trim() : ""; } });
  function nice(id) {
    var v = val(id), el = byQ[id];
    if (el && el.dataset.type === "date" && /^\d{4}-\d{2}-\d{2}$/.test(v)) return new Date(v + "T12:00").toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
    if (el && el.dataset.type === "datetime-local" && /T/.test(v)) return new Date(v).toLocaleString(undefined, { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
    return v;
  }

  /* ---------- the page reflects what's written ---------- */
  function refresh() {
    var name = val("name").trim(), when = nice("when");
    document.querySelectorAll('[data-fill="name"]').forEach(function (s) { s.textContent = name || "the person"; });
    document.querySelectorAll('[data-fill="when"]').forEach(function (s) { s.textContent = when || "our waypoint"; });
    deck.querySelectorAll("[data-ph]").forEach(function (el) {
      el.placeholder = el.dataset.ph.replace(/\{name\}/g, name || "the person").replace(/\{when\}/g, when || "our waypoint");
    });
    deck.querySelectorAll("[data-carry]").forEach(function (c) {
      c.innerHTML = c.dataset.carry.split(" ").filter(function (id) { return has(val(id)); }).map(function (id) {
        var v = String(nice(id)).trim();
        return '<span class="dk-chip"><b>' + esc(String(short[id] || id).replace(/\?$/, "")) + ":</b> " + esc(v.length > 70 ? v.slice(0, 70) + "…" : v) + "</span>";
      }).join("");
    });
    var n = 0;
    rail.querySelectorAll(".dk-subs li").forEach(function (li) { var f = filled(li.dataset.to); li.classList.toggle("filled", f); if (f) n++; });
    rail.querySelectorAll(".dk-g").forEach(function (g) {
      var all = g.querySelectorAll(".dk-subs li").length, got = g.querySelectorAll(".dk-subs li.filled").length;
      g.classList.toggle("done", got === all); g.classList.toggle("started", got > 0 && got < all);
      g.querySelector(".pr").textContent = got ? got + "/" + all : "";
    });
    document.querySelectorAll("[data-dot]").forEach(function (i) { i.classList.toggle("filled", filled(i.dataset.dot)); });
    document.querySelector(".dk-count").textContent = n;
  }

  /* ---------- where we are ---------- */
  var cur = null;
  function setCur(id) {
    if (id === cur) return; cur = id;
    var pg = document.getElementById("q-" + id); if (!pg) return;
    rail.querySelectorAll(".dk-g").forEach(function (g) { g.classList.toggle("on", g.dataset.g === pg.dataset.g); });
    rail.querySelectorAll(".dk-subs li").forEach(function (li) { li.classList.toggle("here", li.dataset.to === id); });
    document.querySelector(".dk-where").innerHTML = pg.dataset.finish ? "<b>Finish for today</b>" : pg.dataset.rest ? "<b>" + esc(pg.dataset.label) + "</b>" : "<b>" + esc(pg.dataset.label) + "</b> · question " + pg.dataset.n + " of " + pg.dataset.of;
    if (pg.dataset.finish) drawFinish();
    try { history.replaceState(history.state, "", "#q-" + id); } catch (e) {}
  }
  function topOf(el) { return el.getBoundingClientRect().top - deck.getBoundingClientRect().top + deck.scrollTop; }
  function jump(id, smooth, push) {
    var pg = document.getElementById("q-" + id); if (!pg) return;
    if (push) { try { history.pushState({ q: id }, "", "#q-" + id); } catch (e) {} }
    var top = topOf(pg), far = Math.abs(top - deck.scrollTop) > deck.clientHeight * 2.5; // long jumps go straight there
    anchorOff = 0;
    deck.scrollTo({ top: top, behavior: smooth && !far ? "smooth" : "auto" });
    setCur(id);
  }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting && e.target.dataset.q) setCur(e.target.dataset.q); });
  }, { root: deck, threshold: 0.55 });
  pages.forEach(function (p) { io.observe(p); });
  // round the ends: settling on the page past the last question takes you to the first, and back
  var wt;
  var moving = false, anchorOff = 0, fixing = false;
  deck.addEventListener("scroll", function () {
    clearTimeout(wt); moving = true;
    wt = setTimeout(function () {
      moving = false;
      var wrapped = false;
      deck.querySelectorAll("[data-wrap]").forEach(function (w) {
        if (Math.abs(topOf(w) - deck.scrollTop) < deck.clientHeight * 0.3) { jump(w.dataset.wrap, false); wrapped = true; }
      });
      if (!wrapped) settle();
    }, 160);
  }, { passive: true });
  /* Never come to rest between two questions. A page taller than the screen can be read down to its end,
     but if the screen ends up showing the bottom of one page (its "Next question" button) above the top
     of the next, it moves to whichever of the two fills more of the screen. */
  function pageAt(y) {
    var all = deck.querySelectorAll(".dk-pg"), hit = null;
    for (var i = 0; i < all.length; i++) { var t = topOf(all[i]); if (t <= y + 1) hit = all[i]; else break; }
    return hit;
  }
  function settle() {
    if (fixing) return;
    var top = deck.scrollTop, h = deck.clientHeight, pg = pageAt(top); if (!pg) return;
    var pTop = topOf(pg), pBot = pTop + pg.offsetHeight, over = top + h - pBot;
    var want = null;
    if (over > 4) {
      if (over > h / 2 && pg.nextElementSibling) want = pBot;      // mostly the next page: go to its top
      else want = pg.offsetHeight > h ? pBot - h : pTop;            // mostly this page: show it whole, or its end
    }
    if (want != null && Math.abs(want - top) > 2) { fixing = true; deck.scrollTo({ top: want, behavior: "smooth" }); setTimeout(function () { fixing = false; }, 450); }
    var here = pageAt(want != null ? want : top);
    if (here && here.dataset.q && cur === here.dataset.q) anchorOff = (want != null ? want : top) - topOf(here);
  }
  /* Keep the current question where it is while pages above it change size (fonts arriving, a coaching
     note opening, a reminder chip appearing), so the page above never slides into view. */
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function () {
      if (moving || fixing || !cur) return;
      var pg = document.getElementById("q-" + cur); if (!pg) return;
      var want = topOf(pg) + anchorOff;
      if (Math.abs(want - deck.scrollTop) > 1) deck.scrollTop = want;
    });
    deck.querySelectorAll(".dk-pg").forEach(function (p) { ro.observe(p); });
  }

  /* ---------- the rail: tap a boat, or slide a thumb along it ---------- */
  var bubble = document.querySelector(".dk-bubble"), scrub = null;
  function under(y) {
    var r = rail.getBoundingClientRect(), el = document.elementFromPoint(r.left + Math.min(30, r.width / 2), y);
    return el && el.closest("[data-to]");
  }
  function showBubble(y) {
    var t = under(y); if (!t) return;
    var pg = document.getElementById("q-" + t.dataset.to); if (!pg) return;
    bubble.innerHTML = esc(short[t.dataset.to] || "") + "<small>" + esc(pg.dataset.label) + " · " + pg.dataset.n + " of " + pg.dataset.of + "</small>";
    bubble.style.top = Math.max(70, y - 24) + "px"; bubble.classList.add("show");
  }
  rail.addEventListener("pointerdown", function (e) {
    if (e.button > 0) return;
    scrub = { y: e.clientY, moved: false }; try { rail.setPointerCapture(e.pointerId); } catch (x) {}
    if (e.pointerType !== "mouse") showBubble(e.clientY);
  });
  rail.addEventListener("pointermove", function (e) {
    if (!scrub) return;
    if (Math.abs(e.clientY - scrub.y) > 6) scrub.moved = true;
    if (scrub.moved || e.pointerType !== "mouse") showBubble(e.clientY);
  });
  function endScrub(e) {
    if (!scrub) return;
    var t = under(e.clientY); bubble.classList.remove("show");
    if (t) jump(t.dataset.to, !scrub.moved, true);
    scrub = null;
  }
  rail.addEventListener("pointerup", endScrub);
  rail.addEventListener("pointercancel", function () { scrub = null; bubble.classList.remove("show"); });
  rail.addEventListener("click", function (e) { e.preventDefault(); });

  /* ---------- links within the track, sheets, keys ---------- */
  function closeSheets() { document.querySelectorAll(".dk-sheet").forEach(function (s) { s.hidden = true; }); }
  document.addEventListener("click", function (e) {
    var to = e.target.closest("a[data-to]");
    if (to && !rail.contains(to)) { e.preventDefault(); closeSheets(); jump(to.dataset.to, !to.closest(".dk-sheet"), true); return; }
    var cb = e.target.closest(".dk-cb");
    if (cb) {
      var box = cb.closest(".dk-coach"), open = cb.getAttribute("aria-expanded") !== "true";
      box.querySelectorAll(".dk-cb").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
      box.querySelectorAll(".dk-say").forEach(function (d) { d.hidden = true; });
      if (open) { cb.setAttribute("aria-expanded", "true"); document.getElementById(cb.dataset.c).hidden = false; }
      return;
    }
    if (e.target.closest("[data-find]")) { closeSheets(); var nx = nextEmpty(); if (nx) jump(nx, true, true); return; }
    var sh = e.target.closest("[data-sheet]");
    if (sh) { e.preventDefault(); if (sh.dataset.sheet === "plan") drawPlan(); else drawWork(); document.getElementById("sheet-" + sh.dataset.sheet).hidden = false; return; }
    if (e.target.closest("[data-close]")) { closeSheets(); return; }
    if (e.target.closest("[data-back]")) { if (history.length > 1) history.back(); else location.href = BASE + "/"; }
  });
  window.addEventListener("popstate", function () {
    var m = location.hash.match(/^#q-(.+)$/); if (m) jump(m[1], false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeSheets(); return; }
    var a = document.activeElement;
    if (a && /^(TEXTAREA|INPUT|SELECT)$/.test(a.tagName)) return;
    if (!document.querySelector(".dk-sheet:not([hidden])") && cur) {
      var i = ids.indexOf(cur), n = ids.length;
      if (e.key === "ArrowDown" || e.key === "PageDown") { e.preventDefault(); jump(ids[(i + 1) % n], true); }
      if (e.key === "ArrowUp" || e.key === "PageUp") { e.preventDefault(); jump(ids[(i - 1 + n) % n], true); }
    }
  });

  /* ---------- what needs work ---------- */
  function nextEmpty() {
    var i = Math.max(0, ids.indexOf(cur)), n = ids.length;
    for (var k = 1; k <= n; k++) { var id = ids[(i + k) % n]; if (id !== "finish" && id.indexOf("rest-") !== 0 && !filled(id)) return id; }
    return null;
  }
  function drawWork() {
    var out = "", any = false;
    rail.querySelectorAll(".dk-g").forEach(function (g) {
      var lis = [].slice.call(g.querySelectorAll(".dk-subs li")), open = lis.filter(function (li) { return !filled(li.dataset.to); });
      if (!open.length) return; any = true;
      var got = lis.length - open.length;
      out += '<li><a href="#q-' + open[0].dataset.to + '" data-to="' + open[0].dataset.to + '"><b>' + esc(g.querySelector(".lb").textContent) + "</b> " +
        (got ? got + " of " + lis.length + " written" : "not started yet") + "<small>" + esc(short[open[0].dataset.to]) + "</small></a></li>";
    });
    document.querySelector(".dk-work-list").innerHTML = any ? out : "<li>Every question has something written. Print the plan, and keep it going.</li>";
    document.querySelector("[data-find]").hidden = !any;
  }

  /* ---------- our plan, so far ---------- */
  function drawPlan() {
    var out = "";
    rail.querySelectorAll(".dk-g").forEach(function (g) {
      var label = g.querySelector(".lb").textContent, lis = [].slice.call(g.querySelectorAll(".dk-subs li"));
      var done = lis.filter(function (li) { return filled(li.dataset.to); }), open = lis.filter(function (li) { return !filled(li.dataset.to); });
      out += "<h3>" + esc(label) + "</h3>";
      done.forEach(function (li) {
        var id = li.dataset.to, extras = inputs.filter(function (x) { return x.dataset.extra === id && has(x.value); });
        out += '<p class="q">' + esc(short[id]) + '</p>' + (has(val(id)) ? '<p class="a">' + esc(nice(id)) + "</p>" : "");
        extras.forEach(function (x) { out += '<p class="q">' + esc(x.previousElementSibling.textContent) + '</p><p class="a">' + esc(x.value) + "</p>"; });
      });
      if (open.length) out += '<p class="open-q">Still open: <a href="#q-' + open[0].dataset.to + '" data-to="' + open[0].dataset.to + '">' + esc(short[open[0].dataset.to]) + "</a>" + (open.length > 1 ? " and " + (open.length - 1) + " more" : "") + "</p>";
    });
    document.querySelector(".dk-plan-body").innerHTML = out;
    keptState();
  }


  /* ---------- the finish line ----------
     The end of a planning session: what got written, the plan drawn as a PATH, a copy to keep,
     and the few things David asks a circle to do before anyone leaves the room. */
  function drawChecks() {
    var box = document.querySelector(".dk-fin-check"); if (!box) return;
    var kept = !!(window.StarRaftWhole && StarRaftWhole.meta().kept && !StarRaftWhole.unsaved()); // a copy kept since the last change
    var items = [
      [filled("mystep"), "Each of us has said our own first step, out loud", "mystep"],
      [filled("next"), "We’ve set the date for our next meeting", "next"],
      [filled("celebrate"), "We know what we’ll celebrate first, next time", "celebrate"],
      [kept, "Someone has downloaded or printed a copy of the plan", null]
    ];
    box.innerHTML = '<li class="head">Before anyone leaves the room</li>' + items.map(function (it) {
      return '<li class="' + (it[0] ? "ok" : "todo") + '"><i aria-hidden="true"></i><span class="sr-only">' + (it[0] ? "Done: " : "Not yet: ") + "</span>" +
        (it[0] || !it[2] ? esc(it[1]) : '<a href="#q-' + it[2] + '" data-to="' + it[2] + '">' + esc(it[1]) + "</a>") + "</li>";
    }).join("");
  }
  function drawFinish() {
    var n = 0, steps = 0, all = 0;
    rail.querySelectorAll(".dk-g").forEach(function (g) {
      var got = g.querySelectorAll(".dk-subs li.filled").length; n += got; if (got) steps++; all++;
    });
    var name = val("name").trim() || "the person at the center";
    document.querySelector(".dk-fin-tally").innerHTML = n
      ? "<p>We’ve written <b>" + n + "</b> answer" + (n === 1 ? "" : "s") + " for " + esc(name) + ", in " + steps + " of the " + all + " parts of the plan.</p>"
      : "<p>Nothing is written down yet, and that’s fine. Every plan starts with listening. <a href=\"#q-" + ids[0] + "\" data-to=\"" + ids[0] + "\">Start with the person at the center</a>.</p>";
    drawChecks(); keptState(); if (remind) remind.hidden = true;
    var fr = document.querySelector(".dk-fin-sheet iframe");
    if (!fr || !window.StarRaftWhole) return;
    window.StarRaftWhole.render().then(function (html) {
      html = html.replace("</head>", "<style>.doc{display:none}body{margin:0;padding:0;background:transparent;max-width:none}.path{margin:0;box-shadow:none}</style></head>");
      function fit() { try { fr.style.height = fr.contentDocument.documentElement.scrollHeight + "px"; } catch (x) {} }
      fr.onload = function () { fit(); setTimeout(fit, 400); };
      fr.srcdoc = html;
    });
  }


  /* ---------- keeping a copy ----------
     A quiet reminder after real work has gone unsaved (five new answers, or half an hour), the "Our plan" button
     marked while there are changes nobody has kept, and, when the plan is set to be forgotten with this tab,
     the browser's own "leave this page?" check. */
  var W = window.StarRaftWhole, remind = document.querySelector(".dk-remind"), rt;
  function keptState() {
    if (!W) return;
    var m = W.meta(), un = W.unsaved(m);
    document.querySelector(".dk-plan").classList.toggle("unsaved", un);
    document.querySelector(".dk-plan").title = un ? "Changes since the last copy was kept" : "";
    var txt = m.kept ? (un ? "Last copy kept " + W.ago(m.kept) + ". There are changes since then." : "Copy kept " + W.ago(m.kept) + ". Nothing new since.")
      : (un ? "No copy has been kept yet." : "");
    document.querySelectorAll(".dk-kept").forEach(function (p) { p.textContent = txt; p.classList.toggle("warn", un); });
  }
  function remindSoon() { keptState(); clearTimeout(rt); rt = setTimeout(checkRemind, 2500); }
  function checkRemind() {
    if (!W || !remind || cur === "finish") return;
    if (W.due()) {
      var m = W.meta();
      remind.querySelector(".dk-remind-why").textContent = m.kept ? "There’s new work here since the last copy (" + W.ago(m.kept) + ")." : "There’s good work here, and no copy has been kept yet.";
      remind.hidden = false;
    }
  }
  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-later]")) { W && W.snooze(); remind.hidden = true; }
  });
  document.addEventListener("glc-kept-changed", function () { if (remind) remind.hidden = true; keptState(); drawChecks(); });
  document.addEventListener("glc-opening", function () { closeSheets(); drawPlan(); document.getElementById("sheet-plan").hidden = false; });
  window.addEventListener("beforeunload", function (e) {
    if (W && window.SRStoreMode && SRStoreMode() === "session" && W.unsaved()) { e.preventDefault(); e.returnValue = ""; }
  });
  setInterval(function () { keptState(); checkRemind(); }, 60000);

  refresh(); keptState(); setTimeout(checkRemind, 4000);
  var start = (location.hash.match(/^#q-(.+)$/) || [])[1];
  if (location.hash === "#next") { cur = ids[ids.length - 1]; start = nextEmpty() || "finish"; cur = null; } // "carry on": the first question nobody has answered yet
  jump(document.getElementById("q-" + start) ? start : ids[0], false);
  // fonts and pictures arriving can shift the pages; keep the current question lined up while they do, and when the screen turns
  var settled = false;
  function realign() { if (cur) { var pg = document.getElementById("q-" + cur); if (Math.abs(topOf(pg) - deck.scrollTop) > 2) deck.scrollTo({ top: topOf(pg), behavior: "auto" }); } }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!settled) realign(); });
  window.addEventListener("load", function () { if (!settled) realign(); setTimeout(function () { settled = true; }, 600); });
  window.addEventListener("resize", function () { clearTimeout(wt); setTimeout(realign, 120); });
  var fr0 = document.querySelector(".dk-fin-sheet iframe");
  if (fr0 && window.ResizeObserver) new ResizeObserver(function () { try { fr0.style.height = fr0.contentDocument.documentElement.scrollHeight + "px"; } catch (x) {} }).observe(fr0.parentNode);
})();
