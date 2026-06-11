#!/usr/bin/env node
/* validate.js — offline self-test for the seven-PLL site.
   Run from anywhere:  node test/validate.js
   Checks, with no browser and no dependencies:
     1. js/*.js parse (require/syntax).
     2. Engine sanity: jitterRatioTable() returns one finite K per architecture.
     3. Every page's inline <script> runs against the REAL engine (stub Plotly/DOM/
        location/history) with no exception and no non-finite chart data.
     4. Every internal href="*.html" resolves to a file that exists.
     5. Display-math delimiters ($$) are balanced; no architecture-count drift.
   Exits non-zero on any failure (usable in CI / pre-commit).
*/
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process');
const ROOT = path.join(__dirname, '..');
const PLL = require(path.join(ROOT, 'js', 'pll-core.js'));
let failures = 0;
const fail = m => { console.log('  ✗ ' + m); failures++; };
const ok = m => console.log('  ✓ ' + m);

// 1. JS libraries parse
console.log('\n[1] JS libraries parse');
for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js'))) {
  try { cp.execSync('node --check ' + JSON.stringify(path.join(ROOT, 'js', f)), { stdio: 'pipe' }); ok('js/' + f); }
  catch (e) { fail('js/' + f + ' — ' + String(e.stderr || e.message).split('\n')[0]); }
}

// 2. Engine sanity
console.log('\n[2] Engine sanity');
const tbl = PLL.jitterRatioTable({});
if (tbl.length === PLL.ARCHS.length && tbl.every(r => Number.isFinite(r.K) && r.K > 0))
  ok('jitterRatioTable: ' + tbl.length + ' finite K (' + tbl.map(r => r.arch + '=' + r.K.toFixed(2)).join(', ') + ')');
else fail('jitterRatioTable malformed');

// 3. Mocked-browser run of every page's inline scripts
console.log('\n[3] Pages run against the real engine');
const finiteArr = a => !Array.isArray(a) || a.every(v => v === null || typeof v === 'string' || Number.isFinite(v));
function stub(v) {
  const o = { _v: v, _a: 'conv', addEventListener() {}, classList: { toggle() {}, add() {}, remove() {}, contains() { return false; } },
    appendChild() {}, removeChild() {}, getAttribute() { return o._a; }, setAttribute() {}, checked: true, style: {}, querySelectorAll() { return []; } };
  Object.defineProperty(o, 'value', { get: () => o._v, set: x => o._v = x });
  Object.defineProperty(o, 'textContent', { get: () => '', set() {} });
  Object.defineProperty(o, 'innerHTML', { get: () => '', set() {} });
  return o;
}
const pages = fs.readdirSync(ROOT).filter(f => f.endsWith('.html')).sort();
let plots = 0, pageErr = 0, badData = 0;
for (const f of pages) {
  const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
  const inputs = {};
  for (const m of html.matchAll(/<input[^>]*id="([^"]+)"[^>]*value="([^"]*)"/g)) inputs[m[1]] = m[2];
  const stubs = {};
  const document = {
    getElementById: id => stubs[id] || (stubs[id] = stub(inputs[id])),
    querySelectorAll: s => {
      if (/archSeg/.test(s)) return PLL.ARCHS.map(a => { const b = stub(); b._a = a; return b; });
      if (/Seg/.test(s)) return ['reset', 'fir', 'firlow', 'strong'].map(p => { const b = stub(); b._a = p; return b; });
      if (/pre code/.test(s)) return Array.from({ length: 60 }, () => stub());
      return [];
    },
    createElement: () => stub(), addEventListener() {}, body: stub(), readyState: 'complete'
  };
  const vt = (d, t) => { plots++; (t || []).forEach(x => { if (x && (!finiteArr(x.x) || !finiteArr(x.y))) badData++; }); };
  const Plotly = { newPlot: vt, react: vt };
  const PLLCharts = { plot: vt, baseLayout: () => ({}), axis: () => ({}), vline: () => ({}), ann: () => ({}), CONFIG: {}, INK: '', DIM: '', LINE: '', C: PLL.COLORS };
  const location = { hash: '' }, history = { replaceState() {} };
  let code = '';
  for (const m of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) code += '\n;' + m[1];
  try {
    new vm.Script('(function(window,document,Plotly,PLL,PLLCharts,setTimeout,location,history){' + code + '\n})', { filename: f })
      .runInThisContext()(globalThis, document, Plotly, PLL, PLLCharts, setTimeout, location, history);
  } catch (e) { pageErr++; fail(f + ' — ' + e.message.split('\n')[0]); }
}
if (!pageErr) ok(pages.length + ' pages ran, ' + plots + ' charts drawn, no exceptions');
if (badData) fail(badData + ' chart trace(s) had non-finite data'); else ok('all chart data finite');

// 4. Internal links resolve
console.log('\n[4] Internal links resolve');
let broken = 0;
for (const f of pages) {
  const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
  for (const m of html.matchAll(/href="([0-9a-z][0-9a-z.\-]*\.html)"/g))
    if (!fs.existsSync(path.join(ROOT, m[1]))) { broken++; fail(f + ' → ' + m[1]); }
}
if (!broken) ok('all internal page links resolve');

// 5. Math delimiter balance
console.log('\n[5] Display-math delimiters balanced');
let mathBad = 0;
for (const f of pages) {
  let h = fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
  if ((h.match(/\$\$/g) || []).length % 2 !== 0) { mathBad++; fail(f + ' — odd number of $$'); }
}
if (!mathBad) ok('every page has balanced $$');

console.log('\n' + (failures ? '✗ ' + failures + ' FAILURE(S)' : '✓ ALL CHECKS PASSED') +
  '  (' + pages.length + ' pages)');
process.exit(failures ? 1 : 0);
