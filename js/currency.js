/* ==========================================================================
   ScaleUp Media — currency.js
   Shows the price in the right currency for the active language and the
   visitor's country (IP detection):

     - French / Spanish / German / Italian  ->  EUR (Europe)
     - English                              ->  USD
     - Arabic                               ->  USD by default, but if the
       visitor is in the Middle East / North Africa / Africa, the price is
       shown in that country's local currency (e.g. Saudi Arabia -> SAR).

   Country detection uses the free ipapi.co JSONP API and caches the result
   in localStorage for one day (so it's only called once per visitor).
   Rates below are approximate conversions from the USD base price — update
   them periodically.
   ========================================================================== */
(function () {
  "use strict";

  var DEFAULT_BASE = 1200; // USD — overridden by pricing.package.basePrice in the active language

  var STORAGE_KEY = "scaleup_country";
  var TTL = 24 * 60 * 60 * 1000; // 1 day

  /* language -> default currency (no IP override) */
  var LANG_CURRENCY = {
    en: "USD",
    ar: "USD",
    fr: "EUR",
    es: "EUR",
    de: "EUR",
    it: "EUR"
  };

  /* default formatting locale per language (used when no country override) */
  var LANG_LOCALE = {
    en: "en-US",
    ar: "ar-EG-u-nu-latn", // Latin digits, matches the site's Arabic style
    fr: "fr-FR",
    es: "es-ES",
    de: "de-DE",
    it: "it-IT"
  };

  /* country code (ISO-3166 alpha-2) -> local currency for Arabic visitors.
     rate = approx USD -> local. Add more countries here as needed. */
  var COUNTRY_CURRENCY = {
    /* Gulf & Middle East */
    SA: { currency: "SAR", rate: 3.75,  locale: "ar-SA" },
    AE: { currency: "AED", rate: 3.67,  locale: "ar-AE" },
    QA: { currency: "QAR", rate: 3.64,  locale: "ar-QA" },
    KW: { currency: "KWD", rate: 0.31,  locale: "ar-KW" },
    BH: { currency: "BHD", rate: 0.38,  locale: "ar-BH" },
    OM: { currency: "OMR", rate: 0.39,  locale: "ar-OM" },
    JO: { currency: "JOD", rate: 0.71,  locale: "ar-JO" },
    IQ: { currency: "IQD", rate: 1310,  locale: "ar-IQ" },
    LB: { currency: "LBP", rate: 89500, locale: "ar-LB" },
    YE: { currency: "YER", rate: 250,   locale: "ar-YE" },
    PS: { currency: "ILS", rate: 3.72,  locale: "ar-PS" },
    SY: { currency: "SYP", rate: 13000, locale: "ar-SY" },
    TR: { currency: "TRY", rate: 32.5,  locale: "tr-TR" },
    IR: { currency: "IRR", rate: 42075, locale: "fa-IR" },
    /* North Africa & Arab Africa */
    EG: { currency: "EGP", rate: 48.6,  locale: "ar-EG" },
    DZ: { currency: "DZD", rate: 134.5, locale: "ar-DZ" },
    MA: { currency: "MAD", rate: 10.0,  locale: "ar-MA" },
    TN: { currency: "TND", rate: 3.12,  locale: "ar-TN" },
    LY: { currency: "LYD", rate: 4.83,  locale: "ar-LY" },
    SD: { currency: "SDG", rate: 601,   locale: "ar-SD" },
    MR: { currency: "MRU", rate: 37.5,  locale: "ar-MR" },
    SO: { currency: "SOS", rate: 571,   locale: "so-SO" },
    DJ: { currency: "DJF", rate: 178,   locale: "ar-DJ" },
    KM: { currency: "KMF", rate: 450,   locale: "ar-KM" }
  };

  var currentCountry = null;

  function storageGet(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function storageSet(key, value) {
    try { window.localStorage.setItem(key, value); } catch (e) { /* ignore */ }
  }

  function readCountry() {
    try {
      var raw = storageGet(STORAGE_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || !data.c || !data.t) return null;
      if (Date.now() - data.t > TTL) return null;
      return data.c;
    } catch (e) {
      return null;
    }
  }

  function writeCountry(code) {
    try {
      storageSet(STORAGE_KEY, JSON.stringify({ c: code, t: Date.now() }));
    } catch (e) { /* ignore */ }
  }

  /* ---------- IP detection via ipapi.co JSONP (no CORS needed) ---------- */
  function detectCountry() {
    var cached = readCountry();
    if (cached) {
      currentCountry = cached;
      return Promise.resolve(cached);
    }

    return new Promise(function (resolve) {
      var done = false;
      var timer = setTimeout(function () {
        if (!done) { done = true; resolve(null); }
      }, 6000);

      var cb = "scaleup_ip_cb_" + Date.now();
      window[cb] = function (data) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        var country = data && (data.country || data.country_code || null);
        if (country) writeCountry(country);
        currentCountry = country || null;
        resolve(currentCountry);
      };

      var s = document.createElement("script");
      s.src = "https://ipapi.co/json/?callback=" + cb;
      s.async = true;
      s.onerror = function () {
        if (!done) { done = true; clearTimeout(timer); resolve(null); }
      };
      document.head.appendChild(s);
    });
  }

  /* ---------- currency resolution ---------- */
  function resolveCurrency(lang, country) {
    if (lang === "ar" && country && COUNTRY_CURRENCY[country]) {
      return COUNTRY_CURRENCY[country];
    }
    return null;
  }

  function getBasePrice() {
    try {
      var b = window.ScaleUpI18n && typeof window.ScaleUpI18n.t === "function"
        ? window.ScaleUpI18n.t("pricing.package.basePrice")
        : null;
      return typeof b === "number" && b > 0 ? b : DEFAULT_BASE;
    } catch (e) {
      return DEFAULT_BASE;
    }
  }

  function formatPrice(lang, country, base) {
    var spec = resolveCurrency(lang, country);
    var currency = spec ? spec.currency : (LANG_CURRENCY[lang] || "USD");
    var locale = spec ? spec.locale : (LANG_LOCALE[lang] || "en-US");
    var amount = spec ? Math.round(base * spec.rate) : base;

    try {
      return new Intl.NumberFormat(locale, {
        style: "currency",
        currency: currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
      }).format(amount);
    } catch (e) {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
      }).format(amount);
    }
  }

  function render() {
    var el = document.getElementById("priceValue");
    if (!el) return;
    var lang = window.ScaleUpI18n && typeof window.ScaleUpI18n.getLang === "function"
      ? window.ScaleUpI18n.getLang()
      : "en";
    el.textContent = formatPrice(lang, currentCountry, getBasePrice());
  }

  /* ---------- init ---------- */
  function init() {
    var start = function () {
      render();
      detectCountry().then(function () {
        render();
      });
    };

    if (window.ScaleUpI18n && window.ScaleUpI18n.ready) {
      window.ScaleUpI18n.ready.then(start);
    } else {
      document.addEventListener("DOMContentLoaded", start);
    }

    document.addEventListener("scaleup:langchange", render);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.ScaleUpCurrency = {
    render: render,
    getCountry: function () { return currentCountry; }
  };
})();
