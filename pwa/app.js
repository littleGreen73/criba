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

// --- Análisis local (CribaLocal + avance del trabajo por SSE) -------------------------------
let eventosTrabajo = null;
let trabajoActivo = false;

function mostrarErrorTakeout(mensaje) {
  $("takeout-error-mensaje").textContent = mensaje;
  $("takeout-error").hidden = false;
}

function estadoFinal(estado) {
  return ["terminado", "fallido", "cancelado"].includes(estado);
}

function pintarTrabajo(trabajo) {
  $("takeout-estado").hidden = false;
  $("takeout-progreso").value = Number.isFinite(trabajo.avance)
    ? Math.max(0, Math.min(1, trabajo.avance)) : 0;
  $("takeout-mensaje").textContent = trabajo.mensaje || {
    pendiente: "En cola",
    en_curso: "Analizando…",
    terminado: "Análisis completado",
    fallido: "El análisis ha fallado",
    cancelado: "Análisis cancelado",
  }[trabajo.estado] || "Estado del análisis";
  const porcentaje = Math.round($("takeout-progreso").value * 100);
  $("takeout-detalle").textContent = trabajo.total
    ? `${porcentaje}% · ${trabajo.total} elementos`
    : `${porcentaje}%`;
}

async function pedirJson(url, opciones) {
  let respuesta;
  try {
    respuesta = await fetch(url, {
      credentials: "same-origin",
      cache: "no-store",
      ...opciones,
    });
  } catch (e) {
    throw new Error(`No se pudo conectar con CribaEngine: ${e.message}`);
  }
  let cuerpo;
  try {
    cuerpo = await respuesta.json();
  } catch {
    throw new Error("CribaEngine devolvió una respuesta no válida.");
  }
  if (!respuesta.ok) {
    throw new Error(cuerpo.mensaje || `CribaEngine respondió con HTTP ${respuesta.status}.`);
  }
  return cuerpo;
}

function finalizarTrabajo(trabajo) {
  trabajoActivo = false;
  if (eventosTrabajo) {
    eventosTrabajo.close();
    eventosTrabajo = null;
  }
  if (trabajo.estado === "terminado") {
    cargarResultados(trabajo.id);
  } else {
    $("takeout-iniciar").disabled = false;
    mostrarErrorTakeout(trabajo.error || `El trabajo terminó con estado «${trabajo.estado}».`);
  }
}

function actualizarTrabajo(trabajo) {
  if (!trabajo || typeof trabajo.id !== "string" || typeof trabajo.estado !== "string") {
    throw new Error("CribaEngine devolvió un trabajo con formato no válido.");
  }
  pintarTrabajo(trabajo);
  if (estadoFinal(trabajo.estado)) finalizarTrabajo(trabajo);
}

async function consultarTrabajo(id) {
  if (!trabajoActivo) return;
  try {
    const trabajo = await pedirJson(`/api/v1/trabajos/${encodeURIComponent(id)}`);
    actualizarTrabajo(trabajo);
    if (trabajoActivo) window.setTimeout(() => consultarTrabajo(id), 1500);
  } catch (e) {
    trabajoActivo = false;
    $("takeout-iniciar").disabled = false;
    mostrarErrorTakeout(`Se perdió el seguimiento del trabajo. ${e.message}`);
  }
}

function escucharTrabajo(trabajo) {
  actualizarTrabajo(trabajo);
  if (!trabajoActivo) return;
  if (!("EventSource" in window)) {
    consultarTrabajo(trabajo.id);
    return;
  }
  eventosTrabajo = new EventSource(`/api/v1/trabajos/${encodeURIComponent(trabajo.id)}/eventos`);
  const recibir = (evento) => {
    try {
      actualizarTrabajo(JSON.parse(evento.data));
    } catch (e) {
      trabajoActivo = false;
      eventosTrabajo.close();
      eventosTrabajo = null;
      $("takeout-iniciar").disabled = false;
      mostrarErrorTakeout(e.message);
    }
  };
  eventosTrabajo.addEventListener("trabajo.avance", recibir);
  eventosTrabajo.addEventListener("trabajo.terminado", recibir);
  eventosTrabajo.onerror = () => {
    if (eventosTrabajo && eventosTrabajo.readyState === EventSource.CLOSED && trabajoActivo) {
      eventosTrabajo.close();
      eventosTrabajo = null;
      $("takeout-detalle").textContent = "Reconectando el seguimiento…";
      consultarTrabajo(trabajo.id);
    } else if (trabajoActivo) {
      $("takeout-detalle").textContent = "Conexión interrumpida; intentando reconectar…";
    }
  };
}

