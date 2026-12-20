/**
 * ED TECH — Portafolio Estratégico (Mockups Multi-Dispositivo + Casos de Estudio),
 * Demostraciones Interactivas (9 rubros), Diagnóstico Digital y Comparador Web
 */
(function (global) {
  'use strict';

  const EDTECH = (global.EDTECH = global.EDTECH || {});

  function createDeviceMockup(item, compact) {
    const wrap = document.createElement('div');
    wrap.className = `mockup-stage theme-${item.mockupTheme || 'cyan'}${compact ? ' compact' : ''}`;

    const desktop = document.createElement('div');
    desktop.className = 'mock-desktop';
    const topbar = document.createElement('div');
    topbar.className = 'mock-topbar';
    topbar.innerHTML = '<span></span><span></span><span></span>';
    const dScreen = document.createElement('div');
    dScreen.className = 'mock-screen';
    const dTag = document.createElement('small');
    dTag.className = 'mono';
    dTag.textContent = item.category;
    const dTitle = document.createElement('strong');
    dTitle.textContent = item.name;
    const dBars = document.createElement('div');
    dBars.className = 'mock-bars';
    dBars.innerHTML = '<i></i><i></i>';
    dScreen.append(dTag, dTitle, dBars);
    desktop.append(topbar, dScreen);

    const tablet = document.createElement('div');
    tablet.className = 'mock-tablet';
    tablet.innerHTML = '<div class="mock-mini-ui"><span></span><span></span></div>';

    const phone = document.createElement('div');
    phone.className = 'mock-phone';
    phone.innerHTML = '<div class="mock-notch"></div><div class="mock-mini-ui"><span></span><i></i></div>';

    wrap.append(desktop, tablet, phone);
    return wrap;
  }

  EDTECH.initPortfolioAndDemos = function () {
    const { PORTFOLIO_ITEMS, INTERACTIVE_DEMOS, WEB_PACKAGES, CONFIG, Analytics } = EDTECH;

    /* ── 1. Portafolio con filtros y Caso de Estudio ── */
    const portfolioGrid = document.getElementById('portfolioGrid');
    const filterBtns = document.querySelectorAll('.port-filter-btn');
    let activeCat = 'all';

    function renderPortfolio() {
      if (!portfolioGrid) return;
      portfolioGrid.textContent = '';

      PORTFOLIO_ITEMS
        .filter((p) => activeCat === 'all' || p.category === activeCat)
        .forEach((item) => {
          const card = document.createElement('article');
          card.className = 'portfolio-card reveal visible';

          const media = createDeviceMockup(item, true);

          const body = document.createElement('div');
          body.className = 'portfolio-card-body';

          const badges = document.createElement('div');
          badges.className = 'port-badges';
          const catBadge = document.createElement('span');
          catBadge.className = 'mono port-cat';
          catBadge.textContent = item.category;
          const typeBadge = document.createElement('span');
          typeBadge.className = 'mono port-type';
          typeBadge.textContent = item.typeLabel;
          badges.append(catBadge, typeBadge);

          const h3 = document.createElement('h3');
          h3.textContent = item.name;

          const desc = document.createElement('p');
          desc.className = 'muted-text';
          desc.textContent = item.tagline;

          const prob = document.createElement('p');
          prob.className = 'port-problem';
          prob.textContent = `Necesidad: ${item.problem}`;

          const stackRow = document.createElement('div');
          stackRow.className = 'port-stack';
          item.stack.forEach((t) => {
            const sp = document.createElement('span');
            sp.className = 'mono';
            sp.textContent = t;
            stackRow.appendChild(sp);
          });

          const actions = document.createElement('div');
          actions.className = 'port-actions';

          const caseBtn = document.createElement('button');
          caseBtn.type = 'button';
          caseBtn.className = 'btn btn-small btn-primary';
          caseBtn.textContent = 'Ver caso de estudio';
          caseBtn.addEventListener('click', () => openCaseStudy(item));

          const demoBtn = document.createElement('button');
          demoBtn.type = 'button';
          demoBtn.className = 'btn btn-small btn-ghost';
          demoBtn.textContent = 'Ver demo';
          demoBtn.addEventListener('click', () => {
            selectDemo(item.demoId);
            document.getElementById('demostraciones')?.scrollIntoView({ behavior: 'smooth' });
          });

          const simBtn = document.createElement('button');
          simBtn.type = 'button';
          simBtn.className = 'btn btn-small btn-ghost';
          simBtn.textContent = 'Solicitar similar';
          simBtn.addEventListener('click', () => {
            if (EDTECH.prefillCommercialQuote) {
              EDTECH.prefillCommercialQuote({
                service: item.category === 'Inteligencia artificial' ? 'Inteligencia Artificial y Automatización' : (item.category === 'Diseño de marca' ? 'Diseño de Marca' : 'Desarrollo Web y Soluciones Digitales'),
                notes: `Interesado en una solución similar al proyecto "${item.name}" (${item.category}).`
              });
            }
          });

          actions.append(caseBtn, demoBtn, simBtn);
          body.append(badges, h3, desc, prob, stackRow, actions);
          card.append(media, body);
          portfolioGrid.appendChild(card);
        });
    }

    function openCaseStudy(item) {
      if (Analytics) Analytics.track('project_view', { project: item.name, category: item.category });
      if (EDTECH.setVisitorContext) EDTECH.setVisitorContext(`Proyecto: ${item.name} (${item.category})`);

      const modal = document.getElementById('edModal');
      const modalBody = document.getElementById('edModalBody');
      if (!modal || !modalBody) return;
      modalBody.textContent = '';

      const kicker = document.createElement('span');
      kicker.className = 'mono section-kicker';
      kicker.textContent = `${item.category} · ${item.typeLabel}`;

      const h2 = document.createElement('h2');
      h2.style.margin = '8px 0 6px';
      h2.textContent = item.name;

      const tag = document.createElement('p');
      tag.className = 'muted-text';
      tag.textContent = item.tagline;

      const stage = createDeviceMockup(item, false);

      const grid = document.createElement('div');
      grid.className = 'case-study-grid';

      const probBox = document.createElement('div');
      probBox.innerHTML = '<h4>Problema que resuelve</h4>';
      const probP = document.createElement('p');
      probP.className = 'muted-text';
      probP.textContent = item.problem;
      probBox.appendChild(probP);

      const solBox = document.createElement('div');
      solBox.innerHTML = '<h4>Solución implementada</h4>';
      const solP = document.createElement('p');
      solP.className = 'muted-text';
      solP.textContent = item.solution;
      solBox.appendChild(solP);
      grid.append(probBox, solBox);

      const featH = document.createElement('h4');
      featH.style.marginTop = '14px';
      featH.textContent = 'Funcionalidades y tecnologías';
      const featUl = document.createElement('ul');
      featUl.className = 'service-includes';
      item.features.forEach((f) => {
        const li = document.createElement('li');
        li.textContent = `${f}`;
        featUl.appendChild(li);
      });

      // Galería de capturas interactiva
      const galH = document.createElement('h4');
      galH.style.marginTop = '16px';
      galH.textContent = 'Galería conceptual de pantallas';
      const galTabs = document.createElement('div');
      galTabs.className = 'tools-tabs';
      galTabs.style.margin = '10px 0';
      const galPreview = document.createElement('div');
      galPreview.className = 'tool-result';

      (item.screens || []).forEach((sc, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'tool-tab' + (idx === 0 ? ' active' : '');
        b.textContent = sc.title;
        b.addEventListener('click', () => {
          galTabs.querySelectorAll('button').forEach((x) => x.classList.remove('active'));
          b.classList.add('active');
          galPreview.textContent = `${sc.title}: ${sc.summary}`;
        });
        galTabs.appendChild(b);
      });
      if (item.screens && item.screens[0]) {
        galPreview.textContent = `${item.screens[0].title}: ${item.screens[0].summary}`;
      }

      const ctaRow = document.createElement('div');
      ctaRow.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap;margin-top:20px;';

      const reqBtn = document.createElement('button');
      reqBtn.type = 'button';
      reqBtn.className = 'btn btn-primary';
      reqBtn.textContent = 'Solicitar un proyecto similar';
      reqBtn.addEventListener('click', () => {
        modal.classList.remove('open');
        document.body.style.overflow = '';
        if (EDTECH.prefillCommercialQuote) {
          EDTECH.prefillCommercialQuote({
            service: 'Desarrollo Web y Soluciones Digitales',
            notes: `Solicitud de proyecto similar a "${item.name}".`
          });
        }
      });

      const demoGo = document.createElement('button');
      demoGo.type = 'button';
      demoGo.className = 'btn btn-ghost';
      demoGo.textContent = 'Explorar demostración interactiva';
      demoGo.addEventListener('click', () => {
        modal.classList.remove('open');
        document.body.style.overflow = '';
        selectDemo(item.demoId);
        document.getElementById('demostraciones')?.scrollIntoView({ behavior: 'smooth' });
      });

      const waLink = document.createElement('a');
      waLink.className = 'btn btn-ghost';
      waLink.target = '_blank';
      waLink.rel = 'noopener';
      waLink.href = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(`Hola ED TECH, estoy interesado en desarrollar una solución similar a "${item.name}" (${item.category}) que vi en su web. Me gustaría recibir una cotización.`)}`;
      waLink.textContent = 'Consultar por WhatsApp';
      waLink.addEventListener('click', () => Analytics && Analytics.track('whatsapp_click', { source: `case_study_${item.id}` }));

      ctaRow.append(reqBtn, demoGo, waLink);
      modalBody.append(kicker, h2, tag, stage, grid, featH, featUl, galH, galTabs, galPreview, ctaRow);
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    }

    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        filterBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeCat = btn.dataset.cat;
        renderPortfolio();
      });
    });

    /* ── 2. Demostraciones Interactivas (9 rubros + preview Desktop/Tablet/Móvil) ── */
    const demoTabsEl = document.getElementById('demoSelectorTabs');
    const demoViewport = document.getElementById('demoLiveViewport');
    const viewportBtns = document.querySelectorAll('.vp-btn');
    let activeDemoId = INTERACTIVE_DEMOS[0].id;
    let activeViewport = 'desktop';

    function selectDemo(id) {
      activeDemoId = id;
      if (EDTECH.setVisitorContext) {
        const d = INTERACTIVE_DEMOS.find((x) => x.id === id);
        if (d) EDTECH.setVisitorContext(`Demostración: ${d.label}`);
      }
      renderDemos();
    }

    function renderDemos() {
      const demo = INTERACTIVE_DEMOS.find((d) => d.id === activeDemoId) || INTERACTIVE_DEMOS[0];
      if (demoTabsEl) {
        demoTabsEl.textContent = '';
        INTERACTIVE_DEMOS.forEach((d) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'tool-tab' + (d.id === activeDemoId ? ' active' : '');
          b.textContent = d.label;
          b.addEventListener('click', () => {
            if (Analytics) Analytics.track('demo_click', { demo: d.label });
            selectDemo(d.id);
          });
          demoTabsEl.appendChild(b);
        });
      }

      if (!demoViewport) return;
      demoViewport.className = `demo-device-frame vp-${activeViewport}`;
      demoViewport.textContent = '';

      const browserHead = document.createElement('div');
      browserHead.className = 'demo-browser-bar';
      browserHead.innerHTML = `<span></span><span></span><span></span><code class="mono">demo.edtech.pe/${demo.id}</code>`;

      const canvas = document.createElement('div');
      canvas.className = 'demo-canvas';

      const miniNav = document.createElement('div');
      miniNav.className = 'demo-mini-nav';
      const brand = document.createElement('strong');
      brand.textContent = demo.label.toUpperCase();
      const links = document.createElement('div');
      links.className = 'demo-mini-links';
      demo.nav.forEach((n) => {
        const s = document.createElement('span');
        s.textContent = n;
        links.appendChild(s);
      });
      miniNav.append(brand, links);

      const heroBox = document.createElement('div');
      heroBox.className = 'demo-mini-hero';
      const h = document.createElement('h4');
      h.textContent = demo.heroTitle;
      const p = document.createElement('p');
      p.textContent = demo.heroSub;
      heroBox.append(h, p);

      const cardsRow = document.createElement('div');
      cardsRow.className = 'demo-mini-cards';
      demo.cards.forEach((c) => {
        const box = document.createElement('div');
        box.className = 'demo-mini-card';
        box.textContent = c;
        cardsRow.appendChild(box);
      });

      const footerCta = document.createElement('div');
      footerCta.className = 'demo-conversion-bar';
      const qTxt = document.createElement('span');
      qTxt.textContent = '¿Te gustaría una solución como esta para tu negocio?';
      const btnRow = document.createElement('div');
      btnRow.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap;';

      const quoteBtn = document.createElement('button');
      quoteBtn.type = 'button';
      quoteBtn.className = 'btn btn-small btn-primary';
      quoteBtn.textContent = 'Cotizar esta solución';
      quoteBtn.addEventListener('click', () => {
        if (EDTECH.prefillCommercialQuote) {
          EDTECH.prefillCommercialQuote({
            service: demo.quoteService,
            notes: `Me interesa una solución como la demostración "${demo.label}" (${demo.title}).`
          });
        }
      });

      const waBtn = document.createElement('a');
      waBtn.className = 'btn btn-small btn-ghost';
      waBtn.target = '_blank';
      waBtn.rel = 'noopener';
      waBtn.href = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(`Hola ED TECH, probé la demostración de "${demo.label}" en su página y me gustaría una solución similar para mi negocio.`)}`;
      waBtn.textContent = 'Consultar por WhatsApp';
      waBtn.addEventListener('click', () => Analytics && Analytics.track('whatsapp_click', { source: `demo_${demo.id}` }));

      btnRow.append(quoteBtn, waBtn);
      footerCta.append(qTxt, btnRow);

      canvas.append(miniNav, heroBox, cardsRow, footerCta);
      demoViewport.append(browserHead, canvas);

      const titleEl = document.getElementById('demoCurrentTitle');
      const descEl = document.getElementById('demoCurrentDesc');
      if (titleEl) titleEl.textContent = demo.title;
      if (descEl) descEl.textContent = demo.desc;
    }

    viewportBtns.forEach((b) => {
      b.addEventListener('click', () => {
        viewportBtns.forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        activeViewport = b.dataset.vp;
        renderDemos();
      });
    });

    /* ── 3. Comparador de Paquetes Web + Diagnóstico Digital Preliminar ── */
    const compGrid = document.getElementById('webComparatorGrid');
    if (compGrid) {
      WEB_PACKAGES.forEach((pkg) => {
        const card = document.createElement('article');
        card.className = 'plan-card' + (pkg.featured ? ' card-featured' : '');
        const h3 = document.createElement('h3');
        h3.textContent = pkg.name;
        const ideal = document.createElement('p');
        ideal.className = 'mono';
        ideal.style.color = 'var(--cyan)';
        ideal.textContent = `Ideal: ${pkg.ideal}`;
        const focus = document.createElement('p');
        focus.className = 'muted-text';
        focus.textContent = pkg.focus;
        const ul = document.createElement('ul');
        ul.className = 'service-includes';
        pkg.features.forEach((f) => {
          const li = document.createElement('li');
          li.textContent = f;
          ul.appendChild(li);
        });
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-small ' + (pkg.featured ? 'btn-primary' : 'btn-ghost');
        btn.textContent = 'Cotizar este paquete';
        btn.addEventListener('click', () => {
          if (EDTECH.prefillCommercialQuote) {
            EDTECH.prefillCommercialQuote({
              service: 'Desarrollo Web y Soluciones Digitales',
              notes: `Interesado en paquete: ${pkg.name}.`
            });
          }
        });
        card.append(h3, ideal, focus, ul, btn);
        compGrid.appendChild(card);
      });
    }

    const diagRunBtn = document.getElementById('runDigitalDiagBtn');
    if (diagRunBtn) {
      diagRunBtn.addEventListener('click', () => {
        const biz = document.getElementById('diagBizType')?.value || 'pyme';
        const goal = document.getElementById('diagGoal')?.value || 'leads';
        const state = document.getElementById('diagWebState')?.value || 'none';
        const resBox = document.getElementById('digitalDiagOutput');
        if (!resBox) return;

        let recService = 'Desarrollo Web y Soluciones Digitales';
        let recLabel = 'Web Corporativa o Landing Page + WhatsApp estratégico';
        let recDemo = 'demo-empresa';

        if (goal === 'ecommerce') {
          recLabel = 'Tienda Virtual / Catálogo Digital con pedidos directos por WhatsApp';
          recDemo = 'demo-tienda';
        } else if (goal === 'automation') {
          recService = 'Inteligencia Artificial y Automatización';
          recLabel = 'Asistente Virtual IA comercial integrado a tu web y WhatsApp';
          recDemo = 'demo-chatbot';
        } else if (goal === 'it_support') {
          recService = 'Soporte Técnico IT';
          recLabel = 'Plan de Soporte Técnico IT + Optimización de Red Wi-Fi empresarial';
          recDemo = 'demo-empresa';
        } else if (state === 'outdated') {
          recLabel = 'Rediseño Web enfocado en conversión (CRO) + SEO local Perú';
        }

        resBox.hidden = false;
        resBox.textContent = '';
        const strong = document.createElement('strong');
        strong.textContent = `Recomendación preliminar para tu negocio (${biz}): ${recLabel}.`;
        const p = document.createElement('p');
        p.className = 'muted-text';
        p.style.margin = '8px 0 12px';
        p.textContent = 'Este diagnóstico preliminar te orienta hacia la solución con mayor retorno comercial. Podemos afinar los requerimientos en una asesoría sin compromiso.';

        const row = document.createElement('div');
        row.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap;';
        const qBtn = document.createElement('button');
        qBtn.type = 'button';
        qBtn.className = 'btn btn-small btn-primary';
        qBtn.textContent = 'Cotizar esta recomendación';
        qBtn.addEventListener('click', () => {
          if (EDTECH.prefillCommercialQuote) {
            EDTECH.prefillCommercialQuote({
              service: recService,
              notes: `Diagnóstico preliminar -> Objetivo: ${goal}, Estado actual: ${state}, Negocio: ${biz}.`
            });
          }
        });
        const dBtn = document.createElement('button');
        dBtn.type = 'button';
        dBtn.className = 'btn btn-small btn-ghost';
        dBtn.textContent = 'Ver demostración sugerida';
        dBtn.addEventListener('click', () => {
          selectDemo(recDemo);
          document.getElementById('demostraciones')?.scrollIntoView({ behavior: 'smooth' });
        });
        row.append(qBtn, dBtn);
        resBox.append(strong, p, row);
        if (Analytics) Analytics.track('digital_diagnostic_used', { goal, biz });
      });
    }

    renderPortfolio();
    renderDemos();
  };
})(window);
