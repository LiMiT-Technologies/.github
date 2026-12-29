// Optional local comparison. No RPC, wallet, or token transfers.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createVM } from '@ethereumjs/vm';
import { getBytes, Interface } from 'ethers';
import solc from 'solc';
import { calculate } from './model.mjs';
import { loadCalculator } from './deployed.mjs';

const deployed = process.argv[2] ? await loadCalculator(process.argv[2]) : null;
if (deployed) {
  const observations = JSON.parse(readFileSync(new URL('./observed.json', import.meta.url), 'utf8'));
  for (const { input, display } of observations) {
    const expected = [display.withdrawShares, display.convertedShares, display.extraShares, display.redeemAssets];
    assert.deepEqual(deployed(input).map(String), expected, JSON.stringify(input));
  }
  console.log('The deployed module matched all four browser outputs in each of the five examples.');
}

// Only the vault state is synthetic. All three quotes come from ERC4626.
const source = `// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;
import {ERC4626, ERC20, IERC20} from "@openzeppelin/contracts/token/ERC20/extensions/ERC4626.sol";

contract MockVault is ERC4626 {
    uint256 private assets;
    uint256 private shares;
    uint8 private offset;

    constructor() ERC20("Mock", "M") ERC4626(IERC20(address(0))) {}
    function totalAssets() public view override returns (uint256) { return assets; }
    function totalSupply() public view override(ERC20, IERC20) returns (uint256) { return shares; }
    function _decimalsOffset() internal view override returns (uint8) { return offset; }

    function quote(uint256 a, uint256 s, uint8 d, uint256 requested, uint256 owned)
        external returns (uint256, uint256, uint256)
    {
        (assets, shares, offset) = (a, s, d);
        return (previewWithdraw(requested), convertToShares(requested), previewRedeem(owned));
    }
}`;

const read = path => readFileSync(new URL(import.meta.resolve(path)), 'utf8');
assert.equal(JSON.parse(read('@openzeppelin/contracts/package.json')).version, '5.4.0');
const output = JSON.parse(solc.compile(JSON.stringify({
  language: 'Solidity',
  sources: { 'MockVault.sol': { content: source } },
  settings: { outputSelection: { '*': { MockVault: ['abi', 'evm.bytecode.object'] } } },
}), { import: path => ({ contents: read(path) }) }));
for (const error of output.errors ?? []) {
  if (error.severity === 'error') throw Error(error.formattedMessage);
}
const { abi, evm } = output.contracts['MockVault.sol'].MockVault;
const iface = new Interface(abi);
const vm = await createVM();
const deployment = await vm.evm.runCall({ data: getBytes('0x' + evm.bytecode.object) });
assert.ifError(deployment.execResult.exceptionError);
const to = deployment.createdAddress;
assert.ok(to);

const cases = [
  // assets, shares, requested assets, owned shares
  [0, 0, 0, 0],
  [0, 3, 0, 3],
  [7, 0, 7, 0],
  [3, 2, 2, 1],
  [999, 299, 10, 3],
  [999, 299, 11, 3],
  [1000, 300, 10, 3],
  [1000, 300, 11, 3],
  [1e12, 1e12, 1e12, 1e12],
  [1e12, 1e12 - 1, 1e12, 1e12 - 1],
];
let checked = 0;
for (const offset of [0, 1, 3]) {
  for (const [assets, shares, withdraw, owned] of cases) {
    const input = { assets, shares, withdraw, owned, virtualAssets: 1, virtualShares: 10 ** offset };
    const data = getBytes(iface.encodeFunctionData('quote', [assets, shares, offset, withdraw, owned]));
    const { execResult } = await vm.evm.runCall({ to, data });
    assert.ifError(execResult.exceptionError);
    const quotes = iface.decodeFunctionResult('quote', execResult.returnValue);
    const { withdrawShares, convertedShares, redeemAssets } = calculate(input);
    assert.deepEqual([withdrawShares, convertedShares, redeemAssets], [...quotes], JSON.stringify(input));
    if (deployed) {
      const [burn, conversion, extra, redemption] = deployed(input);
      assert.deepEqual([burn, conversion, redemption], [...quotes], JSON.stringify(input));
      assert.equal(extra, burn - conversion);
    }
    checked++;
  }
}
console.log(`${checked} scenarios matched all three OpenZeppelin Contracts 5.4.0 quotes.`);
if (deployed) console.log('The deployed module also matched all three contract quotes for every scenario.');
