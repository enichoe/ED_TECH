ED TECH — Web Comercial Limpia y Lista para Vercel
==================================================

Estructura activa del proyecto:
- index.html             -> Página principal (Hero, Servicios, Metodología, Nosotros, Contacto y Chatbot)
- styles.css             -> Estilos limpios y comentados por sección
- js/
  ├── config.js          -> Datos de contacto, 4 servicios y lista de proyectos
  ├── analytics.js       -> Registro ligero de eventos de conversión
  ├── hero-fx.js         -> Animación de red IT (#netCanvas), terminal y partículas
  ├── chatbot.js         -> Asesor comercial integrado con Gemini AI y respaldo local
  └── main.js            -> Orquestador principal, modales, formulario y PWA
- assets/                -> Logotipo y fotografías de servicios y equipo
- chat-backend.js        -> Backend seguro Express + Gemini AI (/api/chat y /api/health)
- api/index.js           -> Adaptador Serverless para Vercel
- vercel.json            -> Enrutamiento /api/* hacia Serverless
- sw.js / manifest.webmanifest / robots.txt / sitemap.xml / package.json

Cómo ejecutar en local:
1. Configura tu clave GEMINI_API_KEY en el archivo .env
2. Ejecuta: npm install && npm start
3. Abre http://localhost:3000

Cómo reactivar el Portafolio más adelante:
1. En js/config.js -> EDTECH.PROJECTS, coloca las URLs reales de tus proyectos.
2. En index.html -> descomenta el enlace #portafolio (nav y footer) y la sección <section id="portafolio">.
3. En js/main.js -> descomenta PROJECTS en la cabecera y el bloque "5. Portafolio de Proyectos".
