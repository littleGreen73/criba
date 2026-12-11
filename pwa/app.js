// Criba · carcasa de la PWA (SPEC-003). Sin build: ficheros estáticos que sirve el motor.
"use strict";

const $ = (id) => document.getElementById(id);
const PANTALLAS = [
  { id: "inicio", titulo: "Inicio" },
  { id: "fotos", titulo: "Fotos", modulo: "fotos" },
  { id: "documentos", titulo: "Documentos", modulo: "documentos" },
];

// --- tema claro / oscuro (DEC-03) ---------------------------------------------------------
function temaActual() {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "oscuro" : "claro";
}
function ponerTema(tema) {
  if (tema === "oscuro") document.documentElement.setAttribute("data-theme", "dark");
  else document.documentElement.removeAttribute("data-theme");
  try { localStorage.setItem("criba-tema", tema); } catch (e) { /* sin almacenamiento */ }
  document.querySelectorAll("[data-tema]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tema === tema)));
}
document.querySelectorAll("[data-tema]").forEach((b) => b.addEventListener("click", () => ponerTema(b.dataset.tema)));
ponerTema(temaActual());

// --- pestañas -------------------------------------------------------------------------------
function pintarPestanas(activos) {
  const nav = $("pestanas");
  nav.textContent = "";
  for (const p of PANTALLAS) {
    if (p.modulo && !activos.has(p.modulo)) { $(p.id).classList.remove("on"); continue; }
    const b = document.createElement("button");
    b.className = "tab"; b.type = "button"; b.role = "tab"; b.textContent = p.titulo;
    b.setAttribute("aria-controls", p.id);
    b.setAttribute("aria-selected", String(p.id === "inicio"));
    b.addEventListener("click", () => {
      nav.querySelectorAll(".tab").forEach((t) => t.setAttribute("aria-selected", String(t === b)));
      PANTALLAS.forEach((q) => $(q.id).classList.toggle("on", q.id === p.id));
    });
    nav.appendChild(b);
  }
}

// --- capacidades ----------------------------------------------------------------------------
function estadoVivo(ok, texto) {
  $("vivo").classList.toggle("off", !ok);
  $("vivo-texto").textContent = texto;
}

function mostrar(cual) {
  $("app").hidden = cual !== "app";
  $("aviso-motor").hidden = cual !== "motor";
  $("aviso-sesion").hidden = cual !== "sesion";
}

function pintarCapacidades(c) {
  const nombre = c.edicion === "pro" ? "CribaPro" : "CribaLocal";
  $("marca").textContent = nombre;
  document.title = nombre;
  $("edicion").textContent = nombre;
  const lic = c.licencia || {};
  $("licencia").textContent = lic.estado === "valida" ? `Licencia de ${lic.titular || "Criba"}` : "Sin licencia";
  $("version").textContent = `v${c.version}`;
  $("perfil").textContent = `Perfil ${c.perfil}`;
  const chips = $("modulos");
  chips.textContent = "";
  for (const m of c.modulos) {
    const chip = document.createElement("span");
    chip.className = "chip " + (m.activo ? "ok" : m.pedido ? "warn" : "");
    chip.textContent = m.nombre;
    chip.title = m.activo ? "Activo" : `No disponible: ${m.motivo}`;
    chips.appendChild(chip);
  }
  pintarPestanas(new Set(c.modulos.filter((m) => m.activo).map((m) => m.nombre)));
  estadoVivo(true, `Motor v${c.version}`);
  mostrar("app");
}

async function cargar() {
  let r;
  try {
    r = await fetch("/api/v1/capacidades", { credentials: "same-origin", cache: "no-store" });
  } catch (e) {
    estadoVivo(false, "Motor apagado");
    mostrar("motor");
    return;
  }
  if (r.status === 401) { estadoVivo(true, "Motor en marcha"); mostrar("sesion"); return; }
  if (!r.ok) { estadoVivo(false, "Motor con errores"); mostrar("motor"); return; }
  pintarCapacidades(await r.json());
}

$("reintentar").addEventListener("click", cargar);
if (!window.isSecureContext) $("aviso-http").hidden = false;
cargar();

// --- service worker: carcasa sin conexión y actualización sola (FR-004, FR-008) -------------
if ("serviceWorker" in navigator && window.isSecureContext) {
  navigator.serviceWorker.register("sw.js").catch(() => { /* sin carcasa sin conexión */ });
  let recargado = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!recargado) { recargado = true; location.reload(); }
  });
}
