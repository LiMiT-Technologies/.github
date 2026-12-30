# Bitcoin's 2024 halving: how the sampled fee window changes an electricity threshold

**BTCMox research note · 30 December 2026 · LiMiT S.R.L.**

## Finding

The first ten Bitcoin blocks from height 840,000 contained 181.49600747 BTC in transaction fees; the ten beginning at 840,144 contained 20.04338735 BTC. Subsidy was identical at 3.125 BTC per block in both groups. Fees accounted for 85.31% and 39.08% of the respective combined rewards. In an otherwise identical illustrative mining model, using the first group's mean reward instead of the second group's mean raises the electricity-only threshold by 4.15 times. This is a fixed historical event-window comparison, not a forecast of fees or a profitability claim.

## Data and method

Observed on 30 December 2026 from the Mempool Open Source Project's public [block REST reference](https://mempool.space/docs/api/rest) and two immutable-height query windows ([840009](https://mempool.space/api/v1/blocks/840009), [840153](https://mempool.space/api/v1/blocks/840153)). The API returns 15 blocks per request; select precisely the ten at heights 840000–840009 (including the fourth halving block) and 840144–840153 (the same number 144 heights later, not necessarily exactly a day later). All 20 returned records were non-stale, and reported reward less reported fees equaled 312,500,000 satoshis. Each BTC contains 100,000,000 satoshis. The [Bitcoin Core subsidy calculation](https://github.com/bitcoin/bitcoin/blob/master/src/validation.cpp) and [mainnet consensus parameters](https://github.com/bitcoin/bitcoin/blob/master/src/kernel/chainparams.cpp) establish 210,000-block halvings from an initial 50 BTC, hence 3.125 BTC at height 840,000.

Use integer satoshi sums: fee share = sum of fees / sum of rewards; mean reward = sum of rewards / (10 × 100,000,000). This ratio of sums differs conceptually from the unweighted mean of individual block fee percentages.

| Fixed block sample | Block-header UTC range | Fees (BTC) | Mean fees (BTC/block) | Combined reward (BTC) | Fee share |
|---|---|---:|---:|---:|---:|
| 840000–840009 | 2024-04-20 00:09:27–01:09:47 | 181.49600747 | 18.149600747 | 212.74600747 | 85.31% |
| 840144–840153 | 2024-04-21 01:57:08–03:34:02 | 20.04338735 | 2.004338735 | 51.29338735 | 39.08% |

## Electricity sensitivity (illustration only)

