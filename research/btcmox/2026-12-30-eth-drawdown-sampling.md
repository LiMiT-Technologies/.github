# How observation frequency changes maximum drawdown

LiMiT / BTCMox research note · 30 December 2026

A fixed one-ETH exposure marked from the same Coinbase Exchange ETH-USD series showed a **23.17%** maximum drawdown using six-hour closes and **18.17%** using UTC-midnight closes in December 2024. The observed drawdown was 5.00 percentage points deeper in the six-hour series. Both measurements use exactly the same start and end prices. Changing the daily cutoff also changed the result.

## Data and method

We retrieved the public [Coinbase Exchange six-hour candle response](https://api.exchange.coinbase.com/products/ETH-USD/candles?granularity=21600&start=2024-11-30T18%3A00%3A00Z&end=2025-01-01T00%3A00%3A00Z) on 30 December 2026. Coinbase's [candle reference](https://docs.cdp.coinbase.com/api-reference/exchange-api/rest-api/products/get-product-candles) defines the time field as the bucket start and close as the last trade's price in that bucket. A timestamp in this note is the bucket's ending boundary, which need not equal the last trade's timestamp.

1. Sort bucket starts chronologically and keep starts from 30 November 2024 at 18:00 UTC through 31 December 2024 at 18:00 UTC, inclusive. Drop the returned bucket starting 1 January 2025 at 00:00 UTC. The 125 eligible closes cover the common marking window from 1 December at 00:00 through 1 January at 00:00 UTC, with no gaps.
2. Model a fixed one-ETH position. The first and last prices are $3,706.35 and $3,330.32. Every path includes these common endpoints, no cash flows, no leverage and no costs. The daily paths retain the six-hour closes at the specified UTC boundary, with the shared endpoints retained even when they fall off that clock. The 12-hour path uses 00:00 and 12:00 UTC.
3. At each close, record the maximum of that price and all earlier observed prices in that path. The observation's drawdown is (running peak − current price) / running peak. The maximum is the worst ordered peak-to-trough drop. Across these nested samples, any peak–trough pair visible in a subsample also exists in the full sample, so a subset cannot exceed the full sample's maximum.

## Results

| Sampling frequency and cutoff (UTC) | Marks | Maximum drawdown | Peak USD and UTC boundary | Trough USD and UTC boundary |
| --- | ---: | ---: | --- | --- |
| 6 hours | 125 | 23.17395647% | 4,035.09 · 16 Dec 18:00 | 3,100.00 · 20 Dec 12:00 |
| 12 hours | 63 | 22.63056093% | 4,006.75 · 9 Dec 00:00 | 3,100.00 · 20 Dec 12:00 |
| Daily at 00:00 | 32 | 18.17308292% | 4,006.75 · 9 Dec 00:00 | 3,278.60 · 23 Dec 00:00 |
| Daily at 06:00 | 33 | 17.58594894% | 4,023.61 · 17 Dec 06:00 | 3,316.02 · 23 Dec 06:00 |
| Daily at 12:00 | 33 | 22.54434336% | 4,002.29 · 7 Dec 12:00 | 3,100.00 · 20 Dec 12:00 |
| Daily at 18:00 | 33 | 17.89724641% | 4,035.09 · 16 Dec 18:00 | 3,312.92 · 22 Dec 18:00 |

All paths recorded the same −10.145561% price return over the 31 elapsed days. Each path exposes a different set of candidate peaks and troughs. The four daily cutoffs span 17.59% to 22.54%, a 4.96 percentage-point range. A drawdown figure is easier to interpret if it comes with its mark frequency, cutoff, time zone and lookback.

LiMiT operates BTCMox. Its [Calmar Ratio Calculator](https://www.btcmox.com/calmar-ratio-calculator/) reproduced 23.17395647% and 18.17308292% from the full and midnight-close series, respectively, with 31 elapsed days entered. It computes the maximum from local, user-supplied positive observations without cash flows. Use the maximum observed drawdown field for this exercise. We exclude the ratio and annualized growth figures from the comparison because compounding a short price window to an annual rate makes it unsuitable for estimating longer-term returns.

## Limits

The sample covers one volatile month, one asset and one venue. It uses candle closes; it cannot measure intrabucket extrema or the order of intrabucket trades. Indicative marks do not model execution costs, cash flows, portfolio diversification, or a future outcome. The 5.00-point gap is a historical example whose size depends on the price path and sampling.

## Data

```csv
close_time_utc_epoch,close_usd
1733011200,3706.35
1733032800,3685
1733054400,3694.35
1733076000,3725.73
1733097600,3710.24
1733119200,3678.46
1733140800,3588.94
1733162400,3566.32
1733184000,3644.52
1733205600,3655.77
1733227200,3614.22
1733248800,3579.47
1733270400,3617.59
1733292000,3684.83
1733313600,3730.77
1733335200,3814.05
1733356800,3843.33
1733378400,3849.83
1733400000,3933.8
1733421600,3921.42
1733443200,3788.93
1733464800,3891.32
1733486400,3869.75
1733508000,4021.36
1733529600,4004.83
1733551200,3995.07
1733572800,4002.29
1733594400,3995.56
1733616000,4000.01
1733637600,3973.28
1733659200,3973.91
1733680800,3986.89
1733702400,4006.75
1733724000,3945.32
1733745600,3850.01
1733767200,3826.47
1733788800,3713.57
1733810400,3703.82
1733832000,3751.33
1733853600,3528.27
1733875200,3630.34
1733896800,3660.52
1733918400,3718.69
1733940000,3765.26
1733961600,3835.08
1733983200,3926.95
1734004800,3914.81
1734026400,3963.57
1734048000,3882.68
1734069600,3909.79
1734091200,3901.72
1734112800,3939.84
1734134400,3907.87
1734156000,3920.59
1734177600,3894.02
1734199200,3858.88
1734220800,3869.25
1734242400,3891.53
1734264000,3876.53
1734285600,3908.98
1734307200,3957.7
1734328800,3965.95
1734350400,3908.26
1734372000,4035.09
1734393600,3987.6
1734415200,4023.61
1734436800,3996.5
1734458400,3975.29
1734480000,3893.54
1734501600,3835.75
1734523200,3882.17
1734544800,3878.87
1734566400,3624.84
1734588000,3668.51
1734609600,3703.69
1734631200,3474.2
1734652800,3414.35
1734674400,3354.4
1734696000,3100
1734717600,3436.8
1734739200,3470.47
1734760800,3530.01
1734782400,3441
1734804000,3380.92
1734825600,3337.09
1734847200,3327.76
1734868800,3378.58
1734890400,3312.92
1734912000,3278.6
1734933600,3316.02
1734955200,3335.17
1734976800,3332.14
1734998400,3418.12
1735020000,3419.22
1735041600,3409.21
1735063200,3500.56
1735084800,3491.13
1735106400,3489.4
1735128000,3468.65
1735149600,3467.41
1735171200,3493.95
1735192800,3438.65
1735214400,3369.61
1735236000,3324.69
1735257600,3330.86
1735279200,3379.96
1735300800,3415.31
1735322400,3345.16
1735344000,3328.6
1735365600,3342.51
1735387200,3354.02
1735408800,3388.78
1735430400,3397.87
1735452000,3381.53
1735473600,3393.02
1735495200,3355.31
1735516800,3350.23
1735538400,3400.86
1735560000,3417.37
1735581600,3385.8
1735603200,3355.66
1735624800,3339.4
1735646400,3388.98
1735668000,3358.1
1735689600,3330.32
```

## Reproduction

Save the CSV as `prices.csv`, then run this code with Python 3. The optional provider comparison is read-only.

```python
import csv
import json
from datetime import datetime, timezone
from decimal import Decimal
from urllib.request import urlopen

STEP = 21600
START, END = 1733011200, 1735689600
SOURCE = ("https://api.exchange.coinbase.com/products/ETH-USD/candles?"
          "granularity=21600&start=2024-11-30T18%3A00%3A00Z"
          "&end=2025-01-01T00%3A00%3A00Z")

def utc(epoch):
    return datetime.fromtimestamp(epoch, timezone.utc).strftime("%Y-%m-%d %H:%M")

def sample(rows, period_hours, cutoff_hour=0):
    return [(t, close) for t, close in rows
            if t in (START, END) or (t // 3600 - cutoff_hour) % period_hours == 0]

def max_drawdown(rows):
    peak = rows[0]
    largest, worst_peak, worst_trough = Decimal(0), peak, peak
    for point in rows:
        if point[1] > peak[1]:
            peak = point
        loss = (peak[1] - point[1]) / peak[1]
        if loss > largest:
            largest, worst_peak, worst_trough = loss, peak, point
    return largest, worst_peak, worst_trough

# Save the CSV in the Data section as prices.csv.
with open("prices.csv", newline="") as source:
    observations = [(int(r["close_time_utc_epoch"]), Decimal(r["close_usd"]))
                    for r in csv.DictReader(source)]

assert [t for t, _ in observations] == list(range(START, END + 1, STEP))
assert all(price > 0 for _, price in observations)

# Optional verification against the provider:
# with urlopen(SOURCE, timeout=30) as source:
#     payload = json.load(source, parse_float=Decimal)
# replay = sorted((t + STEP, Decimal(close)) for t, low, high, op, close, vol in payload
#                 if START - STEP <= t < END)
# assert replay == observations

for hours, cutoff in [(6,0), (12,0), (24,0), (24,6), (24,12), (24,18)]:
    path = sample(observations, hours, cutoff)
    loss, high, low = max_drawdown(path)
    print(f"{hours}h / {cutoff:02d}:00, N={len(path)}, {loss:.8%}, "
          f"${high[1]} ({utc(high[0])}) to ${low[1]} ({utc(low[0])})")

assert 0 <= max_drawdown(sample(observations, 24))[0] <= max_drawdown(observations)[0]
assert observations[0][1] == Decimal("3706.35") and observations[-1][1] == Decimal("3330.32")
```
