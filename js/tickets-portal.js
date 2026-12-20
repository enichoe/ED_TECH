/**
 * ED TECH — Sistema de Tickets de Soporte Técnico y Portal de Clientes (RBAC)
 */
(function (global) {
  'use strict';

  const EDTECH = (global.EDTECH = global.EDTECH || {});
  const STATUS_STEPS = ['pendiente', 'asignado', 'en diagnóstico', 'en proceso', 'resuelto', 'cerrado'];

  EDTECH.initTicketsAndPortal = function () {
    const { Store, Utils, CONFIG } = EDTECH;
    let pendingImages = [];

    /* ── Adjuntos de imagen validados ── */
    const fileInput = document.getElementById('tktFiles');
    const previewBox = document.getElementById('tktFilePreview');
    if (fileInput && previewBox) {
      fileInput.addEventListener('change', () => {
        pendingImages = [];
        previewBox.textContent = '';
        const files = Array.from(fileInput.files || []).slice(0, 2);
        files.forEach((file) => {
          if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) {
            previewBox.textContent = 'Solo se permiten imágenes PNG, JPG o WebP.';
            return;
          }
          if (file.size > 400 * 1024) {
            previewBox.textContent = `La imagen ${file.name} supera 400 KB.`;
            return;
          }
          const reader = new FileReader();
          reader.onload = () => {
            pendingImages.push({ name: file.name, dataUrl: String(reader.result) });
            const img = document.createElement('img');
            img.src = String(reader.result);
            img.alt = file.name;
            img.className = 'tkt-thumb';
            previewBox.appendChild(img);
          };
          reader.readAsDataURL(file);
        });
      });
    }

    /* ── Crear ticket ── */
    const ticketForm = document.getElementById('ticketCreateForm');
    if (ticketForm) {
      ticketForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const statusEl = document.getElementById('tktCreateStatus');
        const fd = new FormData(ticketForm);
        const clientName = String(fd.get('clientName') || '').trim();
        const clientEmail = String(fd.get('clientEmail') || '').trim();
        const clientPhone = String(fd.get('clientPhone') || '').trim();
        const category = String(fd.get('category') || 'Soporte Técnico');
        const priority = String(fd.get('priority') || 'Media');
        const subject = String(fd.get('subject') || '').trim();
        const description = String(fd.get('description') || '').trim();

        if (!clientName || !clientEmail || !subject || !description) {
          if (statusEl) statusEl.textContent = 'Completa todos los campos obligatorios del ticket.';
          return;
        }

        const t = Store.createTicket({
          clientName,
          clientEmail,
          clientPhone,
          category,
          priority,
          subject,
          description,
          attachments: pendingImages
        });

        pendingImages = [];
        if (previewBox) previewBox.textContent = '';
        ticketForm.reset();

        if (statusEl) {
          statusEl.textContent = `Ticket ${t.code} creado exitosamente. Guárdalo para consultar su seguimiento.`;
        }
        const lookupCode = document.getElementById('tktLookupCode');
        const lookupEmail = document.getElementById('tktLookupEmail');
        if (lookupCode) lookupCode.value = t.code;
        if (lookupEmail) lookupEmail.value = t.clientEmail;
        renderTicketResult(t);
      });
    }

    /* ── Renderizar detalle de ticket + calificación + PDF ── */
    function renderTicketResult(ticket) {
      const box = document.getElementById('tktLookupResult');
      if (!box) return;
      box.textContent = '';

      if (!ticket) {
        const p = document.createElement('p');
        p.className = 'muted-text';
        p.textContent = 'No se encontró ningún ticket con ese código.';
        box.appendChild(p);
        return;
      }
      if (ticket === 'AUTH_REQUIRED') {
        const p = document.createElement('p');
        p.className = 'err-text';
        p.textContent = 'Para proteger tus datos, ingresa el correo titular del ticket o inicia sesión en el Portal.';
        box.appendChild(p);
        return;
      }

      const card = document.createElement('div');
      card.className = 'tkt-detail-card';

      const head = document.createElement('div');
      head.className = 'tkt-detail-head';
      const title = document.createElement('h4');
      title.textContent = `${ticket.code} · ${ticket.subject}`;
      const badge = document.createElement('span');
      badge.className = `status-pill st-${ticket.status.replace(/\s+/g, '-')}`;
      badge.textContent = ticket.status.toUpperCase();
      head.append(title, badge);

      const meta = document.createElement('p');
      meta.className = 'mono tkt-meta-line';
      meta.textContent = `Categoría: ${ticket.category} · Prioridad: ${ticket.priority} · Técnico: ${ticket.assignedTech || 'Por asignar'} · Actualizado: ${Utils.formatDate(ticket.updatedAt)}`;

      // Barra de estados
      const stepper = document.createElement('div');
      stepper.className = 'tkt-stepper';
      const currentIdx = STATUS_STEPS.indexOf(ticket.status);
      STATUS_STEPS.forEach((st, idx) => {
        const s = document.createElement('span');
        s.className = 'step-chip' + (idx <= currentIdx ? ' done' : '');
        s.textContent = st;
        stepper.appendChild(s);
      });

      const desc = document.createElement('p');
      desc.className = 'tkt-desc';
      desc.textContent = ticket.description;

      // Imágenes adjuntas
      if (ticket.attachments && ticket.attachments.length) {
        const imgs = document.createElement('div');
        imgs.className = 'tkt-thumbs-row';
        ticket.attachments.forEach((att) => {
          const img = document.createElement('img');
          img.src = att.dataUrl;
          img.alt = att.name || 'Evidencia adjunta';
          img.className = 'tkt-thumb';
          imgs.appendChild(img);
        });
        card.append(head, meta, stepper, desc, imgs);
      } else {
        card.append(head, meta, stepper, desc);
      }

      // Historial de intervenciones
      const histTitle = document.createElement('strong');
      histTitle.textContent = 'Historial de intervenciones';
      const ul = document.createElement('ul');
      ul.className = 'tkt-history';
      ticket.interventions.forEach((iv) => {
        const li = document.createElement('li');
        li.textContent = `[${Utils.formatDate(iv.at)}] ${iv.author}: ${iv.note}`;
        ul.appendChild(li);
      });

      // Acciones: PDF + WhatsApp
      const actions = document.createElement('div');
      actions.className = 'tkt-actions';

      const pdfBtn = document.createElement('button');
      pdfBtn.type = 'button';
      pdfBtn.className = 'btn btn-small btn-primary';
      pdfBtn.textContent = 'Descargar Informe Técnico PDF';
      pdfBtn.addEventListener('click', () => {
        EDTECH.downloadPdfReport({
          filename: `ED-TECH-Informe-${ticket.code}.pdf`,
          title: `Informe Técnico de Soporte · ${ticket.code}`,
          subtitle: `Estado actual: ${ticket.status.toUpperCase()}`,
          meta: [
            { label: 'Código de Ticket', value: ticket.code },
            { label: 'Cliente', value: `${ticket.clientName} (${ticket.clientEmail})` },
            { label: 'Categoría / Prioridad', value: `${ticket.category} / ${ticket.priority}` },
            { label: 'Técnico asignado', value: ticket.assignedTech || 'Pendiente de asignación' },
            { label: 'Fecha de creación', value: Utils.formatDate(ticket.createdAt) }
          ],
          sections: [
            {
              heading: 'Asunto y Descripción de la Incidencia',
              lines: [ticket.subject, ticket.description]
            },
            {
              heading: 'Historial de Intervenciones Técnicas',
              lines: ticket.interventions.map((iv) => `- [${Utils.formatDate(iv.at)}] ${iv.author}: ${iv.note}`)
            },
            {
              heading: 'Calificación del Cliente',
              lines: [
                ticket.rating
                  ? `Puntuación: ${ticket.rating.stars}/5 estrellas — "${ticket.rating.comment || 'Sin comentario'}"`
                  : 'Pendiente de calificación por parte del cliente.'
              ]
            }
          ]
        });
      });

      const waBtn = document.createElement('a');
      waBtn.className = 'btn btn-small btn-ghost';
      waBtn.target = '_blank';
      waBtn.rel = 'noopener';
      const waNum = Store.getState().settings.whatsappNumber || CONFIG.whatsappNumber;
      waBtn.href = `https://wa.me/${waNum}?text=${encodeURIComponent(`Hola ED TECH, consulto por el ticket ${ticket.code} (${ticket.subject}).`)}`;
      waBtn.textContent = 'Consultar por WhatsApp';

      actions.append(pdfBtn, waBtn);
      card.append(histTitle, ul, actions);

      // Calificación si resuelto o cerrado
      if ((ticket.status === 'resuelto' || ticket.status === 'cerrado') && !ticket.rating) {
        const rateBox = document.createElement('div');
        rateBox.className = 'tkt-rate-box';
        const rLabel = document.createElement('label');
        rLabel.textContent = 'Califica la atención recibida:';
        const sel = document.createElement('select');
        [5, 4, 3, 2, 1].forEach((n) => {
          const opt = document.createElement('option');
          opt.value = String(n);
          opt.textContent = `${'★'.repeat(n)} (${n}/5)`;
          sel.appendChild(opt);
        });
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.placeholder = 'Comentario opcional sobre la atención...';
        const rBtn = document.createElement('button');
        rBtn.type = 'button';
        rBtn.className = 'btn btn-small btn-ghost';
        rBtn.textContent = 'Enviar calificación';
        rBtn.addEventListener('click', () => {
          try {
            const updated = Store.rateTicket(ticket.code, sel.value, inp.value);
            renderTicketResult(updated);
          } catch (err) {
            alert(err.message);
          }
        });
        rateBox.append(rLabel, sel, inp, rBtn);
        card.appendChild(rateBox);
      } else if (ticket.rating) {
        const rInfo = document.createElement('p');
        rInfo.className = 'mono ok-text';
        rInfo.textContent = `Calificación registrada: ${'★'.repeat(ticket.rating.stars)} (${ticket.rating.stars}/5) ${ticket.rating.comment ? '— ' + ticket.rating.comment : ''}`;
        card.appendChild(rInfo);
      }

      box.appendChild(card);
    }

    const lookupForm = document.getElementById('tktLookupForm');
    if (lookupForm) {
      lookupForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const code = document.getElementById('tktLookupCode')?.value || '';
        const email = document.getElementById('tktLookupEmail')?.value || '';
        const found = Store.lookupTicket(code, email);
        renderTicketResult(found);
      });
    }

    /* ── Portal de Clientes: Auth + Equipos + Servicios + Notificaciones ── */
    const authTabs = document.querySelectorAll('.portal-auth-tab');
    const loginForm = document.getElementById('portalLoginForm');
    const registerForm = document.getElementById('portalRegisterForm');

    authTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        authTabs.forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        const mode = tab.dataset.auth;
        if (loginForm) loginForm.hidden = mode !== 'login';
        if (registerForm) registerForm.hidden = mode !== 'register';
      });
    });

    if (registerForm) {
      registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errEl = document.getElementById('portalAuthMsg');
        const fd = new FormData(registerForm);
        try {
          await Store.registerUser({
            name: fd.get('name'),
            email: fd.get('email'),
            phone: fd.get('phone'),
            company: fd.get('company'),
            password: fd.get('password'),
            role: fd.get('initAdmin') === 'on' ? 'admin' : 'cliente'
          });
          registerForm.reset();
          if (errEl) errEl.textContent = '';
          renderPortalState();
        } catch (err) {
          if (errEl) errEl.textContent = err.message;
        }
      });
    }

    if (loginForm) {
      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errEl = document.getElementById('portalAuthMsg');
        const fd = new FormData(loginForm);
        try {
          await Store.loginUser({
            email: fd.get('email'),
            password: fd.get('password')
          });
          loginForm.reset();
          if (errEl) errEl.textContent = '';
          renderPortalState();
        } catch (err) {
          if (errEl) errEl.textContent = err.message;
        }
      });
    }

    const logoutBtn = document.getElementById('portalLogoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        Store.logout();
        renderPortalState();
      });
    }

    const deviceForm = document.getElementById('portalDeviceForm');
    if (deviceForm) {
      deviceForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(deviceForm);
        try {
          Store.addDevice({
            type: fd.get('type'),
            brandModel: fd.get('brandModel'),
            serial: fd.get('serial'),
            os: fd.get('os'),
            warrantyUntil: fd.get('warrantyUntil'),
            nextMaintenance: fd.get('nextMaintenance')
          });
          deviceForm.reset();
          renderPortalState();
        } catch (err) {
          alert(err.message);
        }
      });
    }

    function renderPortalState() {
      const session = Store.getSession();
      const db = Store.getState();
      const authGate = document.getElementById('portalAuthGate');
      const dash = document.getElementById('portalDashboard');
      const adminInitCheck = document.getElementById('initAdminWrap');

      if (adminInitCheck) {
        adminInitCheck.hidden = Store.hasAdminAccount();
      }

      if (!session) {
        if (authGate) authGate.hidden = false;
        if (dash) dash.hidden = true;
        return;
      }

      if (authGate) authGate.hidden = true;
      if (dash) dash.hidden = false;

      const userBadge = document.getElementById('portalUserBadge');
      if (userBadge) {
        userBadge.textContent = `${session.name} · ${session.email} · Rol: ${session.role.toUpperCase()}`;
      }

      // Mis Tickets
      const myTicketsEl = document.getElementById('portalMyTickets');
      if (myTicketsEl) {
        const list = session.role === 'admin' || session.role === 'tecnico'
          ? db.tickets
          : db.tickets.filter((t) => t.clientEmail === session.email);
        myTicketsEl.textContent = '';
        if (!list.length) {
          const p = document.createElement('p');
          p.className = 'muted-text';
          p.textContent = 'Aún no tienes tickets registrados con este correo.';
          myTicketsEl.appendChild(p);
        } else {
          list.forEach((t) => {
            const row = document.createElement('div');
            row.className = 'portal-row';
            const left = document.createElement('div');
            const st = document.createElement('strong');
            st.textContent = `${t.code} · ${t.subject}`;
            const meta = document.createElement('span');
            meta.className = 'mono';
            meta.textContent = `${t.status.toUpperCase()} · ${t.priority} · ${Utils.formatDate(t.updatedAt)}`;
            left.append(st, meta);

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn btn-small btn-ghost';
            btn.textContent = 'Ver / PDF';
            btn.addEventListener('click', () => {
              renderTicketResult(t);
              document.getElementById('tktLookupResult')?.scrollIntoView({ behavior: 'smooth' });
            });
            row.append(left, btn);
            myTicketsEl.appendChild(row);
          });
        }
      }

      // Mis Equipos
      const myDevicesEl = document.getElementById('portalMyDevices');
      if (myDevicesEl) {
        const devs = session.role === 'admin'
          ? db.devices
          : db.devices.filter((d) => d.ownerEmail === session.email);
        myDevicesEl.textContent = '';
        if (!devs.length) {
          const p = document.createElement('p');
          p.className = 'muted-text';
          p.textContent = 'Registra tus laptops o PCs para llevar control de garantías y próximos mantenimientos.';
          myDevicesEl.appendChild(p);
        } else {
          devs.forEach((d) => {
            const row = document.createElement('div');
            row.className = 'portal-row';
            const info = document.createElement('div');
            const st = document.createElement('strong');
            st.textContent = `${d.type}: ${d.brandModel}`;
            const meta = document.createElement('span');
            meta.className = 'mono';
            meta.textContent = `Serie: ${d.serial || 'N/A'} · SO: ${d.os || 'N/A'} · Garantía: ${d.warrantyUntil || 'N/A'} · Próx. mant.: ${d.nextMaintenance || 'Por programar'}`;
            info.append(st, meta);
            row.appendChild(info);
            myDevicesEl.appendChild(row);
          });
        }
      }

      // Mis Cotizaciones
      const myQuotesEl = document.getElementById('portalMyQuotes');
      if (myQuotesEl) {
        const qs = session.role === 'admin'
          ? db.quotes
          : db.quotes.filter((q) => q.ownerEmail === session.email || q.email === session.email);
        myQuotesEl.textContent = '';
        if (!qs.length) {
          const p = document.createElement('p');
          p.className = 'muted-text';
          p.textContent = 'No hay cotizaciones asociadas a tu cuenta todavía.';
          myQuotesEl.appendChild(p);
        } else {
          qs.forEach((q) => {
            const row = document.createElement('div');
            row.className = 'portal-row';
            const info = document.createElement('div');
            const st = document.createElement('strong');
            st.textContent = `${q.id} · Estimación ${Utils.formatPEN(q.totalPEN)}`;
            const meta = document.createElement('span');
            meta.className = 'mono';
            meta.textContent = `${q.services.map((s) => s.name).join(', ')} · ${Utils.formatDate(q.createdAt)}`;
            info.append(st, meta);
            row.appendChild(info);
            myQuotesEl.appendChild(row);
          });
        }
      }

      // Notificaciones
      const notifEl = document.getElementById('portalNotifications');
      if (notifEl) {
        const list = db.notifications.filter((n) => n.targetEmail === '*' || n.targetEmail === session.email).slice(0, 8);
        notifEl.textContent = '';
        if (!list.length) {
          const p = document.createElement('p');
          p.className = 'muted-text';
          p.textContent = 'Sin notificaciones recientes.';
          notifEl.appendChild(p);
        } else {
          list.forEach((n) => {
            const row = document.createElement('div');
            row.className = 'portal-row';
            const info = document.createElement('div');
            const st = document.createElement('strong');
            st.textContent = n.title;
            const meta = document.createElement('span');
            meta.textContent = `${n.message} (${Utils.formatDate(n.at)})`;
            info.append(st, meta);
            row.appendChild(info);
            notifEl.appendChild(row);
          });
        }
      }
    }

    Store.subscribe((topic) => {
      if (['auth', 'tickets', 'devices', 'quotes'].includes(topic)) {
        renderPortalState();
      }
    });
    renderPortalState();
  };
})(window);
