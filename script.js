/* ==========================================================
   ED TECH — script.js v3.0
   Interacciones premium + Chatbot con Gemini AI real
   ========================================================== */

'use strict';

const $ = (s, ctx = document) => ctx.querySelector(s);
const $$ = (s, ctx = document) => [...ctx.querySelectorAll(s)];

/* ─── 1. HEADER SCROLL ─────────────────────────────────── */
const header  = $('#siteHeader');
const backTop = $('#backTop');

function onScroll() {
  header.classList.toggle('scrolled', scrollY > 40);
  backTop.classList.toggle('show', scrollY > 500);
}
addEventListener('scroll', onScroll, { passive: true });
backTop.onclick = () => scrollTo({ top: 0, behavior: 'smooth' });

/* ─── 2. MENÚ MÓVIL ────────────────────────────────────── */
const menuBtn = $('#menuToggle');
const navLinks = $('#navLinks');

menuBtn.onclick = () => {
  const isOpen = navLinks.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', isOpen);
  menuBtn.setAttribute('aria-label', isOpen ? 'Cerrar menú' : 'Abrir menú');
};

$$('.nav-links a').forEach(a => a.onclick = () => {
  navLinks.classList.remove('open');
  menuBtn.setAttribute('aria-expanded', 'false');
});

document.addEventListener('click', e => {
  if (!navLinks.contains(e.target) && !menuBtn.contains(e.target)) {
    navLinks.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
  }
});

/* ─── 3. TEMA CLARO / OSCURO ───────────────────────────── */
const themeToggle = $('#themeToggle');
const html = document.documentElement;

function applyTheme(theme) {
  html.dataset.theme = theme;
  localStorage.setItem('ed-theme', theme);
  themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Activar tema claro' : 'Activar tema oscuro');
}

applyTheme(localStorage.getItem('ed-theme') || 'dark');
themeToggle.onclick = () => applyTheme(html.dataset.theme === 'dark' ? 'light' : 'dark');

/* ─── 4. REVEAL (IntersectionObserver) ─────────────────── */
const revealObs = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('visible');
      revealObs.unobserve(e.target);
    }
  });
}, { threshold: 0.10 });

$$('.reveal').forEach(el => revealObs.observe(el));

/* ─── 5. PARALLAX EN HERO ──────────────────────────────── */
const parallaxEls = $$('[data-parallax]');
let mouseX = 0, mouseY = 0;
let rafId;

function applyParallax() {
  const cx = innerWidth / 2, cy = innerHeight / 2;
  parallaxEls.forEach(el => {
    const s = parseFloat(el.dataset.parallax);
    const dx = (mouseX - cx) * s;
    const dy = (mouseY - cy) * s;
    el.style.transform = `translate(${dx}px, ${dy}px)`;
  });
  rafId = null;
}

addEventListener('mousemove', e => {
  mouseX = e.clientX; mouseY = e.clientY;
  if (!rafId) rafId = requestAnimationFrame(applyParallax);
});

/* ─── 6. TILT EN CARDS ─────────────────────────────────── */
const prefersReducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!prefersReducedMotion) {
  $$('.tilt').forEach(card => {
    card.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width  - 0.5;
      const y = (e.clientY - r.top)  / r.height - 0.5;
      card.style.transform = `perspective(900px) rotateX(${-y * 5}deg) rotateY(${x * 7}deg) translateY(-8px)`;
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
    card.addEventListener('focus', () => { card.style.transform = 'translateY(-8px)'; });
    card.addEventListener('blur',  () => { card.style.transform = ''; });
  });
}

