# How much fee income would offset impermanent loss? An ETH/USD case study

**BTCMox research from LiMiT · December 30, 2026**

In a modeled $10,000 full-range, 50/50 ETH/USD constant-product position, the fee income needed to match holding was **$3.66 at the December 28 close**. It was **$56.18 at the worst observed daily close** and **$92.30 at the most adverse post-entry daily high or low** during the same window. End-of-period comparisons can hide how much the break-even fee hurdle moved during the holding period.

## Observations and assumptions

We retrieved 28 completed daily [Coinbase Exchange ETH-USD candles](https://api.exchange.coinbase.com/products/ETH-USD/candles?granularity=86400&start=2026-12-01T00:00:00Z&end=2026-12-29T00:00:00Z) on December 30, 2026. A candle date denotes the UTC bucket start. We entered at the December 1 bucket close ($1,661.60), excluded the entry day's high and low because they precede the entry, and ended at the December 28 bucket close ($1,572.88). See the [provider's candle schema and time-range rules](https://docs.cdp.coinbase.com/api-reference/exchange-api/rest-api/products/get-product-candles).

The initial hypothetical portfolio is $5,000 of ETH and $5,000 in a stable USD quote asset. The modeled pool rebalances at each mark as if arbitrage had fully aligned its price with the chosen external close or extreme. We mark the original assets on the same basis for the holding comparator. This is a full-range constant-product scenario. See [Uniswap V2's explanation of LP returns](https://developers.uniswap.org/docs/protocols/v2/concepts/understanding-returns).

## Method and results

For price ratio r = mark / entry price and starting value V, holding is worth V × (1 + r) / 2. Pool value before fees is V × sqrt(r). The signed relative difference is pool value divided by holding value minus one. The dollar fee hurdle is holding value minus pool value. It is the additional USD-equivalent fee income needed at the chosen mark with costs set to zero.

| Observation | ETH/USD mark | Holding | Pool before fees | Pool vs. holding | Fee hurdle |
|---|---:|---:|---:|---:|---:|
| December 28 bucket close | $1,572.88 | $9,733.03 | $9,729.37 | −0.0376% | $3.66 |
| December 5 bucket close | $1,328.01 | $8,996.18 | $8,940.00 | −0.6245% | $56.18 |
| December 5 bucket low | $1,240.75 | $8,733.60 | $8,641.30 | −1.0569% | $92.30 |

The displayed hurdles are rounded to cents. At the endpoint the unrounded hurdle is $3.6621, so a $3.66 fee assumption leaves a residual shortfall of about a fifth of a cent. A separately supplied fixed $10 cost raises all three hurdles by $10. These fees are scenario inputs and do not compound.

We verified the endpoint and intraday computations in the [BTCMox impermanent loss calculator](https://www.btcmox.com/impermanent-loss-calculator/). Enter the ratios 0.94660568 and 0.74672003, respectively, and V = $10,000. The endpoint returned −0.04% and a $3.66 gap before fees. The intraday case returned −1.06% and a $92.30 gap.

## Reproduce

This Python 3 example reads the documented public endpoint. It filters the returned candle starts to the intended half-open UTC window and verifies that all 28 are present before constructing the results. The window selection was checked against the public response and the three monetary calculations were reproduced separately in Python.

```python
import json
from datetime import datetime, timezone
from math import sqrt
from urllib.request import urlopen

url = "https://api.exchange.coinbase.com/products/ETH-USD/candles?granularity=86400&start=2026-12-01T00:00:00Z&end=2026-12-29T00:00:00Z"
start = int(datetime(2026, 12, 1, tzinfo=timezone.utc).timestamp())
end = int(datetime(2026, 12, 29, tzinfo=timezone.utc).timestamp())

with urlopen(url, timeout=30) as response:
    raw_candles = json.load(response)
candles = sorted(row for row in raw_candles if start <= row[0] < end)
if [row[0] for row in candles] != list(range(start, end, 86400)):
    raise ValueError("Missing or repeated daily candle")

entry = candles[0][4]
initial = 10_000

def metrics(mark):
    ratio = mark / entry
    hold = initial * (1 + ratio) / 2
    pool = initial * sqrt(ratio)
    return hold, pool, 100 * (pool / hold - 1), hold - pool

closes = [(row[0], row[4]) for row in candles[1:]]
extremes = [(row[0], row[i]) for row in candles[1:] for i in (1, 2)]
worst = lambda marks: min(marks, key=lambda mark: metrics(mark[1])[2])

for name, (timestamp, mark) in [
    ("Endpoint", closes[-1]),
    ("Worst close", worst(closes)),
    ("Worst extreme", worst(extremes)),
]:
    day = datetime.fromtimestamp(timestamp, timezone.utc).date()
    hold, pool, gap_pct, fee_hurdle = metrics(mark)
    print(f"{name}: {day} {mark:.2f} {hold:.2f} {pool:.2f} "
          f"{gap_pct:.4f}% {fee_hurdle:.2f}")
```

## Interpretation

Coinbase ETH/USD candles provide external price marks for a modeled position. The exercise contains no observed pool trades, fee revenue, liquidity changes, execution costs or arbitrage delays. Daily high and low sensitivity gives a wider view than closes alone, though a one-venue extreme may have been brief. Cash and a stablecoin can diverge. Concentrated liquidity, leveraged positions and fee reinvestment require different accounting. The selected month illustrates sensitivity to the observation window and supplies no estimate of future returns.
