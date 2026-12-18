# La PWA de Criba

Una sola app web instalable para las dos ediciones. No tiene paso de compilación: son ficheros estáticos en `pwa/` que sirve el motor [CribaEngine](https://littlegreen73.github.io/cribaengine/) en `http://127.0.0.1:<puerto>/`.

## Ficheros

| Fichero | Qué hace |
| :--- | :--- |
| `index.html` | La carcasa: cabecera, pestañas y pantallas |
| `app.js` | Pide `GET /api/v1/capacidades`, enseña solo las pestañas de los módulos activos y conecta el análisis local de CribaLocal. Tema claro u oscuro |
| `estilo.css` | Tema Software Factory (DEC-03), con fuentes del sistema: nada se carga de otro servidor |
| `sw.js` | Service worker «red primero» para la carcasa. No guarda `/api/` ni `/acceso/` |
| `manifest.webmanifest` | Nombre, iconos y modo `standalone` para instalarla |
| `icono.svg`, `icono-192.png`, `icono-512.png` | Iconos |

## Ediciones

La app no decide la edición. La decide el motor con la licencia y la cuenta en `GET /api/v1/capacidades`:

| Edición | Para quién | Pestañas |
| :--- | :--- | :--- |
| **CribaLocal** | Particulares | Inicio y Fotos |
| **CribaPro** | Pymes | Lo anterior más Documentos y lo que vaya llegando |

Un módulo pedido pero sin instalar en el motor no muestra su pestaña.

## Takeout local

En **Fotos**, pega una ruta absoluta por línea para un ZIP de Takeout o una carpeta ya descomprimida. El navegador no expone las rutas absolutas desde su selector de archivos y CribaEngine recibe rutas locales del ordenador que ejecuta el motor; por eso esta primera versión usa texto en vez de un selector. La PWA inicia el análisis con `POST /api/v1/criba-local/analisis`, recibe el progreso por `GET /api/v1/trabajos/{id}/eventos` (SSE) y consulta `GET /api/v1/trabajos/{id}` como respaldo. Al terminar obtiene el resumen y las URLs de informe/descargas desde `GET /api/v1/criba-local/{id}/resultados`. No se añade ni duplica ninguna ruta API.

Las carpetas se leen sin modificar sus originales. Los ZIP se procesan localmente y sus resultados quedan en el directorio de datos de CribaEngine. La PWA muestra los ficheros, fotos y vídeos analizados, cuántos conservar o apartar, los apartados por motivo, errores y tamaños. El informe HTML se abre en otra pestaña; el CSV y el resumen JSON se descargan desde las URLs servidas por CribaEngine. La UI valida que esas URLs sean del mismo origen y correspondan al trabajo actual. Las peticiones usan la cookie de sesión same-origin. No se suben fotos ni se transfieren a servicios externos, ni se alteran los originales. La ruta debe existir y ser accesible desde el mismo ordenador donde corre CribaEngine.

## Acceso

El motor abre la app con un enlace de un solo uso (`/acceso/<código>`, 5 minutos). Al canjearlo deja una cookie de sesión de 30 días, `HttpOnly` y solo para `127.0.0.1`. Si la sesión caduca, `criba abrir` da un enlace nuevo.

## Actualizaciones

El motor cambia `__VERSION__` en `sw.js` por su versión al servirlo. Con una versión nueva cambia el nombre de la caché: el service worker nuevo se instala solo y borra la caché anterior.

## Probarla en desarrollo

Con los dos repos como carpetas hermanas:

```bash
cd ../cribaengine
uv sync --all-extras
uv run criba serve        # sirve ../criba/pwa y abre el navegador
```

Cambia un fichero de `pwa/` y recarga: no hay nada que compilar.
