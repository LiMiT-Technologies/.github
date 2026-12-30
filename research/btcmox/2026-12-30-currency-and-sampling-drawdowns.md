# How reporting currency and sampling change measured drawdowns

BTCMox Research, operated by LiMiT S.R.L. | 30 December 2026  
Observations: 11–24 December 2026

A fixed one-euro position lost 0.7322% in US-dollar terms over these observations and gained 0.1751% in sterling terms. Its daily sampled maximum drawdown was 1.0843% in dollars and 0.2647% in sterling. Sampling only the last quoted observation of each week gave zero sterling drawdown because those three sterling marks rose in sequence. The nine return intervals are a short case study in reporting conventions.

## Data and method

Use all ten dates with paired public Federal Reserve H.10 observations from 11 through 24 December 2026. H.10 reports dollar prices per euro and per pound. The series are New York noon buying rates, and the implied sterling price of one euro is the dollar price per euro divided by the dollar price per pound. This is a synthetic cross, with no spreads, fees, financing, interest, external cash flows, or adjustments for inflation.

Use an initial observation of 100 for each currency if desired. Rebasing by a positive constant leaves these percentage statistics unchanged. For observed value V and running observed peak P, drawdown magnitude in percent is 100 × (1 − V/P). Maximum drawdown is the largest magnitude. The Ulcer Index is the square root of the mean of squared drawdown magnitudes over the supplied observations, including the first observation. Equal weights apply to the observed marks. The calculation does not interpolate over weekends or holidays.

## Results

| Valuation | Observations | End-to-end change | Maximum sampled drawdown | Ulcer Index |
| --- | ---: | ---: | ---: | ---: |
| USD, paired business-day marks | 10 | −0.7322% | 1.0843% | 0.7665% |
| GBP, paired business-day marks | 10 | +0.1751% | 0.2647% | 0.1419% |
| USD, last quote of each week | 3 | −0.7322% | 0.8990% | 0.6694% |
| GBP, last quote of each week | 3 | +0.1751% | 0.0000% | 0.0000% |

The three-observation sample uses 11, 18 and 24 December, the last published observation in each week in scope. H.10 reports no 25 December quote. The comparison holds the endpoints fixed. Starting the daily measurement four calendar days later, on 15 December, changes the USD Ulcer Index to 0.6004% and the GBP index to 0.1587%. Reporting currency, observation dates and the initial peak therefore matter when comparing drawdowns across reports. Intraday and pre-window peaks are outside the measurement. The short window provides no estimate of typical FX behavior or future risk.

## Reproduce

Run this script with Python 3 and no dependencies. The input includes only the ten published daily observations used in the analysis.

```python
from csv import DictReader
from io import StringIO
from math import sqrt

data = """date,usd_per_eur,usd_per_gbp
2026-12-11,1.0790,1.2918
2026-12-14,1.0742,1.2855
2026-12-15,1.0762,1.2841
2026-12-16,1.0674,1.2743
2026-12-17,1.0713,1.2777
2026-12-18,1.0693,1.2787
2026-12-21,1.0695,1.2775
2026-12-22,1.0703,1.2791
2026-12-23,1.0673,1.2748
2026-12-24,1.0711,1.2801
"""

rows = list(DictReader(StringIO(data)))
usd = [float(row["usd_per_eur"]) for row in rows]
gbp = [float(row["usd_per_eur"]) / float(row["usd_per_gbp"]) for row in rows]

def metrics(values):
    peak = values[0]
    drawdowns = []
    for value in values:
        peak = max(peak, value)
        drawdowns.append(100 * (1 - value / peak))
    change = 100 * (values[-1] / values[0] - 1)
    maximum = max(drawdowns)
    ulcer = sqrt(sum(depth ** 2 for depth in drawdowns) / len(values))
    return change, maximum, ulcer

last_quote_dates = {"2026-12-11", "2026-12-18", "2026-12-24"}
weekly_indices = [i for i, row in enumerate(rows) if row["date"] in last_quote_dates]

for currency, values in (("USD", usd), ("GBP", gbp)):
    for sample, marks in (
        ("business-day", values),
        ("last quotes", [values[i] for i in weekly_indices]),
        ("start Dec 15", values[2:]),
    ):
        change, maximum, ulcer = metrics(marks)
        print(f"{currency:3} {sample:12} {change:+.4f}% {maximum:.4f}% {ulcer:.4f}%")
```

For a browser check, compute the values in either currency, rebase each series to 100 and paste the values in chronological order into the [BTCMox Ulcer Index calculator](https://www.btcmox.com/ulcer-index-calculator/). With eight decimal places on the rebased observations, the results agree to the precision shown above.

## Sources

- Board of Governors of the Federal Reserve System, H.10 weekly releases for [14 December 2026](https://www.federalreserve.gov/releases/h10/20261214/) and [21 December 2026](https://www.federalreserve.gov/releases/h10/20261221/). The 28 December H.10 observations and series definitions are preserved in FRED under [DEXUSEU](https://fred.stlouisfed.org/series/DEXUSEU) and [DEXUSUK](https://fred.stlouisfed.org/series/DEXUSUK). Data verified 30 December 2026.
- Peter G. Martin, [Ulcer Index and investment risk](https://www.tangotools.com/ui/ui.htm), source for the running-peak and root-mean-square drawdown method.
