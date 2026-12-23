// Lets Node find three.js in the vendor folder, the way the import map in index.html does in the browser.
import { register } from 'node:module';
const root = new URL('../vendor/', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { const u = s === 'three' ? 'three.module.js' : s.startsWith('three/addons/') ? 'addons/' + s.slice(13) : null; return u ? { url: ${JSON.stringify(root)} + u, shortCircuit: true } : n(s, c); }`));
