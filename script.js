const $=(s,p=document)=>p.querySelector(s), $$=(s,p=document)=>[...p.querySelectorAll(s)];

const header=$("#siteHeader"), backTop=$("#backTop");
addEventListener("scroll",()=>{header.classList.toggle("scrolled",scrollY>30);backTop.classList.toggle("show",scrollY>500)});
backTop.onclick=()=>scrollTo({top:0,behavior:"smooth"});

const menu=$("#menuToggle"), nav=$("#navLinks");
menu.onclick=()=>{nav.classList.toggle("open");menu.setAttribute("aria-expanded",nav.classList.contains("open"))};
$$(".nav-links a").forEach(a=>a.onclick=()=>nav.classList.remove("open"));

const theme=$("#themeToggle");
const savedTheme=localStorage.getItem("ed-theme")||"dark";
document.documentElement.dataset.theme=savedTheme; theme.textContent=savedTheme==="dark"?"☀":"☾";
theme.onclick=()=>{const next=document.documentElement.dataset.theme==="dark"?"light":"dark";document.documentElement.dataset.theme=next;localStorage.setItem("ed-theme",next);theme.textContent=next==="dark"?"☀":"☾"};

const revealObserver=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add("visible");revealObserver.unobserve(e.target)}}),{threshold:.13});
$$(".reveal").forEach(el=>revealObserver.observe(el));

const counterObserver=new IntersectionObserver(entries=>entries.forEach(e=>{if(!e.isIntersecting)return;const el=e.target,target=+el.dataset.target;let start=0;const timer=setInterval(()=>{start+=Math.max(1,Math.ceil(target/55));el.textContent=Math.min(start,target);if(start>=target)clearInterval(timer)},25);counterObserver.unobserve(el)}),{threshold:.6});
$$(".counter").forEach(el=>counterObserver.observe(el));

$$(".tab-btn").forEach(btn=>btn.onclick=()=>{$$(".tab-btn").forEach(b=>b.classList.remove("active"));$$(".tab-content").forEach(c=>c.classList.remove("active"));btn.classList.add("active");$("#"+btn.dataset.tab).classList.add("active")});
$$(".accordion-item button").forEach(btn=>btn.onclick=()=>btn.parentElement.classList.toggle("open"));

$$(".filter-btn").forEach(btn=>btn.onclick=()=>{$$(".filter-btn").forEach(b=>b.classList.remove("active"));btn.classList.add("active");$$(".portfolio-item").forEach(item=>item.classList.toggle("hidden",btn.dataset.filter!=="all"&&item.dataset.category!==btn.dataset.filter))});

const lightbox=$("#lightbox"), lightboxContent=$("#lightboxContent");
$$(".portfolio-item").forEach(item=>item.onclick=()=>{lightboxContent.innerHTML=item.querySelector(".project-art").outerHTML;lightbox.classList.add("open")});
$("#lightboxClose").onclick=()=>lightbox.classList.remove("open"); lightbox.onclick=e=>{if(e.target===lightbox)lightbox.classList.remove("open")};

let tIndex=0; const testimonials=$$(".testimonial");
function showTestimonial(i){testimonials.forEach(t=>t.classList.remove("active"));tIndex=(i+testimonials.length)%testimonials.length;testimonials[tIndex].classList.add("active")}
$("#nextTestimonial").onclick=()=>showTestimonial(tIndex+1);$("#prevTestimonial").onclick=()=>showTestimonial(tIndex-1);setInterval(()=>showTestimonial(tIndex+1),6500);

$("#contactForm").addEventListener("submit",e=>{e.preventDefault();const form=e.currentTarget,status=$("#formStatus");if(!form.checkValidity()){status.textContent="Completa correctamente los campos obligatorios.";form.reportValidity();return}const data=Object.fromEntries(new FormData(form));const text=`Hola ED TECH,%0ADeseo solicitar información.%0A%0ANombre: ${encodeURIComponent(data.nombre)}%0AEmpresa: ${encodeURIComponent(data.empresa||"No indicada")}%0AServicio: ${encodeURIComponent(data.servicio)}%0ADescripción: ${encodeURIComponent(data.mensaje)}%0ACorreo: ${encodeURIComponent(data.correo)}%0ACelular: ${encodeURIComponent(data.celular)}`;status.textContent="Solicitud lista. Abriendo WhatsApp...";setTimeout(()=>window.open(`https://wa.me/51999999999?text=${text}`,"_blank"),450)});

