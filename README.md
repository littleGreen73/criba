# Criba

La app de **Criba**: una sola **PWA** con dos ediciones según la licencia.

| Edición | Para quién | Qué hace |
| :--- | :--- | :--- |
| **CribaLocal** | Particulares (antes PhotonLocal) | Fotos: duplicados, búsqueda por contenido, migración desde Google Drive y Takeout, importación a Apple Fotos y exportación tipo Takeout |
| **CribaPro** | Pymes | Lo anterior más documentos, consolidación de versiones, proyectos, control de entrada, usuarios e integraciones |

Todo el trabajo lo hace el motor **[CribaEngine](https://github.com/littleGreen73/cribaengine)**, que corre en el equipo del usuario y sirve esta PWA. Nada sale del equipo.

> **Estado:** fase 0 cerrada (11/12/2026). `pwa/` es la carcasa real: la sirve el motor (CribaEngine `v0.0.1`), lee `GET /api/v1/capacidades`, tiene manifest, service worker y el tema Software Factory. Guía: [la PWA](docs/pwa.md). Web: [littlegreen73.github.io/criba](https://littlegreen73.github.io/criba/).

## Desarrollo

Carpetas hermanas, como dice la guía de entornos:

```text
PROYECTOS/criba/
├── cribaengine/   # el motor
└── criba/         # esta app
```

La app depende del motor en una versión fija (`cribaengine @ git+https://github.com/littleGreen73/cribaengine@v0.0.1`). En desarrollo, el motor sirve directamente la carpeta hermana `../criba/pwa`:

```bash
cd ../cribaengine
uv sync --all-extras
uv run criba serve
```

## Documentación

En la bóveda Obsidian, fuera de este repo: `PROYECTOS/bovedas Conocimiento/Criba-vault/` (propuesta `PROP-02-Criba-Propuesta`, principios, `DEC-02`, BITÁCORA y wiki).
