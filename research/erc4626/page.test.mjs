import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { calculate } from './model.mjs';

const script = fileURLToPath(new URL('propose-page.mjs', import.meta.url));
const build = (input, output) =>
  execFileSync(process.execPath, [script, input, output], { stdio: 'pipe' });

function temporary(t) {
  const root = mkdtempSync(join(tmpdir(), 'erc4626-page-'));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  return root;
}

test('the example changes only the two virtual amounts', () => {
  const state = { assets: 1000, shares: 300, withdraw: 10, owned: 3 };
  for (const offset of [0, 1]) {
    const quote = calculate({ ...state, virtualAssets: offset, virtualShares: offset });
    assert.equal(quote.withdrawShares, offset ? 4n : 3n);
    assert.equal(quote.convertedShares, 3n);
    assert.equal(quote.covered, offset === 0);
  }
});

test('guide links open distinct documents and reproduce the recorded scenarios', () => {
  const guide = readFileSync(new URL('README.md', import.meta.url), 'utf8');
  const observations = JSON.parse(readFileSync(new URL('observed.json', import.meta.url), 'utf8'));
  const links = [...guide.matchAll(/\]\((https:[^\s)]+#inputs=[^\s)]+)\)/g)].map(match => new URL(match[1]));
  assert.equal(links.length, 3);
  const documents = new Set();
  for (const [index, link] of links.entries()) {
    assert.equal(link.origin + link.pathname, 'https://www.btcmox.com/erc4626-withdraw-rounding-calculator/');
    const input = JSON.parse(decodeURIComponent(link.hash.slice('#inputs='.length)));
    assert.deepEqual(input, observations[[0, 2, 1][index]].input);
    // Changing only the fragment can leave the previous result on screen.
    documents.add(link.search);
  }
  assert.equal(documents.size, links.length);
});

test('refuse an unrelated input before writing anything', t => {
  const root = temporary(t);
  const output = join(root, 'proposal');
  writeFileSync(join(root, 'index.html'), '<h1>Another page</h1>');
  assert.throws(() => build(root, output), /index.html differs/);
  assert.equal(existsSync(output), false);
});

const input = process.env.BTCMOX_PAGE_DIR;
test('only insert the dated source links and offset example in both formats', {
  skip: input ? false : 'Set BTCMOX_PAGE_DIR to the reviewed HTML and Markdown directory'
}, t => {
  const root = temporary(t);
  const output = join(root, 'proposal');
  build(input, output);
  for (const name of ['index.html', 'index.md']) {
    const before = readFileSync(join(input, name), 'utf8');
    const after = readFileSync(join(output, name), 'utf8');
    for (const text of ['Page revised', '29 December 2026', 'Calculator source', 'Reproducible tests',
      '10 × 301 ÷ 1,001', 'frontier-defi.4a13250f36d352b7.js', '2f4048db187f1ea8d563d26bebe42354dbe0f30c']) {
      assert.equal(after.split(text).length, 2, text);
    }
    const clean = name === 'index.html'
      ? after.replace(/<p>Page revised <time datetime="2026-12-29">.*?<\/p>/, '')
             .replace(/<a class="mox-small-button" href="[^"]+">(Calculator source|Reproducible tests)<\/a>/g, '')
             .replace(/<p>Try changing only .*?<\/p>/, '')
      : after.replace(/Page revised .*?\n\n/, '').replace(/Try changing only .*?\n\n/, '');
    assert.equal(clean, before);
  }
  assert.throws(() => build(input, output), /EEXIST/);
  assert.throws(() => build(output, join(root, 'duplicate')), /index.html differs/);
  writeFileSync(join(root, 'index.html'), readFileSync(join(input, 'index.html')));
  writeFileSync(join(root, 'index.md'), 'Newer edition');
  assert.throws(() => build(root, join(root, 'mixed')), /index.md differs/);
  assert.equal(existsSync(join(root, 'mixed')), false);
});
