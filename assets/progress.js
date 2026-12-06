/* Star Raft progress: notes and checklists saved in this browser only. */
(function () {
  "use strict";
  var PFX = "star-raft-wb:", PLAN = "star-raft-plan-v1";
  function get(k) { try { return JSON.parse(SRStore().getItem(k)); } catch (e) { return null; } }
  function put(k, v) { try { SRStore().setItem(k, JSON.stringify(v)); } catch (e) {} }
  function norm(u) { try { var p = new URL(u, location.href).pathname; return p.endsWith("/") ? p : p + "/"; } catch (e) { return u; } }

  function plannerState() { return get(PLAN); }
  var AUTO = {
    circle: function () { var s = plannerState(); if (!s || !s.members) return false; return s.members.filter(function (m) { return (m.name || "").trim(); }).length >= 2; },
    dream: function () { var s = plannerState(); return !!(s && s.fields && (s.fields["person.dream"] || "").trim()); },
    nextmeeting: function () { var s = plannerState(); return !!(s && s.fields && s.fields["steps.nextMeeting"]); }
  };

  // ----- workbook on this page -----
  var wbEl = document.querySelector(".workbook");
  if (wbEl) {
    var key = PFX + norm(wbEl.dataset.wb);
    var st = get(key) || { fields: {}, checks: {} };
    st.total = parseInt(wbEl.dataset.total || "0", 10);
    st.visited = true; // having been here at all counts as a start
    wbEl.querySelectorAll("[data-wbk]").forEach(function (t) {
      var pk = t.dataset.plan;
      if (pk) {
        // shared with the planner: read and write the planner's own field
        var ps = plannerState() || {};
        t.value = (ps.fields && ps.fields[pk]) || "";
        if (t.value) st.fields[t.dataset.wbk] = t.value;
        t.addEventListener("input", function () {
          var s2 = plannerState() || { fields: {}, members: [{ name: "", role: "center", brings: "", anchored: "", firstStep: "" }], checks: {} };
          s2.fields = s2.fields || {}; s2.fields[pk] = t.value; put(PLAN, s2);
          st.fields[t.dataset.wbk] = t.value; put(key, st);
          refreshAuto();
        });
      } else {
        t.value = st.fields[t.dataset.wbk] || "";
        t.addEventListener("input", function () { st.fields[t.dataset.wbk] = t.value; put(key, st); });
      }
    });
    function refreshAuto() {
      wbEl.querySelectorAll("[data-wbc][data-auto]").forEach(function (c) {
        var a = c.dataset.auto; if (AUTO[a]) { c.checked = AUTO[a](); st.checks[c.dataset.wbc] = c.checked; }
      });
      put(key, st);
    }
    wbEl.querySelectorAll("[data-wbc]").forEach(function (c) {
      var a = c.dataset.auto;
      if (a && AUTO[a]) { c.checked = AUTO[a](); st.checks[c.dataset.wbc] = c.checked; c.disabled = true; }
      else c.checked = !!st.checks[c.dataset.wbc];
      c.addEventListener("change", function () { st.checks[c.dataset.wbc] = c.checked; put(key, st); });
    });
    put(key, st);
    var pb = wbEl.querySelector(".wb-print-btn");
    if (pb) pb.addEventListener("click", function () {
      window.print();
    });
  }

  // print: show typed text in full, and tick the printed checklist
  window.addEventListener("beforeprint", function () {
    document.querySelectorAll(".workbook textarea, #planner textarea").forEach(function (t) {
      var d = t.nextElementSibling;
      if (!d || !d.classList.contains("print-val")) { d = document.createElement("div"); d.className = "print-val"; t.parentNode.insertBefore(d, t.nextSibling); }
      d.textContent = t.value || "—";
    });
    if (wbEl) wbEl.querySelectorAll("[data-print-c]").forEach(function (li) {
      var c = wbEl.querySelector('[data-wbc="' + li.dataset.printC + '"]');
      li.textContent = (c && c.checked ? "☑ " : "☐ ") + li.textContent.replace(/^[☐☑]\s*/, "");
    });
  });

  // ----- check circles on hulls and boats -----
  function status(url) {
    var u = norm(url);
    if (/\/planner\/$/.test(u)) {
      var s = plannerState(); if (!s) return "";
      var any = Object.keys(s.fields || {}).some(function (k) { return (s.fields[k] || "").trim(); });
      var cks = s.checks || {}; var n = Object.keys(cks).filter(function (k) { return cks[k]; }).length;
      return n >= 14 ? "done" : (any || n ? "started" : "");
    }
    var w = get(PFX + u); if (!w) return "";
    var done = Object.keys(w.checks || {}).filter(function (k) { return w.checks[k]; }).length;
    var anyText = Object.keys(w.fields || {}).some(function (k) { return (w.fields[k] || "").trim(); });
    if (w.total && done >= w.total) return "done";
    return (done || anyText || w.visited) ? "started" : "";
  }
  document.querySelectorAll("a.sn[data-progress]").forEach(function (a) { var s = status(a.dataset.progress); if (s) a.classList.add(s); });
  document.querySelectorAll("a.stepdot").forEach(function (a) { var s = status(a.getAttribute("href")); if (s) a.classList.add(s); });
  document.querySelectorAll(".pebble-item[data-progress], a.boat, a.hub, .hero-hull[data-progress]").forEach(function (a) {
    var url = a.dataset.progress || a.getAttribute("href");
    if (!url || url.indexOf("#") === 0) return;
    var s = status(url);
    var dot = document.createElement("span");
    dot.className = "progress-dot" + (s ? " " + s : "");
    dot.setAttribute("aria-hidden", "true");
    var no = a.querySelector(".boat-no"); if (no) { dot.textContent = no.textContent; dot.classList.add("numbered"); }
    dot.title = s === "done" ? "Done" : s === "started" ? "Started" : "Not started";
    (a.querySelector(".pebble") || a).appendChild(dot);
    if (s && a.tagName === "A") a.setAttribute("aria-label", (a.textContent.trim().split("\n")[0]) + (s === "done" ? " (done)" : " (started)"));
  });
})();
