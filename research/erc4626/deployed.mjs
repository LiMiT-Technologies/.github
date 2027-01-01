// Optional adapter for a locally saved copy of the public, versioned BTCMox module.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const expected = '4a13250f36d352b732452f15fa958ea5d052cc9e133b502c3337b4ac66e516de';

export async function loadCalculator(path) {
  const bytes = readFileSync(path);
  const digest = createHash('sha256').update(bytes).digest('hex');
  assert.equal(digest, expected, 'Unexpected BTCMox module. Review the new release before using it.');

  // Import the same bytes we checked. This version has no imports or network calls.
  const module = await import('data:text/javascript;base64,' + bytes.toString('base64'));
  const tool = module.FRONTIER_DEFI_BY_SLUG['erc4626-withdraw-rounding-calculator'];
  return input => {
    const { metrics } = tool.calculate(input);
    return metrics.map(metric => {
      assert.ok(Number.isSafeInteger(metric.value));
      return BigInt(metric.value);
    });
  };
}
