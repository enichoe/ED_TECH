/**
 * ED TECH — Generador de PDF puro en cliente (sin dependencias externas)
 * Genera documentos PDF válidos v1.4 con codificación WinAnsi para caracteres en español.
 */
(function (global) {
  'use strict';

  const EDTECH = (global.EDTECH = global.EDTECH || {});

  function toWinAnsiBytes(str) {
    const map = {
      'á': 0xe1, 'é': 0xe9, 'í': 0xed, 'ó': 0xf3, 'ú': 0xfa, 'ü': 0xfc, 'ñ': 0xf1,
      'Á': 0xc1, 'É': 0xc9, 'Í': 0xcd, 'Ó': 0xd3, 'Ú': 0xda, 'Ü': 0xdc, 'Ñ': 0xd1,
      '¿': 0xbf, '¡': 0xa1, '°': 0xb0, '·': 0xb7, '—': 0x2d, '–': 0x2d,
      '“': 0x22, '”': 0x22, '’': 0x27, '‘': 0x27, '€': 0x80
    };
    const out = [];
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      const code = str.charCodeAt(i);
      if (map[ch] !== undefined) {
        out.push(map[ch]);
      } else if (code >= 32 && code <= 126) {
        out.push(code);
      } else if (code >= 160 && code <= 255) {
        out.push(code);
      } else {
        out.push(0x20);
      }
    }
    return out;
  }

  function escapePdfBytes(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i++) {
      const b = bytes[i];
      if (b === 0x28 || b === 0x29 || b === 0x5c) {
        s += '\\' + String.fromCharCode(b);
      } else {
        s += String.fromCharCode(b);
      }
    }
    return s;
  }

  function wrapLine(text, maxChars) {
    const words = String(text || '').split(/\s+/);
    const lines = [];
    let current = '';
    for (const w of words) {
      if ((current + ' ' + w).trim().length > maxChars) {
        if (current) lines.push(current.trim());
        current = w;
      } else {
        current = (current + ' ' + w).trim();
      }
    }
    if (current) lines.push(current.trim());
    return lines.length ? lines : [''];
  }

  /**
   * Crea y descarga un PDF limpio con cabecera ED TECH, metadatos y secciones.
   * @param {Object} opts
   * @param {string} opts.filename
   * @param {string} opts.title
   * @param {string} opts.subtitle
   * @param {Array<{label:string, value:string}>} opts.meta
   * @param {Array<{heading:string, lines:string[]}>} opts.sections
   * @param {string} opts.footer
   */
  EDTECH.downloadPdfReport = function (opts) {
    const pageW = 595;
    const pageH = 842;
    const marginX = 48;
    const commands = [];

    // Header bar
    commands.push('0.012 0.039 0.114 rg');
    commands.push(`0 ${pageH - 92} ${pageW} 92 re f`);
    commands.push('0 0.898 1 rg');
    commands.push(`0 ${pageH - 94} ${pageW} 2 re f`);

    // Brand & Title in header
    const addText = (x, y, text, size, bold, rgb) => {
      const font = bold ? '/F2' : '/F1';
      const safe = escapePdfBytes(toWinAnsiBytes(String(text || '')));
      commands.push(`BT ${font} ${size} Tf ${rgb} rg ${x} ${y} Td (${safe}) Tj ET`);
    };

    addText(marginX, pageH - 40, 'ED TECH | Soluciones Tecnológicas Digitales', 11, true, '0 0.898 1');
    addText(marginX, pageH - 64, opts.title || 'Documento Técnico', 17, true, '1 1 1');
    if (opts.subtitle) {
      addText(marginX, pageH - 80, opts.subtitle, 9.5, false, '0.68 0.78 0.90');
    }

    let y = pageH - 122;

    // Metadata box
    if (opts.meta && opts.meta.length) {
      const boxH = 16 + opts.meta.length * 16;
      commands.push('0.95 0.97 0.99 rg');
      commands.push(`${marginX} ${y - boxH + 10} ${pageW - marginX * 2} ${boxH} re f`);
      commands.push('0.80 0.88 0.95 RG 0.7 w');
      commands.push(`${marginX} ${y - boxH + 10} ${pageW - marginX * 2} ${boxH} re S`);

      let my = y - 6;
      opts.meta.forEach((m) => {
        addText(marginX + 12, my, `${m.label}: `, 9.5, true, '0.07 0.16 0.35');
        addText(marginX + 135, my, m.value || '-', 9.5, false, '0.15 0.22 0.32');
        my -= 16;
      });
      y -= boxH + 18;
    }

    // Content sections
    const pagesStreams = [];
    const flushPage = () => {
      addText(marginX, 34, opts.footer || 'ED TECH · Lima, Perú · Documento generado por plataforma ED TECH', 8, false, '0.45 0.52 0.62');
      pagesStreams.push(commands.join('\n'));
      commands.length = 0;
    };

    (opts.sections || []).forEach((sec) => {
      if (y < 110) {
        flushPage();
        y = pageH - 60;
      }
      addText(marginX, y, sec.heading, 12, true, '0.03 0.35 0.68');
      commands.push('0 0.65 0.85 RG 0.8 w');
      commands.push(`${marginX} ${y - 4} m ${pageW - marginX} ${y - 4} l S`);
      y -= 20;

      (sec.lines || []).forEach((rawLine) => {
        const wrapped = wrapLine(rawLine, 84);
        wrapped.forEach((line) => {
          if (y < 64) {
            flushPage();
            y = pageH - 60;
          }
          addText(marginX + 4, y, line, 9.5, false, '0.12 0.16 0.24');
          y -= 14;
        });
      });
      y -= 10;
    });

    flushPage();

    // Assemble PDF objects
    const objects = [];
    const addObj = (body) => {
      objects.push(body);
      return objects.length;
    };

    const font1Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const font2Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');

    const pageIds = [];
    const pagesPlaceholderId = addObj(''); // replaced later

    pagesStreams.forEach((streamText) => {
      const contentId = addObj(`<< /Length ${streamText.length} >>\nstream\n${streamText}\nendstream`);
      const pageId = addObj(
        `<< /Type /Page /Parent ${pagesPlaceholderId} 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 ${font1Id} 0 R /F2 ${font2Id} 0 R >> >> /Contents ${contentId} 0 R >>`
      );
      pageIds.push(pageId);
    });

    objects[pagesPlaceholderId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;
    const catalogId = addObj(`<< /Type /Catalog /Pages ${pagesPlaceholderId} 0 R >>`);

    // Build byte string with accurate xref offsets
    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    for (let i = 0; i < objects.length; i++) {
      offsets.push(pdf.length);
      pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
    }
    const xrefStart = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) {
      pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

    // Convert 1-byte string to Uint8Array
    const bytes = new Uint8Array(pdf.length);
    for (let i = 0; i < pdf.length; i++) {
      bytes[i] = pdf.charCodeAt(i) & 0xff;
    }

    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (opts.filename || 'ED-TECH-reporte.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

})(window);
