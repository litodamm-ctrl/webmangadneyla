// SEO de D'Neyla Manga.
// Lee la carta (CATS) y las preguntas frecuentes de index.html y genera:
//   - en index.html: canonical, Open Graph absoluto y datos estructurados (bloque <!--seo:head-->)
//   - en index.html: la carta en HTML plano dentro de #grid (bloque <!--seo:carta-->), para quien no ejecuta JavaScript
//   - robots.txt, sitemap.xml y llms.txt
// Netlify lo corre en cada publicación (netlify.toml), así que la carta, los precios y la URL
// se mantienen al día solos. Si cambias precios en index.html no tienes que tocar nada más.
// Para correrlo a mano: node scripts/seo.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = (process.env.URL || 'https://dneylamanga.netlify.app').replace(/\/+$/, '');

// Datos del punto: los mismos que se ven en la web.
const NEGOCIO = {
  nombre: "D'Neyla Manga",
  // "Dneyla Manga" es el nombre con que aparece la ficha de Google.
  alterno: ['Dneyla Manga', "D'Neyla Repostería · Manga"],
  marca: "D'Neyla",
  descripcion: "Pudines y postres en Cartagena: punto de D'Neyla Repostería en Manga, dentro de Bahía Pádel & Social Club. Pudines por libra, postres tres leches, selva negra y napoleón, línea Cero Azúcar, empacados y tortas por encargo, para recoger en el punto o con domicilio en Cartagena.",
  telefono: '+573010066391',
  telefonoVisible: '+57 301 006 6391',
  whatsapp: 'https://wa.me/573010066391',
  calle: 'Calle 29 #18B-29, Manga',
  referencia: 'Dentro de Bahía Pádel & Social Club, sobre la cuarta avenida, al lado de la veterinaria Mascotas.',
  ciudad: 'Cartagena de Indias',
  region: 'Bolívar',
  pais: 'CO',
  club: 'Bahía Pádel & Social Club',
  // Ficha de Google (Perfil de Empresa) del punto y su ubicación en el mapa.
  mapa: 'https://maps.google.com/?cid=8097514969054158791',
  geo: { lat: 10.4169669, lng: -75.5370548 },
  resenas: 'https://g.page/r/Ccef4T32JmBwEBE/review',
  horario: { dias: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], abre: '10:00', cierra: '19:00' },
  horarioTexto: 'Lunes a sábado, 10:00 a. m. – 7:00 p. m. Domingo cerrado.',
  pagos: ['Nequi', 'Daviplata', 'Transferencia bancaria', 'Efectivo', 'Datáfono', 'Link de pago'],
  imagen: { archivo: '3-leches-fresa.jpg', ancho: 1100, alto: 733, alt: "Tres leches de fresa de D'Neyla" },
};

const htmlPath = join(ROOT, 'index.html');
let html = readFileSync(htmlPath, 'utf8');

// ---------- leer la carta y las preguntas de index.html ----------
const grab = (re, what) => {
  const m = re.exec(html);
  if (!m) throw new Error(`No encontré ${what} en index.html`);
  return new Function(`return (${m[1]});`)();
};
const CATS = grab(/const CATS=(\[[\s\S]*?\]);\s*const GAL=/, 'la carta (const CATS)');
const SZ = grab(/const SZ=(\{[^;]*\});/, 'las presentaciones (const SZ)');
const ORDER = grab(/const ORDER=(\[[^;]*\]);/, 'el orden de presentaciones (const ORDER)');

