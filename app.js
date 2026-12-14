(() => {
  "use strict";

  // CTA principal: enlace de pago de Stripe. whatsapp: prefijo de país, sin "+".
  const PAYMENT_URL = "https://buy.stripe.com/28E7sE4yc5nQgqBfX96Vq04";
  const CONTACT = {
    whatsapp: "",
    email: "albert@smartsystemsagency.com",
  };

  const WHATSAPP_MESSAGE = "Hola, quiero el Pack Navidad de Trineo Ads para mi negocio";
  const EMAIL_SUBJECT = "Pack Navidad de Trineo Ads";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const normalizePhone = (value) => String(value || "").replace(/\D/g, "").replace(/^00/, "");

  const buildWhatsAppUrl = (number) => {
    const phone = normalizePhone(number);
    return phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`
      : "";
  };

  const buildEmailUrl = (address) => {
    const email = String(address || "").trim();
    return email
      ? `mailto:${email}?subject=${encodeURIComponent(EMAIL_SUBJECT)}&body=${encodeURIComponent(WHATSAPP_MESSAGE)}`
      : "";
  };

  function setupContact() {
    const whatsappUrl = buildWhatsAppUrl(CONTACT.whatsapp);
    const emailUrl = buildEmailUrl(CONTACT.email);
    const primaryUrl = PAYMENT_URL || whatsappUrl || emailUrl;
    const primaryKind = PAYMENT_URL ? "payment" : whatsappUrl ? "whatsapp" : emailUrl ? "email" : "";
    const ctaLinks = $$("[data-cta]");
    const fallbackPanel = $("#contacto");

    ctaLinks.forEach((link) => {
      if (primaryUrl) {
        link.href = primaryUrl;
        if (primaryKind === "whatsapp" || primaryKind === "payment") {
          link.target = "_blank";
          link.rel = "noopener noreferrer";
        } else {
          link.removeAttribute("target");
          link.removeAttribute("rel");
        }
        return;
      }

      link.href = "#contacto";
      link.addEventListener("click", (event) => {
        event.preventDefault();
        if (!fallbackPanel) return;
        fallbackPanel.hidden = false;
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        fallbackPanel.focus({ preventScroll: true });
        fallbackPanel.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      });
    });

    const footerWhatsApp = $('[data-contact="whatsapp"]');
    const footerEmail = $('[data-contact="email"]');
    const footerPending = $("[data-contact-pending]");

    if (footerWhatsApp) {
      if (whatsappUrl) {
        footerWhatsApp.href = whatsappUrl;
        footerWhatsApp.hidden = false;
      } else {
        footerWhatsApp.hidden = true;
      }
    }
    if (footerEmail) {
      if (emailUrl) {
        footerEmail.href = emailUrl;
        footerEmail.hidden = false;
      } else {
        footerEmail.hidden = true;
      }
    }
    if (footerPending) footerPending.hidden = Boolean(primaryUrl);
  }

  function setupVideos() {
    $$("[data-video]").forEach((frame) => {
      const video = $("video", frame);
      if (!video) return;

      const markMissingIfFailed = () => {
        if (video.readyState !== HTMLMediaElement.HAVE_NOTHING) return;
        if (video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE || video.error) {
          frame.classList.add("is-missing");
        }
      };
      const markReady = () => frame.classList.remove("is-missing");

      video.addEventListener("loadedmetadata", markReady);
      video.addEventListener("loadeddata", markReady);
      video.addEventListener("canplay", markReady);
      video.addEventListener("error", markMissingIfFailed);
      $$("source", video).forEach((source) => {
        source.addEventListener("error", () => window.setTimeout(markMissingIfFailed, 0));
      });

      // A deferred script can run after the browser already gave up on a missing file.
      if (video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) markMissingIfFailed();
      window.setTimeout(markMissingIfFailed, 1500);
    });
  }

  function setupReveals() {
    const items = $$(".reveal");
    if (!items.length) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || !("IntersectionObserver" in window)) {
      items.forEach((item) => item.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, currentObserver) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          currentObserver.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.06 }
    );
    items.forEach((item) => observer.observe(item));
  }

  function setupScrollUi() {
    const header = $("[data-header]");
    const mobileBar = $("[data-mobile-bar]");
    const hero = $("#inicio");
    const closing = $("#reservar");
    let queued = false;

    const update = () => {
      queued = false;
      const scrollY = window.scrollY;
      if (header) header.classList.toggle("is-scrolled", scrollY > 8);
      if (mobileBar && hero && closing) {
        const pastHero = scrollY > hero.offsetHeight * 0.85;
        const closingInView = closing.getBoundingClientRect().top < window.innerHeight * 0.85;
        mobileBar.classList.toggle("is-visible", pastHero && !closingInView);
      }
    };

    const requestUpdate = () => {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(update);
    };

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    window.addEventListener("load", requestUpdate);
    update();
  }

  setupContact();
  setupVideos();
  setupReveals();
  setupScrollUi();
})();
