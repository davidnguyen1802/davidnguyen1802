// Checks every card against GitHub's rules for images in a README.
//   node profile/check.mjs
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { XMLValidator } from 'fast-xml-parser';

const dir = fileURLToPath(new URL('./cards/', import.meta.url));
const readme = readFileSync(fileURLToPath(new URL('../README.md', import.meta.url)), 'utf8');
const files = readdirSync(dir).filter((f) => f.endsWith('.svg')).sort();
let failed = 0;
const fail = (f, msg) => {
  failed++;
  console.log(`FAIL ${f}: ${msg}`);
};

for (const f of files) {
  const svg = readFileSync(dir + f, 'utf8');
  const valid = XMLValidator.validate(svg);
  if (valid !== true) fail(f, `not well-formed XML: ${valid.err.msg} (line ${valid.err.line})`);
  if (!/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(svg)) fail(f, 'root is not an <svg> with the SVG namespace');
  if (/<script/i.test(svg)) fail(f, 'contains <script>');
  if (/\son[a-z]+\s*=/i.test(svg)) fail(f, 'contains an event handler attribute');
  if (/:hover/.test(svg)) fail(f, 'uses :hover');
  if (/(?:href|src)\s*=\s*"(?!#|data:)/i.test(svg)) fail(f, 'links to an outside file');
  if (/url\((?!#|data:)/i.test(svg)) fail(f, 'loads an outside url()');
  if (!/@font-face\{font-family:'JBM'[^}]*base64,/.test(svg)) fail(f, 'font is not embedded');
  if (!/prefers-reduced-motion:reduce/.test(svg)) fail(f, 'no reduced-motion rule');
  if (!/<title id="title">[^<]+<\/title>/.test(svg)) fail(f, 'no <title>');
  const kb = Buffer.byteLength(svg) / 1024;
  if (kb > 900) fail(f, `too big (${kb.toFixed(0)} KB)`);
  const twin = f.includes('-light.') ? f.replace('-light.', '-dark.') : f.replace('-dark.', '-light.');
  if (!files.includes(twin)) fail(f, `missing its other theme (${twin})`);
  const used = f.includes('-light.') ? `src="profile/cards/${f}"` : `srcset="profile/cards/${f}"`;
  if (!readme.includes(used)) fail(f, 'not used in README.md');
  console.log(`ok   ${f.padEnd(24)} ${kb.toFixed(1).padStart(6)} KB`);
}
const imgs = readme.match(/<img [^>]*>/g) ?? [];
for (const img of imgs) if (!/ alt="[^"]+"/.test(img)) fail('README.md', `image without alt text: ${img.slice(0, 80)}`);

console.log(failed ? `\n${failed} problem(s).` : `\nAll ${files.length} cards passed; ${imgs.length} README images have alt text.`);
process.exit(failed ? 1 : 0);
