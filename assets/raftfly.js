/* On the landing page: pick the person at the center or any boat, and every boat slides over to the
   left-hand side, in order, where the rail on the planning page picks them up. Then the page opens there. */
(function () {
  "use strict";
  var links = [].slice.call(document.querySelectorAll("a[data-fly]"));
  if (!links.length) return;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var HULL = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 40' preserveAspectRatio='none'%3E%3Cpath d='M3 20C3 9 16 3.5 52 3.5 80 3.5 104 9 117 20 104 31 80 36.5 52 36.5 16 36.5 3 31 3 20Z' fill='%23fbfcfa' stroke='%231c2321' stroke-width='1.6' vector-effect='non-scaling-stroke'/%3E%3C/svg%3E\") center/100% 100% no-repeat";
  // where each boat sits on the rail of the planning page (see assets/deck.css)
  function slot(i) {
    var phone = innerWidth <= 700;
    return phone ? { left: 5, top: 62 + i * 35, width: 50, height: 30 } : { left: 11, top: 104 + i * 39, width: 225, height: 34 };
  }
  links.forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (reduce || e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
      e.preventDefault();
      var flies = links.map(function (el, i) {
        var r = el.getBoundingClientRect(), hub = el.classList.contains("hub");
        var no = el.querySelector(".boat-no"), t = el.querySelector(".boat-title, .hub-title, span:last-child");
        var f = document.createElement("div");
        f.setAttribute("aria-hidden", "true");
        f.style.cssText = "position:fixed;z-index:60;display:flex;align-items:center;gap:6px;overflow:hidden;white-space:nowrap;box-sizing:border-box;" +
          "padding:0 14px 0 6px;font:600 13px/1.1 'Shippori Mincho',Georgia,serif;color:#1c2321;pointer-events:none;" +
          "transition:left .6s cubic-bezier(.5,0,.2,1),top .6s cubic-bezier(.5,0,.2,1),width .6s,height .6s,opacity .6s;" +
          (hub ? "border:1.6px solid #a8261b;border-radius:999px;background:#fffdfb;" : "background:" + HULL + ";") +
          (el === a ? "" : "opacity:.85;") +
          "left:" + r.left + "px;top:" + r.top + "px;width:" + r.width + "px;height:" + r.height + "px";
        f.innerHTML = '<span style="flex:none;width:22px;height:22px;border-radius:50%;border:1.3px solid ' + (hub ? "#a8261b" : "#1c2321") + ';display:grid;place-items:center;background:#f4f6f3;font:700 11px/1 Georgia,serif">' +
          (no ? no.textContent : "") + "</span><span>" + (t ? t.textContent : "") + "</span>";
        document.body.appendChild(f);
        el.style.visibility = "hidden";
        return [f, slot(i)];
      });
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        flies.forEach(function (x) { var s = x[1]; x[0].style.left = s.left + "px"; x[0].style.top = s.top + "px"; x[0].style.width = s.width + "px"; x[0].style.height = s.height + "px"; x[0].style.opacity = "1"; });
      }); });
      try { sessionStorage.setItem("glc-flew", "1"); } catch (x) {}
      setTimeout(function () { location.href = a.href; }, 640);
    });
  });
  // coming back with the browser's Back button: show the raft again
  window.addEventListener("pageshow", function () {
    links.forEach(function (el) { el.style.visibility = ""; });
    document.querySelectorAll("body > div[aria-hidden='true'][style*='position:fixed']").forEach(function (f) { f.remove(); });
  });
})();