const decode = s => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
const FAQ = [...html.matchAll(/<details><summary>([\s\S]*?)<\/summary><p>([\s\S]*?)<\/p><\/details>/g)].map(m => ({ q: decode(m[1]), a: decode(m[2]) }));

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = v => '$' + String(Math.round(v * 1000)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const sizes = sz => ORDER.filter(k => k in sz);
const priceLine = sz => sizes(sz).map(k => `${SZ[k]} ${money(sz[k])}`).join(' · ');
const img = f => `${SITE}/img/${f}`;
const allPrices = CATS.flatMap(c => c.items.flatMap(i => Object.values(i[2])));
const priceRange = `${money(Math.min(...allPrices))} – ${money(Math.max(...allPrices))}`;
const nItems = CATS.reduce((a, c) => a + c.items.length, 0);
const anticipacion = c => c.lead === 0 ? 'mismo día, según existencias' : c.lead === 1 ? '1 día de anticipación' : `${c.lead} días de anticipación`;

// El logo que esté publicado (el sello de Bahía Coffee Club si ya se mezcló, si no el de D'Neyla).
const logo = ['bcc-sello.png', 'logo-dneyla.png'].find(f => existsSync(join(ROOT, 'img', f)));

// ---------- datos estructurados ----------
const direccion = {
  '@type': 'PostalAddress',
  streetAddress: NEGOCIO.calle,
  addressLocality: NEGOCIO.ciudad,
  addressRegion: NEGOCIO.region,
  addressCountry: NEGOCIO.pais,
};
const negocio = {
  '@type': 'Bakery',
  '@id': `${SITE}/#negocio`,
  name: NEGOCIO.nombre,
  alternateName: NEGOCIO.alterno,
  brand: { '@type': 'Brand', name: NEGOCIO.marca },
  description: NEGOCIO.descripcion,
  url: `${SITE}/`,
  image: [img(NEGOCIO.imagen.archivo), img('3-leches-chocolate.jpg'), img('dneyla-pedidos-especiales-25.jpg')],
  ...(logo ? { logo: img(logo) } : {}),
  telephone: NEGOCIO.telefono,
  address: direccion,
  hasMap: NEGOCIO.mapa,
  geo: { '@type': 'GeoCoordinates', latitude: NEGOCIO.geo.lat, longitude: NEGOCIO.geo.lng },
  sameAs: [NEGOCIO.mapa],
  containedInPlace: { '@type': 'SportsActivityLocation', name: NEGOCIO.club, address: direccion },
  areaServed: { '@type': 'City', name: NEGOCIO.ciudad },
  openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: NEGOCIO.horario.dias, opens: NEGOCIO.horario.abre, closes: NEGOCIO.horario.cierra }],
  servesCuisine: 'Repostería',
  priceRange,
  currenciesAccepted: 'COP',
  paymentAccepted: NEGOCIO.pagos.join(', '),
  hasMenu: { '@id': `${SITE}/#carta` },
  potentialAction: { '@type': 'OrderAction', target: { '@type': 'EntryPoint', urlTemplate: NEGOCIO.whatsapp } },
};
const carta = {
  '@type': 'Menu',
  '@id': `${SITE}/#carta`,
  name: `Carta de ${NEGOCIO.nombre}`,
  inLanguage: 'es-CO',
  hasMenuSection: CATS.map(c => ({
    '@type': 'MenuSection',
    name: c.t,
    description: c.note,
    hasMenuItem: c.items.map(([n, f, sz]) => ({
      '@type': 'MenuItem',
      name: n,
      ...(f ? { image: img(f) } : {}),
      offers: sizes(sz).map(k => ({ '@type': 'Offer', name: SZ[k], price: String(Math.round(sz[k] * 1000)), priceCurrency: 'COP' })),
    })),
  })),
};
const web = { '@type': 'WebSite', '@id': `${SITE}/#web`, url: `${SITE}/`, name: NEGOCIO.nombre, inLanguage: 'es-CO', publisher: { '@id': `${SITE}/#negocio` } };
const graph = [negocio, carta, web];
if (FAQ.length) graph.push({
  '@type': 'FAQPage',
  '@id': `${SITE}/#preguntas`,
  mainEntity: FAQ.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});
const jsonld = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');

const head = [
  `<link rel="canonical" href="${SITE}/">`,
  `<meta property="og:type" content="website">`,
  `<meta property="og:url" content="${SITE}/">`,
  `<meta property="og:site_name" content="${esc(NEGOCIO.nombre)}">`,
  `<meta property="og:image" content="${img(NEGOCIO.imagen.archivo)}">`,
  `<meta property="og:image:width" content="${NEGOCIO.imagen.ancho}">`,
  `<meta property="og:image:height" content="${NEGOCIO.imagen.alto}">`,
  `<meta property="og:image:alt" content="${esc(NEGOCIO.imagen.alt)}">`,
  `<meta name="twitter:card" content="summary_large_image">`,
  `<script type="application/ld+json">${jsonld}</script>`,
].join('\n');