function numero(valor) {
  return typeof valor === "number" ? new Intl.NumberFormat("es").format(valor) : "—";
}

function decimal(valor) {
  return typeof valor === "number" ? new Intl.NumberFormat("es", { maximumFractionDigits: 2 }).format(valor) : "—";
}

function urlArtefacto(url, trabajoId, nombre) {
  const esperada = `/api/v1/criba-local/${trabajoId}/archivos/${nombre}`;
  let destino;
  try {
    destino = new URL(url, window.location.href);
  } catch {
    throw new Error("CribaEngine devolvió un enlace de informe no válido.");
  }
  if (destino.origin !== window.location.origin || destino.pathname !== esperada || destino.search || destino.hash) {
    throw new Error("CribaEngine devolvió un enlace fuera de los resultados locales.");
  }
  return destino.href;
}

function mostrarInforme(datos, trabajoId) {
  const resultado = datos && datos.resumen;
  const archivos = datos && datos.archivos;
  if (!resultado || typeof resultado !== "object" || !archivos || typeof archivos !== "object") {
    throw new Error("CribaEngine terminó el análisis, pero devolvió resultados no válidos.");
  }
  if (datos.trabajo_id !== trabajoId) {
    throw new Error("CribaEngine devolvió resultados de otro análisis.");
  }
  const enlaces = {
    informe: urlArtefacto(archivos.informe, trabajoId, "informe.html"),
    csv: urlArtefacto(archivos.csv, trabajoId, "criba.csv"),
    resumen: urlArtefacto(archivos.resumen, trabajoId, "resumen.json"),
  };
  const medidas = [
    ["Ficheros analizados", resultado.ficheros],
    ["Fotos", resultado.fotos],
    ["Vídeos", resultado.videos],
    ["Conservar", resultado.conservar],
    ["Apartar", resultado.apartar],
    ["Errores", resultado.errores],
    ["Tamaño total", typeof resultado.gb_total === "number" ? `${decimal(resultado.gb_total)} GB` : null],
    ["Tamaño a conservar", typeof resultado.gb_conservar === "number" ? `${decimal(resultado.gb_conservar)} GB` : null],
    ["Conservadas sin fecha", resultado.sin_fecha],
    ...Object.entries(resultado.apartar_por_motivo || {}).map(([motivo, total]) => [`Apartadas · ${motivo}`, total]),
  ];
  const contenedor = $("takeout-resultados");
  contenedor.textContent = "";
  for (const [titulo, valor] of medidas) {
    if (typeof valor !== "number" && typeof valor !== "string") continue;
    const tarjeta = document.createElement("div");
    tarjeta.className = "card";
    const etiqueta = document.createElement("div");
    etiqueta.className = "label";
    etiqueta.textContent = titulo;
    const dato = document.createElement("div");
    dato.className = "report-value";
    dato.textContent = typeof valor === "number" ? numero(valor) : valor;
    tarjeta.append(etiqueta, dato);
    contenedor.appendChild(tarjeta);
  }
  $("takeout-informe-titulo").textContent = "Análisis completado correctamente";
  $("takeout-informe-enlace").href = enlaces.informe;
  $("takeout-csv").href = enlaces.csv;
  $("takeout-json").href = enlaces.resumen;
  $("takeout-informe").hidden = false;
}

async function cargarResultados(trabajoId) {
  try {
    const datos = await pedirJson(`/api/v1/criba-local/${encodeURIComponent(trabajoId)}/resultados`);
    mostrarInforme(datos, trabajoId);
  } catch (e) {
    mostrarErrorTakeout(e.message);
  } finally {
    $("takeout-iniciar").disabled = false;
  }
}

$("takeout-form").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const rutas = $("takeout-rutas").value.split(/\r?\n/).map((ruta) => ruta.trim()).filter(Boolean);
  if (rutas.length === 0) {
    mostrarErrorTakeout("Indica al menos una ruta local.");
    return;
  }
  $("takeout-error").hidden = true;
  $("takeout-informe").hidden = true;
  $("takeout-iniciar").disabled = true;
  $("takeout-estado").hidden = false;
  $("takeout-mensaje").textContent = "Iniciando análisis…";
  $("takeout-detalle").textContent = "";
  $("takeout-progreso").value = 0;
  trabajoActivo = true;
  try {
    const trabajo = await pedirJson("/api/v1/criba-local/analisis", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rutas }),
    });
    escucharTrabajo(trabajo);
  } catch (e) {
    trabajoActivo = false;
    $("takeout-iniciar").disabled = false;
    mostrarErrorTakeout(e.message);
  }
});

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