/* ─── 7. PARTÍCULAS CANVAS ─────────────────────────────── */
(function initParticles() {
  const canvas = $('#particlesCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let particles = [];
  let animFrame;

  function resize() {
    canvas.width  = innerWidth;
    canvas.height = innerHeight;
    const count = Math.min(70, Math.floor(innerWidth / 18));
    particles = Array.from({ length: count }, () => ({
      x:  Math.random() * canvas.width,
      y:  Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      r:  Math.random() * 1.6 + 0.5
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const isLight = html.dataset.theme === 'light';
    const pColor  = isLight ? 'rgba(0,151,178,0.55)' : 'rgba(0,229,255,0.55)';
    const lAlpha  = isLight ? 0.08 : 0.12;

    particles.forEach((p, i) => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > canvas.width)  p.vx *= -1;
      if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

      ctx.fillStyle = pColor;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();

      for (let j = i + 1; j < particles.length; j++) {
        const q = particles[j];
        const d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < 110) {
          ctx.strokeStyle = `rgba(0,229,255,${lAlpha * (1 - d / 110)})`;
          ctx.lineWidth = 0.5;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
      }
    });
    animFrame = requestAnimationFrame(draw);
  }

  // Pausa si la pestaña está oculta para ahorrar CPU
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAnimationFrame(animFrame);
    else draw();
  });

  resize();
  draw();
  addEventListener('resize', resize, { passive: true });
})();

/* ─── 8. TABS ──────────────────────────────────────────── */
$$('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    $$('.tab-btn').forEach(b => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
    $$('.tab-content').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');
    const panel = $('#' + btn.dataset.tab);
    if (panel) panel.classList.add('active');
  });
});

/* ─── 9. ACORDEÓN ──────────────────────────────────────── */
$$('.accordion-trigger').forEach(btn => {
  btn.addEventListener('click', () => {
    const item = btn.closest('.accordion-item');
    const isOpen = item.classList.toggle('open');
    btn.setAttribute('aria-expanded', isOpen);
  });
});

/* ─── 10. FILTROS PORTAFOLIO ───────────────────────────── */
$$('.filter-btn').forEach(btn => {
  btn.onclick = () => {
    $$('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const f = btn.dataset.filter;
    $$('.portfolio-item').forEach(item => {
      item.classList.toggle('hidden', f !== 'all' && item.dataset.category !== f);
    });
  };
});

/* ─── 11. LIGHTBOX ─────────────────────────────────────── */
const lightbox = $('#lightbox');
const lightboxContent = $('#lightboxContent');

$$('.portfolio-item').forEach(item => {
  item.addEventListener('click', () => {
    lightboxContent.innerHTML = item.querySelector('.project-art').outerHTML;
    const info = item.querySelector('.project-info');
    if (info) {
      const div = document.createElement('div');
      div.style.cssText = 'padding:20px 24px;background:var(--surface);backdrop-filter:blur(16px)';
      div.innerHTML = info.innerHTML;
      lightboxContent.appendChild(div);
    }
    lightbox.classList.add('open');
    document.body.style.overflow = 'hidden';
  });
  item.setAttribute('role', 'button');
  item.setAttribute('tabindex', '0');
  item.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') item.click(); });
});

$('#lightboxClose').onclick = closeLightbox;
lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLightbox(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLightbox(); });

function closeLightbox() {
  lightbox.classList.remove('open');
  document.body.style.overflow = '';
}

/* ─── 12. FORMULARIO CONTACTO ──────────────────────────── */
const contactForm  = $('#contactForm');
const formStatus   = $('#formStatus');
const formSubmit   = $('#formSubmit');
const whatsappFloat = $('#whatsappFloat');

// WhatsApp contextual al elegir servicio
const serviceSelect = $('#f-servicio');
if (serviceSelect) {
  serviceSelect.addEventListener('change', () => {
    const service = serviceSelect.value;
    if (service && whatsappFloat) {
      const msg = encodeURIComponent(`Hola ED TECH, tengo interés en: ${service}. ¿Me pueden dar más información?`);
      whatsappFloat.href = `https://wa.me/51999999999?text=${msg}`;
    }
  });
}

