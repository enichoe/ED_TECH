/**
 * ED TECH — Medición Ligera de Conversiones (WhatsApp, Cotizaciones, Formularios)
 * Sin ventanas emergentes ni banners invasivos.
 */
(function (global) {
  'use strict';

  const EDTECH = (global.EDTECH = global.EDTECH || {});
  const EVENTS_KEY = 'edtech_conv_events_v1';

  EDTECH.Analytics = {
    track(eventName, params) {
      const payload = Object.assign({ ts: new Date().toISOString() }, params || {});
      try {
        const prev = JSON.parse(global.sessionStorage.getItem(EVENTS_KEY) || '[]');
        prev.push({ event: eventName, params: payload });
        if (prev.length > 50) prev.shift();
        global.sessionStorage.setItem(EVENTS_KEY, JSON.stringify(prev));
      } catch {}

      if (typeof global.gtag === 'function') global.gtag('event', eventName, params || {});
      if (Array.isArray(global.dataLayer)) global.dataLayer.push({ event: eventName, ...payload });
      if (typeof global.fbq === 'function') global.fbq('trackCustom', eventName, params || {});
    }
  };
})(window);
