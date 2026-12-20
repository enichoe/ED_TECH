ED TECH — Web Comercial Minimalista (v6.0)
==========================================

Estructura activa:
- index.html             -> Inicio, 4 Servicios, Proyectos, Nosotros, Contacto y Chatbot
- styles.css             -> Diseño minimalista oscuro/claro, tarjetas visuales y mockups
- js/
  ├── config.js          -> Datos de contacto, 4 servicios y portafolio de proyectos
  ├── analytics.js       -> Medición de conversiones (WhatsApp, cotizaciones, formularios, proyectos)
  ├── hero-fx.js         -> Topología IT (#netCanvas), terminal (#termBody), partículas y halo de puntero
  ├── chatbot.js         -> Asesor comercial integrado (4 servicios, proyectos y WhatsApp)
  └── main.js            -> Orquestador principal, modales limpios, formulario breve y PWA
- assets/                -> Logotipo + visuales generados (srv-web, srv-soporte, srv-redes, srv-diseno, about-studio)
- chat-backend.js        -> Backend seguro Express + Gemini AI (/api/chat)
- package.json / .env.example / robots.txt / sitemap.xml / manifest.webmanifest / sw.js

Configuración antes de publicar:
1. Reemplaza "51999999999", "contacto@edtech.pe" y "https://edtech.pe" con tus datos reales.
2. Para activar Gemini AI en el chatbot, copia .env.example a .env, agrega tu GEMINI_API_KEY y ejecuta `npm install` + `npm start`.
3. Archivos heredados no cargados en index.html (script.js, js/store.js, js/tickets-portal.js, js/admin.js, js/herramientas.js, js/demos-portfolio.js, js/cotizador.js, js/pdf-gen.js) permanecen en disco hasta que autorices eliminarlos.
