/* ==========================================================================
   ScaleUp Media — i18n.js
   Loads the right /lang/*.json file and swaps every translated element,
   without reloading the page. Handles RTL for Arabic, localStorage
   persistence and browser-language detection.

   Translation sources, in order of preference:
     1. fetch("lang/{code}.json")  -> works when served over http/https
     2. inline <script type="application/json"> in index.html -> works even
        when the page is opened directly as a file (file://)
   ========================================================================== */
(function () {
  "use strict";

  var SUPPORTED = ["en", "fr", "ar", "es", "de", "it"];
  var DEFAULT_LANG = "en";
  var STORAGE_KEY = "scaleup_lang";

  var currentLang = DEFAULT_LANG;
  var dict = {};
  var readyResolve = null;
  var ready = new Promise(function (resolve) {
    readyResolve = resolve;
  });

  /* ---------- storage helpers (wrapped in try/catch for private mode) ---------- */
  function storageGet(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function storageSet(key, value) {
    try { window.localStorage.setItem(key, value); } catch (e) { /* ignore */ }
  }

  /* ---------- detect a supported language from the browser ---------- */
  function detectBrowserLang() {
    try {
      var navLangs = window.navigator.languages || [window.navigator.language || DEFAULT_LANG];
      for (var i = 0; i < navLangs.length; i++) {
        var code = String(navLangs[i]).toLowerCase().split("-")[0];
        if (SUPPORTED.indexOf(code) !== -1) return code;
      }
    } catch (e) { /* ignore */ }
    return DEFAULT_LANG;
  }

  /* ---------- URL-based language routing ----------
     A language can be pinned to a shareable link, e.g.:
       https://yoursite.com/#/ar   -> Arabic  (for Middle East clients)
       https://yoursite.com/#/es   -> Spanish (for Spain clients)
       https://yoursite.com/?lang=fr  (query param also supported)
     The URL always wins over saved preference / browser language, so the
     recipient sees the language you chose regardless of their own settings. */
  function normalizeCode(code) {
    code = String(code).toLowerCase();
    return SUPPORTED.indexOf(code) !== -1 ? code : null;
  }

  function getUrlLang() {
    try {
      var hash = window.location.hash || "";
      var m = hash.match(/^#\/([a-z]{2})(?:\/|$)/i);
      if (m) return normalizeCode(m[1]);

      var q = (window.location.search || "").match(/[?&]lang=([a-z]{2})(?:&|$)/i);
      if (q) return normalizeCode(q[1]);
    } catch (e) { /* ignore */ }
    return null;
  }

  function setUrlHash(code) {
    try {
      if (window.location.hash !== "#/" + code) {
        // setting the hash never scrolls (no element has that id) and keeps
        // the address bar in sync so the current language is always shareable
        window.location.hash = "/" + code;
      }
    } catch (e) { /* ignore */ }
  }

  /* ---------- load a translation JSON (fetch first, inline fallback) ---------- */
  function loadJson(code) {
    return fetch("lang/" + code + ".json")
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .catch(function () {
        // fetch failed (e.g. file:// protocol) -> use inline copy from index.html
        var inline = document.getElementById("lang-data-" + code);
        if (inline && inline.textContent) {
          try { return JSON.parse(inline.textContent); } catch (e) { /* fall through */ }
        }
        var fallback = document.getElementById("lang-data-" + DEFAULT_LANG);
        if (fallback && fallback.textContent) {
          try { return JSON.parse(fallback.textContent); } catch (e2) { /* fall through */ }
        }
        throw new Error("No translation source available for: " + code);
      });
  }

  /* ---------- resolve a dotted key from the active dictionary ---------- */
  function resolve(path) {
    return String(path).split(".").reduce(function (o, k) {
      return o && typeof o === "object" ? o[k] : undefined;
    }, dict);
  }

  /* ---------- apply translations to the DOM ---------- */
  function applyText() {
    var nodes, i, value, el;

    nodes = document.querySelectorAll("[data-i18n]");
    for (i = 0; i < nodes.length; i++) {
      el = nodes[i];
      value = resolve(el.getAttribute("data-i18n"));
      if (value !== undefined && value !== null) el.textContent = value;
    }

    nodes = document.querySelectorAll("[data-i18n-placeholder]");
    for (i = 0; i < nodes.length; i++) {
      el = nodes[i];
      value = resolve(el.getAttribute("data-i18n-placeholder"));
      if (value !== undefined && value !== null) el.setAttribute("placeholder", value);
    }

    nodes = document.querySelectorAll("[data-i18n-aria-label]");
    for (i = 0; i < nodes.length; i++) {
      el = nodes[i];
      value = resolve(el.getAttribute("data-i18n-aria-label"));
      if (value !== undefined && value !== null) el.setAttribute("aria-label", value);
    }

    nodes = document.querySelectorAll("[data-i18n-title]");
    for (i = 0; i < nodes.length; i++) {
      el = nodes[i];
      value = resolve(el.getAttribute("data-i18n-title"));
      if (value !== undefined && value !== null) el.setAttribute("title", value);
    }

    nodes = document.querySelectorAll("[data-i18n-alt]");
    for (i = 0; i < nodes.length; i++) {
      el = nodes[i];
      value = resolve(el.getAttribute("data-i18n-alt"));
      if (value !== undefined && value !== null) el.setAttribute("alt", value);
    }

    nodes = document.querySelectorAll("[data-i18n-href]");
    for (i = 0; i < nodes.length; i++) {
      el = nodes[i];
      value = resolve(el.getAttribute("data-i18n-href"));
      if (value !== undefined && value !== null) el.setAttribute("href", value);
    }

    // WhatsApp button link = number + pre-filled translated message
    nodes = document.querySelectorAll("[data-i18n-whatsapp]");
    for (i = 0; i < nodes.length; i++) {
      el = nodes[i];
      var number = resolve("contact.whatsappNumber");
      var message = resolve("contact.whatsappMessage");
      if (number) {
        el.setAttribute(
          "href",
          "https://wa.me/" + String(number).replace(/[^0-9]/g, "") + "?text=" + encodeURIComponent(message || "")
        );
      }
    }
  }

  /* ---------- update SEO / social meta tags from the active language ---------- */
  function setMeta(attr, content, kind) {
    var selector = kind === "property"
      ? 'meta[property="' + attr + '"]'
      : 'meta[name="' + attr + '"]';
    var el = document.querySelector(selector);
    if (!el) {
      el = document.createElement("meta");
      if (kind === "property") el.setAttribute("property", attr);
      else el.setAttribute("name", attr);
      document.head.appendChild(el);
    }
    el.setAttribute("content", content);
  }

  function updateMeta() {
    var meta = dict.meta || {};
    if (meta.title) {
      document.title = meta.title;
      setMeta("og:title", meta.ogTitle || meta.title, "property");
      setMeta("twitter:title", meta.ogTitle || meta.title, "property");
    }
    if (meta.description) {
      setMeta("description", meta.description, "name");
      setMeta("og:description", meta.ogDescription || meta.description, "property");
      setMeta("twitter:description", meta.ogDescription || meta.description, "property");
    }
  }

  /* ---------- keep every language switcher in sync ---------- */
  function updateSwitchers() {
    var nodes = document.querySelectorAll("[data-lang-current]");
    var i, el;
    for (i = 0; i < nodes.length; i++) {
      nodes[i].textContent = currentLang.toUpperCase();
    }
    nodes = document.querySelectorAll("[data-lang-option]");
    for (i = 0; i < nodes.length; i++) {
      el = nodes[i];
      var isActive = el.getAttribute("data-lang-option") === currentLang;
      el.classList.toggle("is-active", isActive);
      el.setAttribute("aria-current", isActive ? "true" : "false");
    }
  }

  /* ---------- switch language (async, no page reload) ---------- */
  function setLang(code, persist) {
    if (SUPPORTED.indexOf(code) === -1) code = DEFAULT_LANG;
    return loadJson(code)
      .then(function (data) {
        dict = data;
        currentLang = code;

        document.documentElement.lang = code;
        document.documentElement.dir = code === "ar" ? "rtl" : "ltr";

        if (persist !== false) storageSet(STORAGE_KEY, code);

        applyText();
        updateMeta();
        updateSwitchers();
        setUrlHash(code);

        // re-measure AOS positions after text swapped (keeps animations accurate)
        if (window.AOS && typeof window.AOS.refreshHard === "function") {
          window.AOS.refreshHard();
        }

        document.dispatchEvent(new CustomEvent("scaleup:langchange", {
          detail: { lang: code }
        }));
        return code;
      })
      .catch(function (err) {
        // never leave the UI broken: fall back to the default language
        if (code !== DEFAULT_LANG) return setLang(DEFAULT_LANG, persist);
        console.error("[i18n] Failed to load translations:", err);
      });
  }

  /* ---------- init: URL > saved preference > browser detection > default ---------- */
  function resolveInitial() {
    var url = getUrlLang();
    if (url) return { code: url, persist: false };

    var stored = storageGet(STORAGE_KEY);
    if (stored && SUPPORTED.indexOf(stored) !== -1) return { code: stored, persist: true };

    return { code: detectBrowserLang(), persist: true };
  }

  function init() {
    var resolved = resolveInitial();
    setLang(resolved.code, resolved.persist).then(function () {
      readyResolve(resolved.code);
    });

    // support back/forward navigation between languages
    window.addEventListener("hashchange", function () {
      var lang = getUrlLang();
      if (lang && lang !== currentLang) setLang(lang, false);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.ScaleUpI18n = {
    ready: ready,
    setLang: setLang,
    getLang: function () { return currentLang; },
    t: resolve,
    SUPPORTED: SUPPORTED,
    getUrl: function (code) {
      var c = normalizeCode(code) || currentLang;
      try {
        return window.location.href.split("#")[0].split("?")[0] + "#/" + c;
      } catch (e) {
        return "#/" + c;
      }
    }
  };
})();