if (contactForm) {
  contactForm.addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.checkValidity()) {
      formStatus.textContent = 'Por favor completa los campos obligatorios correctamente.';
      formStatus.className = 'form-status err';
      form.reportValidity();
      return;
    }

    const data = Object.fromEntries(new FormData(form));
    const btnText = formSubmit.querySelector('.btn-text');
    const btnLoading = formSubmit.querySelector('.btn-loading');
    btnText.hidden = true;
    btnLoading.hidden = false;
    formSubmit.disabled = true;
    formStatus.textContent = '';

    // Construir mensaje de WhatsApp enriquecido
    const msg = [
      `Hola ED TECH 👋`,
      ``,
      `📋 *Nueva solicitud de contacto*`,
      ``,
      `👤 Nombre: ${data.nombre}`,
      data.empresa ? `🏢 Empresa: ${data.empresa}` : '',
      `📧 Correo: ${data.correo}`,
      `📱 Celular: ${data.celular}`,
      `🔧 Servicio: ${data.servicio}`,
      ``,
      `📝 Descripción:`,
      data.mensaje
    ].filter(Boolean).join('\n');

    formStatus.textContent = '¡Listo! Abriendo WhatsApp con tu solicitud…';
    formStatus.className = 'form-status ok';

    setTimeout(() => {
      window.open(`https://wa.me/51999999999?text=${encodeURIComponent(msg)}`, '_blank');
      form.reset();
      btnText.hidden = false;
      btnLoading.hidden = true;
      formSubmit.disabled = false;
      setTimeout(() => { formStatus.textContent = ''; formStatus.className = 'form-status'; }, 5000);
    }, 600);
  });
}

