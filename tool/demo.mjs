import { readFileSync, writeFileSync } from 'node:fs';
const library = readFileSync('dist/index.js', 'utf8').replace(/^export /gm, '');
const html = readFileSync('tool/demo.html', 'utf8');
writeFileSync('docs/index.html', html.replace('/* LIBRARY */', () => library));
