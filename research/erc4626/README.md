# How many shares does an ERC-4626 withdrawal require?

**LiMiT Technologies · Reference model v1.1 · 29 December 2026**

In a vault with 1,000 asset units, 300 share units and no offsets or fees, an owner with three shares can cover a withdrawal of 10 asset units. A request for 11 needs four shares. A generic conversion rounds both requests down to three shares, so it misses the shortfall.

[Source](model.mjs) · [Browser observations](observed.json) · [Tests](model.test.mjs) · [OpenZeppelin comparison](compare.mjs)

This is a separately written implementation of the formulas published by the [BTCMox withdrawal calculator](https://www.btcmox.com/erc4626-withdraw-rounding-calculator/). LiMiT operates BTCMox. The version and date above identify this example. We also checked the actual [deployed browser module](https://www.btcmox.com/assets/frontier-defi.4a13250f36d352b7.js) against the reference and the contract.

## Deployed source and dates

On 29 December 2026 the calculator page selected `erc4626-withdraw-rounding-calculator` through its `data-tool` attribute. The [browser entry point](https://www.btcmox.com/assets/advanced-app.a9a506ac24dcd234.js) imports the [registry](https://www.btcmox.com/assets/tool-registry.a4755f4a30619732.js), which imports the [DeFi module](https://www.btcmox.com/assets/frontier-defi.4a13250f36d352b7.js). In that module, lines 13–14 implement integer rounding and adjusted totals. Search for the calculator slug on line 20 to see the withdrawal, conversion and redemption calculations.

| Public resource | HTTP Last-Modified header in UTC |
| --- | --- |
| [Calculator HTML](https://www.btcmox.com/erc4626-withdraw-rounding-calculator/) | 23 December 2026, 00:05:47 |
| [Calculation module](https://www.btcmox.com/assets/frontier-defi.4a13250f36d352b7.js) | 14 September 2026, 01:04:58 |

These headers describe the files delivered by the server. They do not establish when someone last edited the text or changed a formula. The calculator page had no visible editorial revision date when checked.

The deployed JavaScript applies a safe-integer display limit and can parse form strings. This reference accepts numeric inputs and keeps results as BigInt. The comparisons below use numeric inputs with results in the shared display range.

## Try it locally

Use Node.js 24 from this directory. The model and tests need no packages or network access.

```sh
node --test model.test.mjs
node --input-type=module <<'JS'
import { calculate } from './model.mjs';
const state = { assets: 1000, shares: 300, virtualAssets: 0, virtualShares: 0, owned: 3 };
for (const withdraw of [10, 11]) console.log(withdraw, calculate({ ...state, withdraw }));
JS
```

All inputs use indivisible units. The [public schema](https://www.btcmox.com/api/v1/research/tools/erc4626-withdraw-rounding-calculator) specifies six integers between zero and one trillion. The model rejects a withdrawal above actual assets, ownership above issued shares and ratios with either adjusted total equal to zero. It uses BigInt for products and division.

## Reading the results

Keep the same vault state for all three quotes. Let A and S be the asset and share totals after adding their respective virtual amounts. For a request of W assets and a balance of B shares, the model computes the following quantities.

| Field | Calculation | Unit |
| --- | --- | --- |
| withdrawShares | W × S ÷ A rounded up | Shares required for the exact withdrawal |
| convertedShares | W × S ÷ A rounded down | Shares from a generic conversion |
| redeemAssets | B × A ÷ S rounded down and capped at actual assets | Asset units modeled for the owner's balance |
| covered | B is at least withdrawShares | Balance check only |

The cap is a BTCMox display convention. Real vaults may charge fees or impose account limits, queues or liquidity restrictions. Check the relevant preview and maximum methods on the actual vault. The balance check alone cannot establish that a transaction will succeed.

## How OpenZeppelin changes the example

[OpenZeppelin Contracts 5.4.0](https://github.com/OpenZeppelin/openzeppelin-contracts/blob/v5.4.0/contracts/token/ERC20/extensions/ERC4626.sol#L225-L234) adds one virtual asset and 10 raised to the decimals offset in virtual shares. The default decimals offset of zero therefore adds **one share**. To reproduce an adjusted ratio of 1,000 to 300 under those defaults, use 999 actual asset units and 299 issued share units.

These four scenarios were entered on BTCMox on 29 December 2026. Each uses three owned shares. Each row represents a separate calculation.

| Actual assets / shares | Virtual assets / shares | Requested assets | Shares required | Conversion | Redeemable assets |
| --- | --- | ---: | ---: | ---: | ---: |
| 1,000 / 300 | 0 / 0 | 10 | 3 | 3 | 10 |
| 1,000 / 300 | 0 / 0 | 11 | 4 | 3 | 10 |
| 1,000 / 300 | 1 / 1 | 10 | 4 | 3 | 9 |
| 999 / 299 | 1 / 1 | 11 | 4 | 3 | 10 |

The fifth [recorded case](observed.json) tests a remainder of one at the top of the input range. All 20 captured output values matched the reference model. The observations are a dated sample, with digit separators removed. The offline tests replay them without contacting BTCMox.

## Reproduce the contract comparison

In a disposable copy of this directory, install the pinned packages and run the comparison.

```sh
npm install --ignore-scripts --no-save --no-audit --no-fund @openzeppelin/contracts@5.4.0 solc@0.8.30 @ethereumjs/vm@10.2.0 ethers@6.18.0
node compare.mjs
```

The script compiles a test vault, sets synthetic totals and evaluates the inherited [previewWithdraw, convertToShares and previewRedeem methods](https://github.com/OpenZeppelin/openzeppelin-contracts/blob/v5.4.0/contracts/token/ERC20/extensions/ERC4626.sol#L121-L168) in a local virtual machine. Ten sets of inputs at decimals offsets 0, 1 and 3 produced 90 matching values. This checks the reference arithmetic on the shared set of inputs. It does not audit the deployed website, simulate live transfers or cover fee overrides.

## Check the exact BTCMox code

After installing the comparison dependencies, download the versioned public JavaScript to a temporary file. The [adapter](deployed.mjs) checks its SHA-256 digest before importing those same bytes. It refuses to run a different file.

```sh
curl -fsS https://www.btcmox.com/assets/frontier-defi.4a13250f36d352b7.js -o btcmox-frontier-4a13250f.js
node compare.mjs btcmox-frontier-4a13250f.js
```

The deployed module matched all four displayed quantities in each of the five browser cases. For the 30 synthetic vault states, both the deployed module and the reference matched the contract on all 90 quotes. The zero-offset browser examples exercise a different ratio from the default OpenZeppelin vault. No independent audit or production deployment is implied.

## Proposed page revision

The [page edit](propose-page.mjs) adds a visible revision date, links to the deployed calculation module and the tests, and an example that isolates the effect of virtual offsets. The date **29 December 2026** records this edit to the example. Publication on BTCMox is pending. The calculator logic stays unchanged.

Try the following cases in order. Each starts with 1,000 asset units, 300 issued shares and three shares in the owner's balance. Compare the second and third cases with the first to isolate the effect of each change.

| Open in the calculator | Assets requested | Virtual assets / shares | Shares required | Conversion | Balance covers request |
| --- | ---: | --- | ---: | ---: | --- |
| [Start with zero offsets](https://www.btcmox.com/erc4626-withdraw-rounding-calculator/?example=zero-offsets#inputs=%7B%22assets%22%3A1000%2C%22shares%22%3A300%2C%22virtualAssets%22%3A0%2C%22virtualShares%22%3A0%2C%22withdraw%22%3A10%2C%22owned%22%3A3%7D) | 10 | 0 / 0 | 3 | 3 | Yes |
| [Add one to each total](https://www.btcmox.com/erc4626-withdraw-rounding-calculator/?example=unit-offsets#inputs=%7B%22assets%22%3A1000%2C%22shares%22%3A300%2C%22virtualAssets%22%3A1%2C%22virtualShares%22%3A1%2C%22withdraw%22%3A10%2C%22owned%22%3A3%7D) | 10 | 1 / 1 | 4 | 3 | No |
| [Request one more asset instead](https://www.btcmox.com/erc4626-withdraw-rounding-calculator/?example=eleven-assets#inputs=%7B%22assets%22%3A1000%2C%22shares%22%3A300%2C%22virtualAssets%22%3A0%2C%22virtualShares%22%3A0%2C%22withdraw%22%3A11%2C%22owned%22%3A3%7D) | 11 | 0 / 0 | 4 | 3 | No |

The calculator reads shared inputs when the page loads. Each link above uses a distinct example name so switching cases in the same tab loads the new values. If you paste a different input fragment onto an already open calculator URL, reload the page before reading the result.

### Preview the HTML and Markdown together

Run these commands in this directory with Node.js 24 and curl. They create local files only. The script checks both input files against the reviewed snapshots and requires a new output directory. If either page has changed, review the new version and apply the edits to its source.

```sh
work=$(mktemp -d)
url=https://www.btcmox.com/erc4626-withdraw-rounding-calculator/
curl -fsS "$url" -o "$work/index.html"
curl -fsS "${url}index.md" -o "$work/index.md"
node propose-page.mjs "$work" "$work/preview"
BTCMOX_PAGE_DIR="$work" node --test model.test.mjs page.test.mjs
```

The two files in `$work/preview` use the site's existing assets. Preview them at the calculator path in a staging build. If the site generates these files, carry the edits into the generator so they survive a rebuild. Check the visible date, both links and the two offset results on the public page after release.

## Revision history

- **29 December 2026 · Page proposal.** Added the example, dated HTML and Markdown edits, and [checks for both formats](page.test.mjs).

- **29 December 2026 · v1.1.** Added the public import chain, observed HTTP dates and a direct comparison using the deployed module.

- **29 December 2026 · v1.** Published the integer model, five browser cases, boundary tests and a comparison with OpenZeppelin Contracts 5.4.0. See the [ERC-4626 specification](https://eips.ethereum.org/EIPS/eip-4626#security-considerations) for rounding guidance.
