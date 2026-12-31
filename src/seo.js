// src/seo.js
// ----------------------------------------------------------------------------
// Título y descripción de cada página, en un solo lugar.
//
// Lo usan dos partes del sitio:
//  - vite.config.js: al compilar, genera una copia de index.html para cada
//    ruta con su propio título, descripción y canonical, para que Google
//    reciba cada página con sus datos y no como copia del inicio.
//  - App.jsx: al navegar dentro del sitio, actualiza esos mismos datos.
//
// Si agregás una página nueva, sumala acá.
// ----------------------------------------------------------------------------

// Dirección principal del sitio (la misma a la que redirige Vercel).
export const SITIO = 'https://www.estudiolopez.ar';

export const SEO_RUTAS = {
  '/': {
    titulo: 'Abogado Juan Fernando López | Sucesiones en toda la Provincia de Buenos Aires',
    descripcion: 'Juan Fernando López, abogado (UNLP), más de 35 años de ejercicio. Sucesiones en toda la Provincia de Buenos Aires, con expediente electrónico y atención personal por WhatsApp y Meet. También jubilaciones y pensiones.',
  },
  '/jubilaciones': {
    titulo: 'Jubilaciones y pensiones en IPS y ANSES | Abogado Juan Fernando López',
    descripcion: 'Trámites de jubilación y pensión ante el IPS y la ANSES, y reclamos de reajuste. Atención personal por WhatsApp y Meet, con seguimiento online del trámite.',
  },
  '/sucesiones': {
    titulo: 'Sucesiones en la Provincia de Buenos Aires | Abogado Juan Fernando López',
    descripcion: 'Sucesiones testamentarias e intestadas en toda la Provincia de Buenos Aires: declaratoria, inventario, partición e inscripción de bienes. Expediente electrónico y honorarios pactados por escrito.',
  },
  '/civil-y-familia': {
    titulo: 'Derecho civil y familia | Abogado Juan Fernando López',
    descripcion: 'Divorcios, cuota alimentaria, régimen de comunicación, contratos, daños y perjuicios y desalojos. Atención personal por WhatsApp y Meet.',
  },
  '/empresas': {
    titulo: 'Asesoramiento legal para empresas y PyMEs | Abogado Juan Fernando López',
    descripcion: 'Asesoramiento jurídico permanente para empresas, PyMEs y emprendedores, con abono mensual adaptado a la escala de cada empresa.',
  },
  '/como-trabajo': {
    titulo: 'Cómo trabajo | Abogado Juan Fernando López',
    descripcion: 'Cómo consultar: escribime por WhatsApp con una breve descripción de tu caso y coordinamos una reunión por Meet. Atención personal, sin intermediarios.',
  },
  '/quien-soy': {
    titulo: 'Quién soy | Abogado Juan Fernando López',
    descripcion: 'Juan Fernando López, abogado (UNLP), matriculado en el Colegio de Abogados de Dolores desde 1989. Formación, trayectoria y áreas de trabajo.',
  },
  '/novedades': {
    titulo: 'Novedades del Derecho | Abogado Juan Fernando López',
    descripcion: 'Análisis y cambios normativos en familia, laboral, sucesiones y civil, comentados desde la práctica profesional.',
  },
  '/blog': {
    titulo: 'Blog | Abogado Juan Fernando López',
    descripcion: 'Crónicas, recuerdos, reflexiones y opiniones de Juan Fernando López, dentro y fuera de lo profesional.',
  },
  '/contacto': {
    titulo: 'Contacto | Abogado Juan Fernando López',
    descripcion: 'Consultas por WhatsApp al +54 9 221 618-0192, por email o por teléfono. Punta Lara, Ensenada, Provincia de Buenos Aires.',
  },
};
