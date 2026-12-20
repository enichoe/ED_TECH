/**
 * ED TECH — Configuración Comercial Minimalista (4 Servicios + Portafolio Visual)
 * Edita los valores marcados con "CONFIGURAR" con tus datos reales.
 */
(function (global) {
  'use strict';

  const EDTECH = (global.EDTECH = global.EDTECH || {});

  EDTECH.CONFIG = {
    companyName: 'ED TECH',
    location: 'Lima, Perú',
    hours: 'Lun – Sáb | 8:00 – 20:00',
    // CONFIGURAR: Reemplaza con tu correo, WhatsApp y redes reales
    email: 'enichoe@gmail.com',
    whatsappNumber: '51972498691',
    whatsappDisplay: '+51 972498691',
    apiBaseUrl: '/api',
    socials: {
      linkedin: '',
      facebook: '',
      instagram: '',
      youtube: ''
    },
    tracking: {
      ga4Id: '',
      gtmId: '',
      metaPixelId: ''
    }
  };

  /**
   * 4 Categorías Principales de Servicios (exactas según solicitud)
   */
  EDTECH.SERVICES = [
    {
      id: 'desarrollo-web',
      title: 'Desarrollo Web',
      image: 'assets/srv-web.jpg',
      tag: 'Diseño + Conversión + SEO',
      summary: 'Creamos experiencias digitales que conectan tu negocio con nuevos clientes y generan consultas las 24 horas.',
      subtitle: 'Páginas corporativas, landing pages, tiendas virtuales, catálogos digitales y aplicaciones web.',
      detail: 'Diseñamos y programamos sitios web rápidos, adaptables a celulares y optimizados para Google (SEO), integrados con WhatsApp, formularios inteligentes y analítica para convertir visitas en oportunidades reales de venta.',
      includes: [
        'Páginas corporativas y landing pages orientadas a conversión',
        'Tiendas virtuales y catálogos digitales con pedidos por WhatsApp',
        'Aplicaciones web a medida y rediseño de sitios antiguos',
        'Optimización de velocidad, SSL HTTPS y SEO técnico inicial'
      ],
      idealFor: 'Empresas, comercios, profesionales y marcas que buscan captar clientes en línea.'
    },
    {
      id: 'soporte-tecnico',
      title: 'Soporte Técnico',
      image: 'assets/srv-soporte.jpg',
      tag: 'Remoto Perú · Presencial Lima',
      summary: 'Nos encargamos de tu tecnología para que tu equipo trabaje sin interrupciones y tú te concentres en crecer.',
      subtitle: 'Mantenimiento preventivo y correctivo, reparación de PCs y laptops, optimización y soporte informático.',
      detail: 'Atendemos incidencias de forma remota en todo el Perú y mediante visitas técnicas coordinadas en Lima. Diagnosticamos con honestidad, cuidando tus archivos e instalando únicamente software con licencias legítimas.',
      includes: [
        'Limpieza interna antiestática y cambio de pasta térmica',
        'Diagnóstico, reparación y mejora de velocidad (SSD / RAM)',
        'Optimización de Windows, drivers e instalación de software licenciado',
        'Planes de mantenimiento periódico para oficinas y empresas'
      ],
      idealFor: 'Oficinas, PYMES, profesionales independientes y usuarios particulares.'
    },
    {
      id: 'redes-conectividad',
      title: 'Redes y Conectividad',
      image: 'assets/srv-redes.jpg',
      tag: 'Oficinas · Locales · Hogares',
      summary: 'Conectamos tu empresa con infraestructura eficiente, señal Wi-Fi estable y comunicaciones seguras.',
      subtitle: 'Instalación de redes, cableado estructurado, optimización Wi-Fi y configuración de equipos.',
      detail: 'Eliminamos zonas muertas de Wi-Fi, cortes en videollamadas y desorden de cables. Evaluamos la distribución real de tu local para implementar puntos de red cableados y cobertura inalámbrica confiable.',
      includes: [
        'Cableado estructurado UTP Cat6/Cat6A canalizado y etiquetado',
        'Instalación y configuración de routers, switches y access points',
        'Optimización de cobertura Wi-Fi y separación de red de invitados',
        'Diagnóstico de fallas de red, latencia y caídas de conexión'
      ],
      idealFor: 'Oficinas, restaurantes, clínicas, colegios, almacenes y casas amplias.'
    },
    {
      id: 'diseno-marca',
      title: 'Diseño Gráfico y Marca',
      image: 'assets/srv-diseno.jpg',
      tag: 'Branding · Publicidad · Digital',
      summary: 'Creamos identidades visuales sólidas que transmiten profesionalismo y hacen destacar tu negocio frente a la competencia.',
      subtitle: 'Logotipos, branding, identidad visual corporativa, brochures y diseño publicitario.',
      detail: 'Traducimos la propuesta de valor de tu empresa en una imagen memorable y coherente en todos tus puntos de contacto: página web, cotizaciones, brochures corporativos y redes sociales.',
      includes: [
        'Diseño y renovación de logotipos con versiones adaptables',
        'Identidad visual corporativa: paleta cromática, tipografía y guía de uso',
        'Brochures comerciales, presentaciones y papelería corporativa',
        'Diseño publicitario y piezas gráficas para redes sociales'
      ],
      idealFor: 'Nuevos emprendimientos, empresas en renovación y campañas digitales.'
    }
  ];

  /**
   * Portafolio de Proyectos (priorizando mockup visual; demostraciones conceptuales identificadas)
   */
  EDTECH.PROJECTS = [
    {
      id: 'storeclick',
      name: 'StoreClick',
      category: 'Desarrollo Web · Demostración conceptual',
      filterKey: 'web',
      serviceName: 'Desarrollo Web',
      theme: 'cyan',
      description: 'Plataforma de tienda virtual y catálogo ligero orientada a cerrar ventas directamente por WhatsApp desde el celular.',
      stack: ['E-Commerce', 'Mobile-First', 'Checkout WhatsApp'],
      previewTitle: 'Catálogo interactivo + Pedido directo',
      previewBlocks: ['Vitrina de productos filtrable', 'Carrito rápido en 1 clic', 'Resumen automático a WhatsApp']
    },
    {
      id: 'brand-system',
      name: 'Brand System',
      category: 'Diseño Gráfico y Marca · Demostración conceptual',
      filterKey: 'marca',
      serviceName: 'Diseño Gráfico y Marca',
      theme: 'violet',
      description: 'Sistema integral de identidad corporativa, logotipo, paleta de colores y piezas publicitarias para marcas en crecimiento.',
      stack: ['Branding', 'Identidad Visual', 'Kit Digital'],
      previewTitle: 'Sistema visual adaptable',
      previewBlocks: ['Logotipo principal y variantes', 'Guía cromática y tipográfica', 'Plantillas comerciales y redes']
    },
    {
      id: 'smart-network',
      name: 'Smart Network',
      category: 'Redes y Conectividad · Demostración conceptual',
      filterKey: 'redes',
      serviceName: 'Redes y Conectividad',
      theme: 'blue',
      description: 'Arquitectura de red empresarial segura con cobertura Wi-Fi optimizada, red de invitados aislada y cableado estructurado.',
      stack: ['Cableado Cat6', 'Access Points', 'Segmentación Segura'],
      previewTitle: 'Conectividad empresarial estable',
      previewBlocks: ['Cobertura Wi-Fi sin zonas muertas', 'Red interna separada de invitados', 'Documentación de puntos de red']
    },
    {
      id: 'edtech-ai-web',
      name: 'ED TECH Web + Asesor IA',
      category: 'Desarrollo Web & IA · Proyecto activo',
      filterKey: 'web',
      serviceName: 'Desarrollo Web',
      theme: 'emerald',
      description: 'Esta misma plataforma web: arquitectura minimalista de alta velocidad con animaciones en Canvas, diseño responsive y asistente comercial con Gemini AI.',
      stack: ['UI/UX Futurista', 'Canvas FX', 'Gemini AI Backend'],
      previewTitle: 'Vitrina comercial interactiva',
      previewBlocks: ['Topología IT animada en tiempo real', 'Asesor virtual con contexto comercial', 'Conversión directa a WhatsApp']
    }
  ];
})(window);