// ---------- carta en HTML plano (la reemplaza el JavaScript al cargar) ----------
const cartaHtml = `<div class="sc">\n` + CATS.map(c =>
  ` <section><h3>${esc(c.t)}</h3><p>${esc(c.note)}</p><ul>\n` +
  c.items.map(([n, , sz, g]) => `  <li><b>${esc(n)}</b>${g ? ` <small>(${esc(g)})</small>` : ''}: ${esc(priceLine(sz))}</li>`).join('\n') +
  `\n </ul></section>`).join('\n') + `\n</div>`;

// ---------- escribir index.html ----------
const swap = (name, body) => {
  const re = new RegExp(`(<!--seo:${name}-->)[\\s\\S]*?(<!--/seo:${name}-->)`);
  if (!re.test(html)) { console.warn(`Aviso: falta el bloque <!--seo:${name}--> en index.html; no lo actualicé.`); return; }
  html = html.replace(re, (_, a, b) => `${a}\n${body}\n${b}`);
};
swap('head', head);
swap('carta', cartaHtml);
writeFileSync(htmlPath, html);

// ---------- robots.txt ----------
writeFileSync(join(ROOT, 'robots.txt'), `# Buscadores y asistentes de IA pueden leer todo el sitio.
User-agent: *
Allow: /

Sitemap: ${SITE}/sitemap.xml
`);

// ---------- sitemap.xml ----------
let lastmod = new Date().toISOString().slice(0, 10);
try { lastmod = execSync('git log -1 --format=%cs', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || lastmod; } catch { /* sin git: fecha de hoy */ }
writeFileSync(join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE}/</loc>
    <lastmod>${lastmod}</lastmod>
  </url>
</urlset>
`);

// ---------- llms.txt ----------
const llms = `# ${NEGOCIO.nombre}

> ${NEGOCIO.descripcion}

## Dónde
${NEGOCIO.calle}, ${NEGOCIO.ciudad}, ${NEGOCIO.region}, Colombia.
${NEGOCIO.referencia}
Mapa: ${NEGOCIO.mapa}

## Horario
${NEGOCIO.horarioTexto}

## Pedidos
- WhatsApp: ${NEGOCIO.telefonoVisible} (${NEGOCIO.whatsapp})
- Entrega: recogida en el punto de Manga o domicilio en Cartagena (el domicilio se cobra aparte).
- Pagos: ${NEGOCIO.pagos.join(', ')}.
- Reseñas en Google: ${NEGOCIO.resenas}

## Anticipación
${CATS.filter(c => c.one).map(c => `- ${c.t}: ${anticipacion(c)}.`).join('\n')}
- Tortas personalizadas (cumpleaños, bodas, grados, baby showers, bautizos): con varios días de anticipación; se cotizan según el diseño.

## Carta (${nItems} productos, precios en pesos colombianos)
${CATS.map(c => `### ${c.t}\n${c.note}\n${c.items.map(([n, , sz, g]) => `- ${n}${g ? ` (${g})` : ''}: ${priceLine(sz)}`).join('\n')}`).join('\n\n')}

## Preguntas frecuentes
${FAQ.map(f => `### ${f.q}\n${f.a}`).join('\n\n')}

## Páginas
- Inicio: ${SITE}/
- Carta: ${SITE}/#carta
- Tortas por encargo: ${SITE}/#tortas
- Preguntas frecuentes: ${SITE}/#preguntas
- Ubicación y horario: ${SITE}/#visitanos
`;
writeFileSync(join(ROOT, 'llms.txt'), llms);

console.log(`SEO listo para ${SITE}: ${nItems} productos, ${FAQ.length} preguntas, logo ${logo || 'ninguno'}, lastmod ${lastmod}.`);