Fix all other inputs at the [BTCMox Bitcoin Mining Break-Even Electricity Calculator](https://www.btcmox.com/mining-break-even-electricity-calculator/)'s illustrative values: 200 TH/s machine, 1,000 EH/s network, USD 80,000 per BTC, 3,500 W at wall, 2% pool fee, 144 expected blocks/day and continuous uptime. Those are model assumptions, **not contemporaneous April 2024 network or price measurements**. Energy = 3.5 × 24 = 84 kWh/day. Net expected daily revenue before electricity and other costs = (200 / (1,000 × 1,000,000)) × 144 × combined BTC reward × 80,000 × 0.98. Electricity-only threshold = revenue / 84.

| Reward input | Reward BTC/block | Model net revenue/day (USD, before operating expenses) | Electricity-only threshold USD/kWh |
|---|---:|---:|---:|
| Subsidy only | 3.125 | 7.0560 | 0.084000 |
| First ten blocks | 21.274600747 | 48.0363 | 0.571861 |
| First window without halving block (9 blocks) | 19.1105991644 | 43.1502 | 0.513693 |
| Ten blocks 144 heights later | 5.129338735 | 11.5816 | 0.137877 |

Live calculator checks on 30 December 2026 using displayed-value precision (21.27 and 5.13 BTC/block; all other inputs unchanged) returned USD 0.5717 and USD 0.1379/kWh respectively, with USD 48.03 and USD 11.58 expected daily revenue and 84 kWh/day; subsidy-only check returned USD 0.084/kWh, USD 7.06, and 84 kWh/day. The calculator is a local-input scenario tool; it does not fetch or forecast these historical block fees.

## Reproduce

Python 3 standard library only. Two public requests, no credentials. Restrict results to the predefined windows, assert non-stale blocks and the subsidy arithmetic, then calculate in decimal arithmetic.

```python
import json
from urllib.request import urlopen
from decimal import Decimal as D

SAT = D(100_000_000)
SUBSIDY = 312_500_000

def get_window(start):
    end = start + 9
    url = f"https://mempool.space/api/v1/blocks/{end}"
    with urlopen(url, timeout=30) as f:
        rows = json.load(f)
    rows = sorted((x for x in rows if start <= x["height"] <= end),
                  key=lambda x: x["height"])
    assert [x["height"] for x in rows] == list(range(start, end + 1))
    assert all(x["stale"] == 0 and
               x["extras"]["reward"] - x["extras"]["totalFees"] == SUBSIDY
               for x in rows)
    return rows

def metrics(rows):
    fees = D(sum(x["extras"]["totalFees"] for x in rows))
    rewards = D(sum(x["extras"]["reward"] for x in rows))
    mean_reward = rewards / (SAT * len(rows))
    net_usd = (D(200) / D(1_000_000_000)) * D(144) * mean_reward * D(80_000) * D("0.98")
    return dict(fees_btc=fees / SAT, reward_btc=rewards / SAT,
                fee_share=fees / rewards, mean_reward=mean_reward,
                revenue_usd=net_usd, usd_kwh=net_usd / D(84))

a, b = get_window(840000), get_window(840144)
for name, rows in [("first", a), ("later", b), ("first excluding halving block", a[1:])]:
    print(name, metrics(rows))
print("threshold ratio", metrics(a)["usd_kwh"] / metrics(b)["usd_kwh"])
```

Source observations (raw integer satoshi values, Unix block header timestamps, chain block hashes). These are provided for independent reproduction without the live endpoint:

```csv
height,timestamp_utc_unix,fees_sats,reward_sats,block_hash
840000,1713571767,3762561499,4075061499,0000000000000000000320283a032748cef8227873ff4872689bf23f1cda83a5
840001,1713571854,448584464,761084464,00000000000000000001b48a75d5a3077913f3f441eb7e08c13c43f768db2463
840002,1713572228,699004535,1011504535,00000000000000000002c0cc73626b56fb3ee1ce605b0ce125cc4fb58775a0a9
840003,1713572633,1606802573,1919302573,00000000000000000001cfe8671cb9269dfeded2c4e900e365fffae09b34b119
840004,1713573202,2400782680,2713282680,000000000000000000028458274b1f458d57d817fdce349e31dd5cb51b277d36
840005,1713574806,2982120140,3294620140,000000000000000000027b0ec0e3acadd018cd19e7dd976602f216a1bc12d079
840006,1713575275,2315610064,2628110064,0000000000000000000098dab8c28e5f20ab1663b8dd6c81bb54bbbcd0ead5ac
840007,1713575347,1768468048,2080968048,000000000000000000030d1455700ec234e4214e75e8e1112632b74febe80c78
840008,1713575380,1218271558,1530771558,00000000000000000001d57c33db2ebb841d806bcf853549d35d852693b9fc2d
840009,1713575387,947395186,1259895186,00000000000000000000c6075e66b667adcdb8935e6d9a877f5cf140c806ae87
840144,1713664628,128431185,440931185,00000000000000000002eae78d33bc8144817c548d0f0e06215bd173c40544bd
840145,1713664855,138928394,451428394,00000000000000000001765022a494ff750f54c30631445f6da95bcbc04f9036
840146,1713664969,118235805,430735805,000000000000000000017c7c3d41ec7aabd23ba6b6432590665e3d3a4d4ada61
840147,1713665244,137925564,450425564,00000000000000000002f50f26e874b65a05701d6d95f7673b542f846345e7ed
840148,1713666852,281907444,594407444,00000000000000000001a0caa1914b5c999666bea3b8a7f6a0b3feefe11b30fd
840149,1713667394,188844538,501344538,0000000000000000000311726e9e39e32ab3ab3828f442d637591f6525772444
840150,1713669398,358353637,670853637,00000000000000000001fd3f1d4331cd4c26a81ae3af46cb8aabe36f26cfe9d4
840151,1713669647,215373749,527873749,0000000000000000000027b57149130812afa66d3a1e2621b48b63c1e515af29
840152,1713670292,252002065,564502065,00000000000000000001ba0f4c070562dcf7c4a2a2f8b15367653d863ce65aa5
840153,1713670442,184336354,496836354,00000000000000000002bc44f1cd2d6bc84b72569adc7a2114c03fe03b275c1e
```

## Limitations and use

This is an illustrative, small historical event comparison: two groups of 10 contiguous blocks, chosen by height around a known halving rather than randomly sampled from a mining period. The event window is not representative of normal fees; the study does not attribute fee changes to the halving, a specific application or a causal event. The sensitivity excluding height 840000 shows that the comparison is not solely driven by the first block, but does not make the groups representative. Block header times are miner-reported, not exact network-arrival times. Explorer values are derived from public chain data and should be checked against a validating full node for independent assurance; the study did not run a full node. Reported reward and fees are treated as the gross available subsidy-plus-fees in these samples. The flat pool fee and theoretical 144-block expectation simplify payout methods, variance, curtailment and actual block counts. Maintenance, hosting, incremental cooling beyond wall-power assumptions, fixed tariffs, taxes, financing and equipment depreciation are excluded. There is no claim of investment returns or operational profitability.

Editorial disclosure: BTCMox is operated by LiMiT S.R.L.; the linked calculator is a first-party educational resource. The observations themselves come from the public Bitcoin blockchain as reported by Mempool.
