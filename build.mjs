import { build } from 'esbuild';
import fs from 'node:fs';
const read = (path) => fs.readFileSync(path, 'utf8');
const data = (file, type) => 'data:' + type + ';base64,' + fs.readFileSync(file).toString('base64');
const { outputFiles } = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  write: false,
  legalComments: 'inline',
  loader: { '.png': 'dataurl' },
});
let css = read('src/ui.css').replace(/FONT\(([^,]+),\s*(\d+)\)/g, (_, font, weight) =>
  data(
    'node_modules/@fontsource/' + font + '/files/' + font + '-latin-' + weight + '-normal.woff2',
    'font/woff2',
  ),
);
const licenses = [
  'three/LICENSE',
  ...['barlow', 'barlow-condensed', 'russo-one'].map((font) => '@fontsource/' + font + '/LICENSE'),
]
  .map((f) => read('node_modules/' + f))
  .join('\n');
fs.writeFileSync(
  'index.html',
  read('src/page.html')
    .replace('/*CSS*/', () => css)
    .replace('/*JS*/', () => outputFiles[0].text)
    .replace('</html>', () => '<!--\n' + licenses.replaceAll('--', '- -') + '\n-->\n</html>'),
);
