/**
 * ED TECH — Capa de Estado, Autenticación, RBAC, Persistencia y Auditoría
 * -----------------------------------------------------------------------
 * Cumple buenas prácticas OWASP:
 * - Hash SHA-256 con salt aleatorio por usuario en modo local (nunca contraseñas en texto plano).
 * - Sin credenciales fijas embebidas en código frontend.
 * - Registro de auditoría de acciones críticas.
 * - Sanitización estricta contra XSS.
 */
(function (global) {
  'use strict';

  const EDTECH = (global.EDTECH = global.EDTECH || {});
  const STORAGE_KEY = 'edtech_platform_db_v4';
  const SESSION_KEY = 'edtech_session_v4';

  function uid(prefix) {
    const arr = new Uint8Array(4);
    if (global.crypto && global.crypto.getRandomValues) {
      global.crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < 4; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    const hex = Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    return `${prefix}-${hex}`;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  async function hashPassword(password, salt) {
    const s = salt || uid('SLT');
    const data = new TextEncoder().encode(`${s}:${password}`);
    if (global.crypto && global.crypto.subtle) {
      const digest = await global.crypto.subtle.digest('SHA-256', data);
      const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
      return `${s}:${hash}`;
    }
    // Fallback solo si SubtleCrypto no está disponible en contexto HTTP no-localhost
    let h = 2166136261;
    for (let i = 0; i < data.length; i++) {
      h ^= data[i];
      h = Math.imul(h, 16777619);
    }
    return `${s}:${(h >>> 0).toString(16)}`;
  }

  async function verifyPassword(password, stored) {
    if (!stored || !stored.includes(':')) return false;
    const [salt] = stored.split(':');
    const candidate = await hashPassword(password, salt);
    return candidate === stored;
  }

  function createDefaultDB() {
    return {
      version: 4,
      settings: {
        companyName: EDTECH.CONFIG.companyName,
        email: EDTECH.CONFIG.email,
        whatsappNumber: EDTECH.CONFIG.whatsappNumber,
        hours: EDTECH.CONFIG.hours,
        urgentMultiplier: 1.35,
        presencialFeePEN: 40,
        igvIncludedNote: 'Precios referenciales expresados en soles peruanos (S/). Sujeto a evaluación técnica.'
      },
      users: [],
      technicians: [
        { id: 'TEC-01', name: 'Técnico de Soporte Nivel 1', specialty: 'Hardware, Mantenimiento y Software', active: true },
        { id: 'TEC-02', name: 'Especialista Redes & Web', specialty: 'Redes, Wi-Fi y Desarrollo Web', active: true }
      ],
      services: JSON.parse(JSON.stringify(EDTECH.SERVICES_CATALOG)),
      kb: JSON.parse(JSON.stringify(EDTECH.DEFAULT_KB)),
      blog: JSON.parse(JSON.stringify(EDTECH.BLOG_POSTS)),
      tickets: [],
      devices: [],
      quotes: [],
      leads: [],
      chatLogs: [],
      notifications: [],
      analytics: {
        pageViews: 0,
        toolUses: {},
        quoteCount: 0,
        ticketCount: 0
      },
      auditLogs: []
    };
  }

  function loadDB() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = createDefaultDB();
        saveDB(fresh);
        return fresh;
      }
      const parsed = JSON.parse(raw);
      const base = createDefaultDB();
      return Object.assign(base, parsed, {
        settings: Object.assign(base.settings, parsed.settings || {}),
        analytics: Object.assign(base.analytics, parsed.analytics || {})
      });
    } catch {
      return createDefaultDB();
    }
  }

  function saveDB(db) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (e) {
      console.warn('[ED TECH Store] No se pudo guardar en localStorage:', e.message);
    }
  }

  let state = loadDB();
  const listeners = new Set();

  function emit(topic) {
    saveDB(state);
    listeners.forEach((fn) => {
      try { fn(topic, state); } catch (err) { console.error(err); }
    });
  }

  function addAudit(actor, action, detail) {
    state.auditLogs.unshift({
      id: uid('AUD'),
      at: new Date().toISOString(),
      actor: actor || 'visitante',
      action,
      detail: String(detail || '').slice(0, 240)
    });
    if (state.auditLogs.length > 200) state.auditLogs.length = 200;
  }

  function addNotification(targetEmail, title, message) {
    state.notifications.unshift({
      id: uid('NTF'),
      at: new Date().toISOString(),
      targetEmail: targetEmail || '*',
      title,
      message,
      read: false
    });
    if (state.notifications.length > 100) state.notifications.length = 100;
  }

  function getSession() {
    try {
      const raw = global.sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function setSession(user) {
    if (!user) {
      global.sessionStorage.removeItem(SESSION_KEY);
    } else {
      const safeUser = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        company: user.company || '',
        phone: user.phone || ''
      };
      global.sessionStorage.setItem(SESSION_KEY, JSON.stringify(safeUser));
    }
    emit('auth');
  }

  EDTECH.Utils = {
    uid,
    escapeHtml,
    formatPEN(amount) {
      if (amount == null || isNaN(amount)) return 'Por evaluar';
      return `S/ ${Number(amount).toFixed(2)}`;
    },
    formatDate(iso) {
      if (!iso) return '-';
      try {
        return new Date(iso).toLocaleString('es-PE', {
          day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
        });
      } catch {
        return iso;
      }
    },
    downloadFile(filename, content, mime) {
      const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
    }
  };

  EDTECH.Store = {
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    getState() {
      return state;
    },
    getSession,
    logout() {
      const s = getSession();
      if (s) addAudit(s.email, 'LOGOUT', 'Cierre de sesión');
      setSession(null);
    },
    hasAdminAccount() {
      return state.users.some((u) => u.role === 'admin');
    },
    async registerUser({ name, email, phone, company, password, role }) {
      const cleanEmail = String(email || '').trim().toLowerCase();
      if (!name || !cleanEmail || !password || password.length < 8) {
        throw new Error('Completa nombre, correo válido y contraseña de al menos 8 caracteres.');
      }
      if (state.users.some((u) => u.email === cleanEmail)) {
        throw new Error('Ya existe una cuenta registrada con este correo.');
      }
      const allowedRole = role === 'admin' && !this.hasAdminAccount()
        ? 'admin'
        : (role === 'tecnico' && getSession()?.role === 'admin' ? 'tecnico' : 'cliente');

      const passwordHash = await hashPassword(password);
      const user = {
        id: uid('USR'),
        name: name.trim(),
        email: cleanEmail,
        phone: String(phone || '').trim(),
        company: String(company || '').trim(),
        role: allowedRole,
        passwordHash,
        createdAt: new Date().toISOString()
      };
      state.users.push(user);
      addAudit(cleanEmail, 'REGISTER', `Usuario registrado con rol ${allowedRole}`);
      setSession(user);
      return user;
    },
    async loginUser({ email, password }) {
      const cleanEmail = String(email || '').trim().toLowerCase();
      const user = state.users.find((u) => u.email === cleanEmail);
      if (!user) throw new Error('Credenciales inválidas.');
      const ok = await verifyPassword(password, user.passwordHash);
      if (!ok) throw new Error('Credenciales inválidas.');
      addAudit(cleanEmail, 'LOGIN', `Inicio de sesión (${user.role})`);
      setSession(user);
      return user;
    },
    createTicket(payload) {
      const session = getSession();
      const year = new Date().getFullYear();
      const code = `EDT-${year}-${String(state.tickets.length + 1).padStart(4, '0')}`;
      const ticket = {
        id: uid('TKT'),
        code,
        clientName: String(payload.clientName || session?.name || 'Cliente').trim(),
        clientEmail: String(payload.clientEmail || session?.email || '').trim().toLowerCase(),
        clientPhone: String(payload.clientPhone || session?.phone || '').trim(),
        category: payload.category || 'Soporte Técnico',
        priority: payload.priority || 'Media',
        status: 'pendiente',
        assignedTech: '',
        subject: String(payload.subject || 'Solicitud de soporte técnico').trim(),
        description: String(payload.description || '').trim(),
        attachments: Array.isArray(payload.attachments) ? payload.attachments.slice(0, 2) : [],
        interventions: [
          {
            at: new Date().toISOString(),
            author: payload.clientName || session?.name || 'Sistema',
            note: 'Ticket registrado en la plataforma ED TECH.'
          }
        ],
        rating: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      state.tickets.unshift(ticket);
      state.analytics.ticketCount += 1;
      addNotification(ticket.clientEmail, `Ticket ${code} creado`, `Estado inicial: pendiente. Prioridad: ${ticket.priority}.`);
      addAudit(ticket.clientEmail || 'visitante', 'TICKET_CREATE', `${code} (${ticket.category})`);
      emit('tickets');
      return ticket;
    },
    updateTicket(code, updates) {
      const session = getSession();
      if (!session || (session.role !== 'admin' && session.role !== 'tecnico')) {
        throw new Error('Acceso denegado: requiere rol técnico o administrador.');
      }
      const t = state.tickets.find((x) => x.code === code);
      if (!t) throw new Error('Ticket no encontrado.');
      if (updates.status) t.status = updates.status;
      if (updates.assignedTech !== undefined) t.assignedTech = updates.assignedTech;
      if (updates.priority) t.priority = updates.priority;
      if (updates.interventionNote && updates.interventionNote.trim()) {
        t.interventions.push({
          at: new Date().toISOString(),
          author: `${session.name} (${session.role})`,
          note: updates.interventionNote.trim()
        });
      }
      t.updatedAt = new Date().toISOString();
      addNotification(t.clientEmail, `Actualización en ${t.code}`, `Estado actual: ${t.status}.`);
      addAudit(session.email, 'TICKET_UPDATE', `${t.code} -> ${t.status}`);
      emit('tickets');
      return t;
    },
    rateTicket(code, stars, comment) {
      const session = getSession();
      const t = state.tickets.find((x) => x.code === code);
      if (!t) throw new Error('Ticket no encontrado.');
      if (!session || (session.email !== t.clientEmail && session.role !== 'admin')) {
        throw new Error('Solo el titular del ticket puede calificar la atención.');
      }
      t.rating = {
        stars: Math.max(1, Math.min(5, Number(stars) || 5)),
        comment: String(comment || '').trim(),
        at: new Date().toISOString()
      };
      addAudit(session.email, 'TICKET_RATE', `${t.code}: ${t.rating.stars}/5`);
      emit('tickets');
      return t;
    },
    lookupTicket(code, email) {
      const cleanCode = String(code || '').trim().toUpperCase();
      const cleanEmail = String(email || '').trim().toLowerCase();
      const session = getSession();
      const t = state.tickets.find((x) => x.code.toUpperCase() === cleanCode);
      if (!t) return null;
      if (session && (session.role === 'admin' || session.role === 'tecnico' || session.email === t.clientEmail)) {
        return t;
      }
      if (cleanEmail && t.clientEmail === cleanEmail) return t;
      return 'AUTH_REQUIRED';
    },
    addDevice(device) {
      const session = getSession();
      if (!session) throw new Error('Inicia sesión para registrar un equipo.');
      const item = {
        id: uid('EQP'),
        ownerEmail: session.email,
        brandModel: String(device.brandModel || '').trim(),
        type: device.type || 'Laptop',
        serial: String(device.serial || '').trim(),
        os: String(device.os || '').trim(),
        warrantyUntil: device.warrantyUntil || '',
        nextMaintenance: device.nextMaintenance || '',
        createdAt: new Date().toISOString()
      };
      state.devices.unshift(item);
      addAudit(session.email, 'DEVICE_ADD', `${item.type} ${item.brandModel}`);
      emit('devices');
      return item;
    },
    saveQuote(quote) {
      const session = getSession();
      const q = Object.assign({
        id: uid('COT'),
        createdAt: new Date().toISOString(),
        ownerEmail: session?.email || quote.email || ''
      }, quote);
      state.quotes.unshift(q);
      state.analytics.quoteCount += 1;
      addAudit(q.ownerEmail || 'visitante', 'QUOTE_CREATE', `${q.id} - S/ ${q.totalPEN}`);
      emit('quotes');
      return q;
    },
    saveLead(lead) {
      const item = Object.assign({
        id: uid('LEAD'),
        status: 'nuevo',
        createdAt: new Date().toISOString()
      }, lead);
      state.leads.unshift(item);
      addAudit(lead.correo || 'visitante', 'LEAD_CREATE', `${lead.servicio || 'Consulta'}`);
      emit('leads');
      return item;
    },
    logChat(role, text, intent) {
      state.chatLogs.unshift({
        id: uid('MSG'),
        at: new Date().toISOString(),
        role,
        text: String(text || '').slice(0, 400),
        intent: intent || 'general'
      });
      if (state.chatLogs.length > 150) state.chatLogs.length = 150;
      saveDB(state);
    },
    trackPageView() {
      state.analytics.pageViews += 1;
      saveDB(state);
    },
    trackToolUse(toolId) {
      state.analytics.toolUses[toolId] = (state.analytics.toolUses[toolId] || 0) + 1;
      saveDB(state);
    },
    // Admin mutations (RBAC checked)
    requireAdmin() {
      const s = getSession();
      if (!s || s.role !== 'admin') throw new Error('Acción permitida únicamente para administradores.');
      return s;
    },
    updateServicePrice(serviceId, newPrice, newStatus) {
      const s = this.requireAdmin();
      const svc = state.services.find((x) => x.id === serviceId);
      if (!svc) throw new Error('Servicio no encontrado.');
      if (newPrice !== undefined && !isNaN(Number(newPrice))) svc.basePricePEN = Math.max(0, Number(newPrice));
      if (newStatus === 'active' || newStatus === 'proposal') svc.status = newStatus;
      addAudit(s.email, 'SERVICE_UPDATE', `${svc.name} -> S/ ${svc.basePricePEN} (${svc.status})`);
      emit('services');
    },
    upsertKB(entry) {
      const s = this.requireAdmin();
      if (entry.id) {
        const idx = state.kb.findIndex((x) => x.id === entry.id);
        if (idx >= 0) state.kb[idx] = entry;
      } else {
        state.kb.unshift(Object.assign({ id: uid('KB') }, entry));
      }
      addAudit(s.email, 'KB_UPDATE', entry.topic);
      emit('kb');
    },
    deleteKB(id) {
      const s = this.requireAdmin();
      state.kb = state.kb.filter((x) => x.id !== id);
      addAudit(s.email, 'KB_DELETE', id);
      emit('kb');
    },
    addBlogPost(post) {
      const s = this.requireAdmin();
      const item = Object.assign({
        id: uid('BLOG'),
        date: new Date().toISOString().slice(0, 10),
        readTime: '3 min'
      }, post);
      state.blog.unshift(item);
      addAudit(s.email, 'BLOG_ADD', item.title);
      emit('blog');
    },
    updateSettings(partial) {
      const s = this.requireAdmin();
      Object.assign(state.settings, partial);
      addAudit(s.email, 'SETTINGS_UPDATE', 'Configuración general actualizada');
      emit('settings');
    },
    updateUserRole(userId, newRole) {
      const s = this.requireAdmin();
      const u = state.users.find((x) => x.id === userId);
      if (!u) throw new Error('Usuario no encontrado.');
      u.role = newRole;
      addAudit(s.email, 'ROLE_CHANGE', `${u.email} -> ${newRole}`);
      emit('users');
    },
    addTechnician({ name, specialty }) {
      const s = this.requireAdmin();
      state.technicians.push({ id: uid('TEC'), name: name.trim(), specialty: specialty.trim(), active: true });
      addAudit(s.email, 'TECH_ADD', name);
      emit('technicians');
    }
  };
})(window);
