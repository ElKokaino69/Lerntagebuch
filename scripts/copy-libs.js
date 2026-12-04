// Kopiert JSZip nach www/lib (kein Bundler nötig)
const fs = require('fs'), path = require('path');
const out = path.join(__dirname, '..', 'www', 'lib');
fs.mkdirSync(out, { recursive: true });
for (const f of ['jszip/dist/jszip.min.js'])
  fs.copyFileSync(path.join(__dirname, '..', 'node_modules', f), path.join(out, path.basename(f)));
console.log('Bibliotheken nach www/lib kopiert.');
