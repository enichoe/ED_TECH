/**
 * ============================================================================
 * ED TECH — Registro Ligero de Conversiones (js/analytics.js)
 * ============================================================================
 * Guarda eventos clave en sessionStorage y los reenvía a GA4 / GTM / Meta Pixel
 * si están configurados en la página, sin mostrar banners invasivos.
 * ============================================================================
 */
(function (global) {
  'use strict';

  const EDTECH = (global.EDTECH = global.EDTECH || {});
  const EVENTS_KEY = 'edtech_conv_events_v1';

  EDTECH.Analytics = {
    /**
     * Registra un evento de conversión (clics en WhatsApp, envíos de formulario, etc.).
     * @param {string} eventName - Nombre del evento a registrar.
     * @param {Object} [params]  - Datos adicionales de contexto.
     */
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
