/**
 * ED TECH — Backend Comercial Seguro (Asesor Virtual Gemini AI + Captura de Leads)
 * ================================================================================
 * - Arquitectura limpia y segura: sin ERP, sin tickets, sin complejidad innecesaria.
 * - Cabeceras de seguridad OWASP, CORS configurable, rate limiting y honeypot anti-spam.
 * - La clave GEMINI_API_KEY vive únicamente en variables de entorno del servidor.
 */

const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');

try { require('dotenv').config(); } catch {}

const app = express();
const PORT = process.env.PORT || 3000;
const LEADS_FILE = process.env.VERCEL
  ? path.join('/tmp', 'edtech-leads.json')
  : path.join(__dirname, 'data', 'leads.json');

app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));

/* ── Cabeceras OWASP ── */
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

/* ── CORS estricto configurable ── */
const vercelOrigins = [
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
  process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : '',
  process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : ''
].filter(Boolean);

const defaultLocalOrigins = [`http://localhost:${PORT}`, `http://127.0.0.1:${PORT}`];
const configuredOrigins = (process.env.ALLOWED_ORIGIN || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const allowedOrigins = [...new Set([...defaultLocalOrigins, ...vercelOrigins, ...configuredOrigins])];

app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) return cb(null, true);
    if (process.env.VERCEL && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)) return cb(null, true);
    return cb(new Error('Origen no autorizado'));
  },
  methods: ['GET', 'POST', 'OPTIONS']
}));

/* ── Rate Limiting por IP ── */
const rateMap = new Map();
function rateLimit(maxReqs, windowMs) {
  return (req, res, next) => {
    const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || 'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const rec = rateMap.get(key) || { count: 0, start: now };
    if (now - rec.start > windowMs) {
      rec.count = 0;
      rec.start = now;
    }
    rec.count += 1;
    rateMap.set(key, rec);
    if (rec.count > maxReqs) {
      return res.status(429).json({ error: 'Demasiadas solicitudes. Espera un minuto.' });
    }
    next();
  };
}

/* ── Asesor Comercial IA con Gemini (fallback automático ante picos de demanda) ── */
const CHAT_MODELS = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen', 'gemini-3.1-flash-lite'];

const COMMERCIAL_PROMPT = `Eres el asesor virtual comercial de ED TECH, empresa peruana de servicios tecnológicos IT y desarrollo digital (Lima, Perú).

Tu objetivo:
1. Dar una bienvenida cordial y natural (español de Perú, claro, persuasivo pero nada invasivo).
2. Identificar la necesidad comercial del visitante (página web, tienda virtual, catálogo digital, soporte técnico IT, redes Wi-Fi, diseño de marca o automatización con IA).
3. Hacer máximo UNA pregunta útil por turno para calificar mejor su proyecto y guiarlo hacia una cotización o conversación por WhatsApp.
4. Usar el contexto de la sección/proyecto que el visitante está viendo cuando se proporcione.
5. Resolver objeciones con argumentos reales de valor (confianza, diseño responsive, enfoque en ventas, acompañamiento posventa).

Reglas estrictas:
- Identifícate como asistente virtual de ED TECH; nunca finjas ser persona humana.
- NUNCA inventes precios fijos, descuentos, plazos garantizados, clientes ficticios ni capacidades no confirmadas.
- Si no tienes un dato específico o el cliente solicita presupuesto formal, indícalo con honestidad y ofrece usar el formulario de contacto o derivarlo a un asesor por WhatsApp.`;

app.post('/api/chat', rateLimit(20, 60000), async (req, res) => {
  const { message, previous_interaction_id, previous_model, history, visitorContext, servicesSummary } = req.body || {};
  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'El mensaje no puede estar vacío.' });
  }
  if (message.length > 600) {
    return res.status(400).json({ error: 'Mensaje demasiado largo.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: 'IA no configurada en servidor.' });
  }

  try {
    const { GoogleGenAI } = await import('@google/genai');
    const client = new GoogleGenAI({ apiKey });

    const ctxBlock = [
      visitorContext ? `El visitante está viendo: ${String(visitorContext).slice(0, 120)}` : '',
      Array.isArray(servicesSummary) ? `Servicios disponibles:\n${servicesSummary.slice(0, 10).join('\n')}` : ''
    ].filter(Boolean).join('\n\n');

    const recentHistory = Array.isArray(history)
      ? history
          .slice(-6)
          .map((m) => `${m?.type === 'user' ? 'Visitante' : 'Asesor'}: ${String(m?.text || '').slice(0, 220)}`)
          .join('\n')
      : '';

    let lastErr = null;
    for (const model of CHAT_MODELS) {
      const canChain = previous_interaction_id && (!previous_model || previous_model === model);
      const inputText = !canChain && recentHistory
        ? `Contexto previo de la conversación:\n${recentHistory}\n\nConsulta actual del visitante: ${message.trim()}`
        : message.trim();

      try {
        const interaction = await client.interactions.create(
          {
            model,
            system_instruction: `${COMMERCIAL_PROMPT}\n\n${ctxBlock}`,
            input: inputText,
            ...(canChain ? { previous_interaction_id } : {})
          },
          { timeout_ms: 9000, maxRetries: 0 }
        );

        return res.json({
          reply: interaction.output_text || '¿Me cuentas un poco más sobre tu negocio para recomendarte la mejor solución?',
          interaction_id: interaction.id,
          model
        });
      } catch (err) {
        lastErr = err;
        console.warn(`[ED TECH Chat] Modelo ${model} no disponible (${err?.status || err?.message || 'error'}), intentando respaldo...`);
      }
    }

    throw lastErr || new Error('Sin modelos disponibles');
  } catch (err) {
    console.error('[ED TECH Chat] Error Gemini:', err?.message || err);
    res.status(502).json({ error: 'Error al consultar el asistente IA.' });
  }
});

/* ── Captura opcional de leads desde formularios ── */
app.post('/api/leads', rateLimit(10, 60000), (req, res) => {
  const { nombre, correo, celular, servicio, mensaje, website_hp } = req.body || {};
  if (website_hp) return res.status(200).json({ ok: true });
  if (!nombre || !celular) return res.status(400).json({ error: 'Nombre y celular son obligatorios.' });

  const dir = path.dirname(LEADS_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const list = fs.existsSync(LEADS_FILE) ? JSON.parse(fs.readFileSync(LEADS_FILE, 'utf8')) : [];
  list.unshift({
    at: new Date().toISOString(),
    nombre: String(nombre).slice(0, 80),
    correo: String(correo || '').slice(0, 100),
    celular: String(celular).slice(0, 30),
    servicio: String(servicio || '').slice(0, 80),
    mensaje: String(mensaje || '').slice(0, 1000)
  });
  fs.writeFileSync(LEADS_FILE, JSON.stringify(list.slice(0, 500), null, 2), 'utf8');
  res.status(201).json({ ok: true });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'ED TECH Commercial API',
    ai_configured: !!process.env.GEMINI_API_KEY
  });
});

app.use((req, res, next) => {
  if (/(\.env|\.gitignore|vercel\.json|chat-backend\.js|package(-lock)?\.json|api\/|data\/)/i.test(req.path)) {
    return res.status(403).end();
  }
  next();
});
app.use(express.static(__dirname));

if (!process.env.VERCEL && require.main === module) {
  app.listen(PORT, () => {
    console.log(`\nED TECH Web Comercial activa en http://localhost:${PORT}`);
    console.log(`Gemini AI: ${process.env.GEMINI_API_KEY ? 'Configurado' : 'No configurado (usará modo local)'}\n`);
  });
}

module.exports = app;