/* ─── 13. CHATBOT CON GEMINI AI ────────────────────────── */
(function initChatbot() {

  /* ── Configuración ── */
  const CONFIG = {
    // URL del backend seguro. Ver chat-backend.js.
    // CONFIGURAR: cambia esta URL por la de tu backend desplegado.
    // Ejemplo: 'https://mi-backend.vercel.app/api/chat'
    // Si no tienes backend, el chatbot usará respuestas locales.
    backendUrl: '/api/chat',

    // Número de WhatsApp para derivar conversaciones
    // CONFIGURAR: reemplaza con tu número real
    whatsappNumber: '51999999999',

    // Reintentos en caso de error de red
    maxRetries: 1,
  };

  /* ── Elementos DOM ── */
  const launcher    = $('#chatLauncher');
  const chatWindow  = $('#chatWindow');
  const chatBody    = $('#chatBody');
  const chatForm    = $('#chatForm');
  const chatInput   = $('#chatInput');
  const typingEl    = $('#typing');
  const quickEl     = $('#quickReplies');
  const resetBtn    = $('#chatReset');
  const closeBtn    = $('#chatClose');
  const aiStatus    = $('#chatAiStatus');
  const iconOpen    = launcher.querySelector('.chat-icon-open');
  const iconClose   = launcher.querySelector('.chat-icon-close');

  /* ── Estado ── */
  let isOpen = false;
  let previousInteractionId = null; // para multi-turno real con Gemini
  let memory = [];
  let useLocalFallback = false;
  let isWaiting = false;

  /* ── Cargar historial de sesión ── */
  try {
    const saved = sessionStorage.getItem('ed-chat-v3');
    if (saved) {
      const parsed = JSON.parse(saved);
      memory = parsed.memory || [];
      previousInteractionId = parsed.pid || null;
    }
  } catch {}

  if (memory.length > 0) {
    chatBody.innerHTML = '';
    memory.forEach(m => addMessage(m.text, m.type, false));
  }

  /* ── Hora ── */
  function now() {
    return new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
  }

  /* ── Añadir mensaje al DOM ── */
  function addMessage(text, type = 'bot', save = true) {
    const wrap = document.createElement('div');
    wrap.className = `message ${type}`;

    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    // Permitir HTML seguro en mensajes del bot (enlaces, negritas)
    bubble.innerHTML = type === 'bot' ? text : escapeHtml(text);

    const timeEl = document.createElement('time');
    timeEl.textContent = now();

    wrap.appendChild(bubble);
    wrap.appendChild(timeEl);
    chatBody.appendChild(wrap);
    chatBody.scrollTop = chatBody.scrollHeight;

    if (save) {
      memory.push({ text, type });
      saveSession();
    }
  }

  /* ── Guardar sesión ── */
  function saveSession() {
    try {
      sessionStorage.setItem('ed-chat-v3', JSON.stringify({
        memory: memory.slice(-40), // máximo 40 mensajes guardados
        pid: previousInteractionId
      }));
    } catch {}
  }

  /* ── Escape HTML ── */
  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ── Mostrar/ocultar typing ── */
  function showTyping(show) {
    typingEl.classList.toggle('show', show);
    if (show) chatBody.scrollTop = chatBody.scrollHeight;
  }

  /* ── Abrir/cerrar chatbot ── */
  function toggleChat() {
    isOpen = !isOpen;
    chatWindow.classList.toggle('open', isOpen);
    launcher.setAttribute('aria-expanded', isOpen);
    iconOpen.hidden = isOpen;
    iconClose.hidden = !isOpen;
    if (isOpen) {
      chatInput.focus();
      chatBody.scrollTop = chatBody.scrollHeight;
    }
  }

  launcher.onclick = toggleChat;
  closeBtn.onclick = () => {
    isOpen = false;
    chatWindow.classList.remove('open');
    launcher.setAttribute('aria-expanded', 'false');
    iconOpen.hidden = false;
    iconClose.hidden = true;
  };

  /* ── Reset conversación ── */
  resetBtn.onclick = () => {
    memory = [];
    previousInteractionId = null;
    sessionStorage.removeItem('ed-chat-v3');
    chatBody.innerHTML = '';
    addMessage('Conversación reiniciada. ¿En qué puedo ayudarte hoy?');
    quickEl.style.display = 'flex';
  };

  /* ── Respuestas locales (fallback) ── */
  const LOCAL_KB = [
    {
      keys: ['soporte', 'mantenimiento', 'lenta', 'lento', 'laptop', 'pc', 'computadora', 'calienta', 'ruido', 'pantalla', 'enciende', 'apaga', 'reinicia', 'teclado'],
      text: 'Vamos a revisar qué puede estar pasando con tu equipo. ¿El problema ocurre desde que lo enciendes o aparece al usar algún programa en particular?'
    },
    {
      keys: ['web', 'página', 'pagina', 'tienda', 'landing', 'ecommerce', 'sistema', 'sitio'],
      text: 'Para tu proyecto web, lo más útil es saber qué tipo de sitio necesitas: ¿una página informativa, una tienda con pagos en línea o algo más personalizado? Con eso te doy una idea del tiempo y el enfoque.'
    },
    {
      keys: ['red', 'wifi', 'internet', 'router', 'cable', 'señal', 'conectividad', 'cobertura'],
      text: 'Entiendo. Para la red, ¿el problema es en toda la oficina o en zonas específicas? ¿Tienes un esquema actual o partiríamos de cero?'
    },
    {
      keys: ['software', 'windows', 'licencia', 'programa', 'office', 'antivirus', 'instalación', 'instalacion'],
      text: 'Para software, contamos con licencias legítimas de Windows, Microsoft 365 y herramientas clave. ¿Necesitas instalar desde cero o regularizar lo que ya tienes?'
    },
    {
      keys: ['ia', 'inteligencia', 'artificial', 'chatbot', 'automatiz', 'bot', 'gemini'],
      text: '¡Exacto, como el asistente que estás usando ahora! Implementamos chatbots, automatizaciones y flujos con IA en tus herramientas actuales. ¿Tienes un proceso repetitivo o de atención al cliente que quieras optimizar?'
    },
    {
      keys: ['audiovisual', 'video', 'fotografía', 'fotografia', 'diseño', 'logo', 'branding', 'contenido', 'redes sociales'],
      text: 'Para contenido audiovisual y diseño, ¿necesitas algo puntual (un video, un logo) o un kit de contenido más completo para redes y presentaciones?'
    },
    {
      keys: ['precio', 'costo', 'cotización', 'cotizacion', 'presupuesto', 'cuánto', 'cuanto', 'vale', 'cuesta'],
      text: 'Los precios dependen del alcance de cada proyecto. Para darte una cifra real, necesito saber qué necesitas exactamente. ¿Me cuentas un poco más sobre tu situación o proyecto?'
    },
    {
      keys: ['horario', 'atienden', 'horarios', 'disponible'],
      text: 'Atendemos de lunes a sábado, de 8:00 a 20:00 (Lima). Para urgencias, puedes escribirnos por WhatsApp y te respondemos lo antes posible.'
    },
    {
      keys: ['ubicación', 'ubicacion', 'donde', 'domicilio', 'visita', 'presencial'],
      text: 'Estamos en Lima, Perú. Ofrecemos soporte remoto y visitas técnicas coordinadas. Para ciudades fuera de Lima, trabajamos en modalidad remota.'
    },
    {
      keys: ['garantía', 'garantia', 'aseguran', 'problema'],
      text: 'Sí. Todos los servicios incluyen condiciones de garantía detalladas en la propuesta. ¿Te interesa algún servicio en particular?'
    },
    {
      keys: ['pago', 'yape', 'plin', 'transferencia', 'efectivo', 'deposito'],
      text: 'Aceptamos transferencia bancaria, Yape, Plin y efectivo. Los plazos se coordinan según el servicio.'
    },
    {
      keys: ['whatsapp', 'resumen', 'contactar', 'asesor', 'humano', 'persona'],
      text: buildWhatsAppLink
    }
  ];

  function buildWhatsAppLink() {
    const userTexts = memory.filter(m => m.type === 'user').map(m => m.text).join(' | ');
    const encoded = encodeURIComponent(
      `Hola ED TECH, he estado conversando con el asistente virtual y me gustaría hablar con un asesor.\n\nResumen: ${userTexts || 'Sin descripción aún.'}`
    );
    return `Claro, con gusto te conecto. Aquí va el enlace para continuar con un asesor de ED TECH:<br><br>
      <a class="btn btn-small btn-primary" target="_blank" rel="noopener" href="https://wa.me/${CONFIG.whatsappNumber}?text=${encoded}">
        Continuar en WhatsApp
      </a>`;
  }

  function localReply(msg) {
    const m = msg.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    for (const rule of LOCAL_KB) {
      if (rule.keys.some(k => m.includes(k.normalize('NFD').replace(/[\u0300-\u036f]/g, '')))) {
        return typeof rule.text === 'function' ? rule.text() : rule.text;
      }
    }
    return 'Gracias por escribirnos. Para orientarte mejor, ¿me puedes contar un poco más sobre lo que necesitas? Puedo ayudarte con soporte técnico, redes, desarrollo web, software, inteligencia artificial o contenido visual.';
  }

  /* ── Llamada al backend Gemini ── */
  async function callGeminiBackend(userMessage, retries = CONFIG.maxRetries) {
    const response = await fetch(CONFIG.backendUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: userMessage,
        previous_interaction_id: previousInteractionId,
        // Enviamos solo los últimos 10 mensajes para contexto
        conversation: memory.slice(-10)
      }),
      signal: AbortSignal.timeout(15000) // 15s timeout
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || `HTTP ${response.status}`);
    }

    const data = await response.json();
    if (data.interaction_id) previousInteractionId = data.interaction_id;
    return data.reply;
  }

  /* ── Manejar mensaje enviado ── */
  async function handleMessage(text) {
    text = text.trim();
    if (!text || isWaiting) return;
    isWaiting = true;

    addMessage(text, 'user');
    chatInput.value = '';
    quickEl.style.display = 'none'; // ocultar quick replies tras primer mensaje
    showTyping(true);

    // Delay realista
    const delay = 700 + Math.random() * 600;

    try {
      let reply;

      if (useLocalFallback) {
        // Fallback local
        await new Promise(r => setTimeout(r, delay));
        reply = localReply(text);
      } else {
        // Intentar backend Gemini
        try {
          reply = await callGeminiBackend(text);
        } catch (networkErr) {
          console.warn('[ED TECH Chat] Backend no disponible, usando fallback local:', networkErr.message);
          useLocalFallback = true;
          if (aiStatus) aiStatus.hidden = false;
          await new Promise(r => setTimeout(r, delay));
          reply = localReply(text);
        }
      }

      showTyping(false);
      addMessage(reply, 'bot');
    } catch (err) {
      showTyping(false);
      addMessage('Hubo un problema al procesar tu mensaje. ¿Me lo repites o prefieres escribirnos directamente por WhatsApp?', 'bot');
      console.error('[ED TECH Chat] Error:', err);
    } finally {
      isWaiting = false;
    }
  }

  /* ── Formulario de chat ── */
  chatForm.addEventListener('submit', e => {
    e.preventDefault();
    handleMessage(chatInput.value);
  });

  /* ── Quick replies ── */
  $$('#quickReplies button').forEach(btn => {
    btn.onclick = () => handleMessage(btn.textContent);
  });

  /* ── Botones CTA de servicios → abren chatbot ── */
  $$('.service-cta[data-msg]').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      const service = link.dataset.msg;
      if (!isOpen) toggleChat();
      setTimeout(() => {
        handleMessage(`Hola, estoy interesado en: ${service}. ¿Me pueden dar más información?`);
      }, 300);
    });
  });

  /* ── Tecla Escape para cerrar ── */
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isOpen) closeBtn.click();
  });

})(); // fin initChatbot

