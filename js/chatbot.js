/**
 * ============================================================================
 * ED TECH — Chatbot Inteligente Integrado (js/chatbot.js)
 * ============================================================================
 * Asesor comercial conectado a /api/chat (Gemini AI) con respaldo local
 * automático si la web se abre sin servidor o falla momentáneamente la red.
 * Renderizado seguro contra XSS (solo textContent y nodos DOM seguros).
 * ============================================================================
 */
(function (global) {
  'use strict';

  const EDTECH = (global.EDTECH = global.EDTECH || {});

  /**
   * Inicializa los eventos, memoria de sesión y comunicación con el backend.
   */
  EDTECH.initChatbot = function () {
    const { CONFIG, Analytics } = EDTECH;

    // Referencias a elementos del DOM del widget de chat
    const launcher = document.getElementById('chatLauncher');
    const chatWindow = document.getElementById('chatWindow');
    const chatBody = document.getElementById('chatBody');
    const chatForm = document.getElementById('chatForm');
    const chatInput = document.getElementById('chatInput');
    const typingEl = document.getElementById('typing');
    const quickEl = document.getElementById('quickReplies');
    const resetBtn = document.getElementById('chatReset');
    const closeBtn = document.getElementById('chatClose');
    const aiStatus = document.getElementById('chatAiStatus');
    const aiStatusText = document.getElementById('chatAiStatusText');
    const modeLabel = document.getElementById('chatModeLabel');
    if (!launcher || !chatWindow || !chatBody || !chatForm) return;

    const iconOpen = launcher.querySelector('.chat-icon-open');
    const iconClose = launcher.querySelector('.chat-icon-close');

    // Estado interno de la conversación
    let isOpen = false;
    let isWaiting = false;
    let previousInteractionId = null;
    let previousModel = null;
    const isFileMode = global.location.protocol === 'file:';
    let useLocalFallback = isFileMode;
    let visitorContext = 'Web comercial ED TECH';
    let memory = [];

    // Recupera historial de la sesión actual al recargar la página
    try {
      const saved = global.sessionStorage.getItem('ed-chat-minimal-v6');
      if (saved) {
        const parsed = JSON.parse(saved);
        memory = Array.isArray(parsed.memory) ? parsed.memory : [];
        previousInteractionId = parsed.pid || null;
      }
    } catch {}

    /**
     * Permite a otras secciones informar qué servicio está viendo el visitante.
     * @param {string} ctx - Descripción breve del contexto actual.
     */
    EDTECH.setVisitorContext = function (ctx) {
      if (ctx) visitorContext = ctx;
    };

    /** Devuelve la hora actual formateada para las burbujas de mensaje. */
    function now() {
      return new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
    }

    /** Muestra u oculta el aviso de estado inferior del chat. */
    function setStatusBanner(msg) {
      if (!aiStatus) return;
      if (!msg) {
        aiStatus.hidden = true;
        return;
      }
      if (aiStatusText) aiStatusText.textContent = msg;
      aiStatus.hidden = false;
    }

    /**
     * Verifica /api/health al abrir el chat para confirmar si Gemini AI está activo.
     */
    async function checkBackendHealth() {
      if (isFileMode) {
        setStatusBanner('Modo local: abre la web en http://localhost:3000 para activar Gemini AI.');
        return;
      }
      try {
        const res = await fetch(`${CONFIG.apiBaseUrl}/health`, { signal: AbortSignal.timeout(4000) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        if (data.ai_configured) {
          useLocalFallback = false;
          setStatusBanner('');
          if (modeLabel) {
            modeLabel.textContent = '';
            const dot = document.createElement('i');
            dot.className = 'online-dot';
            dot.setAttribute('aria-hidden', 'true');
            modeLabel.append(dot, document.createTextNode(' En línea · Asesor IA activo'));
          }
        } else {
          useLocalFallback = true;
          setStatusBanner('Falta configurar GEMINI_API_KEY en el servidor.');
        }
      } catch {
        useLocalFallback = true;
        setStatusBanner('Backend no detectado en este puerto (inicia con npm start).');
      }
    }

    /**
     * Renderiza texto plano con soporte seguro para **negritas**, saltos de línea y CTA.
     */
    function renderSafeContent(container, text, action) {
      const parts = String(text || '').split(/(\*\*[^*]+\*\*)/g);
      parts.forEach((p) => {
        if (p.startsWith('**') && p.endsWith('**')) {
          const strong = document.createElement('strong');
          strong.textContent = p.slice(2, -2);
          container.appendChild(strong);
        } else {
          const lines = p.split('\n');
          lines.forEach((line, idx) => {
            container.appendChild(document.createTextNode(line));
            if (idx < lines.length - 1) container.appendChild(document.createElement('br'));
          });
        }
      });

      if (action && action.type === 'whatsapp') {
        container.appendChild(document.createElement('br'));
        const a = document.createElement('a');
        a.className = 'btn btn-small btn-primary';
        a.target = '_blank';
        a.rel = 'noopener';
        a.href = action.href;
        a.textContent = action.label || 'Conversar por WhatsApp';
        a.addEventListener('click', () => Analytics && Analytics.track('whatsapp_click', { source: 'chatbot' }));
        container.appendChild(a);
      } else if (action && action.type === 'contact') {
        container.appendChild(document.createElement('br'));
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-small btn-primary';
        btn.textContent = action.label || 'Solicitar cotización';
        btn.addEventListener('click', () => {
          closeChat();
          if (EDTECH.prefillContact) EDTECH.prefillContact(action.service || '', action.notes || '');
        });
        container.appendChild(btn);
      }
    }

    /** Agrega un mensaje al contenedor del chat y lo persiste en sessionStorage. */
    function addMessage(text, type = 'bot', save = true, action = null) {
      const wrap = document.createElement('div');
      wrap.className = `message ${type}`;
      const bubble = document.createElement('div');
      bubble.className = 'bubble';
      renderSafeContent(bubble, text, action);
      const timeEl = document.createElement('time');
      timeEl.textContent = now();
      wrap.append(bubble, timeEl);
      chatBody.appendChild(wrap);
      chatBody.scrollTop = chatBody.scrollHeight;

      if (save) {
        memory.push({ text, type, action });
        try {
          global.sessionStorage.setItem('ed-chat-minimal-v6', JSON.stringify({
            memory: memory.slice(-24),
            pid: previousInteractionId
          }));
        } catch {}
      }
    }

    // Restaura mensajes previos si el visitante ya conversó en esta pestaña
    if (memory.length > 0) {
      chatBody.textContent = '';
      memory.forEach((m) => addMessage(m.text, m.type, false, m.action || null));
    }

    /** Abre o cierra la ventana del asistente. */
    function toggleChat() {
      isOpen = !isOpen;
      chatWindow.classList.toggle('open', isOpen);
      launcher.setAttribute('aria-expanded', String(isOpen));
      if (iconOpen) iconOpen.hidden = isOpen;
      if (iconClose) iconClose.hidden = !isOpen;
      if (isOpen) {
        checkBackendHealth();
        if (Analytics) Analytics.track('chat_open', { context: visitorContext });
        chatInput.focus();
        chatBody.scrollTop = chatBody.scrollHeight;
      }
    }

    /** Cierra la ventana del asistente. */
    function closeChat() {
      isOpen = false;
      chatWindow.classList.remove('open');
      launcher.setAttribute('aria-expanded', 'false');
      if (iconOpen) iconOpen.hidden = false;
      if (iconClose) iconClose.hidden = true;
    }

    launcher.addEventListener('click', toggleChat);
    closeBtn.addEventListener('click', closeChat);
    resetBtn.addEventListener('click', () => {
      memory = [];
      previousInteractionId = null;
      previousModel = null;
      global.sessionStorage.removeItem('ed-chat-minimal-v6');
      chatBody.textContent = '';
      addMessage('¡Hola! Soy el asesor virtual de ED TECH. ¿En cuál de nuestros servicios te gustaría asesoría hoy?');
      if (quickEl) quickEl.style.display = 'flex';
    });

    /** Construye el enlace de WhatsApp incluyendo el resumen de los últimos mensajes. */
    function buildWhatsAppAction(note) {
      const userMsgs = memory.filter((m) => m.type === 'user').slice(-3).map((m) => m.text).join(' | ');
      const payload = `Hola ED TECH, conversé con el asistente virtual (${visitorContext}).\nConsulta: ${note || userMsgs || 'Información de servicios'}`;
      return {
        type: 'whatsapp',
        label: 'Continuar por WhatsApp',
        href: `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(payload)}`
      };
    }

    /**
     * Respuesta automática local de respaldo cuando el backend no está disponible.
     */
    function localAdvisorReply(rawMsg) {
      const msg = rawMsg.trim();
      const norm = msg.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

      if (/(web|pagina|sitio|tienda|catalogo|landing|ecommerce)/.test(norm)) {
        return {
          text: 'En **Desarrollo Web** creamos páginas corporativas, tiendas virtuales y catálogos digitales adaptables a celular y optimizados para Google. ¿Buscas presentar tu empresa o vender productos en línea?',
          action: { type: 'contact', label: 'Solicitar cotización web', service: 'Desarrollo Web', notes: msg }
        };
      }
      if (/(soporte|mantenimiento|lenta|lento|laptop|pc|computadora|reparacion)/.test(norm)) {
        return {
          text: 'En **Soporte Técnico** realizamos mantenimiento preventivo y correctivo, optimización SSD/RAM y atención remota o presencial en Lima. ¿Se trata de un equipo puntual o para oficina?',
          action: { type: 'contact', label: 'Solicitar soporte técnico', service: 'Soporte Técnico', notes: msg }
        };
      }
      if (/(red|wifi|cableado|router|conectividad|internet)/.test(norm)) {
        return {
          text: 'En **Redes y Conectividad** diseñamos cableado estructurado Cat6, configuramos routers y access points y eliminamos zonas muertas de Wi-Fi. ¿Cuántos ambientes o equipos necesitas conectar?',
          action: { type: 'contact', label: 'Cotizar red o Wi-Fi', service: 'Redes y Conectividad', notes: msg }
        };
      }
      if (/(marca|logo|logotipo|branding|diseño|diseno|identidad)/.test(norm)) {
        return {
          text: 'En **Diseño Gráfico y Marca** creamos logotipos, identidad corporativa y piezas publicitarias para destacar tu negocio. ¿Es una marca nueva o una renovación?',
          action: { type: 'contact', label: 'Cotizar diseño de marca', service: 'Diseño Gráfico y Marca', notes: msg }
        };
      }
      if (/(cotiz|precio|costo|presupuesto|cuanto)/.test(norm)) {
        return {
          text: 'Cada proyecto se cotiza según tus objetivos reales, sin costos ocultos. Completa nuestro formulario o escríbenos directo por WhatsApp para prepararte una propuesta:',
          action: buildWhatsAppAction(msg)
        };
      }
      if (/(whatsapp|asesor|humano|persona|hablar)/.test(norm)) {
        return {
          text: 'Con gusto te derivo con un asesor humano de ED TECH llevando el contexto de nuestra conversación:',
          action: buildWhatsAppAction(msg)
        };
      }

      return {
        text: 'Soy el asesor virtual de ED TECH. Atendemos en Lima y de forma remota en todo el Perú en **Desarrollo Web**, **Soporte Técnico**, **Redes y Conectividad** y **Diseño Gráfico y Marca**. ¿Cuál te interesa explorar?',
        action: buildWhatsAppAction(msg)
      };
    }

    /** Envía la consulta del visitante al servidor Express/Vercel (/api/chat). */
    async function callBackend(message) {
      const response = await fetch(`${CONFIG.apiBaseUrl}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          previous_interaction_id: previousInteractionId,
          previous_model: previousModel,
          history: memory.slice(-6).map((m) => ({ type: m.type, text: m.text })),
          visitorContext,
          servicesSummary: (EDTECH.SERVICES || []).map((s) => `${s.title}: ${s.subtitle}`)
        }),
        signal: AbortSignal.timeout(24000)
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (data.interaction_id) previousInteractionId = data.interaction_id;
      if (data.model) previousModel = data.model;
      return data.reply;
    }

    /** Procesa el envío de un mensaje del usuario (IA o respaldo local). */
    async function handleMessage(text) {
      const clean = String(text || '').trim();
      if (!clean || isWaiting) return;
      isWaiting = true;

      addMessage(clean, 'user');
      chatInput.value = '';
      if (quickEl) quickEl.style.display = 'none';
      typingEl.classList.add('show');

      try {
        let replyText = '';
        let action = null;

        if (useLocalFallback) {
          await new Promise((r) => setTimeout(r, 360));
          const res = localAdvisorReply(clean);
          replyText = res.text;
          action = res.action || null;
        } else {
          try {
            replyText = await callBackend(clean);
            setStatusBanner('');
            if (/whatsapp|wa\.me|asesor/i.test(replyText)) action = buildWhatsAppAction(clean);
          } catch (err) {
            console.warn('[ED TECH Chat] Fallback temporal:', err?.message || err);
            setStatusBanner('Respuesta de respaldo temporal (reintentará Gemini AI en tu próximo mensaje).');
            await new Promise((r) => setTimeout(r, 360));
            const res = localAdvisorReply(clean);
            replyText = res.text;
            action = res.action || null;
          }
        }

        typingEl.classList.remove('show');
        addMessage(replyText, 'bot', true, action);
      } finally {
        isWaiting = false;
      }
    }

    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleMessage(chatInput.value);
    });

    if (quickEl) {
      quickEl.querySelectorAll('button').forEach((btn) => {
        btn.addEventListener('click', () => handleMessage(btn.textContent));
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen) closeChat();
    });
  };
})(window);
