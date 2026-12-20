/**
 * ============================================================================
 * ED TECH — Efectos Visuales del Hero y Fondo (js/hero-fx.js)
 * ============================================================================
 * Incluye:
 *  1. initNetworkTopology()  -> Mapa de nodos IT animado en #netCanvas.
 *  2. initTerminal()         -> Consola simulada en #termBody.
 *  3. initAmbientParticles() -> Partículas sutiles en #particlesCanvas.
 *  4. initPointerHalo()      -> Halo interactivo discreto en escritorio.
 * Pausa automáticamente las animaciones cuando la pestaña está oculta.
 * ============================================================================
 */
(function (global) {
  'use strict';

  const EDTECH = (global.EDTECH = global.EDTECH || {});
  const prefersReduced = global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = global.matchMedia('(pointer: coarse)').matches;

  /**
   * 1. Dibuja y anima la topología de red IT en el canvas del Hero (#netCanvas).
   */
  function initNetworkTopology() {
    const canvas = document.getElementById('netCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, raf = null, visible = true;
    const mouse = { x: -999, y: -999 };

    // Nodos principales de infraestructura IT (coordenadas relativas 0..1)
    const nodes = [
      { id: 'FW',  label: 'FIREWALL',    rx: 0.50, ry: 0.16, color: '#8b5cf6' },
      { id: 'RTR', label: 'CORE ROUTER', rx: 0.50, ry: 0.40, color: '#00e5ff' },
      { id: 'SRV', label: 'SERVER',      rx: 0.20, ry: 0.34, color: '#22d3ee' },
      { id: 'CLD', label: 'CLOUD/WEB',   rx: 0.80, ry: 0.34, color: '#38bdf8' },
      { id: 'AI',  label: 'AI ENGINE',   rx: 0.24, ry: 0.58, color: '#a78bfa' },
      { id: 'WKS', label: 'ENDPOINTS',   rx: 0.76, ry: 0.58, color: '#34d399' }
    ];

    const edges = [[0, 1], [1, 2], [1, 3], [1, 4], [1, 5], [2, 4], [3, 5]];

    const packets = edges.map((e, i) => ({
      edge: e,
      t: (i * 0.17) % 1,
      speed: 0.0045 + (i % 3) * 0.0018,
      dir: i % 2 === 0 ? 1 : -1
    }));

    /** Ajusta la resolución del canvas al tamaño del contenedor y DPR de pantalla. */
    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      w = rect.width || 460;
      h = rect.height || 460;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    canvas.parentElement.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    });
    canvas.parentElement.addEventListener('mouseleave', () => {
      mouse.x = -999;
      mouse.y = -999;
    });

    let pulseAngle = 0;

    /** Renderiza un cuadro de la animación de red y paquetes de datos. */
    function drawFrame() {
      ctx.clearRect(0, 0, w, h);

      // Cuadrícula técnica de fondo
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.04)';
      ctx.lineWidth = 1;
      for (let x = 24; x < w; x += 36) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = 24; y < h; y += 36) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }

      // Anillo radar alrededor del Core Router
      const core = nodes[1];
      const cx = core.rx * w;
      const cy = core.ry * h;
      if (!prefersReduced) {
        pulseAngle += 0.015;
        const radius = 64 + Math.sin(pulseAngle) * 14;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(0, 229, 255, 0.14)';
        ctx.stroke();
      }

      // Enlaces entre nodos
      edges.forEach(([aIdx, bIdx]) => {
        const a = nodes[aIdx], b = nodes[bIdx];
        const ax = a.rx * w, ay = a.ry * h;
        const bx = b.rx * w, by = b.ry * h;
        const grad = ctx.createLinearGradient(ax, ay, bx, by);
        grad.addColorStop(0, 'rgba(0, 229, 255, 0.32)');
        grad.addColorStop(1, 'rgba(139, 92, 246, 0.32)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
      });

      // Paquetes viajando por las conexiones
      if (!prefersReduced) {
        packets.forEach((p) => {
          p.t += p.speed * p.dir;
          if (p.t > 1) p.t = 0;
          if (p.t < 0) p.t = 1;
          const a = nodes[p.edge[0]], b = nodes[p.edge[1]];
          const px = (a.rx + (b.rx - a.rx) * p.t) * w;
          const py = (a.ry + (b.ry - a.ry) * p.t) * h;

          ctx.beginPath();
          ctx.arc(px, py, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = '#00e5ff';
          ctx.shadowColor = '#00e5ff';
          ctx.shadowBlur = 10;
          ctx.fill();
          ctx.shadowBlur = 0;
        });
      }

      // Nodos y etiquetas
      nodes.forEach((n) => {
        const nx = n.rx * w;
        const ny = n.ry * h;
        const near = Math.hypot(mouse.x - nx, mouse.y - ny) < 75;
        const r = near ? 18 : 14;

        ctx.beginPath();
        ctx.arc(nx, ny, r + 6, 0, Math.PI * 2);
        ctx.fillStyle = near ? 'rgba(0, 229, 255, 0.16)' : 'rgba(0, 229, 255, 0.06)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(nx, ny, r, 0, Math.PI * 2);
        ctx.fillStyle = '#061334';
        ctx.strokeStyle = n.color;
        ctx.lineWidth = near ? 2.2 : 1.5;
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#eef4ff';
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(n.id, nx, ny);

        ctx.fillStyle = near ? '#00e5ff' : 'rgba(180, 204, 235, 0.85)';
        ctx.font = '600 8.5px "JetBrains Mono", monospace';
        ctx.fillText(n.label, nx, ny + r + 12);
      });

      if (!prefersReduced && visible && !document.hidden) {
        raf = requestAnimationFrame(drawFrame);
      }
    }

    const obs = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible && !raf && !prefersReduced) drawFrame();
      if (!visible && raf) { cancelAnimationFrame(raf); raf = null; }
    }, { threshold: 0.05 });
    obs.observe(canvas);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && raf) { cancelAnimationFrame(raf); raf = null; }
      else if (!document.hidden && visible && !raf && !prefersReduced) drawFrame();
    });

    resize();
    drawFrame();
    global.addEventListener('resize', resize, { passive: true });
  }

  /**
   * 2. Simula líneas de estado técnico en la terminal del Hero (#termBody).
   */
  function initTerminal() {
    const termBody = document.getElementById('termBody');
    if (!termBody) return;

    const scriptLines = [
      { cls: 'term-prompt', text: '$ edtech-cli status --lima' },
      { cls: 'term-ok',     text: '[OK] Soporte Remoto & Presencial: Disponible' },
      { cls: '',            text: '-> Servicios: Web · Soporte IT · Redes · Marca' },
      { cls: 'term-ok',     text: '[OK] Cifrado TLS / Validación OWASP activa' },
      { cls: 'term-warn',   text: '[AI] Asesor Virtual IT listo para ayudarte' }
    ];

    function appendLine(item) {
      const div = document.createElement('div');
      div.className = `term-line ${item.cls}`;
      div.textContent = item.text;
      termBody.appendChild(div);
    }

    if (prefersReduced) {
      termBody.textContent = '';
      scriptLines.forEach(appendLine);
      return;
    }

    let idx = 0;
    function pushNext() {
      if (idx === 0) termBody.textContent = '';
      appendLine(scriptLines[idx]);
      termBody.scrollTop = termBody.scrollHeight;
      idx = (idx + 1) % scriptLines.length;
      setTimeout(pushNext, idx === 0 ? 3400 : 1100);
    }
    pushNext();
  }

  /**
   * 3. Anima partículas sutiles conectadas en el fondo (#particlesCanvas).
   */
  function initAmbientParticles() {
    const canvas = document.getElementById('particlesCanvas');
    if (!canvas || prefersReduced) return;
    const ctx = canvas.getContext('2d');
    let particles = [], raf = null;

    function resize() {
      canvas.width = global.innerWidth;
      canvas.height = global.innerHeight;
      const count = Math.min(55, Math.floor(global.innerWidth / 24));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.24,
        vy: (Math.random() - 0.5) * 0.24,
        r: Math.random() * 1.5 + 0.5
      }));
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const isLight = document.documentElement.dataset.theme === 'light';
      ctx.fillStyle = isLight ? 'rgba(0, 151, 178, 0.45)' : 'rgba(0, 229, 255, 0.48)';

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < 105) {
            ctx.strokeStyle = `rgba(0, 229, 255, ${(isLight ? 0.07 : 0.11) * (1 - d / 105)})`;
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
      }
      if (!document.hidden) raf = requestAnimationFrame(draw);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && raf) { cancelAnimationFrame(raf); raf = null; }
      else if (!document.hidden && !raf) draw();
    });

    resize();
    draw();
    global.addEventListener('resize', resize, { passive: true });
  }

  /**
   * 4. Dibuja un halo discreto alrededor del cursor en escritorio (no oculta el puntero).
   */
  function initPointerHalo() {
    if (prefersReduced || isTouch) return;

    const canvas = document.createElement('canvas');
    canvas.id = 'pointerFxCanvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9998;';
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    const trail = [];
    const target = { x: -200, y: -200 };
    const pos = { x: -200, y: -200 };
    let hoveringInteractive = false;
    let clickPulse = 0;

    function resize() {
      canvas.width = global.innerWidth;
      canvas.height = global.innerHeight;
    }

    global.addEventListener('mousemove', (e) => {
      target.x = e.clientX;
      target.y = e.clientY;
      hoveringInteractive = !!e.target.closest('a, button, input, select, textarea, .srv-visual-card, .method-card, .portfolio-card');
      trail.push({ x: e.clientX, y: e.clientY, life: 1 });
      if (trail.length > 14) trail.shift();
    }, { passive: true });

    global.addEventListener('mousedown', () => { clickPulse = 1; }, { passive: true });

    function loop() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      pos.x += (target.x - pos.x) * 0.22;
      pos.y += (target.y - pos.y) * 0.22;

      for (let i = trail.length - 1; i >= 0; i--) {
        const pt = trail[i];
        pt.life -= 0.08;
        if (pt.life <= 0) {
          trail.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.2 * pt.life, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(139, 92, 246, ${pt.life * 0.35})`;
        ctx.fill();
      }

      if (pos.x > 0 && pos.y > 0) {
        const baseR = hoveringInteractive ? 22 : 14;
        const r = baseR + clickPulse * 14;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
        ctx.strokeStyle = hoveringInteractive ? 'rgba(0, 229, 255, 0.55)' : 'rgba(0, 229, 255, 0.28)';
        ctx.lineWidth = hoveringInteractive ? 1.6 : 1;
        ctx.stroke();

        const glow = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, 65);
        glow.addColorStop(0, 'rgba(0, 229, 255, 0.06)');
        glow.addColorStop(1, 'rgba(0, 229, 255, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 65, 0, Math.PI * 2);
        ctx.fill();
      }

      if (clickPulse > 0) clickPulse = Math.max(0, clickPulse - 0.08);
      if (!document.hidden) requestAnimationFrame(loop);
    }

    resize();
    loop();
    global.addEventListener('resize', resize, { passive: true });
  }

  /** Punto de entrada llamado desde js/main.js al cargar el DOM. */
  EDTECH.initHeroFX = function () {
    initNetworkTopology();
    initTerminal();
    initAmbientParticles();
    initPointerHalo();
  };
})(window);
