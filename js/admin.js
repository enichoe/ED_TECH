/**
 * ED TECH — Panel de Administración Centralizado (RBAC: Técnico / Administrador)
 */
(function (global) {
  'use strict';

  const EDTECH = (global.EDTECH = global.EDTECH || {});
  const STATUS_OPTIONS = ['pendiente', 'asignado', 'en diagnóstico', 'en proceso', 'resuelto', 'cerrado'];

  EDTECH.initAdmin = function () {
    const { Store, Utils } = EDTECH;
    let activeTab = 'tickets';

    const tabBtns = document.querySelectorAll('.admin-tab-btn');
    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.adminTab;
        tabBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderAdmin();
      });
    });

    function drawStatsChart(tickets) {
      const canvas = document.getElementById('adminChartCanvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const w = canvas.width = 540;
      const h = canvas.height = 170;
      ctx.clearRect(0, 0, w, h);

      const counts = STATUS_OPTIONS.map((st) => tickets.filter((t) => t.status === st).length);
      const maxVal = Math.max(1, ...counts);
      const barW = 58;
      const gap = 24;

      STATUS_OPTIONS.forEach((st, idx) => {
        const val = counts[idx];
        const barH = Math.round((val / maxVal) * 95);
        const x = 24 + idx * (barW + gap);
        const y = 120 - barH;

        ctx.fillStyle = 'rgba(0, 229, 255, 0.25)';
        ctx.fillRect(x, 25, barW, 95);
        ctx.fillStyle = idx >= 4 ? '#22c55e' : '#00e5ff';
        ctx.fillRect(x, y, barW, barH);

        ctx.fillStyle = '#eef4ff';
        ctx.font = '700 11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(String(val), x + barW / 2, y - 6);

        ctx.fillStyle = '#7a9abf';
        ctx.font = '500 9px Inter, sans-serif';
        ctx.fillText(st.slice(0, 10), x + barW / 2, 142);
      });
    }

    function renderAdmin() {
      const lockBox = document.getElementById('adminLockedMsg');
      const shell = document.getElementById('adminShell');
      const content = document.getElementById('adminTabContent');
      const session = Store.getSession();
      const db = Store.getState();

      if (!session || (session.role !== 'admin' && session.role !== 'tecnico')) {
        if (lockBox) lockBox.hidden = false;
        if (shell) shell.hidden = true;
        return;
      }

      if (lockBox) lockBox.hidden = true;
      if (shell) shell.hidden = false;

      // KPIs reales
      const kpiBox = document.getElementById('adminKpis');
      if (kpiBox) {
        kpiBox.textContent = '';
        const kpis = [
          { label: 'Tickets totales', val: db.tickets.length },
          { label: 'Cotizaciones', val: db.quotes.length },
          { label: 'Solicitudes / Leads', val: db.leads.length },
          { label: 'Usuarios registrados', val: db.users.length },
          { label: 'Equipos inventario', val: db.devices.length },
          { label: 'Visitas (sesión/local)', val: db.analytics.pageViews }
        ];
        kpis.forEach((k) => {
          const card = document.createElement('div');
          card.className = 'kpi-card';
          const v = document.createElement('strong');
          v.className = 'mono';
          v.textContent = String(k.val);
          const l = document.createElement('span');
          l.textContent = k.label;
          card.append(v, l);
          kpiBox.appendChild(card);
        });
      }

      drawStatsChart(db.tickets);

      if (!content) return;
      content.textContent = '';

      const isAdmin = session.role === 'admin';

      if (activeTab === 'tickets') {
        const exportBtn = document.createElement('button');
        exportBtn.type = 'button';
        exportBtn.className = 'btn btn-small btn-ghost';
        exportBtn.textContent = 'Exportar Tickets CSV';
        exportBtn.addEventListener('click', () => {
          const rows = [['Codigo', 'Cliente', 'Correo', 'Categoria', 'Prioridad', 'Estado', 'Tecnico', 'Fecha']];
          db.tickets.forEach((t) => rows.push([t.code, t.clientName, t.clientEmail, t.category, t.priority, t.status, t.assignedTech, t.createdAt]));
          const csv = rows.map((r) => r.map((c) => `"${String(c || '').replace(/"/g, '""')}"`).join(',')).join('\n');
          Utils.downloadFile('edtech-tickets.csv', csv, 'text/csv;charset=utf-8');
        });
        content.appendChild(exportBtn);

        if (!db.tickets.length) {
          const p = document.createElement('p');
          p.className = 'muted-text';
          p.textContent = 'No hay tickets registrados.';
          content.appendChild(p);
          return;
        }

        db.tickets.forEach((t) => {
          const item = document.createElement('div');
          item.className = 'admin-item-card';

          const h = document.createElement('strong');
          h.textContent = `${t.code} · ${t.subject} (${t.clientName})`;
          const p = document.createElement('p');
          p.className = 'mono';
          p.textContent = `${t.category} · Prioridad: ${t.priority} · ${t.clientEmail}`;

          const controls = document.createElement('div');
          controls.className = 'admin-controls';

          const stSel = document.createElement('select');
          STATUS_OPTIONS.forEach((optVal) => {
            const o = document.createElement('option');
            o.value = optVal;
            o.textContent = optVal;
            o.selected = t.status === optVal;
            stSel.appendChild(o);
          });

          const techSel = document.createElement('select');
          const emptyO = document.createElement('option');
          emptyO.value = '';
          emptyO.textContent = '-- Sin asignar --';
          techSel.appendChild(emptyO);
          db.technicians.forEach((tec) => {
            const o = document.createElement('option');
            o.value = tec.name;
            o.textContent = tec.name;
            o.selected = t.assignedTech === tec.name;
            techSel.appendChild(o);
          });

          const noteInp = document.createElement('input');
          noteInp.type = 'text';
          noteInp.placeholder = 'Nota de intervención técnica...';

          const saveBtn = document.createElement('button');
          saveBtn.type = 'button';
          saveBtn.className = 'btn btn-small btn-primary';
          saveBtn.textContent = 'Guardar';
          saveBtn.addEventListener('click', () => {
            try {
              Store.updateTicket(t.code, {
                status: stSel.value,
                assignedTech: techSel.value,
                interventionNote: noteInp.value
              });
            } catch (err) {
              alert(err.message);
            }
          });

          controls.append(stSel, techSel, noteInp, saveBtn);
          item.append(h, p, controls);
          content.appendChild(item);
        });
      } else if (activeTab === 'services') {
        if (!isAdmin) {
          content.textContent = 'Solo el rol Administrador puede editar tarifas y catálogo de servicios.';
          return;
        }
        db.services.forEach((svc) => {
          const item = document.createElement('div');
          item.className = 'admin-item-card';
          const h = document.createElement('strong');
          h.textContent = `${svc.code}. ${svc.name}`;

          const controls = document.createElement('div');
          controls.className = 'admin-controls';

          const priceInp = document.createElement('input');
          priceInp.type = 'number';
          priceInp.min = '0';
          priceInp.step = '5';
          priceInp.value = String(svc.basePricePEN);

          const statusSel = document.createElement('select');
          ['active', 'proposal'].forEach((val) => {
            const o = document.createElement('option');
            o.value = val;
            o.textContent = val === 'active' ? 'Activo' : 'Propuesta pendiente';
            o.selected = svc.status === val;
            statusSel.appendChild(o);
          });

          const saveBtn = document.createElement('button');
          saveBtn.type = 'button';
          saveBtn.className = 'btn btn-small btn-primary';
          saveBtn.textContent = 'Actualizar S/';
          saveBtn.addEventListener('click', () => {
            Store.updateServicePrice(svc.id, priceInp.value, statusSel.value);
          });

          controls.append(priceInp, statusSel, saveBtn);
          item.append(h, controls);
          content.appendChild(item);
        });
      } else if (activeTab === 'kb') {
        if (!isAdmin) {
          content.textContent = 'Solo el rol Administrador puede editar la Base de Conocimiento del Chatbot.';
          return;
        }
        const form = document.createElement('form');
        form.className = 'admin-kb-form';
        form.innerHTML = `
          <input type="text" name="topic" placeholder="Tema (ej. Tiempo de entrega)" required>
          <input type="text" name="keywords" placeholder="Palabras clave separadas por coma" required>
          <textarea name="answer" rows="2" placeholder="Respuesta verificada del asistente..." required></textarea>
          <button type="submit" class="btn btn-small btn-primary">Agregar a Base de Conocimiento</button>
        `;
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(form);
          Store.upsertKB({
            topic: String(fd.get('topic')),
            keywords: String(fd.get('keywords')).split(',').map((s) => s.trim().toLowerCase()).filter(Boolean),
            answer: String(fd.get('answer'))
          });
          form.reset();
        });
        content.appendChild(form);

        db.kb.forEach((k) => {
          const item = document.createElement('div');
          item.className = 'admin-item-card';
          const h = document.createElement('strong');
          h.textContent = k.topic;
          const kw = document.createElement('p');
          kw.className = 'mono';
          kw.textContent = `Claves: ${(k.keywords || []).join(', ')}`;
          const ans = document.createElement('p');
          ans.textContent = k.answer;
          const del = document.createElement('button');
          del.type = 'button';
          del.className = 'btn btn-small btn-ghost';
          del.textContent = 'Eliminar';
          del.addEventListener('click', () => Store.deleteKB(k.id));
          item.append(h, kw, ans, del);
          content.appendChild(item);
        });
      } else if (activeTab === 'crm') {
        const h1 = document.createElement('h4');
        h1.textContent = `Cotizaciones (${db.quotes.length}) · Solicitudes (${db.leads.length})`;
        content.appendChild(h1);

        db.quotes.slice(0, 15).forEach((q) => {
          const item = document.createElement('div');
          item.className = 'admin-item-card';
          item.textContent = `${q.id} | ${q.clientName} (${q.email}) | Est: ${Utils.formatPEN(q.totalPEN)} | ${q.services.map((s) => s.name).join(', ')}`;
          content.appendChild(item);
        });
        db.leads.slice(0, 15).forEach((l) => {
          const item = document.createElement('div');
          item.className = 'admin-item-card';
          item.textContent = `${l.id} | ${l.nombre} (${l.correo}) | ${l.servicio} | ${l.mensaje}`;
          content.appendChild(item);
        });
      } else if (activeTab === 'users') {
        if (!isAdmin) {
          content.textContent = 'Solo el rol Administrador puede gestionar usuarios, técnicos y roles.';
          return;
        }
        const techForm = document.createElement('form');
        techForm.className = 'admin-kb-form';
        techForm.innerHTML = `
          <input type="text" name="name" placeholder="Nombre del técnico" required>
          <input type="text" name="specialty" placeholder="Especialidad IT" required>
          <button type="submit" class="btn btn-small btn-primary">Registrar Técnico</button>
        `;
        techForm.addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(techForm);
          Store.addTechnician({ name: fd.get('name'), specialty: fd.get('specialty') });
          techForm.reset();
        });
        content.appendChild(techForm);

        db.users.forEach((u) => {
          const item = document.createElement('div');
          item.className = 'admin-item-card';
          const info = document.createElement('span');
          info.textContent = `${u.name} (${u.email}) — Rol actual: ${u.role}`;
          const sel = document.createElement('select');
          ['cliente', 'tecnico', 'admin'].forEach((r) => {
            const o = document.createElement('option');
            o.value = r;
            o.textContent = r;
            o.selected = u.role === r;
            sel.appendChild(o);
          });
          sel.addEventListener('change', () => Store.updateUserRole(u.id, sel.value));
          item.append(info, sel);
          content.appendChild(item);
        });
      } else if (activeTab === 'chatlogs') {
        const h = document.createElement('h4');
        h.textContent = `Conversaciones registradas localmente (${db.chatLogs.length})`;
        content.appendChild(h);
        db.chatLogs.slice(0, 40).forEach((m) => {
          const item = document.createElement('div');
          item.className = 'admin-item-card';
          item.textContent = `[${Utils.formatDate(m.at)}] ${m.role.toUpperCase()} (${m.intent}): ${m.text}`;
          content.appendChild(item);
        });
      } else if (activeTab === 'audit') {
        const exp = document.createElement('button');
        exp.type = 'button';
        exp.className = 'btn btn-small btn-ghost';
        exp.textContent = 'Exportar Auditoría JSON';
        exp.addEventListener('click', () => {
          Utils.downloadFile('edtech-audit.json', JSON.stringify(db.auditLogs, null, 2), 'application/json');
        });
        content.appendChild(exp);

        db.auditLogs.slice(0, 40).forEach((a) => {
          const item = document.createElement('div');
          item.className = 'admin-item-card mono';
          item.textContent = `[${Utils.formatDate(a.at)}] ${a.actor} · ${a.action} · ${a.detail}`;
          content.appendChild(item);
        });
      } else if (activeTab === 'settings') {
        if (!isAdmin) {
          content.textContent = 'Solo el rol Administrador puede modificar configuraciones generales.';
          return;
        }
        const form = document.createElement('form');
        form.className = 'admin-kb-form';
        form.innerHTML = `
          <label>WhatsApp (sin +)<input type="text" name="whatsappNumber" value="${Utils.escapeHtml(db.settings.whatsappNumber)}"></label>
          <label>Correo contacto<input type="email" name="email" value="${Utils.escapeHtml(db.settings.email)}"></label>
          <label>Tarifa movilidad Lima (S/)<input type="number" name="presencialFeePEN" value="${Number(db.settings.presencialFeePEN || 40)}"></label>
          <button type="submit" class="btn btn-small btn-primary">Guardar Configuración</button>
        `;
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(form);
          Store.updateSettings({
            whatsappNumber: String(fd.get('whatsappNumber')).trim(),
            email: String(fd.get('email')).trim(),
            presencialFeePEN: Number(fd.get('presencialFeePEN') || 40)
          });
        });
        content.appendChild(form);
      }
    }

    Store.subscribe((topic) => {
      if (['auth', 'tickets', 'services', 'kb', 'users', 'technicians', 'quotes', 'leads', 'settings'].includes(topic)) {
        renderAdmin();
      }
    });
    renderAdmin();
  };
})(window);