const dot=$(".cursor-dot"),ring=$(".cursor-ring");
addEventListener("mousemove",e=>{dot.style.left=ring.style.left=e.clientX+"px";dot.style.top=ring.style.top=e.clientY+"px"});
$$("a,button,.portfolio-item").forEach(el=>{el.onmouseenter=()=>{ring.style.width="48px";ring.style.height="48px"};el.onmouseleave=()=>{ring.style.width="30px";ring.style.height="30px"}});

$$("[data-parallax]").forEach(el=>addEventListener("mousemove",e=>{const s=+el.dataset.parallax;el.style.transform=`translate(${(e.clientX-innerWidth/2)*s}px,${(e.clientY-innerHeight/2)*s}px)`}));

$$(".tilt").forEach(card=>{card.addEventListener("mousemove",e=>{const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;card.style.transform=`perspective(900px) rotateX(${-y*6}deg) rotateY(${x*8}deg) translateY(-8px)`});card.addEventListener("mouseleave",()=>card.style.transform="")});

const canvas=$("#particlesCanvas"),ctx=canvas.getContext("2d");let particles=[];
function resizeCanvas(){canvas.width=innerWidth;canvas.height=canvas.offsetHeight;particles=Array.from({length:Math.min(85,Math.floor(innerWidth/14))},()=>({x:Math.random()*canvas.width,y:Math.random()*canvas.height,vx:(Math.random()-.5)*.28,vy:(Math.random()-.5)*.28,r:Math.random()*1.8+.4}))}
function drawParticles(){ctx.clearRect(0,0,canvas.width,canvas.height);particles.forEach((p,i)=>{p.x+=p.vx;p.y+=p.vy;if(p.x<0||p.x>canvas.width)p.vx*=-1;if(p.y<0||p.y>canvas.height)p.vy*=-1;ctx.fillStyle="rgba(49,232,255,.65)";ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();for(let j=i+1;j<particles.length;j++){const q=particles[j],d=Math.hypot(p.x-q.x,p.y-q.y);if(d<120){ctx.strokeStyle=`rgba(17,168,255,${.12*(1-d/120)})`;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke()}}});requestAnimationFrame(drawParticles)}
resizeCanvas();drawParticles();addEventListener("resize",resizeCanvas);

const launcher=$("#chatLauncher"),windowChat=$("#chatWindow"),body=$("#chatBody"),form=$("#chatForm"),input=$("#chatInput"),typing=$("#typing");
let soundOn=true;
const memory=JSON.parse(sessionStorage.getItem("ed-chat")||"[]");
function now(){return new Date().toLocaleTimeString("es-PE",{hour:"2-digit",minute:"2-digit"})}
function addMessage(text,type="bot",save=true){const wrap=document.createElement("div");wrap.className=`message ${type}`;wrap.innerHTML=`<div class="bubble">${text}</div><time>${now()}</time>`;body.appendChild(wrap);body.scrollTop=body.scrollHeight;if(save){memory.push({text,type});sessionStorage.setItem("ed-chat",JSON.stringify(memory))}}
if(memory.length){body.innerHTML="";memory.forEach(m=>addMessage(m.text,m.type,false))}
launcher.onclick=()=>windowChat.classList.toggle("open");$("#chatClose").onclick=()=>windowChat.classList.remove("open");$("#chatMinimize").onclick=()=>windowChat.classList.remove("open");
$("#chatSound").onclick=e=>{soundOn=!soundOn;e.currentTarget.textContent=soundOn?"🔊":"🔇"};
$("#chatReset").onclick=()=>{sessionStorage.removeItem("ed-chat");memory.length=0;body.innerHTML="";addMessage("Conversación reiniciada. ¿Qué servicio de ED TECH necesitas?")};

