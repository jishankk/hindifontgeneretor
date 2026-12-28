// Regenerate from the repository root when adding Tailwind utilities (Node 20+).
// curl -fsSL https://cdn.tailwindcss.com/3.4.17 -o /tmp/tailwind-3.4.17.js
// node _tools/build-theme.cjs /tmp/tailwind-3.4.17.js
// No JavaScript compiler or extra build step is needed on GitHub Pages.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createHash } = require('node:crypto');

const compiler = fs.readFileSync(process.argv[2], 'utf8');
const expected = '176e894661aa9cdc9a5cba6c720044cbbf7b8bd80d1c9a142a7c24b1b6c50d15';
if (createHash('sha256').update(compiler).digest('hex') !== expected) {
  throw new Error('Unexpected Tailwind compiler. Verify version and source before rebuilding.');
}

const root = path.join(__dirname, '..');
const classes = new Set();
for (const file of fs.readdirSync(root, {recursive:true})) {
  if (!file.endsWith('.html') || file.endsWith('generator-css.html') ||
      /(^|[\\/])(_site|node_modules|vendor|\.git)[\\/]/.test(file)) continue;
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  if (!file.startsWith('_includes') &&
      !source.includes('https://cdn.tailwindcss.com/3.4.17') &&
      !/include generator-css\.html|^layout: font(page|-category)/m.test(source)) continue;
  // Include the static class strings used to build the preview cards in JS.
  const pattern = /(?:\bclass=|className\s*=\s*|classList\.(?:add|remove|toggle)\()["']([^"']+)["']/g;
  for (const match of source.matchAll(pattern)) {
    for (const token of match[1].trim().split(/\s+/)) classes.add(token);
  }
}

const config = {theme:{extend:{
  colors:{brand:{DEFAULT:'#0A6E5A',green:'#0A6E5A',deep:'#064B3E',ink:'#0F1E1A',
    soft:'#33433F',mint:'#EEF5F2',line:'#D9E4E0',gold:'#E9A400'}},
  fontFamily:{sans:['Mukta','system-ui','sans-serif'],
    display:['Eczar','"Noto Serif Devanagari"','Georgia','serif']}
}}};

// The pinned Play compiler accepts a DOM class list. Supply it once at build
// time so visitors do not need to download the compiler or watch DOM mutations.
let sheet, update;
const document = {
  body:null, documentElement:{},
  head:{append(el) { sheet = el; el.isConnected = true; }},
  createElement() { return {}; },
  querySelectorAll(selector) { return selector === '[class]' ? [{classList:[...classes]}] : []; }
};
const context = vm.createContext({
  document, console, TextEncoder, TextDecoder, URL, setTimeout, clearTimeout,
  queueMicrotask, performance,
  MutationObserver:class { constructor(cb) { update ??= cb; } observe() {} }
});
context.window = context.self = context;
vm.runInContext(compiler, context);
vm.runInContext('tailwind.config = ' + JSON.stringify(config), context);
document.body = {};

async function generate() {
  await update([]);
  const css = sheet.textContent;
  if (!css.includes('.font-display{') || !css.includes('.hidden{')) throw new Error('Incomplete CSS');
  const output = '{% raw %}<style>\n/* Compiled by _tools/build-theme.cjs */\n' +
    css + '\n</style>{% endraw %}\n';
  fs.writeFileSync(path.join(root, '_includes/generator-css.html'), output);
}
generate().catch(error => { console.error(error); process.exitCode = 1; });
