/* tet.js: words in two languages, the visit's sign-in state, and the small parts every page of the front door shares.
   Nothing here talks to a server. The sign-in state is only the PUBLIC id of the demo key, kept for this tab. */
(function(){
  "use strict";
  var W = window.TETW || { en:{}, ja:{} };
  var KEY = "tet.session", LKEY = "tet.lang";

  var session = {
    get: function(){
      var raw = null;
      try { raw = window.sessionStorage.getItem(KEY); } catch (e) {}
      try { var o = raw ? JSON.parse(raw) : null; return (o && typeof o.kid === "string" && /^[0-9a-f]{4} [0-9a-f]{4}$/.test(o.kid)) ? o : null; } catch (e) { return null; }
    },
    set: function(o){
      /* this tab's own storage only. window.name is never used: the site that opens a tab can set it (hunt S2-P1) */
      try { window.sessionStorage.setItem(KEY, JSON.stringify({ kid: o.kid })); } catch (e) {}
    },
    clear: function(){
      try { window.sessionStorage.removeItem(KEY); } catch (e) {}
    }
  };

  var lang = "en";
  try { var saved = window.localStorage.getItem(LKEY); if (saved === "en" || saved === "ja") lang = saved; else if (/^ja\b/i.test(navigator.language || "")) lang = "ja"; }
  catch (e) { if (/^ja\b/i.test(navigator.language || "")) lang = "ja"; }

  function t(k, vars){
    var s = (W[lang] && W[lang][k] != null) ? W[lang][k] : (W.en[k] != null ? W.en[k] : "");
    if (vars) s = s.replace(/\{(\w+)\}/g, function(_, n){ return vars[n] != null ? vars[n] : ""; });
    return s;
  }
  var listeners = [];
  function apply(){
    var root = document.documentElement, s = session.get(), vars = { id: s ? s.kid : "" };
    root.lang = lang;
    var nodes = document.querySelectorAll("[data-k]");
    for (var i = 0; i < nodes.length; i++){
      var e = nodes[i], txt = t(e.getAttribute("data-k"), vars);
      if (e.hasAttribute("data-br")){           /* a heading with one chosen break: "a|b" */
        e.textContent = ""; var parts = txt.split("|");
        for (var j = 0; j < parts.length; j++){ if (j) e.appendChild(lang === "ja" ? document.createElement("wbr") : document.createTextNode(" ")); var sp = document.createElement("span"); sp.style.display = "inline-block"; sp.textContent = parts[j]; e.appendChild(sp); }
      } else e.textContent = txt.replace(/\|/g, " ");
    }
    nodes = document.querySelectorAll("[data-k-aria]");
    for (i = 0; i < nodes.length; i++) nodes[i].setAttribute("aria-label", t(nodes[i].getAttribute("data-k-aria"), vars));
    var tk = root.getAttribute("data-title-k") || (document.body && document.body.getAttribute("data-title-k"));
    if (tk) document.title = t(tk, vars);
    var lb = document.getElementById("lang"); if (lb) lb.textContent = lang === "en" ? "日本語" : "English";
    nodes = document.querySelectorAll("[data-in]");  for (i = 0; i < nodes.length; i++) nodes[i].hidden = !s;
    nodes = document.querySelectorAll("[data-out]"); for (i = 0; i < nodes.length; i++) nodes[i].hidden = !!s;
    nodes = document.querySelectorAll("[data-key]"); for (i = 0; i < nodes.length; i++) nodes[i].textContent = s ? s.kid : "";
    for (i = 0; i < listeners.length; i++){ try { listeners[i](lang, s); } catch (e) {} }
  }
  function setLang(l){ lang = l; try { window.localStorage.setItem(LKEY, l); } catch (e) {} apply(); }

  document.addEventListener("click", function(ev){
    var b = ev.target.closest ? ev.target.closest("#lang,[data-signout]") : null; if (!b) return;
    if (b.id === "lang") setLang(lang === "en" ? "ja" : "en");
    else { session.clear(); apply(); if (b.getAttribute("data-signout") === "home") window.location.href = "index.html"; }
  });

  window.TET = { t: t, lang: function(){ return lang; }, setLang: setLang, session: session, apply: apply, onChange: function(f){ listeners.push(f); } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", apply); else apply();
})();