/* ─── 14. BOTÓN WHATSAPP CONTEXTUAL ───────────────────── */
// Al hacer click en cualquier card de servicio fuera del chat
$$('.service-card').forEach(card => {
  const service = card.dataset.service;
  if (!service) return;
  const serviceNames = {
    soporte: 'Soporte Técnico y Reparación',
    software: 'Software y Licencias Legítimas',
    redes: 'Redes, Conectividad y WiFi',
    web: 'Desarrollo Web y Tienda Virtual',
    ia: 'Automatización con Inteligencia Artificial',
    audiovisual: 'Producción Audiovisual y Diseño Gráfico'
  };
  card.addEventListener('mouseenter', () => {
    const whatsappFloat = $('#whatsappFloat');
    if (whatsappFloat && serviceNames[service]) {
      const msg = encodeURIComponent(`Hola ED TECH, me interesa: ${serviceNames[service]}. ¿Me pueden dar información?`);
      whatsappFloat.href = `https://wa.me/51999999999?text=${msg}`;
    }
  });
});

/* ─── 15. ANIMACIÓN ESFERA AL MOUSE ────────────────────── */
(function initSphereInteraction() {
  const sphere = $('#techSphere');
  if (!sphere || prefersReducedMotion) return;

  let targetX = 0, targetY = 0;
  let currentX = 0, currentY = 0;

  addEventListener('mousemove', e => {
    const rect = sphere.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    targetX = (e.clientX - cx) * 0.03;
    targetY = (e.clientY - cy) * 0.03;
  });

  function animateSphere() {
    currentX += (targetX - currentX) * 0.08;
    currentY += (targetY - currentY) * 0.08;
    sphere.style.transform = `translateY(${Math.sin(Date.now() / 1800) * 18}px) rotateX(${-currentY}deg) rotateY(${currentX}deg)`;
    requestAnimationFrame(animateSphere);
  }
  animateSphere();
})();

/* ─── 16. UTILIDADES ACCESIBILIDAD ────────────────────── */
// Focus ring al navegar con teclado
document.addEventListener('keydown', e => {
  if (e.key === 'Tab') document.body.classList.add('keyboard-nav');
});
document.addEventListener('mousedown', () => {
  document.body.classList.remove('keyboard-nav');
});
