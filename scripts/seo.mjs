// SEO de D'Neyla Manga.
// Lee la carta (CATS) y las preguntas frecuentes de index.html y genera:
//   - en index.html: canonical, Open Graph absoluto y datos estructurados (bloque <!--seo:head-->)
//   - en index.html: la carta en HTML plano dentro de #grid (bloque <!--seo:carta-->), para quien no ejecuta JavaScript
//   - robots.txt, sitemap.xml y llms.txt
// Netlify lo corre en cada publicación (netlify.toml), así que la carta, los precios y la URL
// se mantienen al día solos. Si cambias precios en index.html no tienes que tocar nada más.
// Para correrlo a mano: node scripts/seo.mjs
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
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
  instagram: 'https://www.instagram.com/dneylamanga',
  // Código de la etiqueta HTML de Google Search Console (solo el valor de content).
  verificacionGoogle: 'yy3Vsp47-DVpVUlfEVqD0nfQM9BL345lshcRB0HVJUU',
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
  sameAs: [NEGOCIO.mapa, NEGOCIO.instagram],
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

const verificacion = NEGOCIO.verificacionGoogle ? `<meta name="google-site-verification" content="${esc(NEGOCIO.verificacionGoogle)}">` : '';
const head = [
  ...(verificacion ? [verificacion] : []),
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

// ---------- páginas de pudines y de postres en Cartagena ----------
// Se generan desde la misma carta, así que precios y productos coinciden siempre con la web.
const cat = id => CATS.find(c => c.id === id);
const porUnidad = sz => Object.keys(sz).every(k => k === 'u');
const ceroPostres = ['Pionono', 'Tres Leches'];
const cero = cat('cero');
const pudinesCero = { ...cero, t: 'Pudines Cero Azúcar', items: cero.items.filter(([n, , sz]) => !porUnidad(sz) && !ceroPostres.includes(n)) };
const postresCero = { ...cero, t: 'Postres Cero Azúcar', items: cero.items.filter(([n, , sz]) => !porUnidad(sz) && ceroPostres.includes(n)) };
const rango = secciones => {
  const p = secciones.flatMap(s => s.items.flatMap(i => Object.values(i[2])));
  return [money(Math.min(...p)), money(Math.max(...p))];
};
const waLink = texto => `${NEGOCIO.whatsapp}?text=${encodeURIComponent(texto)}`;
// Nombres en minúscula salvo la primera letra y las marcas (Oreo).
const frase = n => { const t = n.toLowerCase().replace(/\boreo\b/g, 'Oreo'); return t.charAt(0).toUpperCase() + t.slice(1); };
const sinDe = ['Combinado', 'Chocomaní', 'Red Velvet', 'Choco Arequipe'];
const nombrePudin = n => /^pud[ií]n/i.test(n) ? frase(n) : `Pudín ${sinDe.includes(n) ? '' : 'de '}${n.toLowerCase().replace(/\boreo\b/g, 'Oreo')}`;
const listaNombres = (items, f = n => n) => {
  const ns = items.map(([n]) => f(n).toLowerCase());
  return ns.length > 1 ? `${ns.slice(0, -1).join(', ')} y ${ns.at(-1)}` : ns[0];
};

const pudines = cat('pudines'), postres = cat('postres'), empacados = cat('empacados');
const [pMin, pMax] = rango([pudines]);
const [qMin, qMax] = rango([postres]);
const PAGINAS = [
  {
    slug: 'pudines-cartagena',
    corto: 'Pudines',
    title: "Pudines en Cartagena por libra | D'Neyla Manga",
    description: `Pudines por libra en Cartagena: vainilla, naranja, chocomaní, red velvet, zanahoria, ciruela y más, también sin azúcar. Desde ${pMin}; pide por WhatsApp.`,
    h1: 'Pudines en Cartagena, por libra',
    intro: `En D'Neyla Manga, dentro de ${NEGOCIO.club}, vendemos los pudines de D'Neyla por cuarto, media o una libra. Elige sabor y tamaño, pídelo por WhatsApp con ${anticipacion(pudines)} y recógelo en Manga o recíbelo a domicilio en Cartagena.`,
    secciones: [{ ...pudines, t: 'Pudines por libra' }, pudinesCero],
    nombre: nombrePudin,
    wa: "Hola, quiero pedir un pudín en D'Neyla Manga",
    imagen: 'red-velvet.jpg',
    faqs: [
      ['¿Cuánto cuesta un pudín por libra en D\'Neyla Manga?', `Los pudines van de ${pMin} (¼ de libra) a ${pMax} (1 libra), según el sabor y el tamaño. Arriba está el precio de cada uno.`],
      ['¿Con cuánta anticipación debo pedir el pudín?', `Los pudines se piden con ${anticipacion(pudines)}; los de la línea Cero Azúcar, con ${anticipacion(cero)}. Para Navidad y fin de año conviene encargar con tiempo.`],
      ['¿Hacen domicilios de pudines en Cartagena?', 'Sí. Puedes recoger tu pudín en el punto de Manga o pedirlo a domicilio en Cartagena; el domicilio se cobra aparte.'],
      ['¿Tienen pudines sin azúcar?', `Sí, la línea Cero Azúcar tiene pudines de ${listaNombres(pudinesCero.items)}.`],
      ['¿Cómo puedo pagar?', `${NEGOCIO.pagos.join(', ')}.`],
    ],
  },
  {
    slug: 'postres-cartagena',
    corto: 'Postres',
    title: "Postres en Cartagena: tres leches y más | D'Neyla Manga",
    description: `Postres en Cartagena por cuarto, media o una libra: tres leches, selva negra, napoleón, genovesa y trufa. Salen el mismo día. Recoge en Manga o pide domicilio.`,
    h1: 'Postres en Cartagena, para recoger o a domicilio',
    intro: `Tres leches de fresa, arequipe y chocolate, selva negra, napoleón, genovesa, trufa de chocolate y más, por cuarto, media o una libra. Los postres salen el ${anticipacion(postres)}, en D'Neyla Manga, dentro de ${NEGOCIO.club}. También hay empacados individuales para llevar.`,
    secciones: [{ ...postres, t: 'Postres por libra' }, empacados, postresCero],
    nombre: frase,
    wa: "Hola, quiero pedir un postre en D'Neyla Manga",
    imagen: NEGOCIO.imagen.archivo,
    faqs: [
      ['¿Cuánto cuesta un postre por libra en D\'Neyla Manga?', `Los postres van de ${qMin} (¼ de libra) a ${qMax} (1 libra). Los empacados individuales cuestan desde ${rango([empacados])[0]}.`],
      ['¿Los postres están listos el mismo día?', `Sí, los postres por libra y los empacados salen el ${anticipacion(postres)}. Los de la línea Cero Azúcar se piden con ${anticipacion(cero)}.`],
      ['¿Hacen domicilios de postres en Cartagena?', 'Sí. Puedes recogerlos en el punto de Manga o pedirlos a domicilio en Cartagena; el domicilio se cobra aparte.'],
      ['¿También hacen tortas personalizadas?', 'Sí, para cumpleaños, bodas, grados, bautizos y baby showers. Se piden con varios días de anticipación y se cotizan por WhatsApp según el diseño.'],
      ['¿Cómo puedo pagar?', `${NEGOCIO.pagos.join(', ')}.`],
    ],
  },
];

const logoChico = ['bcc-marca.png', 'logo-badge.png'].find(f => existsSync(join(ROOT, 'img', f)));
const WA_SVG = (html.match(/<a class="wab"[\s\S]*?<\/a>/) || [''])[0].replace(/^<a[^>]*>/, '').replace(/<\/a>$/, '');
const paginaHtml = p => {
  const url = `${SITE}/${p.slug}/`;
  const otra = PAGINAS.find(o => o !== p);
  const tarjeta = (s, [n, f, sz, g]) => `<article class="it">${f ? `<img src="/img/${esc(f)}" alt="${esc(p.nombre(n))} de D'Neyla" width="400" height="300" loading="lazy" decoding="async">` : ''}<div class="itb"><h3>${esc(p.nombre(n))}</h3>${g ? `<p class="g">${esc(g)}</p>` : ''}<ul>${sizes(sz).map(k => `<li><span>${esc(SZ[k])}</span><b>${money(sz[k])}</b></li>`).join('')}</ul><a class="ped" href="${esc(waLink(`Hola, quiero pedir ${p.nombre(n)} en D'Neyla Manga`))}" target="_blank" rel="noopener">Pedir por WhatsApp</a></div></article>`;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': url, url, name: p.title, description: p.description, inLanguage: 'es-CO', isPartOf: { '@id': `${SITE}/#web` }, about: { '@id': `${SITE}/#negocio` }, primaryImageOfPage: img(p.imagen) },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: NEGOCIO.nombre, item: `${SITE}/` }, { '@type': 'ListItem', position: 2, name: p.h1, item: url }] },
      {
        '@type': 'Menu', '@id': `${url}#carta`, name: p.h1, inLanguage: 'es-CO',
        hasMenuSection: p.secciones.map(s => ({
          '@type': 'MenuSection', name: s.t, description: s.note,
          hasMenuItem: s.items.map(([n, f, sz]) => ({ '@type': 'MenuItem', name: p.nombre(n), ...(f ? { image: img(f) } : {}), offers: sizes(sz).map(k => ({ '@type': 'Offer', name: SZ[k], price: String(Math.round(sz[k] * 1000)), priceCurrency: 'COP' })) })),
        })),
      },
      { '@type': 'FAQPage', '@id': `${url}#preguntas`, mainEntity: p.faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      { ...negocio, hasMenu: undefined },
    ],
  };
  return `<!DOCTYPE html>
<html lang="es-CO">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<meta name="theme-color" content="#46211f">
${verificacion}
<link rel="canonical" href="${url}">
<link rel="icon" type="image/png" href="/img/favicon.png">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:image" content="${img(p.imagen)}">
<meta property="og:locale" content="es_CO">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800&display=swap" rel="stylesheet">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
<style>
:root{--bg:#fff;--cream:#fff3dc;--choco:#46211f;--ink:#3b2a28;--mute:#7c6965;--line:#f0e4d6;--rose:#b9465f;--rosebg:#fbe4e7;--f:'Nunito',system-ui,sans-serif}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:400 16px/1.6 var(--f);-webkit-font-smoothing:antialiased}
a{color:inherit}img{display:block;max-width:100%;height:auto}
.wrap{max-width:1140px;margin:0 auto;padding:0 max(5vw,16px)}
.top{background:var(--cream);position:sticky;top:0;z-index:10;border-bottom:1px solid var(--line)}.top .wrap{display:flex;align-items:center;gap:14px;min-height:72px;flex-wrap:wrap}
.top .logo{width:56px;height:56px;border-radius:50%;overflow:hidden;flex:none}.top nav{margin-left:auto;display:flex;gap:18px;flex-wrap:wrap;font-weight:700;font-size:15px}.top nav a{text-decoration:none;color:var(--choco)}
.pill{display:inline-flex;align-items:center;gap:8px;min-height:46px;padding:0 22px;border-radius:999px;font-weight:700;font-size:15px;text-decoration:none;background:var(--rose);color:#fff;border:0}
.pill.alt{background:transparent;color:var(--choco);border:1.5px solid var(--choco)}
.hero{background:var(--cream);padding:clamp(28px,5vw,64px) 0 clamp(36px,6vw,72px)}.hero .wrap{display:grid;gap:28px;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);align-items:center}
.hero h1{font:800 clamp(34px,5vw,58px)/1.05 var(--f);color:var(--choco);margin:0 0 14px;letter-spacing:-.015em}.hero p{font-size:18px;color:var(--mute);margin:0 0 22px;max-width:56ch}
.hero .cta{display:flex;gap:10px;flex-wrap:wrap}.hero img{border-radius:28px;aspect-ratio:4/3;object-fit:cover;width:100%}
.crumbs{font-size:14px;color:var(--mute);margin:0 0 12px}.crumbs a{color:var(--rose)}
h2{font:800 clamp(28px,3.4vw,40px)/1.1 var(--f);color:var(--choco);margin:0 0 8px}
section.cat{padding:clamp(36px,5vw,64px) 0 0}.cat>.wrap>p{color:var(--mute);margin:0 0 22px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:18px}
.it{background:#fff;border:1px solid var(--line);border-radius:20px;overflow:hidden;display:flex;flex-direction:column}.it img{aspect-ratio:4/3;object-fit:cover;width:100%}
.itb{padding:16px 18px 18px;display:flex;flex-direction:column;flex:1}.itb h3{font:800 20px/1.2 var(--f);color:var(--choco);margin:0 0 4px}.itb .g{margin:0 0 6px;font-size:14px;color:var(--mute)}
.itb ul{list-style:none;margin:6px 0 14px;padding:0}.itb li{display:flex;justify-content:space-between;padding:6px 0;border-top:1px solid var(--line);font-size:15px}.itb li b{color:var(--choco)}
.ped{margin-top:auto;align-self:flex-start;font-weight:700;font-size:14px;color:var(--rose);text-decoration:none;border-bottom:1.5px solid currentColor}
.box{background:var(--cream);border-radius:28px;padding:clamp(24px,4vw,44px);margin-top:clamp(40px,6vw,72px)}
.steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px;margin:18px 0 0;padding:0;list-style:none;counter-reset:s}
.steps li{background:#fff;border-radius:18px;padding:18px 20px;counter-increment:s}.steps li::before{content:counter(s);display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:var(--rosebg);color:var(--rose);font-weight:800;margin-bottom:8px}
details{border-top:1px solid var(--line);padding:14px 0}details:last-child{border-bottom:1px solid var(--line)}summary{cursor:pointer;font-weight:700;color:var(--choco);font-size:17px}details p{margin:8px 0 0;color:var(--ink)}
.faq{padding:clamp(40px,6vw,72px) 0 0}
footer{background:#3e1d1b;color:#e9d6cc;margin-top:clamp(48px,7vw,88px);padding:40px 0 28px}footer .cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:22px}footer h3{color:#fff;margin:0 0 6px;font-size:17px}footer p{margin:0 0 6px}footer a{color:#ffc9d4}
.wab{position:fixed;right:16px;bottom:16px;z-index:39;width:58px;height:58px;border-radius:50%;background:#25d366;color:#fff;display:grid;place-items:center;box-shadow:0 10px 26px rgba(40,15,12,.28)}.wab svg{width:32px;height:32px}
@media(max-width:760px){.hero .wrap{grid-template-columns:minmax(0,1fr)}.top{position:static}.top .wrap{flex-wrap:nowrap;min-height:64px}.top .logo{width:46px;height:46px}.top nav{flex-wrap:nowrap;overflow-x:auto;white-space:nowrap;gap:16px;font-size:14px;scrollbar-width:none;padding:8px 0}.hero{padding-top:20px}}
</style>
</head>
<body>
<header class="top"><div class="wrap"><a class="logo" href="/" aria-label="D'Neyla Manga, inicio">${logoChico ? `<img src="/img/${logoChico}" alt="D'Neyla" width="56" height="56">` : "D'Neyla"}</a><nav aria-label="Principal"><a href="/#carta">Carta completa</a><a href="/${otra.slug}/">${esc(otra.corto)} en Cartagena</a><a href="/#tortas">Tortas por encargo</a><a href="/#visitanos">Dónde estamos</a></nav></div></header>
<main>
<section class="hero"><div class="wrap"><div><p class="crumbs"><a href="/">${esc(NEGOCIO.nombre)}</a> › ${esc(p.corto)} en Cartagena</p><h1>${esc(p.h1)}</h1><p>${esc(p.intro)}</p><div class="cta"><a class="pill" href="${esc(waLink(p.wa))}" target="_blank" rel="noopener">Pedir por WhatsApp</a><a class="pill alt" href="/#carta">Armar mi pedido en la carta</a></div></div><img src="/img/${esc(p.imagen)}" alt="${esc(p.h1)}" width="1100" height="733" fetchpriority="high"></div></section>
${p.secciones.filter(s => s.items.length).map(s => `<section class="cat" id="${esc(s.id)}"><div class="wrap"><h2>${esc(s.t)}</h2><p>${esc(s.note)}</p><div class="grid">${s.items.map(i => tarjeta(s, i)).join('')}</div></div></section>`).join('\n')}
<div class="wrap"><section class="box" aria-labelledby="h-como"><h2 id="h-como">Cómo pedir</h2><ol class="steps"><li>Elige el sabor y el tamaño en esta página o en la <a href="/#carta">carta completa</a>.</li><li>Escríbenos por WhatsApp al <a href="${esc(NEGOCIO.whatsapp)}" target="_blank" rel="noopener">${esc(NEGOCIO.telefonoVisible)}</a> con tu pedido, la fecha y si lo recoges o lo enviamos.</li><li>Te confirmamos disponibilidad, pago y entrega. Recoges en Manga o te lo llevamos a domicilio en Cartagena.</li></ol></section></div>
<section class="faq" aria-labelledby="h-faq"><div class="wrap"><h2 id="h-faq">Preguntas frecuentes</h2>${p.faqs.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div></section>
</main>
<footer><div class="wrap cols"><div><h3>${esc(NEGOCIO.nombre)}</h3><p>${esc(NEGOCIO.calle)}, ${esc(NEGOCIO.ciudad)}</p><p>${esc(NEGOCIO.referencia)}</p><p><a href="${esc(NEGOCIO.mapa)}" target="_blank" rel="noopener">Cómo llegar</a> · <a href="${esc(NEGOCIO.resenas)}" target="_blank" rel="noopener">Déjanos tu reseña</a></p></div><div><h3>Horario</h3><p>${esc(NEGOCIO.horarioTexto)}</p></div><div><h3>Pedidos</h3><p>WhatsApp <a href="${esc(NEGOCIO.whatsapp)}" target="_blank" rel="noopener">${esc(NEGOCIO.telefonoVisible)}</a></p><p>${esc(NEGOCIO.pagos.join(' · '))}</p></div><div><h3>En la web</h3><p><a href="/">Inicio y carta</a></p><p><a href="/pudines-cartagena/">Pudines en Cartagena</a></p><p><a href="/postres-cartagena/">Postres en Cartagena</a></p></div></div></footer>
<a class="wab" href="${esc(waLink(p.wa))}" target="_blank" rel="noopener" aria-label="Escríbenos por WhatsApp al ${esc(NEGOCIO.telefonoVisible)}">${WA_SVG}</a>
</body>
</html>
`;
};
for (const p of PAGINAS) {
  mkdirSync(join(ROOT, p.slug), { recursive: true });
  writeFileSync(join(ROOT, p.slug, 'index.html'), paginaHtml(p));
}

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
${[`${SITE}/`, ...PAGINAS.map(p => `${SITE}/${p.slug}/`)].map(u => `  <url>
    <loc>${u}</loc>
    <lastmod>${lastmod}</lastmod>
  </url>`).join('\n')}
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
${PAGINAS.map(p => `- ${p.h1}: ${SITE}/${p.slug}/`).join('\n')}
- Instagram: ${NEGOCIO.instagram}
- Carta: ${SITE}/#carta
- Tortas por encargo: ${SITE}/#tortas
- Preguntas frecuentes: ${SITE}/#preguntas
- Ubicación y horario: ${SITE}/#visitanos
`;
writeFileSync(join(ROOT, 'llms.txt'), llms);

console.log(`SEO listo para ${SITE}: ${nItems} productos, ${FAQ.length} preguntas, logo ${logo || 'ninguno'}, lastmod ${lastmod}.`);
