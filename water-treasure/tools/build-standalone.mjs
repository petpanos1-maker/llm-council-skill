/* Φτιάχνει ΕΝΑ αυτόνομο αρχείο HTML με τα πάντα μέσα (στυλ, κώδικας,
   δεδομένα, εικόνες ως data URI), ώστε να ανοίγει με διπλό κλικ ή να
   ανεβαίνει κάπου χωρίς server.

   Χρήση:  node tools/build-standalone.mjs [έξοδος.html]
   Από τον φάκελο water-treasure/                                        */

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = process.argv[2] || join(root, 'dist', 'thisavros-tou-nerou.html');
const read = (p) => readFileSync(join(root, p), 'utf8');

/* Εικόνες → data URI, ώστε να μη ζητιέται τίποτα από τον δίσκο */
const IMAGES = [
  'assets/items/steam-bottle.svg',
  'assets/items/option-steam.svg',
  'assets/items/option-vanish.svg',
  'assets/items/option-ice.svg',
  'assets/map/map-piece-evaporation.svg',
];
const dataUri = (p) =>
  `data:image/svg+xml;base64,${Buffer.from(read(p), 'utf8').toString('base64')}`;

/* Δεδομένα που κανονικά έρχονται με fetch */
const EMBED = {
  'data/stations.json': read('data/stations.json'),
  'data/station1.json': read('data/station1.json'),
  'data/station2.json': read('data/station2.json'),
  'assets/map/map.svg': read('assets/map/map.svg'),
};

const html = read('index.html');
const css = read('css/style.css');
const cartoonJs = read('js/cartoon.js').replace(/^export /m, '');
const appJs = read('js/app.js').replace(/^import .*\n/m, '');

const body = html.split('<body>')[1].split('</body>')[0]
  .replace(/<script[\s\S]*?<\/script>/g, '');

let page = `<title>Ο Θησαυρός του Νερού</title>
<style>
${css}
</style>

${body}

<script>
// ── Ενσωματωμένα δεδομένα: αντικαθιστούν τα αρχεία που θα ζητούσε το fetch ──
const EMBEDDED = ${JSON.stringify(EMBED)};
const realFetch = window.fetch.bind(window);
window.fetch = (url, options) => {
  const key = String(url).replace(/^\\.?\\//, '').split('?')[0];
  if (key in EMBEDDED) {
    return Promise.resolve(new Response(EMBEDDED[key], {
      status: 200,
      headers: { 'Content-Type': key.endsWith('.json') ? 'application/json' : 'image/svg+xml' },
    }));
  }
  return realFetch(url, options);
};

${cartoonJs}

${appJs}
</script>`;

// Τα <img src="assets/..."> γίνονται data URI
for (const image of IMAGES) {
  if (!existsSync(join(root, image))) continue;
  page = page.split(image).join(dataUri(image));
}

writeFileSync(out, page, 'utf8');
console.log(`Έτοιμο: ${out}  (${(page.length / 1024).toFixed(0)} KB)`);
