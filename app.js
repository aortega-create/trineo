(() => {
  "use strict";

  // Enlaces de pago de Stripe. También están escritos en el HTML para que funcionen sin JavaScript.
  const PAYMENT = {
    express: "https://buy.stripe.com/14AfZac0E17A6Q1eT56Vq07", // Anuncio Express, 85 €
    pack: "https://buy.stripe.com/4gM00cfcQaIa7U5dP16Vq08", // Pack Navidad, 199 €
  };

  // Buzón que recibe las peticiones de guion gratis y las dudas.
  const CONTACT_EMAIL = "hola@trineo.smartsystemsagency.com";
  const SCRIPT_SUBJECT = "Quiero el guion de mi anuncio";
  const SCRIPT_BODY = "Negocio: \nWeb o Instagram: \nQué quiero vender estas fiestas: \n";

  // Fechas reales de entrega: 72 h desde el pedido. Cada tramo vale hasta "until" (hora peninsular).
  const DEADLINES = [
    { until: "2026-12-20T23:59:59+01:00", event: "Nochebuena", orderBy: "el domingo 20", ready: "el miércoles 23", next: "Después seguimos haciendo anuncios para Nochevieja y Reyes." },
    { until: "2026-12-27T23:59:59+01:00", event: "Nochevieja", orderBy: "el domingo 27", ready: "el miércoles 30", next: "Después seguimos haciendo anuncios para Reyes y las rebajas de enero." },
    { until: "2027-01-02T23:59:59+01:00", event: "Reyes", orderBy: "el sábado 2 de enero", ready: "el martes 5", next: "Después seguimos haciendo anuncios para las rebajas de enero." },
  ];

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  function setupLinks() {
    $$("[data-pay]").forEach((link) => {
      const url = PAYMENT[link.dataset.pay];
      if (url) link.href = url;
      link.addEventListener("click", () => {
        const value = link.dataset.pay === "express" ? 85 : 199;
        if (window.trineoPixel) window.trineoPixel.track("InitiateCheckout", { value, currency: "EUR" });
      });
    });

    const email = CONTACT_EMAIL.trim();
    if (!email) return;
    $$('[data-contact="address"]').forEach((link) => {
      link.href = `mailto:${email}`;
      link.textContent = email;
    });
  }

  function setupDeadline() {
    const now = Date.now();
    const current = DEADLINES.find((item) => now <= Date.parse(item.until));
    const short = $('[data-deadline="short"]');
    const title = $('[data-deadline="title"]');
    const long = $('[data-deadline="long"]');

    if (!current) {
      if (short) short.textContent = "Entrega en 72 horas desde que tenemos tu material.";
      if (title) title.textContent = "Tu anuncio, listo en 72 horas.";
      if (long) long.textContent = "Las 72 horas cuentan desde que tenemos tu oferta y tu material.";
      return;
    }

    if (short) short.textContent = `Pídelo antes d${current.orderBy} y lo tienes ${current.ready}.`;
    if (title) {
      title.textContent = "";
      const accent = document.createElement("span");
      accent.className = "closing__num";
      accent.textContent = current.event;
      title.append("Para tenerlo antes de ", accent, `, pídelo antes d${current.orderBy}.`);
    }
    if (long) {
      long.textContent = `Si lo pides y nos mandas tu material antes d${current.orderBy}, lo tienes ${current.ready}. ${current.next}`;
    }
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

      // Un vídeo no pisa al otro: al reproducir uno se pausan los demás.
      video.addEventListener("play", () => {
        $$("[data-video] video").forEach((other) => {
          if (other !== video) other.pause();
        });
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
    const plans = $("#precios");
    const closing = $("#reservar");
    let queued = false;

    // La barra fija sobra cuando ya hay botones de compra en pantalla.
    const inView = (element) => {
      if (!element) return false;
      const rect = element.getBoundingClientRect();
      return rect.top < window.innerHeight * 0.85 && rect.bottom > window.innerHeight * 0.3;
    };

    const update = () => {
      queued = false;
      const scrollY = window.scrollY;
      if (header) header.classList.toggle("is-scrolled", scrollY > 8);
      if (mobileBar && hero) {
        const pastHero = scrollY > hero.offsetHeight * 0.6;
        mobileBar.classList.toggle("is-visible", pastHero && !inView(plans) && !inView(closing));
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

  setupLinks();
  setupDeadline();
  setupVideos();
  setupReveals();
  setupScrollUi();
})();
