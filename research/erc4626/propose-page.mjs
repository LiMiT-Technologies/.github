// One editorial revision of two specific public files. No downloads or publishing.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [, , input, output] = process.argv;
if (!input || !output || process.argv.length !== 4) {
  throw new Error('Usage: node propose-page.mjs INPUT_DIRECTORY NEW_OUTPUT_DIRECTORY');
}

function original(filename, expected) {
  const bytes = readFileSync(join(input, filename));
  if (createHash('sha256').update(bytes).digest('hex') !== expected) {
    throw new Error(filename + ' differs from the reviewed page. Review the current source before editing.');
  }
  return bytes.toString('utf8');
}

const html = original('index.html', '2b4568f4673f179371dcd79371de922fb581f477d2307bf0af2680d0f76e89fd');
const markdown = original('index.md', '1a28787a879661bba8e7bbcf13793dd3f6a048e3e626c8ef9fd1cf5b6bd91ab7');

const source = 'https://www.btcmox.com/assets/frontier-defi.4a13250f36d352b7.js';
const checks = 'https://github.com/LiMiT-Technologies/.github/tree/2f4048db187f1ea8d563d26bebe42354dbe0f30c/research/erc4626';
const date = '29 December 2026';
const example = 'Try changing only the virtual offsets. Enter 1,000 asset units, 300 issued share units, a withdrawal of 10 asset units and a balance of 3 shares. With both offsets at zero, the withdrawal costs exactly 3 shares. Now enter 1 for each offset. The calculation becomes 10 × 301 ÷ 1,001. It rounds up to 4 shares for withdrawal and down to 3 for conversion. The same balance now falls one share short.';

const revisedHtml = html
  .replace('<div class="mox-action-bar">',
    `<p>Page revised <time datetime="2026-12-29">${date}</time></p>$&` +
    `<a class="mox-small-button" href="${source}">Calculator source</a>` +
    `<a class="mox-small-button" href="${checks}">Reproducible tests</a>`)
  .replace('</section><section id="section-3">', `<p>${example}</p>$&`);
const revisedMarkdown = markdown
  .replace('## Worked example', `Page revised ${date} · [Calculator source](${source}) · [Reproducible tests](${checks})\n\n$&`)
  .replace('## Interpret the scenarios and limits', `${example}\n\n$&`);

for (const page of [revisedHtml, revisedMarkdown]) {
  if (!page.includes(example) || !page.includes(source) || !page.includes(checks) || !page.includes(date)) {
    throw new Error('Incomplete page revision');
  }
}
mkdirSync(output);
writeFileSync(join(output, 'index.html'), revisedHtml, { flag: 'wx' });
writeFileSync(join(output, 'index.md'), revisedMarkdown, { flag: 'wx' });
