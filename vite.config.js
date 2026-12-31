import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { SITIO, SEO_RUTAS } from './src/seo.js';

// Escapa texto para usarlo dentro de atributos y etiquetas HTML.
const escapar = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

// Reemplaza en el HTML el título, la descripción, el canonical y las etiquetas
// para redes de la portada por los de una ruta.
export const htmlParaRuta = (html, ruta, { titulo, descripcion }) => {
  const url = SITIO + (ruta === '/' ? '/' : ruta);
  const t = escapar(titulo);
  const d = escapar(descripcion);
  const u = escapar(url);
  return html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${t}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${d}" />`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${u}" />`)
    .replace(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${t}" />`)
    .replace(/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${d}" />`)
    .replace(/<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${u}" />`)
    .replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${t}" />`)
    .replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${d}" />`);
};

// Al terminar la compilación, deja una copia de index.html por ruta
// (dist/sucesiones/index.html, dist/jubilaciones/index.html, etc.).
// Vercel sirve esos archivos antes de aplicar la regla general de vercel.json.
const paginasPorRuta = () => ({
  name: 'paginas-por-ruta',
  apply: 'build',
  closeBundle() {
    const dist = path.resolve('dist');
    const base = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
    for (const [ruta, datos] of Object.entries(SEO_RUTAS)) {
      const html = htmlParaRuta(base, ruta, datos);
      if (ruta === '/') {
        fs.writeFileSync(path.join(dist, 'index.html'), html);
      } else {
        const carpeta = path.join(dist, ruta.replace(/^\//, ''));
        fs.mkdirSync(carpeta, { recursive: true });
        fs.writeFileSync(path.join(carpeta, 'index.html'), html);
      }
    }
  },
});

export default defineConfig({
  plugins: [react(), paginasPorRuta()],
});
