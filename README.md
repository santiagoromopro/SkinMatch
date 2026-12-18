# SkinMatch — Web pública y prototipo interactivo (`skinmatch-web`)

> **SkinMatch – Find your skin's perfect match**  
> *La cosmética adecuada para tu piel, y no tu piel adaptándose a la cosmética.*

Prototipo funcional **100 % estático** (HTML5 + CSS3 + JavaScript puro ES6, sin librerías externas, sin CDN ni servidores) diseñado para el proyecto **SkinMatch** del Máster en Marketing Digital y preparado para publicarse directamente en **GitHub Pages**.

---

## Estructura de archivos

```text
skinmatch-web/
├── .nojekyll          # Evita que GitHub procese la web con Jekyll
├── index.html         # Página principal con las 5 vistas (#inicio, #diagnostico, #rutina, #suscripcion, #dossier)
├── README.md          # Esta guía paso a paso
├── css/
│   └── styles.css     # Diseño editorial clínico-cosmético responsive
├── js/
│   ├── catalog.js     # Catálogo realista de 24 cosméticos en €, activos y reglas de compatibilidad
│   ├── engine.js      # Motor de Perfil Cutáneo, rutina AM/PM, semáforo de activos y análisis local
│   └── app.js         # Navegación por vistas, cuestionario, simulador de compra y panel Evoluciona
└── assets/
    ├── favicon.svg    # Icono de pestaña del navegador
    ├── logo-mark.svg  # Emblema de marca SkinMatch
    ├── icon-sun.svg   # Icono Rutina de Mañana
    ├── icon-moon.svg  # Icono Rutina de Noche
    ├── icon-shield.svg# Icono privacidad local
    ├── icon-check.svg # Icono verificación
    └── products/      # Fotografías editoriales locales de los productos (0 dependencia externa)
```

---

## 1. Cómo probar la web primero en tu Mac

Aunque puedes hacer doble clic en `index.html`, la mejor forma de probarla exactamente igual que en Internet es abrir un servidor local de prueba con el Python que ya tienes instalado en tu Mac:

1. Abre la aplicación **Terminal** en tu Mac (puedes buscarla con `Cmd + Espacio` y escribir `Terminal`).
2. Escribe el siguiente comando para entrar en la carpeta del proyecto y pulsa **Enter**:
   ```bash
   cd /Users/Santiago/.gemini/antigravity/scratch/skinmatch-web
   ```
3. Arranca el servidor local escribiendo este comando y pulsa **Enter**:
   ```bash
   python3 -m http.server 8000
   ```
4. Abre Safari o Chrome y escribe en la barra de direcciones:
   ```text
   http://localhost:8000
   ```
5. Ya puedes navegar por toda la web, probar el diagnóstico, subir una foto de prueba (nunca sale de tu Mac), comprobar el semáforo de ingredientes y abrir el **Dossier del proyecto** desde el enlace discreto del pie de página.
6. Cuando termines de probarla, vuelve a la Terminal y pulsa `Control + C` para detener el servidor.

---

## 2. Cómo publicar la web gratis en GitHub Pages (sin usar comandos Git)

Puedes subir toda la web directamente desde el navegador en menos de 5 minutos:

### Paso A: Crear el repositorio en GitHub
1. Entra en [https://github.com](https://github.com) e inicia sesión (o crea una cuenta gratuita si aún no tienes una).
2. Haz clic en el botón **`+`** arriba a la derecha y elige **New repository**.
3. En **Repository name**, escribe: `skinmatch-web`.
4. Deja marcada la opción **Public** (es necesaria para GitHub Pages gratuito).
5. **No** hace falta marcar ninguna casilla adicional. Haz clic en **Create repository**.

### Paso B: Subir los archivos desde tu navegador
1. En la pantalla siguiente del repositorio recién creado, haz clic en el enlace azul **uploading an existing file**.
2. Abre en tu Mac la carpeta `skinmatch-web` en el Finder.
   - *Truco para ver el archivo oculto `.nojekyll` en Mac:* pulsa `Cmd + Shift + .` (punto) dentro de la ventana del Finder para que aparezcan los archivos que empiezan por punto.
3. Selecciona **todo lo que hay dentro** de `skinmatch-web` (`index.html`, `.nojekyll`, `README.md`, y las carpetas `css`, `js` y `assets`) y **arrástralo** dentro del recuadro de GitHub.
   - **Importante:** arrastra el *contenido* de la carpeta (para que `index.html` quede en la raíz del repositorio), no la carpeta padre `skinmatch-web`.
4. Espera unos segundos a que terminen de cargarse los archivos, baja hasta abajo y pulsa el botón verde **Commit changes**.

### Paso C: Activar GitHub Pages y obtener tu enlace público
1. Dentro de tu repositorio, haz clic en la pestaña **Settings** (arriba a la derecha).
2. En el menú lateral izquierdo, haz clic en **Pages**.
3. En el apartado **Build and deployment** → **Branch**:
   - Cambia `None` por **`main`**.
   - Deja la carpeta en **`/ (root)`**.
   - Haz clic en **Save**.
4. Espera 1–2 minutos y recarga la página de **Settings → Pages**. Verás arriba un recuadro con tu dirección pública lista para compartir con el tribunal o con usuarios piloto:
   ```text
   https://TU-USUARIO.github.io/skinmatch-web/
   ```

---

## 3. Opcional: Recopilar respuestas reales de validación piloto

Al final de la vista **Mi Rutina** (`#rutina`), hay un cuestionario breve de validación que guarda automáticamente los datos en el navegador (`localStorage`) y permite pulsar **"Copiar resumen de validación"**.

Si quieres recibir automáticamente en tu correo las respuestas de personas externas que prueben tu enlace de GitHub Pages:
1. Crea una cuenta gratuita en [https://formspree.io](https://formspree.io) y crea un formulario nuevo.
2. Copia la URL que te da Formspree (por ejemplo: `https://formspree.io/f/xwkzabcd`).
3. Abre el archivo `js/app.js` (puedes editarlo incluso directamente en GitHub haciendo clic en el lápiz ✏️) y pega esa URL en la línea:
   ```javascript
   const FORM_ENDPOINT_URL = "https://formspree.io/f/xwkzabcd";
   ```
4. Guarda los cambios (**Commit changes**). A partir de ese momento, cada validación que envíe un usuario llegará directamente a tu panel de Formspree.