const responses=[
  {keys:["soporte","mantenimiento","laptop","pc","computadora"],text:"Ofrecemos diagnóstico, mantenimiento preventivo y correctivo, optimización, instalación de software y soporte remoto o presencial. ¿Qué problema presenta tu equipo?"},
  {keys:["web","página","pagina","tienda","landing","sistema"],text:"Desarrollamos landing pages, sitios corporativos, tiendas virtuales y plataformas personalizadas. Un proyecto básico puede tomar entre 5 y 10 días, según el alcance."},
  {keys:["red","wifi","cableado","router"],text:"Diseñamos e implementamos redes, cableado estructurado, WiFi, configuración de routers y seguridad. Podemos realizar primero un diagnóstico técnico."},
  {keys:["audiovisual","video","fotografía","fotografia"],text:"Realizamos fotografía, grabación, edición de video, contenido corporativo y piezas para redes sociales."},
  {keys:["diseño","logo","branding","gráfico","grafico"],text:"Creamos identidad visual, logotipos, piezas publicitarias, presentaciones y contenido para redes."},
  {keys:["precio","costo","cotización","cotizacion","presupuesto"],text:"Los precios dependen del alcance. Para preparar una cotización necesito: nombre, empresa, servicio, descripción, presupuesto aproximado y fecha deseada."},
  {keys:["horario"],text:"Nuestro horario de atención es de lunes a sábado, de 8:00 a 20:00. También contamos con soporte programado."},
  {keys:["ubicación","ubicacion","donde"],text:"Atendemos desde Lima, Perú, con soporte remoto y servicios presenciales coordinados."},
  {keys:["garantía","garantia"],text:"Sí. Todos los servicios incluyen condiciones de garantía detalladas en la propuesta comercial."},
  {keys:["pago","yape","plin","transferencia"],text:"Aceptamos transferencia bancaria, Yape, Plin y otros medios coordinados según el servicio."},
];
function getReply(msg){const m=msg.toLowerCase();for(const r of responses)if(r.keys.some(k=>m.includes(k)))return r.text;if(m.includes("resumen")||m.includes("whatsapp"))return buildSummary();return "Gracias por escribirnos. Para orientarte mejor, indícame el servicio que necesitas, una breve descripción y tu presupuesto aproximado."}
function buildSummary(){const userMessages=memory.filter(m=>m.type==="user").map(m=>m.text).join(" | ");const encoded=encodeURIComponent(`Hola ED TECH\nDeseo solicitar información\n\nNombre:\nEmpresa:\nServicio:\nDescripción: ${userMessages}\nPresupuesto:\nFecha:`);return `He preparado un resumen inicial:<br><br><strong>Solicitud ED TECH</strong><br>${userMessages||"Sin descripción todavía."}<br><br><a class="btn btn-small btn-primary" target="_blank" rel="noopener" href="https://wa.me/51999999999?text=${encoded}">Enviar por WhatsApp</a>`}
function handleMessage(text){if(!text.trim())return;addMessage(text,"user");input.value="";typing.classList.add("show");setTimeout(()=>{typing.classList.remove("show");addMessage(getReply(text));if(soundOn)try{new AudioContext().createOscillator()}catch{}},700+Math.random()*600)}
form.onsubmit=e=>{e.preventDefault();handleMessage(input.value)};$$(".quick-replies button").forEach(btn=>btn.onclick=()=>handleMessage(btn.textContent));

/*
===========================================================
CONEXIÓN FUTURA CON IA (OpenAI, Gemini, Claude, DeepSeek,
Mistral, Llama u Ollama)
===========================================================
Nunca coloques una API KEY secreta en este archivo frontend.

Reemplaza la función getReply() por una llamada fetch() a TU BACKEND:
POST /api/chat
Body: { message, conversation }

Tu backend debe:
1. Guardar la API KEY en variables de entorno.
2. Llamar al proveedor de IA.
3. Validar y limitar solicitudes.
4. Retornar únicamente la respuesta segura al navegador.
===========================================================
*/
