"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const script = fs.readFileSync(path.join(__dirname, "app.js"), "utf8");
const origin = "http://127.0.0.1:8000";
const trabajoId = "0123456789abcdef0123456789abcdef";

class Element {
  constructor() {
    this.children = [];
    this.listeners = {};
    this.attributes = {};
    this.dataset = {};
    this.hidden = true;
    this.className = "";
    this.classList = {
      add: (value) => this.classes.add(value),
      remove: (value) => this.classes.delete(value),
      toggle: (value, force) => {
        const enabled = force === undefined ? !this.classes.has(value) : force;
        if (enabled) this.classes.add(value);
        else this.classes.delete(value);
        return enabled;
      },
    };
    this.classes = new Set();
    this.textContent = "";
  }

  set textContent(value) {
    this._textContent = String(value);
    this.children = [];
  }

  get textContent() {
    return this._textContent;
  }

  addEventListener(name, callback) {
    this.listeners[name] = callback;
  }

  append(...children) {
    this.children.push(...children);
  }

  appendChild(child) {
    this.children.push(child);
  }

  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }

  querySelectorAll(selector) {
    return selector === ".tab" ? this.children : [];
  }
}

class FakeEventSource {
  static CLOSED = 2;

  constructor(url) {
    this.url = url;
    this.readyState = 1;
    this.listeners = {};
    FakeEventSource.instances.push(this);
  }

  addEventListener(name, callback) {
    this.listeners[name] = callback;
  }

  emit(name, data) {
    this.listeners[name]({ data: JSON.stringify(data) });
  }

  close() {
    this.readyState = FakeEventSource.CLOSED;
  }
}
FakeEventSource.instances = [];

function harness(fetchImpl) {
  const elements = new Map();
  const temas = [new Element(), new Element()];
  temas[0].dataset.tema = "claro";
  temas[1].dataset.tema = "oscuro";
  const document = {
    title: "",
    documentElement: {
      attributes: {},
      getAttribute(name) { return this.attributes[name] || null; },
      setAttribute(name, value) { this.attributes[name] = value; },
      removeAttribute(name) { delete this.attributes[name]; },
    },
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, new Element());
      return elements.get(id);
    },
    createElement() { return new Element(); },
    querySelectorAll(selector) {
      return selector === "[data-tema]" ? temas : [];
    },
  };
  const window = {
    isSecureContext: true,
    location: { href: `${origin}/`, origin },
    setTimeout() {},
  };
  window.EventSource = FakeEventSource;
  vm.runInNewContext(script, {
    document,
    window,
    navigator: {},
    localStorage: { setItem() {} },
    fetch: fetchImpl,
    EventSource: FakeEventSource,
    URL,
    Number,
    Intl,
    Set,
    Math,
    JSON,
    encodeURIComponent,
  });
  return {
    element: (id) => document.getElementById(id),
    document,
    window,
  };
}

