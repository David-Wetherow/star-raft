/* Reads every page of the site and reports where a visitor could get lost. Runs only in the browser, only when asked. */
(function () {
  var btn = document.getElementById("health-run"); if (!btn) return;
  var pages = JSON.parse(document.getElementById("site-pages").textContent);
  var status = document.querySelector(".health-status"), out = document.querySelector(".health-out");
  function norm(u) { try { var x = new URL(u, location.href); if (x.host !== location.host) return null; var p = x.pathname; if (!/\/$/.test(p) && !/\.\w+$/.test(p)) p += "/"; return p; } catch (e) { return null; } }
  btn.addEventListener("click", function () {
    btn.disabled = true; status.textContent = "Reading " + pages.length + " pages…";
    var known = {}; pages.forEach(function (p) { known[p.url] = p; p.inbound = {}; });
    Promise.all(pages.map(function (p) {
      return fetch(p.url).then(function (r) { return r.ok ? r.text() : ""; }).then(function (html) {
        var doc = new DOMParser().parseFromString(html, "text/html");
        var main = doc.querySelector("main") || doc.body;
        // count only links in the page itself, not the header menu or the footer
        main.querySelectorAll(".stepnav").forEach(function (n) { n.setAttribute("data-skip", ""); });
        var out = {}, broken = [], back = 0;
        main.querySelectorAll("a[href]").forEach(function (a) {
          if (a.closest("[data-skip]") || a.closest(".is-home")) return;
          if (a.closest(".is-up")) { back = 1; return; }
          var h = a.getAttribute("href"); if (/^(#|mailto:|tel:)/.test(h)) return;
          var u = norm(h); if (!u) return;
          if (u.split("#")[0] === p.url) return;
          if (/\/assets\//.test(u)) return;
          if (!known[u] && /\/$/.test(u)) broken.push(h);
          out[u] = 1;
        });
        p.outbound = Object.keys(out); p.broken = broken; p.back = back;
        main.querySelectorAll(".is-story, .listen").forEach(function (n) { n.remove(); });
        var text = (main.textContent || "").replace(/\s+/g, " ");
        p.words = text.split(" ").length;
        p.waiting = (text.match(/David will add|coming soon|to come|TODO/gi) || []).length;
        p.missing = !html;
      });
    })).then(function () {
      pages.forEach(function (p) { (p.outbound || []).forEach(function (u) { if (known[u]) known[u].inbound[p.url] = 1; }); });
      var rows = pages.map(function (p) {
        var flags = [], inb = Object.keys(p.inbound).length;
        if (p.missing) flags.push(["bad", "page doesn't load"]);
        if (inb === 0 && p.url !== known[pages[0].url].url) flags.push(["bad", "nothing links here (only the menu or footer)"]);
        if (!p.outbound || p.outbound.length === 0) flags.push(p.back ? ["warn", "only way on is back up"] : ["bad", "dead end: no way onward"]);
        if (p.broken && p.broken.length) flags.push(["bad", "broken link: " + p.broken.join(", ")]);
        if (p.step && !p.form) flags.push(["warn", "step with no planning form"]);
        if (p.words < 180) flags.push(["warn", "thin: " + p.words + " words"]);
        if (p.waiting) flags.push(["warn", p.waiting + " spot" + (p.waiting > 1 ? "s" : "") + " waiting for David"]);
        return { p: p, inb: inb, flags: flags };
      }).sort(function (a, b) { return b.flags.length - a.flags.length || a.p.title.localeCompare(b.p.title); });
      var bad = rows.filter(function (r) { return r.flags.length; }).length;
      status.textContent = bad + " of " + rows.length + " pages need a look.";
      var t = '<table class="health-table"><thead><tr><th>Page</th><th>Links in</th><th>Links out</th><th>What to look at</th></tr></thead><tbody>';
      rows.forEach(function (r) {
        t += '<tr class="' + (r.flags.some(function (f) { return f[0] === "bad"; }) ? "is-bad" : r.flags.length ? "is-warn" : "is-ok") + '"><td><a href="' + r.p.url + '">' + r.p.title.replace(/</g, "&lt;") + "</a></td><td>" + r.inb + "</td><td>" + (r.p.outbound || []).length + "</td><td>" +
          (r.flags.length ? r.flags.map(function (f) { return '<span class="flag ' + f[0] + '">' + f[1].replace(/</g, "&lt;") + "</span>"; }).join(" ") : '<span class="flag ok">fine</span>') + "</td></tr>";
      });
      out.innerHTML = t + "</tbody></table>"; btn.disabled = false; btn.textContent = "Check again";
    });
  });
})();
