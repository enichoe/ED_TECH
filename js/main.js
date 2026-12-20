/**
 * ============================================================================
 * ED TECH — Orquestador Principal del Frontend (js/main.js)
 * ============================================================================
 * Controla la interfaz principal una vez cargado el DOM:
 *  1. Header fijo, menú móvil y botón "Volver arriba".
 *  2. Cambio de tema Oscuro / Claro persistido en localStorage.
 *  3. Modal reutilizable (detalle de servicio y política de privacidad).
 *  4. Renderizado dinámico de los 4 servicios desde js/config.js.
 *  5. (Comentado) Renderizado de Portafolio con redirección por URL.
 *  6. Política de privacidad (Ley N.° 29733).
 *  7. Formulario de contacto conectado a WhatsApp.
 *  8. Inicialización de animaciones, chatbot y Service Worker PWA.
 * ============================================================================
 */
(function (global) {
  'use strict';

  const EDTECH = (global.EDTECH = global.EDTECH || {});
  const $ = (s, ctx = document) => ctx.querySelector(s);
  const $$ = (s, ctx = document) => [...ctx.querySelectorAll(s)];

  document.addEventListener('DOMContentLoaded', () => {
    const { CONFIG, SERVICES, /* PROJECTS, */ Analytics } = EDTECH;

    /* ── 1. Header fijo, botón volver arriba y menú móvil ── */
    const header = $('#siteHeader');
    const backTop = $('#backTop');
    global.addEventListener('scroll', () => {
      if (header) header.classList.toggle('scrolled', global.scrollY > 40);
      if (backTop) backTop.classList.toggle('show', global.scrollY > 500);
    }, { passive: true });
    if (backTop) backTop.addEventListener('click', () => global.scrollTo({ top: 0, behavior: 'smooth' }));

    const menuBtn = $('#menuToggle');
    const navLinks = $('#navLinks');
    if (menuBtn && navLinks) {
      menuBtn.addEventListener('click', () => {
        const isOpen = navLinks.classList.toggle('open');
        menuBtn.setAttribute('aria-expanded', String(isOpen));
      });
      $$('.nav-links a').forEach((a) => a.addEventListener('click', () => {
        navLinks.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      }));
    }

    /* ── 2. Selector de Tema Oscuro / Claro ── */
    const themeToggle = $('#themeToggle');
    const html = document.documentElement;

    /** Aplica el tema elegido ('dark' | 'light') y lo guarda en localStorage. */
    function applyTheme(t) {
      html.dataset.theme = t;
      try { localStorage.setItem('ed-theme', t); } catch {}
      if (themeToggle) {
        themeToggle.setAttribute('aria-label', t === 'dark' ? 'Activar tema claro' : 'Activar tema oscuro');
      }
    }

    applyTheme(localStorage.getItem('ed-theme') || 'dark');
    if (themeToggle) {
      themeToggle.addEventListener('click', () => applyTheme(html.dataset.theme === 'dark' ? 'light' : 'dark'));
    }

    /* ── 3. Modal limpio (Detalles de servicio / Política de privacidad) ── */
    const modal = $('#edModal');
    const modalBody = $('#edModalBody');
    const modalClose = $('#edModalClose');

    /** Abre el modal construyendo su contenido de forma segura mediante DOM. */
    function openModal(buildFn) {
      if (!modal || !modalBody) return;
      modalBody.textContent = '';
      buildFn(modalBody);
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    }

    /** Cierra el modal activo y restaura el scroll de la página. */
    function closeModal() {
      if (!modal) return;
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }

    if (modalClose) modalClose.addEventListener('click', closeModal);
    if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

    /**
     * Desplaza al formulario de contacto y preselecciona servicio y nota.
     * Usado desde tarjetas de servicio y desde el chatbot.
     */
    EDTECH.prefillContact = function (serviceName, note) {
      const sel = $('#f-servicio');
      const msg = $('#f-mensaje');
      if (sel && serviceName) sel.value = serviceName;
      if (msg && note) msg.value = note;
      $('#contacto')?.scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => $('#f-nombre')?.focus(), 450);
    };

    /* ── 4. Renderizado de los 4 Servicios desde EDTECH.SERVICES ── */
    const servicesGrid = $('#servicesFourGrid');
    if (servicesGrid && SERVICES) {
      SERVICES.forEach((srv) => {
        const card = document.createElement('article');
        card.className = 'srv-visual-card reveal';

        const media = document.createElement('div');
        media.className = 'srv-media';
        const img = document.createElement('img');
        img.src = srv.image;
        img.alt = srv.title;
        img.loading = 'lazy';
        img.decoding = 'async';
        media.appendChild(img);

        const body = document.createElement('div');
        body.className = 'srv-body';

        const tag = document.createElement('span');
        tag.className = 'mono srv-tag';
        tag.textContent = srv.tag || 'ED TECH';

        const h3 = document.createElement('h3');
        h3.textContent = srv.title.toUpperCase();

        const lead = document.createElement('p');
        lead.className = 'srv-lead';
        lead.textContent = srv.summary;

        const sub = document.createElement('p');
        sub.className = 'muted-text';
        sub.textContent = srv.subtitle;

        const list = document.createElement('ul');
        list.className = 'service-includes srv-card-list';
        srv.includes.forEach((item) => {
          const li = document.createElement('li');
          li.textContent = item;
          list.appendChild(li);
        });

        const ideal = document.createElement('p');
        ideal.className = 'srv-ideal';
        ideal.textContent = `Ideal para: ${srv.idealFor}`;

        const actions = document.createElement('div');
        actions.className = 'srv-card-actions';

        // Botón para abrir detalle completo del servicio en modal
        const exploreBtn = document.createElement('button');
        exploreBtn.type = 'button';
        exploreBtn.className = 'btn btn-small btn-ghost';
        exploreBtn.textContent = 'Ver detalle completo';
        exploreBtn.addEventListener('click', () => {
          if (EDTECH.setVisitorContext) EDTECH.setVisitorContext(`Servicio: ${srv.title}`);
          openModal((box) => {
            const k = document.createElement('span');
            k.className = 'mono section-kicker';
            k.textContent = `${srv.tag} · SERVICIO ED TECH`;
            const t = document.createElement('h2');
            t.style.margin = '8px 0 10px';
            t.textContent = srv.title;
            const d = document.createElement('p');
            d.className = 'muted-text';
            d.textContent = srv.detail;

            const ul = document.createElement('ul');
            ul.className = 'service-includes';
            ul.style.margin = '16px 0';
            srv.includes.forEach((inc) => {
              const li = document.createElement('li');
              li.textContent = inc;
              ul.appendChild(li);
            });

            const idP = document.createElement('p');
            idP.className = 'srv-ideal';
            idP.textContent = `Ideal para: ${srv.idealFor}`;

            const ctaRow = document.createElement('div');
            ctaRow.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap;margin-top:18px;';

            const qBtn = document.createElement('button');
            qBtn.type = 'button';
            qBtn.className = 'btn btn-primary';
            qBtn.textContent = 'Solicitar cotización';
            qBtn.addEventListener('click', () => {
              closeModal();
              EDTECH.prefillContact(srv.title, `Hola, deseo cotizar el servicio de ${srv.title}.`);
            });

            const wa = document.createElement('a');
            wa.className = 'btn btn-ghost';
            wa.target = '_blank';
            wa.rel = 'noopener';
            wa.href = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(`Hola ED TECH, deseo información sobre ${srv.title}.`)}`;
            wa.textContent = 'Conversar por WhatsApp';
            wa.addEventListener('click', () => Analytics && Analytics.track('whatsapp_click', { source: srv.id }));

            ctaRow.append(qBtn, wa);
            box.append(k, t, d, ul, idP, ctaRow);
          });
        });

        // Botón directo para prellenar cotización del servicio
        const quoteBtn = document.createElement('button');
        quoteBtn.type = 'button';
        quoteBtn.className = 'btn btn-small btn-primary';
        quoteBtn.textContent = 'Solicitar cotización';
        quoteBtn.addEventListener('click', () => {
          if (EDTECH.setVisitorContext) EDTECH.setVisitorContext(`Servicio: ${srv.title}`);
          EDTECH.prefillContact(srv.title, `Deseo solicitar cotización para ${srv.title}.`);
        });

        actions.append(exploreBtn, quoteBtn);
        body.append(tag, h3, lead, sub, list, ideal, actions);
        card.append(media, body);
        servicesGrid.appendChild(card);
      });
    }

    /* ── 5. Portafolio de Proyectos (COMENTADO TEMPORALMENTE) ──
     * Para reactivarlo: descomenta este bloque y la sección #portafolio en index.html.
     *
    const portfolioGrid = $('#portfolioGrid');
    if (portfolioGrid && PROJECTS) {
      PROJECTS.forEach((proj) => {
        const card = document.createElement('article');
        card.className = 'portfolio-card reveal';
        const hasUrl = Boolean(proj.url && /^https?:\/\//i.test(proj.url.trim()));

        const stage = document.createElement(hasUrl ? 'a' : 'div');
        stage.className = `mockup-stage theme-${proj.theme || 'cyan'}`;
        if (hasUrl) {
          stage.href = proj.url.trim();
          stage.target = '_blank';
          stage.rel = 'noopener noreferrer';
          stage.setAttribute('aria-label', `Abrir proyecto ${proj.name} en nueva pestaña`);
        }

        const desktop = document.createElement('div');
        desktop.className = 'mock-desktop';
        const topbar = document.createElement('div');
        topbar.className = 'mock-topbar';
        topbar.append(document.createElement('span'), document.createElement('span'), document.createElement('span'));
        const screen = document.createElement('div');
        screen.className = 'mock-screen';
        const dTag = document.createElement('small');
        dTag.className = 'mono';
        dTag.textContent = proj.category;
        const dTitle = document.createElement('strong');
        dTitle.textContent = proj.name;
        const dBars = document.createElement('div');
        dBars.className = 'mock-bars';
        dBars.append(document.createElement('i'), document.createElement('i'));
        screen.append(dTag, dTitle, dBars);
        desktop.append(topbar, screen);

        const phone = document.createElement('div');
        phone.className = 'mock-phone';
        const notch = document.createElement('div');
        notch.className = 'mock-notch';
        const mini = document.createElement('div');
        mini.className = 'mock-mini-ui';
        mini.append(document.createElement('span'), document.createElement('i'));
        phone.append(notch, mini);
        stage.append(desktop, phone);

        const body = document.createElement('div');
        body.className = 'portfolio-card-body';

        const cat = document.createElement('span');
        cat.className = 'mono port-cat';
        cat.style.alignSelf = 'flex-start';
        cat.textContent = proj.category;

        const h3 = document.createElement('h3');
        h3.textContent = proj.name;

        const desc = document.createElement('p');
        desc.className = 'muted-text';
        desc.textContent = proj.description;

        const stackRow = document.createElement('div');
        stackRow.className = 'port-stack';
        (proj.stack || []).forEach((tech) => {
          const sp = document.createElement('span');
          sp.className = 'mono';
          sp.textContent = tech;
          stackRow.appendChild(sp);
        });

        const actions = document.createElement('div');
        actions.className = 'port-actions';

        const viewLink = document.createElement('a');
        viewLink.className = 'btn btn-small btn-primary';
        viewLink.target = '_blank';
        viewLink.rel = 'noopener noreferrer';
        if (hasUrl) {
          viewLink.href = proj.url.trim();
          viewLink.textContent = 'Visitar proyecto ↗';
        } else {
          viewLink.href = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(`Hola ED TECH, deseo ver el proyecto "${proj.name}" en vivo.`)}`;
          viewLink.textContent = 'Solicitar link / demo';
        }

        const simBtn = document.createElement('button');
        simBtn.type = 'button';
        simBtn.className = 'btn btn-small btn-ghost';
        simBtn.textContent = 'Quiero algo similar';
        simBtn.addEventListener('click', () => {
          EDTECH.prefillContact(proj.serviceName, `Hola, quiero una solución similar al proyecto "${proj.name}".`);
        });

        actions.append(viewLink, simBtn);
        body.append(cat, h3, desc, stackRow, actions);
        card.append(stage, body);
        portfolioGrid.appendChild(card);
      });
    }
    */

    /* ── 6. Política de Privacidad (Ley N.° 29733 Perú) ── */
    $$('[data-open-policy]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        openModal((box) => {
          const h2 = document.createElement('h2');
          h2.textContent = 'Política de Privacidad (Perú)';
          box.appendChild(h2);
          [
            'Conforme a la Ley N.° 29733, los datos ingresados en el formulario de contacto se utilizan exclusivamente para responder tu solicitud comercial o técnica.',
            'No compartimos ni vendemos tu información a terceros.',
            `Contacto para consultas o derechos ARCO: ${CONFIG.email}.`
          ].forEach((txt) => {
            const p = document.createElement('p');
            p.className = 'muted-text';
            p.style.marginTop = '10px';
            p.textContent = txt;
            box.appendChild(p);
          });
        });
      });
    });

    /* ── 7. Formulario de Contacto -> Envío directo a WhatsApp ── */
    const contactForm = $('#contactForm');
    const formStatus = $('#formStatus');
    let lastSubmitAt = 0;

    if (contactForm) {
      contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (Date.now() - lastSubmitAt < 4000) return;

        // Protección anti-spam (honeypot)
        const hp = contactForm.querySelector('input[name="website_hp"]');
        if (hp && hp.value.trim() !== '') return;

        if (!contactForm.checkValidity()) {
          if (formStatus) {
            formStatus.className = 'form-status err';
            formStatus.textContent = 'Por favor completa los campos obligatorios.';
          }
          contactForm.reportValidity();
          return;
        }

        lastSubmitAt = Date.now();
        const data = Object.fromEntries(new FormData(contactForm));
        if (Analytics) {
          Analytics.track('form_submit', { service: data.servicio });
          Analytics.track('quote_request', { channel: 'contact_form', service: data.servicio });
        }

        const msg = [
          'Hola ED TECH,',
          `Nombre: ${data.nombre}`,
          `Contacto: ${data.contacto}`,
          `Servicio: ${data.servicio}`,
          `Mensaje: ${data.mensaje}`
        ].join('\n');

        if (formStatus) {
          formStatus.className = 'form-status ok';
          formStatus.textContent = 'Abriendo WhatsApp con tu solicitud...';
        }

        setTimeout(() => {
          global.open(`https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
          contactForm.reset();
        }, 350);
      });
    }

    // Enlaces directos de WhatsApp en el navbar y en la sección Contacto
    const navWaBtn = $('#navWhatsappBtn');
    if (navWaBtn) {
      navWaBtn.href = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent('Hola ED TECH, deseo información.')}`;
      navWaBtn.addEventListener('click', () => Analytics && Analytics.track('whatsapp_click', { source: 'navbar' }));
    }
    const contactWaBtn = $('#contactWaBtn');
    if (contactWaBtn) {
      contactWaBtn.href = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent('Hola ED TECH, tengo un proyecto en mente y deseo información.')}`;
      contactWaBtn.addEventListener('click', () => Analytics && Analytics.track('whatsapp_click', { source: 'contact_section' }));
    }

    /* ── 8. Inicialización de efectos, Chatbot, scroll reveal y PWA ── */
    if (EDTECH.initHeroFX) EDTECH.initHeroFX();
    if (EDTECH.initChatbot) EDTECH.initChatbot();

    const revealObs = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          revealObs.unobserve(e.target);
        }
      });
    }, { threshold: 0.08 });
    $$('.reveal').forEach((el) => revealObs.observe(el));

    if ('serviceWorker' in navigator && global.location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  });
})(window);
