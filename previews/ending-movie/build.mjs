import {readFile,writeFile} from 'node:fs/promises';
const here=new URL('./',import.meta.url);
const art=(await readFile(new URL('../../dist/art.js',here),'utf8')).replaceAll('export function ','function ');
const music=(await readFile(new URL('../../dist/music.mjs',here),'utf8')).split('const SETTINGS_KEY=')[0].replaceAll('export const ','const ').replaceAll('export function ','function ');
const fragment=await readFile(new URL('preview.fragment.html',here),'utf8');
const movie=await readFile(new URL('movie.js',here),'utf8');
const html=fragment.replace('<!-- MOVIE_SCRIPT -->',`<script>\n(()=>{\n${art}\n${music}\n${movie}\n})();\n</script>`);
await writeFile(new URL('maou-ending-preview.html',here),html);
console.log(`Built self-contained movie preview: ${Buffer.byteLength(html)} bytes`);
