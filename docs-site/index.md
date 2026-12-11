---
title: Criba
description: Criba revisa tus fotos en tu propio equipo, aparta duplicados y fotos malas y las lleva a Apple Fotos. Nada sale del equipo.
---
<div class="hero">
  <picture class="hero-brujula"><source srcset="assets/marca/rumbo-norte-brujula-oscuro.svg" media="(prefers-color-scheme: dark)"><img src="assets/marca/rumbo-norte-brujula-claro.svg" alt="" width="120" height="120"></picture>
  <span class="pill">Fase 0 · motor v0.0.1</span>
  <h1>Criba</h1>
  <p class="lead">Tus fotos, sin duplicados ni capturas olvidadas, en un solo sitio. Todo se hace en tu equipo.</p>
  <div class="flow" aria-label="Flujo de Criba">
    <span>Google Drive o Takeout</span><i>→</i><span>Inventario</span><i>→</i><span>Duplicados y fotos malas</span><i>→</i><span>Cuarentena</span><i>→</i><span>Tu visto bueno</span><i>→</i><span>Apple Fotos</span>
  </div>
</div>

<div class="cards">
  <a class="card" href="docs/pwa.html"><b>La PWA</b><small>Ficheros, ediciones según la licencia, acceso con enlace de un solo uso y actualizaciones.</small></a>
  <a class="card" href="README.html"><b>README del repositorio</b><small>Las dos ediciones (CribaLocal y CribaPro), cómo se relaciona con el motor y cómo preparar el entorno.</small></a>
  <a class="card" href="https://littlegreen73.github.io/cribaengine/"><b>CribaEngine</b><small>El motor local que hace el trabajo: fuentes, inventario, duplicados, cuarentena y API.</small></a>
</div>

## Ediciones

| Edición | Para quién | Qué hace |
| :--- | :--- | :--- |
| **CribaLocal** | Particulares | Fotos: duplicados, búsqueda por contenido, migración desde Google Drive y Takeout, importación a Apple Fotos y exportación tipo Takeout |
| **CribaPro** | Pymes | Lo anterior más documentos, consolidación de versiones, proyectos, control de entrada, usuarios e integraciones |

## Estado

Fase 0 cerrada el 11/12/2026. La carcasa de la PWA ya la sirve el motor (CribaEngine v0.0.1): pestañas según `GET /api/v1/capacidades`, manifest, service worker y tema Software Factory.
