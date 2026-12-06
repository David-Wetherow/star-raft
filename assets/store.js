/* Where a circle's plan is kept in this browser - the person chooses.
   "device"  (default): kept in this browser until it is cleared.
   "session": forgotten when this tab or window is closed. Best on shared computers.
   Either way, nothing is ever sent anywhere. */
(function () {
  var PREF = "star-raft-storage", PFX = "star-raft-wb:", PLAN = "star-raft-plan-v1";
  function mode() { try { return localStorage.getItem(PREF) === "session" ? "session" : "device"; } catch (e) { return "device"; } }
  function store() { try { return mode() === "session" ? window.sessionStorage : window.localStorage; } catch (e) { return window.sessionStorage; } }
  function isPlanKey(k) { return k === PLAN || (k && k.indexOf(PFX) === 0); }
  function setMode(m) {
    if (m === mode()) return;
    var from = store();
    try { localStorage.setItem(PREF, m); } catch (e) {}
    var to = store();
    Object.keys(from).forEach(function (k) { if (isPlanKey(k)) { to.setItem(k, from.getItem(k)); from.removeItem(k); } });
  }
  window.SRStore = store;
  window.SRStoreMode = mode;
  window.SRSetStoreMode = setMode;
  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll('input[name="sr-store"]').forEach(function (r) {
      r.checked = r.value === mode();
      r.addEventListener("change", function () {
        if (!r.checked) return;
        setMode(r.value);
        document.querySelectorAll('input[name="sr-store"]').forEach(function (o) { o.checked = o.value === r.value; });
        document.querySelectorAll(".store-note").forEach(function (n) {
          n.textContent = r.value === "session" ? "Done. Your plan will be forgotten when you close this tab, so download it before you go." : "Done. Your plan will stay in this browser until you clear it.";
        });
      });
    });
  });
})();
