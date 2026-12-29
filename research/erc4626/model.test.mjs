import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calculate } from './model.mjs';

const example = {
  assets: 1000, shares: 300, virtualAssets: 0, virtualShares: 0, withdraw: 10, owned: 3
};

test('the published default example has a one-to-one ratio', () => {
  assert.deepEqual(calculate({ ...example, shares: 1000, withdraw: 7, owned: 100 }),
    { withdrawShares: 7n, convertedShares: 7n, redeemAssets: 100n, covered: true });
});

test('one additional asset unit crosses the balance boundary at unchanged supply', () => {
  assert.deepEqual(calculate(example),
    { withdrawShares: 3n, convertedShares: 3n, redeemAssets: 10n, covered: true });
  assert.deepEqual(calculate({ ...example, withdraw: 11 }),
    { withdrawShares: 4n, convertedShares: 3n, redeemAssets: 10n, covered: false });
});

test('one virtual asset and one virtual share change both results', () => {
  assert.deepEqual(calculate({ ...example, virtualAssets: 1, virtualShares: 1 }),
    { withdrawShares: 4n, convertedShares: 3n, redeemAssets: 9n, covered: false });
});

test('the zero request and the published three-asset example', () => {
  const small = { ...example, assets: 3, shares: 2, owned: 1, withdraw: 2 };
  assert.deepEqual(calculate(small),
    { withdrawShares: 2n, convertedShares: 1n, redeemAssets: 1n, covered: false });
  assert.deepEqual(calculate({ ...small, withdraw: 0, owned: 0 }),
    { withdrawShares: 0n, convertedShares: 0n, redeemAssets: 0n, covered: true });
});

test('the BTCMox display caps redemption at actual assets', () => {
  const result = calculate({ ...example, virtualAssets: 500, owned: 300 });
  assert.equal(result.redeemAssets, 1000n);
});

test('a remainder of one survives a product larger than the safe integer range', () => {
  const result = calculate({ ...example, assets: 1e12, shares: 1e12 - 1, withdraw: 1e12 - 1 });
  assert.equal(result.convertedShares, 999999999998n);
  assert.equal(result.withdrawShares, 999999999999n);
});

test('invalid inputs never produce a quote', () => {
  for (const changes of [{ owned: 301 }, { withdraw: 1001 }, { shares: 0, owned: 0 },
    { assets: 0, withdraw: 0 }, { assets: 1e12 + 1 }, { withdraw: 0.1 }, { owned: -1 },
    { virtualShares: '0' }, { virtualAssets: undefined }, { assets: NaN }, { extra: 1 }]) {
    assert.throws(() => calculate({ ...example, ...changes }));
  }
  assert.throws(() => calculate({}));
  assert.throws(() => calculate(null));
});

test('floor and ceiling bracket every small ratio, and coverage agrees with redemption', () => {
  for (let assets = 1; assets <= 12; assets++) {
    for (let shares = 1; shares <= 12; shares++) {
      for (let owned = 0; owned <= shares; owned++) {
        for (let withdraw = 0; withdraw <= assets; withdraw++) {
          const result = calculate({ ...example, assets, shares, owned, withdraw });
          const n = BigInt(withdraw * shares);
          const d = BigInt(assets);
          const { convertedShares: floor, withdrawShares: ceil } = result;
          assert.ok(floor * d <= n && n < (floor + 1n) * d);
          assert.ok((ceil - 1n) * d < n && n <= ceil * d);
          assert.equal(result.covered, BigInt(withdraw) <= result.redeemAssets);
        }
      }
    }
  }
});

test('all four displayed quantities match five recorded browser examples', () => {
  const cases = JSON.parse(readFileSync(new URL('./observed.json', import.meta.url), 'utf8'));
  assert.equal(cases.length, 5);
  for (const { input, display } of cases) {
    const { withdrawShares, convertedShares, redeemAssets } = calculate(input);
    assert.deepEqual({
      withdrawShares: String(withdrawShares),
      convertedShares: String(convertedShares),
      extraShares: String(withdrawShares - convertedShares),
      redeemAssets: String(redeemAssets)
    }, display, JSON.stringify(input));
  }
});
