(function () {
  "use strict";
  var KEY = "star-raft-plan-v1";
  var ROLES = window.STAR_RAFT_ROLES || [];
  var CHECKS = [
    ["start-learn", "Spend a bit of time learning about the Star Raft method"],
    ["start-listen", "Start by listening to the person at the centre"],
    ["start-first", "Invite the first person, someone already known and trusted"],
    ["start-modest", "Make the first question modest: “Come, have coffee, and help us think about this for a while.”"],
    ["agree", "Talk through the core agreements together"],
    ["safety", "Make agreements on ‘major safeties’ in the work we do together"],
    ["roles", "Everyone has a role (and knows we take turns)"],
    ["agenda", "Send the agenda in advance and go over it with the person at the centre"],
    ["access", "Meetings are accessible: materials, language, transport, support"],
    ["mirrored", "Find one place where the person’s interest is ‘mirrored’"],
    ["bold", "Choose at least one bold step"],
    ["firststeps", "Each person has declared their own first step"],
    ["next", "Set the date and time of the next meeting"],
    ["reflect", "Take time to reflect on how we’re doing as a circle"]
  ];
  var form = document.getElementById("planner");
  var membersEl = document.getElementById("members");
  var note = document.getElementById("saved-note");
  var state = load();

  function blank() { return { fields: {}, members: [{ name: "", role: "centre", brings: "", anchored: "", firstStep: "" }], checks: {} }; }
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.fields) return s; } catch (e) {}
    return blank();
  }
  var t;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); note.textContent = "Saved on this device."; }
    catch (e) { note.textContent = "This browser can't save the plan; use “Save a copy” instead."; }
    clearTimeout(t); t = setTimeout(function () { note.textContent = ""; }, 2500);
  }
  function role(id) { for (var i = 0; i < ROLES.length; i++) if (ROLES[i].id === id) return ROLES[i]; return ROLES[ROLES.length - 1] || { plain: "", nautical: "", what: "" }; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function bindFields() {
    form.querySelectorAll("[data-k]").forEach(function (el) {
      el.value = state.fields[el.dataset.k] || "";
      el.addEventListener("input", function () { state.fields[el.dataset.k] = el.value; save(); });
    });
  }

  function renderMembers() {
    membersEl.innerHTML = "";
    state.members.forEach(function (m, i) {
      var r = role(m.role);
      var opts = ROLES.map(function (x) { return '<option value="' + x.id + '"' + (x.id === m.role ? " selected" : "") + ">" + esc(x.plain) + " (" + esc(x.nautical) + ")</option>"; }).join("");
      var div = document.createElement("div");
      div.className = "member" + (m.role === "centre" ? " is-centre" : "");
      div.innerHTML =
        '<div class="member-head"><label>Name <input type="text" data-f="name" value="' + esc(m.name) + '"></label>' +
        '<label>Role <select data-f="role">' + opts + "</select></label>" +
        '<button type="button" class="btn quiet remove" aria-label="Remove this person">Remove</button></div>' +
        '<p class="role-what">' + esc(r.what) + "</p>" +
        '<div class="two-col"><label>What they carry on board <small>gifts, skills, interests, resources</small><textarea rows="2" data-f="brings">' + esc(m.brings) + "</textarea></label>" +
        '<label>Where they’re anchored <small>places they have standing and trust</small><textarea rows="2" data-f="anchored">' + esc(m.anchored) + "</textarea></label></div>" +
        '<label>Their own first step <input type="text" data-f="firstStep" value="' + esc(m.firstStep) + '"></label>';
      div.querySelectorAll("[data-f]").forEach(function (el) {
        el.addEventListener(el.tagName === "SELECT" ? "change" : "input", function () {
          m[el.dataset.f] = el.value; save();
          if (el.dataset.f === "role") renderMembers();
        });
      });
      div.querySelector(".remove").addEventListener("click", function () {
        if (state.members.length > 1 || confirmLike()) { state.members.splice(i, 1); save(); renderMembers(); }
      });
      membersEl.appendChild(div);
    });
  }
  function confirmLike() { return true; }

  function renderChecks() {
    var el = document.getElementById("checklist");
    el.innerHTML = CHECKS.map(function (c) {
      return '<label class="check"><input type="checkbox" data-c="' + c[0] + '"' + (state.checks[c[0]] ? " checked" : "") + "> " + esc(c[1]) + "</label>";
    }).join("");
    el.querySelectorAll("[data-c]").forEach(function (cb) {
      cb.addEventListener("change", function () { state.checks[cb.dataset.c] = cb.checked; save(); });
    });
  }

  function f(k) { return (state.fields[k] || "").trim(); }
  function asText() {
    var L = [];
    L.push("STAR RAFT PLAN" + (f("person.name") ? " - " + f("person.name") : ""));
    L.push("");
    var sec = [["Gifts", "person.gifts"], ["Dream", "person.dream"], ["Positive, possible future (by " + (f("future.date") || "?") + ")", "future.picture"],
      ["Now", "now.snapshot"], ["What's helping", "now.helping"], ["What's in the way", "now.inway"],
      ["Who to enroll", "grow.enroll"], ["Where the interest is mirrored", "grow.mirrored"], ["Getting stronger", "grow.stronger"],
      ["Bold step", "steps.bold"], ["Next 30 days", "steps.days30"], ["Next meeting", "steps.nextMeeting"]];
    sec.forEach(function (s) { if (f(s[1])) { L.push(s[0].toUpperCase()); L.push(f(s[1])); L.push(""); } });
    L.push("THE CIRCLE");
    state.members.forEach(function (m) {
      if (!m.name && !m.firstStep) return;
      var r = role(m.role);
      L.push("- " + (m.name || "(name)") + " - " + r.plain + " (" + r.nautical + ")" + (m.firstStep ? ". First step: " + m.firstStep : ""));
    });
    L.push("");
    L.push("CHECKLIST");
    CHECKS.forEach(function (c) { L.push((state.checks[c[0]] ? "[x] " : "[ ] ") + c[1]); });
    return L.join("\n");
  }

  function buildPrint() {
    var pv = document.getElementById("print-view");
    var h = "<h1>Star Raft plan" + (f("person.name") ? ": " + esc(f("person.name")) : "") + "</h1>";
    function block(title, k) { if (f(k)) h += "<h3>" + title + "</h3><p>" + esc(f(k)).replace(/\n/g, "<br>") + "</p>"; }
    block("Gifts", "person.gifts"); block("The dream", "person.dream");
    block("A positive, possible future" + (f("future.date") ? " (by " + esc(f("future.date")) + ")" : ""), "future.picture");
    block("Now", "now.snapshot"); block("What’s helping", "now.helping"); block("What’s in the way", "now.inway");
    h += "<h3>The circle</h3><table><tr><th>Name</th><th>Role</th><th>Carries on board</th><th>Anchored</th><th>First step</th></tr>";
    state.members.forEach(function (m) { var r = role(m.role); h += "<tr><td>" + esc(m.name) + "</td><td>" + esc(r.plain) + " <em>(" + esc(r.nautical) + ")</em></td><td>" + esc(m.brings) + "</td><td>" + esc(m.anchored) + "</td><td>" + esc(m.firstStep) + "</td></tr>"; });
    h += "</table>";
    block("Who we need to enroll", "grow.enroll"); block("Where the interest is ‘mirrored’", "grow.mirrored"); block("Getting stronger", "grow.stronger");
    block("Bold step", "steps.bold"); block("Next 30 days", "steps.days30"); block("Next meeting", "steps.nextMeeting");
    h += "<h3>Checklist</h3><ul class='print-checks'>" + CHECKS.map(function (c) { return "<li>" + (state.checks[c[0]] ? "☑ " : "☐ ") + esc(c[1]) + "</li>"; }).join("") + "</ul>";
    h += "<p class='print-foot'>Printed " + new Date().toLocaleDateString() + " · The Star Raft</p>";
    pv.innerHTML = h;
  }

  document.getElementById("add-member").addEventListener("click", function () {
    state.members.push({ name: "", role: "member", brings: "", anchored: "", firstStep: "" }); save(); renderMembers();
  });
  document.getElementById("print").addEventListener("click", function () { buildPrint(); window.print(); });
  document.getElementById("email").addEventListener("click", function () {
    var body = asText(); if (body.length > 1800) body = body.slice(0, 1800) + "\n\n(Plan shortened for email. Use “Save a copy” or “Print” for the whole plan.)";
    location.href = "mailto:?subject=" + encodeURIComponent("My Star Raft plan") + "&body=" + encodeURIComponent(body);
  });
  document.getElementById("download").addEventListener("click", function () {
    var blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = "star-raft-plan" + (f("person.name") ? "-" + f("person.name").replace(/[^a-z0-9]+/gi, "-").toLowerCase() : "") + ".json";
    document.body.appendChild(a); a.click(); a.remove();
  });
  document.getElementById("upload").addEventListener("change", function (e) {
    var file = e.target.files[0]; if (!file) return;
    var rd = new FileReader();
    rd.onload = function () {
      try { var s = JSON.parse(rd.result); if (!s.fields || !s.members) throw 0; state = s; save(); bindFields(); renderMembers(); renderChecks(); note.textContent = "Plan opened."; }
      catch (x) { note.textContent = "That file isn't a Star Raft plan."; }
    };
    rd.readAsText(file); e.target.value = "";
  });
  var clearArmed = false;
  document.getElementById("clear").addEventListener("click", function (ev) {
    if (!clearArmed) { clearArmed = true; ev.target.textContent = "Press again to clear everything"; setTimeout(function () { clearArmed = false; ev.target.textContent = "Clear this plan"; }, 4000); return; }
    localStorage.removeItem(KEY); state = blank(); bindFields(); renderMembers(); renderChecks();
    clearArmed = false; ev.target.textContent = "Clear this plan"; note.textContent = "Plan cleared from this device.";
  });

  bindFields(); renderMembers(); renderChecks();
})();