function response(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

const capabilities = {
  edicion: "local",
  version: "test",
  perfil: "local",
  modulos: [{ nombre: "fotos", activo: true }],
};

async function esperar(condicion) {
  for (let intento = 0; intento < 30; intento += 1) {
    if (condicion()) return;
    await new Promise((resolve) => setImmediate(resolve));
  }
  assert.fail("La operación asíncrona no terminó a tiempo.");
}

function iniciar(h) {
  h.element("takeout-rutas").value = "C:\\synthetic\\Takeout";
  return h.element("takeout-form").listeners.submit({ preventDefault() {} });
}

test("muestra el resumen y los artefactos devueltos por CribaLocal", async () => {
  const solicitudes = [];
  const fetchImpl = async (url, options = {}) => {
    solicitudes.push({ url, options });
    if (url === "/api/v1/capacidades") return response(capabilities);
    if (url === "/api/v1/criba-local/analisis") {
      return response({ id: trabajoId, estado: "en_curso", avance: 0 }, 202);
    }
    if (url === `/api/v1/criba-local/${trabajoId}/resultados`) {
      return response({
        trabajo_id: trabajoId,
        resumen: {
          ficheros: 2, fotos: 2, videos: 0, conservar: 1, apartar: 1,
          apartar_por_motivo: { "duplicado exacto": 1 }, gb_total: 0.01,
          gb_conservar: 0.01, sin_fecha: 0, errores: 0,
        },
        archivos: {
          informe: `/api/v1/criba-local/${trabajoId}/archivos/informe.html`,
          csv: `/api/v1/criba-local/${trabajoId}/archivos/criba.csv`,
          resumen: `/api/v1/criba-local/${trabajoId}/archivos/resumen.json`,
        },
      });
    }
    assert.fail(`Solicitud inesperada: ${url}`);
  };
  const h = harness(fetchImpl);
  await esperar(() => h.element("app").hidden === false);
  await iniciar(h);

  assert.equal(solicitudes[1].url, "/api/v1/criba-local/analisis");
  assert.equal(solicitudes[1].options.credentials, "same-origin");
  const source = FakeEventSource.instances.at(-1);
  source.emit("trabajo.avance", { id: trabajoId, estado: "en_curso", avance: 0.6 });
  assert.equal(h.element("takeout-progreso").value, 0.6);
  source.emit("trabajo.terminado", { id: trabajoId, estado: "terminado" });
  await esperar(() => !h.element("takeout-informe").hidden);

  const etiquetas = h.element("takeout-resultados").children
    .map((child) => child.children[0].textContent);
  assert.ok(etiquetas.includes("Conservar"));
  assert.ok(etiquetas.includes("Apartadas · duplicado exacto"));
  assert.ok(etiquetas.includes("Errores"));
  assert.equal(h.element("takeout-informe-enlace").href,
    `${origin}/api/v1/criba-local/${trabajoId}/archivos/informe.html`);
  assert.equal(h.element("takeout-csv").href,
    `${origin}/api/v1/criba-local/${trabajoId}/archivos/criba.csv`);
  assert.equal(h.element("takeout-json").href,
    `${origin}/api/v1/criba-local/${trabajoId}/archivos/resumen.json`);
  assert.ok(solicitudes.some((solicitud) => solicitud.url ===
    `/api/v1/criba-local/${trabajoId}/resultados` &&
    solicitud.options.credentials === "same-origin"));
});

test("usa el estado HTTP cuando SSE se cierra y rechaza enlaces externos", async () => {
  const solicitudes = [];
  const fetchImpl = async (url) => {
    solicitudes.push(url);
    if (url === "/api/v1/capacidades") return response(capabilities);
    if (url === "/api/v1/criba-local/analisis") {
      return response({ id: trabajoId, estado: "en_curso", avance: 0 }, 202);
    }
    if (url === `/api/v1/trabajos/${trabajoId}`) {
      return response({ id: trabajoId, estado: "terminado" });
    }
    if (url === `/api/v1/criba-local/${trabajoId}/resultados`) {
      return response({
        trabajo_id: trabajoId,
        resumen: { ficheros: 0, apartar_por_motivo: {} },
        archivos: {
          informe: "https://example.com/informe.html",
          csv: `/api/v1/criba-local/${trabajoId}/archivos/criba.csv`,
          resumen: `/api/v1/criba-local/${trabajoId}/archivos/resumen.json`,
        },
      });
    }
    assert.fail(`Solicitud inesperada: ${url}`);
  };
  const h = harness(fetchImpl);
  await esperar(() => h.element("app").hidden === false);
  await iniciar(h);
  const source = FakeEventSource.instances.at(-1);
  source.readyState = FakeEventSource.CLOSED;
  source.onerror();
  await esperar(() => !h.element("takeout-error").hidden);

  assert.ok(solicitudes.includes(`/api/v1/trabajos/${trabajoId}`));
  assert.match(h.element("takeout-error-mensaje").textContent, /enlace fuera de los resultados locales/);
  assert.equal(h.element("takeout-iniciar").disabled, false);
});

test("muestra el error del Engine para una ruta local inválida", async () => {
  const fetchImpl = async (url) => {
    if (url === "/api/v1/capacidades") return response(capabilities);
    if (url === "/api/v1/criba-local/analisis") {
      return response({ mensaje: "La ruta local no existe.", codigo: "origen_no_valido" }, 422);
    }
    assert.fail(`Solicitud inesperada: ${url}`);
  };
  const h = harness(fetchImpl);
  await esperar(() => h.element("app").hidden === false);
  await iniciar(h);

  assert.equal(h.element("takeout-error-mensaje").textContent, "La ruta local no existe.");
  assert.equal(h.element("takeout-iniciar").disabled, false);
});
