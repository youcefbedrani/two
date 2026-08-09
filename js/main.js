/* ==========================================================================
   ScaleUp Media — main.js
   Scroll animations (AOS), sticky navbar, mobile menu, language dropdowns,
   counters, timeline/scaling line draw, FAQ accordion, form validation.
   ========================================================================== */
(function () {
  "use strict";

  var i18n = window.ScaleUpI18n;

  document.addEventListener("DOMContentLoaded", function () {
    initAll();
  });

  function initAll() {
    // Wait for translations to be applied so AOS measures the real layout.
    (i18n.ready || Promise.resolve()).then(function () {
      initAOS();
      initIcons();
    });

    initNavbar();
    initMobileMenu();
    initLanguageDropdowns();
    initFaq();
    initCounters();
    initDrawLines();
    initScrollSpy();
    initContactForm();
    bindLangChangeCleanup();
  }

  /* ---------- AOS + Lucide ---------- */
  function initAOS() {
    if (window.AOS) {
      AOS.init({
        duration: 500,
        easing: "ease-out-cubic",
        once: true,
        offset: 80,
        disable: function () {
          return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        }
      });
    }
  }

  function initIcons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }
  }

  /* ---------- Sticky navbar ---------- */
  function initNavbar() {
    var navbar = document.getElementById("navbar");
    if (!navbar) return;
    var onScroll = function () {
      navbar.classList.toggle("scrolled", window.scrollY > 12);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Mobile menu (slide-in + overlay) ---------- */
  function initMobileMenu() {
    var toggle = document.getElementById("menuToggle");
    var close = document.getElementById("menuClose");
    var menu = document.getElementById("mobileMenu");
    var overlay = document.getElementById("menuOverlay");
    if (!toggle || !menu) return;

    function open() {
      menu.classList.add("open");
      if (overlay) overlay.classList.add("show");
      toggle.setAttribute("aria-expanded", "true");
      document.body.style.overflow = "hidden";
    }
    function closeFn() {
      menu.classList.remove("open");
      if (overlay) overlay.classList.remove("show");
      toggle.setAttribute("aria-expanded", "false");
      document.body.style.overflow = "";
    }

    toggle.addEventListener("click", function () {
      menu.classList.contains("open") ? closeFn() : open();
    });
    if (close) close.addEventListener("click", closeFn);
    if (overlay) overlay.addEventListener("click", closeFn);
    menu.querySelectorAll("a[href^='#']").forEach(function (a) {
      a.addEventListener("click", closeFn);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeFn();
    });
  }

  /* ---------- Language switcher dropdowns (desktop + mobile) ---------- */
  function initLanguageDropdowns() {
    var groups = document.querySelectorAll(".lang-group");
    if (!groups.length) return;

    function closeAll() {
      groups.forEach(function (group) {
        var menu = group.querySelector(".lang-menu");
        var btn = group.querySelector(".lang-toggle");
        if (menu) menu.classList.add("hidden");
        if (btn) btn.setAttribute("aria-expanded", "false");
      });
    }

    groups.forEach(function (group) {
      var btn = group.querySelector(".lang-toggle");
      var menu = group.querySelector(".lang-menu");
      if (!btn || !menu) return;

      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        var wasOpen = !menu.classList.contains("hidden");
        closeAll();
        if (!wasOpen) {
          menu.classList.remove("hidden");
          btn.setAttribute("aria-expanded", "true");
        }
      });

      menu.querySelectorAll("[data-lang-option]").forEach(function (opt) {
        opt.addEventListener("click", function () {
          closeAll();
          if (i18n && typeof i18n.setLang === "function") {
            i18n.setLang(opt.getAttribute("data-lang-option"));
          }
        });
      });
    });

    document.addEventListener("click", closeAll);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeAll();
    });
  }

  /* ---------- FAQ accordion ---------- */
  function initFaq() {
    document.querySelectorAll(".faq-item").forEach(function (item) {
      var btn = item.querySelector(".faq-btn");
      var answer = item.querySelector(".faq-answer");
      if (!btn || !answer) return;

      btn.addEventListener("click", function () {
        var isOpen = item.classList.contains("open");

        // close every other item (single-open accordion)
        document.querySelectorAll(".faq-item.open").forEach(function (other) {
          other.classList.remove("open");
          var otherAnswer = other.querySelector(".faq-answer");
          var otherBtn = other.querySelector(".faq-btn");
          if (otherAnswer) otherAnswer.style.maxHeight = null;
          if (otherBtn) otherBtn.setAttribute("aria-expanded", "false");
        });

        if (!isOpen) {
          item.classList.add("open");
          answer.style.maxHeight = answer.scrollHeight + "px";
          btn.setAttribute("aria-expanded", "true");
        }
      });
    });
  }

  /* ---------- Animated counters ---------- */
  function initCounters() {
    var counters = document.querySelectorAll(".counter[data-target]");
    if (!counters.length) return;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          runCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });

    counters.forEach(function (c) { observer.observe(c); });
  }

  function runCounter(el) {
    var target = parseFloat(el.getAttribute("data-target")) || 0;
    var suffix = el.getAttribute("data-suffix") || "";
    var duration = 1600;
    var start = null;

    function tick(now) {
      if (start === null) start = now;
      var progress = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      var value = Math.round(target * eased);
      el.textContent = value.toLocaleString("en-US") + suffix;
      if (progress < 1) window.requestAnimationFrame(tick);
    }
    window.requestAnimationFrame(tick);
  }

  /* ---------- Line/bars/pop draw-in on scroll ---------- */
  function initDrawLines() {
    var drawables = document.querySelectorAll(
      ".timeline-track, .scale-line, .bar-grow, .pop-on-view, .star-pop"
    );
    if (!drawables.length) return;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("draw");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.3 });

    drawables.forEach(function (d) { observer.observe(d); });
  }

  /* ---------- Active section highlight in the navbar ---------- */
  function initScrollSpy() {
    var sections = Array.prototype.slice.call(document.querySelectorAll("section[id]"));
    var links = Array.prototype.slice.call(document.querySelectorAll(".nav-link"));
    if (!sections.length || !links.length) return;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          links.forEach(function (link) {
            link.classList.toggle(
              "active",
              link.getAttribute("href") === "#" + entry.target.id
            );
          });
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });

    sections.forEach(function (s) { observer.observe(s); });
  }

  /* ---------- Contact form (client validation + Formspree) ---------- */
  function initContactForm() {
    var form = document.getElementById("contactForm");
    if (!form) return;

    var fieldsWrap = document.getElementById("formFields");
    var success = document.getElementById("formSuccess");
    var sendAnother = document.getElementById("sendAnother");
    var submitBtn = form.querySelector('[type="submit"]');
    var originalBtnHTML = submitBtn ? submitBtn.innerHTML : "";

    // clear a field's error state as the user types
    form.querySelectorAll(".field").forEach(function (field) {
      field.addEventListener("input", function () {
        setFieldState(field, true);
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validateForm(form)) return;

      // Action below is a placeholder — see the TODO comment in index.html
      var action = form.getAttribute("action") || "";
      var isPlaceholder =
        !action ||
        action.indexOf("YOUR_ENDPOINT") !== -1 ||
        action.indexOf("formspree.io") === -1;

      disableSubmit(true);
      var submitTask = isPlaceholder
        ? new Promise(function (res) { setTimeout(res, 700); }) // simulate send
        : fetch(action, {
            method: "POST",
            body: new FormData(form),
            headers: { "Accept": "application/json" }
          }).then(function (res) {
            if (!res.ok) throw new Error("Formspree error");
          });

      submitTask
        .then(function () {
          form.reset();
          if (fieldsWrap) fieldsWrap.classList.add("hidden");
          if (success) success.classList.remove("hidden");
        })
        .catch(function () {
          if (submitBtn) submitBtn.innerHTML = originalBtnHTML;
          if (i18n) alert(i18n.t("contact.form.submitError") || "Something went wrong.");
        })
        .finally(function () {
          disableSubmit(false);
        });
    });

    if (sendAnother) {
      sendAnother.addEventListener("click", function () {
        if (success) success.classList.add("hidden");
        if (fieldsWrap) fieldsWrap.classList.remove("hidden");
        var first = form.querySelector("input");
        if (first) first.focus();
      });
    }

    function disableSubmit(disabled) {
      if (!submitBtn) return;
      submitBtn.disabled = disabled;
      if (disabled) {
        submitBtn.innerHTML =
          '<svg class="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none">' +
          '<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>' +
          '<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path></svg>' +
          '<span class="opacity-75">…</span>';
      } else {
        submitBtn.innerHTML = originalBtnHTML;
      }
    }
  }

  function validateForm(form) {
    var valid = true;
    var t = function (key) {
      return i18n && typeof i18n.t === "function" ? i18n.t(key) : "";
    };

    form.querySelectorAll(".field[required]").forEach(function (field) {
      var ok = field.value.trim() !== "";
      setFieldState(field, ok, t("contact.form.required"));
      if (!ok) valid = false;
    });

    var email = form.querySelector('input[type="email"]');
    if (email) {
      var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim());
      setFieldState(email, emailOk, t("contact.form.emailInvalid"));
      if (!emailOk) valid = false;
    }

    return valid;
  }

  function setFieldState(field, valid, message) {
    var wrap = field.closest(".field-wrap");
    field.classList.toggle("invalid", !valid);
    if (!wrap) return;
    var err = wrap.querySelector(".error-text");
    if (err) {
      if (message !== undefined) err.textContent = message;
      err.classList.toggle("show", !valid);
    }
  }

  /* ---------- reset form error states when the language changes ---------- */
  function bindLangChangeCleanup() {
    document.addEventListener("scaleup:langchange", function () {
      document.querySelectorAll(".field").forEach(function (f) {
        f.classList.remove("invalid");
      });
      document.querySelectorAll(".error-text").forEach(function (e) {
        e.classList.remove("show");
      });
    });
  }
})();
