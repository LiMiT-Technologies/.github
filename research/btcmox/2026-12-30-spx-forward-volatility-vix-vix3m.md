# A wider VIX term spread can coincide with lower forward volatility

Published December 30, 2026 by LiMiT, the operator of BTCMox.

From the December 22 to December 24 closes, the difference between the Cboe 3-month and 30-day SPX volatility indices widened from **2.78 to 3.89 volatility points**. Over the same closes, the annualized forward volatility implied by those two indices for days 30 to 93 **fell from 21.33% to 20.30%**. The spread widened because the 30-day reading fell faster. The variance calculation shows that the 63-day forward window also fell, by less than the first 30 days.

## Inputs and result

The sample comprises the five most recent dates with a closing observation in both FRED series as of December 30, 2026. VIXCLS is the 30-day index and VXVCLS is VIX3M, which Cboe defines at 93 calendar days. Values below are closing index points numerically expressed as annualized volatility percentages. Both series refer to the S&P 500. The spread and forward columns are calculated.

| Close in 2026 | VIXCLS | VXVCLS | Term spread (vol points) | Days 30–93 forward vol |
|---|---:|---:|---:|---:|
| December 22 | 17.35 | 20.13 | 2.78 | 21.33% |
| December 23 | 15.68 | 19.16 | 3.48 | 20.61% |
| December 24 | 14.82 | 18.71 | 3.89 | 20.30% |
| December 28 | 15.43 | 18.25 | 2.82 | 19.45% |
| December 29 | 15.55 | 18.45 | 2.90 | 19.68% |

[30-day closing observations (FRED VIXCLS)](https://fred.stlouisfed.org/series/VIXCLS) · [93-day closing observations (FRED VXVCLS)](https://fred.stlouisfed.org/series/VXVCLS)

## Reproduction

Convert each close from a percentage to a decimal. Multiply its squared value by its maturity as a fraction of 365 days. Subtract the 30-day cumulative variance from the 93-day cumulative variance and divide by 63/365. The square root is annualized forward volatility. The 365-day factor cancels if both maturities are expressed in days and the same annualization convention is used.

```python
from math import isclose, sqrt

closing_observations = [
    ("2026-12-22", 17.35, 20.13),
    ("2026-12-23", 15.68, 19.16),
    ("2026-12-24", 14.82, 18.71),
    ("2026-12-28", 15.43, 18.25),
    ("2026-12-29", 15.55, 18.45),
]

def forward_volatility(near, far, near_days=30, far_days=93):
    remaining_variance = far_days * far**2 - near_days * near**2
    return sqrt(remaining_variance / (far_days - near_days))

assert isclose(forward_volatility(40, 50, far_days=90), 54.313902456)
assert isclose(forward_volatility(20, 20), 20)
for date, near, far in closing_observations:
    forward = forward_volatility(near, far)
    spread = far - near
    approximate_forward = forward_volatility(near, far, far_days=90)
    print(f"{date}: spread {spread:.2f} points, forward {forward:.2f}%, "
          f"90-day shortcut {approximate_forward:.2f}%")
```

For December 24, enter 30 and 93 days with 14.82% and 18.71% to reproduce the 20.30% result and the 63-day window. [BTCMox forward volatility calculator](https://www.btcmox.com/forward-volatility-calculator/)

## Sensitivity and interpretation

Approximating the 93-day tenor as 90 days raises the December 24 estimate from 20.3021% to 20.3784%, a difference of 0.0763 volatility points. The shortcut preserves the direction of the December 22–24 change in this sample. The exact horizon matters when comparing results across dates or reproducing another analyst's calculation.

This is a two-index decomposition of implied variance as of each close. The observation dates roll, so the implied 63-day window starts and ends on different calendar dates on each row. Cboe uses different constituent-selection rules for the two indices. Closing index observations smooth over strike-level, expiry-level and intraday information. The calculation offers an approximation of forward implied volatility, with no executable price, realized-volatility estimate or inference about the frequency of this pattern beyond these five closes.

[Cboe VIX methodology and 30-day convention](https://cdn.cboe.com/resources/vix/VIX_Methodology.pdf) · [Cboe SPX term-index methodology and 93-day convention](https://cdn.cboe.com/api/global/us_indices/governance/Volatility_Index_Methodology_Selected_SPX_Target_Expected_Volatility_Term_Indices.pdf) · [Cboe SPX implied volatility term structure](https://www.cboe.com/tradable_products/vix/term_structure/)
