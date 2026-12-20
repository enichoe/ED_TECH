/**
 * ED TECH — Cotizador Comercial Interactivo (Sin registro obligatorio, orientado a cierre)
 * ---------------------------------------------------------------------------------------
 * Permite seleccionar servicio, tipo de negocio, objetivos, funcionalidades,
 * presupuesto referencial, plazo y enviar por WhatsApp, correo o PDF.
 */
(function (global) {
  'use strict';

  const EDTECH = (global.EDTECH = global.EDTECH || {});

  EDTECH.initCotizador = function () {
    const form = document.getElementById('commercialQuoteForm');
    if (!form) return;

    const { CONFIG, Analytics } = EDTECH;
    const statusEl = document.getElementById('cotStatus');

    function getCheckedValues(name) {
      return Array.from(form.querySelectorAll(`input[name="${name}"]:checked`)).map((el) => el.value);
    }

    function collectData() {
      const fd = new FormData(form);
      return {
        service: String(fd.get('service') || '').trim(),
        businessType: String(fd.get('businessType') || '').trim(),
        budget: String(fd.get('budget') || '').trim(),
        timeline: String(fd.get('timeline') || '').trim(),
        objectives: getCheckedValues('objectives'),
        features: getCheckedValues('features'),
        name: String(fd.get('name') || '').trim(),
        company: String(fd.get('company') || '').trim(),
        phone: String(fd.get('phone') || '').trim(),
        email: String(fd.get('email') || '').trim(),
        notes: String(fd.get('notes') || '').trim()
      };
    }

    function updateSummaryPreview() {
      const d = collectData();
      const box = document.getElementById('cotSummaryPreview');
      if (!box) return;
      box.textContent = '';

      const rows = [
        ['Servicio', d.service || 'Por seleccionar'],
        ['Tipo de negocio', d.businessType || 'No especificado'],
        ['Objetivos', d.objectives.length ? d.objectives.join(', ') : 'Por definir'],
        ['Funcionalidades', d.features.length ? d.features.join(', ') : 'A recomendar en asesoría'],
        ['Presupuesto aprox.', d.budget || 'Por evaluar'],
        ['Plazo esperado', d.timeline || 'Por coordinar']
      ];
      rows.forEach(([k, v]) => {
        const li = document.createElement('li');
        const b = document.createElement('strong');
        b.textContent = `${k}: `;
        li.append(b, document.createTextNode(v));
        box.appendChild(li);
      });
    }

    function buildMessageText(d) {
      return [
        'Hola ED TECH, solicito una cotización comercial:',
        `- Servicio: ${d.service}`,
        `- Tipo de negocio: ${d.businessType}`,
        d.objectives.length ? `- Objetivos: ${d.objectives.join(', ')}` : '',
        d.features.length ? `- Funcionalidades: ${d.features.join(', ')}` : '',
        `- Presupuesto aproximado: ${d.budget}`,
        `- Plazo esperado: ${d.timeline}`,
        `- Contacto: ${d.name}${d.company ? ` (${d.company})` : ''} | Tel: ${d.phone} | Correo: ${d.email}`,
        d.notes ? `- Detalles adicionales: ${d.notes}` : ''
      ].filter(Boolean).join('\n');
    }

    function validateRequired(d) {
      if (!d.service || !d.name || !d.phone) {
        if (statusEl) {
          statusEl.className = 'form-status err';
          statusEl.textContent = 'Por favor selecciona el servicio e ingresa tu nombre y celular/WhatsApp.';
        }
        return false;
      }
      return true;
    }

    form.addEventListener('input', updateSummaryPreview);
    form.addEventListener('change', updateSummaryPreview);

    const waBtn = document.getElementById('cotSendWa');
    if (waBtn) {
      waBtn.addEventListener('click', () => {
        const d = collectData();
        if (!validateRequired(d)) return;
        if (Analytics) Analytics.track('quote_request', { channel: 'whatsapp', service: d.service });
        if (statusEl) {
          statusEl.className = 'form-status ok';
          statusEl.textContent = 'Abriendo WhatsApp con el resumen de tu solicitud...';
        }
        global.open(`https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(buildMessageText(d))}`, '_blank', 'noopener');
      });
    }

    const emailBtn = document.getElementById('cotSendEmail');
    if (emailBtn) {
      emailBtn.addEventListener('click', () => {
        const d = collectData();
        if (!validateRequired(d)) return;
        if (Analytics) Analytics.track('quote_request', { channel: 'email', service: d.service });
        global.location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(`Solicitud de Cotización: ${d.service} - ${d.name}`)}&body=${encodeURIComponent(buildMessageText(d))}`;
      });
    }

    const pdfBtn = document.getElementById('cotDownloadPdf');
    if (pdfBtn) {
      pdfBtn.addEventListener('click', () => {
        const d = collectData();
        if (!validateRequired(d)) return;
        if (Analytics) Analytics.track('quote_request', { channel: 'pdf', service: d.service });
        EDTECH.downloadPdfReport({
          filename: `ED-TECH-Solicitud-${d.name.replace(/\s+/g, '-')}.pdf`,
          title: 'Resumen de Solicitud de Cotización',
          subtitle: 'Documento preparado para evaluación comercial y técnica',
          meta: [
            { label: 'Solicitante', value: `${d.name}${d.company ? ` (${d.company})` : ''}` },
            { label: 'Contacto', value: `${d.phone} / ${d.email || 'No indicado'}` },
            { label: 'Servicio', value: d.service },
            { label: 'Tipo de negocio', value: d.businessType },
            { label: 'Plazo / Presupuesto', value: `${d.timeline} / ${d.budget}` }
          ],
          sections: [
            {
              heading: 'Objetivos y Funcionalidades Solicitadas',
              lines: [
                `Objetivos: ${d.objectives.length ? d.objectives.join(', ') : 'A definir en asesoría'}`,
                `Funcionalidades: ${d.features.length ? d.features.join(', ') : 'A recomendar según alcance'}`,
                d.notes ? `Comentarios: ${d.notes}` : 'Sin comentarios adicionales.'
              ]
            }
          ]
        });
      });
    }

    EDTECH.prefillCommercialQuote = function (opts) {
      if (opts?.service) {
        const sel = document.getElementById('cotServiceSelect');
        if (sel) sel.value = opts.service;
      }
      if (opts?.notes) {
        const ta = document.getElementById('cotNotes');
        if (ta) ta.value = opts.notes;
      }
      updateSummaryPreview();
      document.getElementById('cotizador')?.scrollIntoView({ behavior: 'smooth' });
    };

    updateSummaryPreview();
  };
})(window);
