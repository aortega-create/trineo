(() => {
  "use strict";

  const PIXEL_ID = "1607600067037284";
  const STORAGE_KEY = "trineo_cookie_consent_v1";

  let pixelLoaded = false;

  function loadPixel() {
    if (pixelLoaded) return;
    pixelLoaded = true;

    /* Meta Pixel base code */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = true;
      n.version = "2.0";
      n.queue = [];
      t = b.createElement(e);
      t.async = true;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");

    window.fbq("init", PIXEL_ID);
    window.fbq("track", "PageView");
  }

  window.trineoPixel = {
    track(name, params) {
      if (!pixelLoaded || typeof window.fbq !== "function") return;
      window.fbq("track", name, params || {});
    },
  };

  function hideBanner() {
    const banner = document.getElementById("trineo-cookie-banner");
    if (banner) banner.remove();
  }

  function decide(value) {
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch (_) {
      /* localStorage may be unavailable; the choice still applies to this page */
    }
    hideBanner();
    if (value === "granted") loadPixel();
  }

  function showBanner() {
    if (document.getElementById("trineo-cookie-banner")) return;
    const banner = document.createElement("div");
    banner.id = "trineo-cookie-banner";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-live", "polite");
    banner.setAttribute("aria-label", "Preferencias de cookies");
    banner.innerHTML = `
      <div style="max-width:1100px;margin:0 auto;display:flex;gap:20px;align-items:center;justify-content:space-between;flex-wrap:wrap">
        <p style="margin:0;font-size:14px;line-height:1.45;color:#f6efe3">
          Usamos cookies de marketing para medir campañas y mejorar los anuncios. Puedes aceptarlas o rechazarlas.
          <a href="/cookies.html" style="color:#e0b15a;text-decoration:underline">Más información</a>.
        </p>
        <div style="display:flex;gap:10px;flex:none">
          <button type="button" data-cookie="denied" style="cursor:pointer;border:1px solid rgba(246,239,227,.5);background:transparent;color:#f6efe3;padding:10px 16px;border-radius:999px;font:inherit;font-weight:600">Rechazar</button>
          <button type="button" data-cookie="granted" style="cursor:pointer;border:0;background:#e5482d;color:#fff;padding:10px 16px;border-radius:999px;font:inherit;font-weight:700">Aceptar</button>
        </div>
      </div>`;
    banner.style.cssText = "position:fixed;z-index:9999;left:0;right:0;bottom:0;background:#0e2a20;color:#f6efe3;padding:16px 20px;border-top:1px solid rgba(224,177,90,.35);font-family:Inter,system-ui,sans-serif;box-shadow:0 -8px 30px rgba(0,0,0,.25)";
    banner.addEventListener("click", (event) => {
      const button = event.target.closest("[data-cookie]");
      if (button) decide(button.dataset.cookie);
    });
    document.body.appendChild(banner);
  }

  function init() {
    let stored = null;
    try {
      stored = window.localStorage.getItem(STORAGE_KEY);
    } catch (_) {
      stored = null;
    }
    if (stored === "granted") loadPixel();
    else if (stored !== "denied") showBanner();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
