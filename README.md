# Criba

La app de **Criba**: una sola **PWA** con dos ediciones según la licencia.

| Edición | Para quién | Qué hace |
| :--- | :--- | :--- |
| **CribaLocal** | Particulares (antes PhotonLocal) | Fotos: duplicados, búsqueda por contenido, migración desde Google Drive y Takeout, importación a Apple Fotos y exportación tipo Takeout |
| **CribaPro** | Pymes | Lo anterior más documentos, consolidación de versiones, proyectos, control de entrada, usuarios e integraciones |

Todo el trabajo lo hace el motor **[CribaEngine](https://github.com/littleGreen73/cribaengine)**, que corre en el equipo del usuario y sirve esta PWA. Nada sale del equipo.

> **Estado:** esqueleto. `pwa/` tiene una página de marcador y el manifest. La PWA real (servida por el motor, con `GET /capacidades`, manifest y service worker) se hace en la fase 0 de Criba, con su spec aprobada.

## Desarrollo

Carpetas hermanas, como dice la guía de entornos:

```text
PROYECTOS/criba/
├── cribaengine/   # el motor
└── criba/         # esta app
```

La app dependerá del motor en una versión fija (`cribaengine @ git+https://github.com/littleGreen73/cribaengine@vX.Y.Z`). En desarrollo se instala en modo editable desde la carpeta hermana:

```bash
uv pip install -e "../cribaengine[todo,dev]"
```

Los extras `todo` y `dev` llegan con la fase 0.

## Documentación

En la bóveda Obsidian, fuera de este repo: `PROYECTOS/bovedas Conocimiento/Criba-vault/` (propuesta `PROP-02-Criba-Propuesta`, principios, `DEC-02`, BITÁCORA y wiki).
