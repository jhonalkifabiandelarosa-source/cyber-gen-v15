# CYBER-GEN V15.2
IA creada por el **Ing. Jhonarky Fabián**.

Chat con IA (Google Gemini), gráficos con Chart.js, voz (STT/TTS), memoria en el navegador y exportación de sesión.

---

## 1. Obtener tu API Key de Google Gemini (gratis)

1. Entra a https://aistudio.google.com
2. Inicia sesión con tu cuenta de Google.
3. Click en **"Get API key"** (o "Obtener clave de API").
4. Crea una clave nueva y cópiala (empieza con `AIza...`).

Guárdala, la vas a usar en el paso 3.

---

## 2. Probarlo en tu computadora (opcional pero recomendado)

Necesitas [Node.js](https://nodejs.org) instalado (versión 18 o superior).

```bash
# 1. Instala las dependencias
npm install

# 2. Copia el archivo de ejemplo de variables de entorno
cp .env.example .env

# 3. Abre el archivo .env y pega tu API key así:
# VITE_GEMINI_API_KEY=AIzaSy...tu_clave...

# 4. Levanta el proyecto en modo desarrollo
npm run dev
```

Se abrirá en `http://localhost:5173`. Si no pusiste la key en `.env`, la app te va a pedir la clave desde el modal "BYPASS REQUERIDO" y la guarda en el navegador (`localStorage`) — útil para probar rápido, pero cada quien que use tu app tendría que poner su propia clave.

---

## 3. Subir el proyecto a GitHub

```bash
git init
git add .
git commit -m "CYBER-GEN V15.2 - Ing. Jhonarky Fabián"
```

Luego, en GitHub:
1. Crea un repositorio nuevo (vacío, sin README) en https://github.com/new
2. Copia los comandos que GitHub te muestra, algo como:

```bash
git remote add origin https://github.com/TU_USUARIO/TU_REPO.git
git branch -M main
git push -u origin main
```

**Importante:** el archivo `.env` con tu clave real **no se sube** (está en `.gitignore`). Solo se sube `.env.example` como referencia. Así tu API key queda privada.

---

## 4. Desplegar (dos opciones)

⚠️ **Importante — por qué antes daba error al subir a GitHub:** esta app usa Vite, así que **no funciona** si simplemente subes los archivos "tal cual" a un hosting estático (como GitHub Pages sin compilar). Hay que **compilarla primero** (`npm run build`) y publicar la carpeta `dist/` resultante. Las dos opciones de abajo ya lo resuelven.

### Opción A — Vercel (la más simple, recomendada)

1. Entra a https://vercel.com y conéctate con tu cuenta de GitHub.
2. Click en **"Add New..." → "Project"**.
3. Elige el repositorio que acabas de subir.
4. Vercel detecta automáticamente que es un proyecto **Vite** (Build Command: `vite build`, Output Directory: `dist`). Déjalo así.
5. Antes de darle a "Deploy", abre la sección **"Environment Variables"** y agrega:
   - **Name:** `VITE_GEMINI_API_KEY`
   - **Value:** tu clave de Gemini (`AIza...`)
6. Click en **Deploy**.

Cuando termine, Vercel te da una URL pública (algo como `tu-proyecto.vercel.app`) donde la IA ya funciona sola, sin pedirle la clave a quien la use.

### Opción B — GitHub Pages (con GitHub Actions, automático)

Este proyecto ya incluye el archivo `.github/workflows/deploy.yml`, que compila la app automáticamente cada vez que subes cambios a la rama `main` y publica el resultado. Pasos:

1. En tu repositorio en GitHub, ve a **Settings → Secrets and variables → Actions → New repository secret**.
   - **Name:** `VITE_GEMINI_API_KEY`
   - **Secret:** tu clave de Gemini (`AIza...`)
2. Ve a **Settings → Pages** → en "Build and deployment", en **Source**, elige **GitHub Actions**.
3. Haz un `git push` a `main` (o entra a la pestaña **Actions** de tu repo y ejecuta el workflow "Deploy a GitHub Pages" manualmente).
4. Cuando el workflow termine (ícono verde ✅ en la pestaña Actions), tu app queda publicada en:
   `https://TU_USUARIO.github.io/TU_REPO/`

Si antes te daba error al abrir la URL (página en blanco o "404"), era porque faltaba este paso de compilación automática — con el workflow ya no debería pasar.

### Si más adelante cambias la API key
- **Vercel:** Settings → Environment Variables → edita el valor → pestaña Deployments → **Redeploy**.
- **GitHub Pages:** Settings → Secrets and variables → Actions → edita el secreto → vuelve a correr el workflow (push nuevo o "Re-run jobs" en Actions).

---

## 5. Identidad de la IA

El `SYSTEM_PROMPT` dentro de `main.js` ya está configurado para que, si alguien le pregunta "¿quién te creó?", la IA responda que fue creada por el **Ingeniero Jhonarky Fabián**. Aparece también en:
- `<title>` de `index.html`
- El pie de la barra lateral
- La portada de bienvenida ("Bienvenido, Fabián")

---

## Estructura del proyecto

```
├── .github/workflows/deploy.yml   # Publica automáticamente en GitHub Pages
├── index.html                     # Interfaz principal
├── main.js                        # Lógica de la app (chat, voz, gráficos, memoria)
├── style.css                      # Estilos (tema negro con logo multicolor animado)
├── package.json                   # Dependencias (Vite)
├── vite.config.js                 # Configuración de Vite (rutas relativas)
├── .env.example                   # Plantilla de variables de entorno
└── .gitignore
```
