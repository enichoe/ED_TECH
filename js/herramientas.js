/**
 * ED TECH — 11 Herramientas Tecnológicas Gratuitas (100% reales en navegador)
 * -----------------------------------------------------------------------------
 * No simula escaneos ni mediciones que el navegador no pueda realizar.
 */
(function (global) {
  'use strict';

  const EDTECH = (global.EDTECH = global.EDTECH || {});

  /* ===========================================================
     Mini Generador QR puro en JS (Byte mode, ECC-L, Versiones 1-4)
     Permite generar QR funcionales 100% offline en <canvas>.
     =========================================================== */
  const QR = (function () {
    const GF_EXP = new Uint8Array(512);
    const GF_LOG = new Uint8Array(256);
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];

    function gfMul(a, b) {
      return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
    }

    function rsGenerator(degree) {
      let poly = [1];
      for (let i = 0; i < degree; i++) {
        const next = new Array(poly.length + 1).fill(0);
        for (let j = 0; j < poly.length; j++) {
          next[j] ^= poly[j];
          next[j + 1] ^= gfMul(poly[j], GF_EXP[i]);
        }
        poly = next;
      }
      return poly;
    }

    function rsEncode(data, ecLen) {
      const gen = rsGenerator(ecLen);
      const res = new Array(data.length + ecLen).fill(0);
      for (let i = 0; i < data.length; i++) res[i] = data[i];
      for (let i = 0; i < data.length; i++) {
        const coef = res[i];
        if (coef !== 0) {
          for (let j = 0; j < gen.length; j++) {
            res[i + j] ^= gfMul(gen[j], coef);
          }
        }
      }
      return res.slice(data.length);
    }

    // Version specs for ECC Level L (capacity in data bytes, total codewords, ec codewords)
    const VERSIONS = [
      { v: 1, size: 21, dataBytes: 19, ecBytes: 7, align: [] },
      { v: 2, size: 25, dataBytes: 34, ecBytes: 10, align: [6, 18] },
      { v: 3, size: 29, dataBytes: 55, ecBytes: 15, align: [6, 22] },
      { v: 4, size: 33, dataBytes: 80, ecBytes: 20, align: [6, 26] },
      { v: 5, size: 37, dataBytes: 108, ecBytes: 26, align: [6, 30] }
    ];

    function encode(text) {
      const utf8 = new TextEncoder().encode(text);
      const spec = VERSIONS.find((s) => utf8.length + 2 <= s.dataBytes);
      if (!spec) throw new Error('Texto demasiado largo para QR rápido (máx. ~104 bytes).');

      const bits = [];
      const pushBits = (val, len) => {
        for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
      };

      pushBits(0b0100, 4); // Byte mode
      pushBits(utf8.length, 8);
      for (const b of utf8) pushBits(b, 8);
      pushBits(0, Math.min(4, spec.dataBytes * 8 - bits.length));
      while (bits.length % 8 !== 0) bits.push(0);

      const data = [];
      for (let i = 0; i < bits.length; i += 8) {
        let byte = 0;
        for (let b = 0; b < 8; b++) byte = (byte << 1) | bits[i + b];
        data.push(byte);
      }
      const pads = [0xec, 0x11];
      let pIdx = 0;
      while (data.length < spec.dataBytes) {
        data.push(pads[pIdx % 2]);
        pIdx++;
      }

      const ec = rsEncode(data, spec.ecBytes);
      const fullBytes = data.concat(ec);
      const n = spec.size;
      const mat = Array.from({ length: n }, () => new Array(n).fill(null));
      const reserved = Array.from({ length: n }, () => new Array(n).fill(false));

      function placeFinder(r0, c0) {
        for (let r = -1; r <= 7; r++) {
          for (let c = -1; c <= 7; c++) {
            const rr = r0 + r, cc = c0 + c;
            if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
            const on = (r >= 0 && r <= 6 && c >= 0 && c <= 6) &&
              (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
            mat[rr][cc] = on ? 1 : 0;
            reserved[rr][cc] = true;
          }
        }
      }

      placeFinder(0, 0);
      placeFinder(0, n - 7);
      placeFinder(n - 7, 0);

      if (spec.align.length === 2) {
        const r = spec.align[1], c = spec.align[1];
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const on = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
            mat[r + dr][c + dc] = on ? 1 : 0;
            reserved[r + dr][c + dc] = true;
          }
        }
      }

      for (let i = 8; i < n - 8; i++) {
        mat[6][i] = i % 2 === 0 ? 1 : 0; reserved[6][i] = true;
        mat[i][6] = i % 2 === 0 ? 1 : 0; reserved[i][6] = true;
      }
      mat[n - 8][8] = 1; reserved[n - 8][8] = true;

      // Reserve format info
      for (let i = 0; i < 9; i++) {
        if (i !== 6) { reserved[8][i] = true; reserved[i][8] = true; }
      }
      for (let i = n - 8; i < n; i++) {
        reserved[8][i] = true; reserved[i][8] = true;
      }

      // Place data bits (mask pattern 0: (r + c) % 2 === 0)
      let bitIdx = 0;
      const totalBits = fullBytes.length * 8;
      let dir = -1;
      for (let col = n - 1; col > 0; col -= 2) {
        if (col === 6) col--;
        for (let step = 0; step < n; step++) {
          const r = dir === -1 ? n - 1 - step : step;
          for (let dx = 0; dx < 2; dx++) {
            const c = col - dx;
            if (reserved[r][c]) continue;
            let bit = 0;
            if (bitIdx < totalBits) {
              bit = (fullBytes[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
              bitIdx++;
            }
            if ((r + c) % 2 === 0) bit ^= 1;
            mat[r][c] = bit;
          }
        }
        dir *= -1;
      }

      // Format string for ECC-L (01) + Mask 0 (000) -> 111011111000100
      const fmt = '111011111000100';
      const coords1 = [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
      const coords2 = [[n-1,8],[n-2,8],[n-3,8],[n-4,8],[n-5,8],[n-6,8],[n-7,8],[8,n-8],[8,n-7],[8,n-6],[8,n-5],[8,n-4],[8,n-3],[8,n-2],[8,n-1]];
      for (let i = 0; i < 15; i++) {
        const b = Number(fmt[i]);
        mat[coords1[i][0]][coords1[i][1]] = b;
        mat[coords2[i][0]][coords2[i][1]] = b;
      }

      return mat;
    }

    return { encode };
  })();

  EDTECH.initHerramientas = function () {
    const tabs = document.querySelectorAll('.tool-tab');
    const panels = document.querySelectorAll('.tool-panel');
    if (!tabs.length) return;

    tabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.tool;
        tabs.forEach((b) => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
        panels.forEach((p) => { p.classList.remove('active'); p.hidden = true; });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        const panel = document.getElementById(`tool-${target}`);
        if (panel) { panel.classList.add('active'); panel.hidden = false; }
        EDTECH.Store.trackToolUse(target);
      });
    });

    /* 1. Generador de contraseñas seguras */
    const pwGenBtn = document.getElementById('pwGenBtn');
    const pwCopyBtn = document.getElementById('pwCopyBtn');
    const pwOutput = document.getElementById('pwOutput');

    function generatePassword() {
      const len = Math.max(8, Math.min(64, Number(document.getElementById('pwLen')?.value || 16)));
      const useUpper = document.getElementById('pwUpper')?.checked;
      const useLower = document.getElementById('pwLower')?.checked;
      const useNum = document.getElementById('pwNum')?.checked;
      const useSym = document.getElementById('pwSym')?.checked;

      let pool = '';
      if (useUpper) pool += 'ABCDEFGHJKLMNPQRSTUVWXYZ';
      if (useLower) pool += 'abcdefghijkmnopqrstuvwxyz';
      if (useNum) pool += '23456789';
      if (useSym) pool += '!@#$%^&*()-_=+[]{}';
      if (!pool) pool = 'abcdefghijkmnopqrstuvwxyz23456789';

      const arr = new Uint32Array(len);
      global.crypto.getRandomValues(arr);
      let pwd = '';
      for (let i = 0; i < len; i++) pwd += pool[arr[i] % pool.length];
      if (pwOutput) pwOutput.value = pwd;
      const checkInput = document.getElementById('pwCheckInput');
      if (checkInput) { checkInput.value = pwd; evaluatePassword(pwd); }
    }
    if (pwGenBtn) pwGenBtn.addEventListener('click', generatePassword);
    if (pwCopyBtn && pwOutput) {
      pwCopyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(pwOutput.value);
          pwCopyBtn.textContent = '¡Copiado!';
          setTimeout(() => { pwCopyBtn.textContent = 'Copiar'; }, 1800);
        } catch {}
      });
    }

    /* 2. Verificador de fortaleza local */
    function evaluatePassword(pw) {
      const resEl = document.getElementById('pwCheckResult');
      const barEl = document.getElementById('pwStrengthBar');
      if (!resEl || !barEl) return;
      if (!pw) {
        barEl.style.width = '0%';
        resEl.textContent = 'Escribe una contraseña para analizar su entropía localmente.';
        return;
      }
      let charset = 0;
      if (/[a-z]/.test(pw)) charset += 26;
      if (/[A-Z]/.test(pw)) charset += 26;
      if (/[0-9]/.test(pw)) charset += 10;
      if (/[^A-Za-z0-9]/.test(pw)) charset += 32;
      const entropy = Math.round(pw.length * Math.log2(Math.max(1, charset)));
      const common = /(1234|password|admin|qwerty|abc123|peru|edtech)/i.test(pw);
      const score = common ? Math.min(25, entropy) : Math.min(100, Math.round((entropy / 85) * 100));

      let label = 'Débil';
      let color = '#ef4444';
      if (score >= 75) { label = 'Muy fuerte'; color = '#22c55e'; }
      else if (score >= 50) { label = 'Aceptable'; color = '#eab308'; }
      else if (score >= 30) { label = 'Mejorable'; color = '#f97316'; }

      barEl.style.width = `${score}%`;
      barEl.style.background = color;
      resEl.textContent = `Nivel: ${label} · Entropía estimada: ${entropy} bits${common ? ' · Evita secuencias o palabras comunes.' : ' · Procesado 100% en tu navegador.'}`;
    }
    const pwCheckInput = document.getElementById('pwCheckInput');
    if (pwCheckInput) {
      pwCheckInput.addEventListener('input', () => evaluatePassword(pwCheckInput.value));
    }
    generatePassword();

    /* 3. Calculadora de subredes IPv4 */
    const ipCalcBtn = document.getElementById('ipCalcBtn');
    function calcSubnet() {
      const ipStr = (document.getElementById('ipInput')?.value || '192.168.1.10').trim();
      const cidr = Math.max(0, Math.min(32, Number(document.getElementById('cidrInput')?.value ?? 24)));
      const out = document.getElementById('ipResult');
      if (!out) return;

      const parts = ipStr.split('.').map(Number);
      if (parts.length !== 4 || parts.some((n) => isNaN(n) || n < 0 || n > 255)) {
        out.textContent = 'Ingresa una dirección IPv4 válida (ej. 192.168.1.10).';
        return;
      }
      const ipInt = ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
      const mask = cidr === 0 ? 0 : (0xffffffff << (32 - cidr)) >>> 0;
      const wildcard = (~mask) >>> 0;
      const net = (ipInt & mask) >>> 0;
      const bcast = (net | wildcard) >>> 0;
      const toIp = (n) => `${(n >>> 24) & 255}.${(n >>> 16) & 255}.${(n >>> 8) & 255}.${n & 255}`;
      const usable = cidr >= 31 ? (cidr === 32 ? 1 : 2) : Math.pow(2, 32 - cidr) - 2;
      const first = cidr >= 31 ? net : (net + 1) >>> 0;
      const last = cidr >= 31 ? bcast : (bcast - 1) >>> 0;

      out.textContent =
        `Red: ${toIp(net)}/${cidr} | Máscara: ${toIp(mask)} | Wildcard: ${toIp(wildcard)} | ` +
        `Broadcast: ${toIp(bcast)} | Rango usable: ${toIp(first)} – ${toIp(last)} | Hosts utilizables: ${usable.toLocaleString('es-PE')}`;
    }
    if (ipCalcBtn) ipCalcBtn.addEventListener('click', calcSubnet);
    calcSubnet();

    /* 4. Calculadora de almacenamiento */
    const stCalcBtn = document.getElementById('stCalcBtn');
    function calcStorage() {
      const dailyGB = Math.max(0.1, Number(document.getElementById('stDailyGB')?.value || 5));
      const days = Math.max(1, Number(document.getElementById('stDays')?.value || 30));
      const copies = Math.max(1, Number(document.getElementById('stCopies')?.value || 2));
      const out = document.getElementById('stResult');
      if (!out) return;
      const totalGB = dailyGB * days * copies;
      const totalTB = totalGB / 1024;
      const recGB = Math.ceil(totalGB * 1.25);
      out.textContent = `Espacio neto requerido: ${totalGB.toFixed(1)} GB (${totalTB.toFixed(2)} TB). Con 25% de margen operativo recomendado: ${recGB.toLocaleString('es-PE')} GB (${(recGB / 1024).toFixed(2)} TB).`;
    }
    if (stCalcBtn) stCalcBtn.addEventListener('click', calcStorage);
    calcStorage();

    /* 5. Conversor de unidades informáticas */
    const ucBtn = document.getElementById('ucBtn');
    function convertUnits() {
      const val = Number(document.getElementById('ucVal')?.value || 0);
      const from = document.getElementById('ucFrom')?.value || 'GB';
      const out = document.getElementById('ucResult');
      if (!out) return;
      const factorsToBytes = {
        bit: 1 / 8,
        B: 1,
        KB: 1000,
        KiB: 1024,
        MB: 1e6,
        MiB: 1024 ** 2,
        GB: 1e9,
        GiB: 1024 ** 3,
        TB: 1e12,
        TiB: 1024 ** 4
      };
      const bytes = val * (factorsToBytes[from] || 1);
      out.textContent =
        `${(bytes * 8).toExponential(2)} bits · ` +
        `${(bytes / 1e6).toFixed(3)} MB (decimal) · ` +
        `${(bytes / (1024 ** 2)).toFixed(3)} MiB (binario) · ` +
        `${(bytes / 1e9).toFixed(4)} GB · ` +
        `${(bytes / (1024 ** 3)).toFixed(4)} GiB`;
    }
    if (ucBtn) ucBtn.addEventListener('click', convertUnits);
    convertUnits();

    /* 6. Generador de códigos QR */
    const qrBtn = document.getElementById('qrGenBtn');
    const qrDownload = document.getElementById('qrDownloadBtn');
    function renderQR() {
      const txt = (document.getElementById('qrInput')?.value || 'https://edtech.pe').trim();
      const canvas = document.getElementById('qrCanvas');
      const errEl = document.getElementById('qrStatus');
      if (!canvas) return;
      try {
        const mat = QR.encode(txt);
        const n = mat.length;
        const scale = 6;
        const pad = 4;
        const size = (n + pad * 2) * scale;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, size, size);
        ctx.fillStyle = '#030a1d';
        for (let r = 0; r < n; r++) {
          for (let c = 0; c < n; c++) {
            if (mat[r][c]) ctx.fillRect((c + pad) * scale, (r + pad) * scale, scale, scale);
          }
        }
        if (errEl) errEl.textContent = `QR generado localmente (${n}x${n} módulos).`;
      } catch (e) {
        if (errEl) errEl.textContent = e.message;
      }
    }
    if (qrBtn) qrBtn.addEventListener('click', renderQR);
    if (qrDownload) {
      qrDownload.addEventListener('click', () => {
        const canvas = document.getElementById('qrCanvas');
        if (!canvas) return;
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = 'ED-TECH-QR.png';
        a.click();
      });
    }
    renderQR();

    /* 7. Calculadora de costos de mantenimiento */
    const mcBtn = document.getElementById('mcCalcBtn');
    function calcMaint() {
      const pcs = Math.max(1, Number(document.getElementById('mcQty')?.value || 1));
      const freq = Number(document.getElementById('mcFreq')?.value || 2); // veces al año
      const svc = EDTECH.Store.getState().services.find((s) => s.id === 'mantenimiento-pc');
      const unit = svc ? svc.basePricePEN : 90;
      const discount = pcs >= 10 ? 0.15 : (pcs >= 5 ? 0.08 : 0);
      const annual = Math.round(pcs * unit * freq * (1 - discount));
      const monthly = Math.round((annual / 12) * 100) / 100;
      const out = document.getElementById('mcResult');
      if (out) {
        out.textContent = `Estimación referencial: ${EDTECH.Utils.formatPEN(annual)} al año (~${EDTECH.Utils.formatPEN(monthly)}/mes) para ${pcs} equipo(s) con ${freq} mantenimiento(s) anual(es)${discount ? ` (incluye ${discount * 100}% desc. volumen)` : ''}.`;
      }
    }
    if (mcBtn) mcBtn.addEventListener('click', calcMaint);
    calcMaint();

    /* 8. Asistente de diagnóstico de computadoras */
    const diagBtn = document.getElementById('diagBtn');
    if (diagBtn) {
      diagBtn.addEventListener('click', () => {
        const symptom = document.getElementById('diagSymptom')?.value || 'slow';
        const out = document.getElementById('diagResult');
        if (!out) return;
        const map = {
          slow: 'Causas frecuentes: disco HDD saturado al 100%, poca RAM (<8 GB) o acumulación de polvo/pasta térmica seca. Paso seguro: respalda archivos importantes y solicita evaluación de upgrade SSD/RAM + mantenimiento preventivo.',
          heat: 'Causas frecuentes: obstrucción de rejillas, ventilador con polvo o pasta térmica degradada. Paso seguro: evita usar la laptop sobre tela/cama y coordina limpieza interna antiestática.',
          no_boot: 'Causas frecuentes: cargador/batería, módulo de RAM flojo o fallo en unidad de almacenamiento. Paso seguro: no fuerces reinicios repetidos si escuchas chasquidos en el disco; requiere revisión física en taller o visita.',
          wifi: 'Causas frecuentes: driver de red desactualizado, interferencia en banda 2.4 GHz o router saturado. Paso seguro: prueba conectar otro equipo al mismo Wi-Fi o usa cable Ethernet para aislar si el fallo es de la PC o la red.'
        };
        out.textContent = map[symptom] || map.slow;
      });
    }

    /* 9. Recomendador de componentes informáticos */
    const recBtn = document.getElementById('recCompBtn');
    if (recBtn) {
      recBtn.addEventListener('click', () => {
        const useCase = document.getElementById('recUseCase')?.value || 'office';
        const out = document.getElementById('recCompResult');
        if (!out) return;
        const specs = {
          office: 'Oficina & Administración: CPU Intel Core i3/i5 o Ryzen 3/5 actual · 16 GB RAM DDR4/DDR5 · SSD NVMe 500 GB · Fuente certificada 80+ Bronze.',
          design: 'Diseño Gráfico & Edición: CPU Core i5/i7 o Ryzen 5/7 · 32 GB RAM · SSD NVMe 1 TB · GPU dedicada 8 GB VRAM + monitor IPS calibrado sRGB.',
          dev_ia: 'Programación, Contenedores & IA: CPU 8+ núcleos (Ryzen 7 / Core i7) · 32–64 GB RAM · SSD NVMe Gen4 1–2 TB · GPU NVIDIA 12+ GB VRAM si ejecutas modelos locales.',
          gaming: 'Gaming & Render 3D: CPU Ryzen 5/7 o Core i5/i7 · 32 GB RAM · SSD NVMe 1 TB · GPU gama media-alta con buena ventilación y fuente 650W–750W 80+ Gold.'
        };
        out.textContent = specs[useCase] || specs.office;
      });
    }

    /* 10. Guías de solución de problemas de Windows */
    const guidesBox = document.getElementById('winGuidesList');
    const guideSearch = document.getElementById('winGuideSearch');
    function renderWinGuides(filter) {
      if (!guidesBox) return;
      const q = (filter || '').toLowerCase();
      guidesBox.textContent = '';
      EDTECH.WINDOWS_GUIDES.filter((g) => !q || g.title.toLowerCase().includes(q) || g.symptoms.toLowerCase().includes(q)).forEach((g) => {
        const card = document.createElement('div');
        card.className = 'guide-card';
        const h4 = document.createElement('h4');
        h4.textContent = g.title;
        const sym = document.createElement('p');
        sym.className = 'guide-sym';
        sym.textContent = `Síntoma: ${g.symptoms}`;
        const ol = document.createElement('ol');
        g.steps.forEach((s) => {
          const li = document.createElement('li');
          li.textContent = s;
          ol.appendChild(li);
        });
        card.append(h4, sym, ol);
        guidesBox.appendChild(card);
      });
    }
    if (guideSearch) guideSearch.addEventListener('input', () => renderWinGuides(guideSearch.value));
    renderWinGuides('');

    /* 11. Verificador real de conectividad compatible con el navegador */
    const connBtn = document.getElementById('connCheckBtn');
    async function checkRealConnectivity() {
      const out = document.getElementById('connResult');
      if (!out) return;
      const online = navigator.onLine;
      const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      const parts = [
        `Estado navegador (navigator.onLine): ${online ? 'Conectado' : 'Sin conexión'}`
      ];
      if (conn) {
        if (conn.effectiveType) parts.push(`Tipo efectivo reportado: ${conn.effectiveType}`);
        if (conn.downlink !== undefined) parts.push(`Downlink estimado por navegador: ${conn.downlink} Mbps`);
        if (conn.rtt !== undefined) parts.push(`RTT estimado por navegador: ${conn.rtt} ms`);
      } else {
        parts.push('API NetworkInformation no disponible en este navegador (normal en Firefox/Safari o file://).');
      }

      if (global.location.protocol.startsWith('http')) {
        try {
          const t0 = performance.now();
          await fetch(`assets/ed-tech-logo.png?ping=${Date.now()}`, { cache: 'no-store' });
          const ms = Math.round(performance.now() - t0);
          parts.push(`Latencia HTTP real hacia este servidor: ${ms} ms`);
        } catch {
          parts.push('No se pudo medir latencia HTTP hacia el origen actual.');
        }
      } else {
        parts.push('Abierto en modo archivo local (file://); la medición de latencia HTTP requiere servidor web.');
      }
      out.textContent = parts.join(' · ');
    }
    if (connBtn) connBtn.addEventListener('click', checkRealConnectivity);
  };
})(window);
