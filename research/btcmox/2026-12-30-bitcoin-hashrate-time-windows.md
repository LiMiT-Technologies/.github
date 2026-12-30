# Bitcoin hash rate: same difficulty, different observation windows

**BTCMox research note, 30 December 2026 UTC.** Prepared by LiMiT, the operator of BTCMox. This is a reproducible network-data exercise, not a forecast or investment recommendation.

## Question and finding

Is the hash rate implied by Bitcoin's difficulty and ten-minute target the same as the hash rate estimated from a recent sequence of blocks? No. In the ten most recent headers visible in our BTCMox snapshot at 15:12:46 UTC on 30 December 2026, difficulty was constant. Yet the realized-time estimator for four block intervals was **1,001.02 EH/s** and for the following five intervals was **494.77 EH/s**. The difficulty-implied reading was **906.74 EH/s** throughout. That short-window difference alone cannot establish that physical mining capacity halved.

## Data

Two fixed-height, ten-header samples were read from the documented [Mempool REST block endpoint](https://mempool.space/docs/api/rest) on 30 December 2026. One is an illustrative historical sequence shortly after the April 2024 halving; the other is the sequence displayed by [BTCMox's live Bitcoin difficulty dashboard](https://www.btcmox.com/bitcoin-difficulty-hashrate-dashboard/) at observation time. These are deliberately small convenience samples, not a random sample or comprehensive study. Each sample has one constant compact target.

| Sample | Heights | Header times (UTC), first to last | nBits | Provider difficulty |
|--|--|--|--|--:|
| 2024 post-halving | [840002–840011](https://mempool.space/api/blocks/840011) | 2024-04-20T00:17:08.000Z to 2024-04-20T01:32:41.000Z | `0x17034219` | 86388558925171.02 |
| 2026 current | [982310–982319](https://mempool.space/api/blocks/982319) | 2026-12-30T13:07:40.000Z to 2026-12-30T15:15:32.000Z | `0x170238da` | 126670117964737.34 |

Endpoint block hashes for cross-checking a node or explorer:

- 840002: [`00000000000000000002c0cc73626b56fb3ee1ce605b0ce125cc4fb58775a0a9`](https://mempool.space/block/00000000000000000002c0cc73626b56fb3ee1ce605b0ce125cc4fb58775a0a9); 840011: [`00000000000000000002d12efb02bcf70580b2eebf4b775578844640512e30f3`](https://mempool.space/block/00000000000000000002d12efb02bcf70580b2eebf4b775578844640512e30f3).
- 982310: [`000000000000000000004ca838f0d322af3e4e7f7233987be97d669c4a5f3752`](https://mempool.space/block/000000000000000000004ca838f0d322af3e4e7f7233987be97d669c4a5f3752); 982319: [`00000000000000000001c820ca8a52f115293e3e040bc7eebaf656db2bb63f6a`](https://mempool.space/block/00000000000000000001c820ca8a52f115293e3e040bc7eebaf656db2bb63f6a).

## Method

The dashboard uses the familiar approximation `D × 2^32 / 600` hashes per second, divided by 10^18 for EH/s. It reads reported difficulty, not the physical hashrate.

To isolate sampling effects, decode the compact target T using [Bitcoin's block-header reference](https://developer.bitcoin.org/reference/block_chain.html#target-nbits). One block's expected work in Bitcoin's chainwork accounting is the integer floor of `2^256 / (T+1)`. For n consecutive intervals with constant target, use n times that work divided by the span between minimum and maximum header timestamps in the n+1 headers. The public [Bitcoin Core GetNetworkHashPS implementation](https://github.com/bitcoin/bitcoin/blob/master/src/rpc/mining.cpp) similarly divides cumulative chainwork difference by the range of header times over the selected lookback, and its [RPC documentation](https://developer.bitcoin.org/reference/rpc/getnetworkhashps.html) exposes both lookback and ending height. We reproduce the arithmetic offline; we did not execute a Bitcoin-node RPC. All times in these two samples are monotonic, so the timestamp range also equals the difference between endpoint timestamps.

## Results

| Window (height) | Intervals | Timestamp span (s) | Mean interval (s) | Difficulty-implied EH/s | Elapsed-time estimated EH/s |
|--|--:|--:|--:|--:|--:|
| 840002–840011 | 9 | 4533 | 503.67 | 618.39 | 736.68 |
| 840002–840006 | 4 | 3047 | 761.75 | 618.39 | 487.09 |
| 840006–840011 | 5 | 1486 | 297.20 | 618.39 | 1248.46 |
| 982310–982319 | 9 | 7672 | 852.44 | 906.74 | 638.23 |
| 982310–982314 | 4 | 2174 | 543.50 | 906.74 | 1001.02 |
| 982314–982319 | 5 | 5498 | 1099.60 | 906.74 | 494.77 |

Use the same header boundary between the subwindows so the two counts add to nine intervals, not ten. The ratio between the simple elapsed-time estimate and the target-implied estimate is approximately `600/(seconds per interval)` (the compact-target work convention introduces a small difference). The two samples show both directions of the divergence. The 2026 full-window rate is about 30% below the target-implied rate; the 2024 full-window rate is about 19% above it.

## Reproduce

The following Python 3 script embeds the observed Unix header times rather than requiring a live API request. It was executed to reproduce all six displayed values.

```python
from datetime import datetime, timezone

samples = [
    (840002, 0x17034219, 86388558925171.02,
     [1713572228,1713572633,1713573202,1713574806,1713575275,
      1713575347,1713575380,1713575387,1713575854,1713576761]),
    (982310, 0x170238da, 126670117964737.34,
     [1798636060,1798636551,1798636945,1798637268,1798638234,
      1798639584,1798640325,1798642596,1798642804,1798643732]),
]
for height, bits, difficulty, timestamps in samples:
    exponent, mantissa = bits >> 24, bits & 0x7fffff
    target = mantissa << (8 * (exponent - 3))
    work = (1 << 256) // (target + 1)
    implied = difficulty * 2**32 / 600 / 1e18
    print(height, f"target-implied {implied:.2f} EH/s")
    for start, end in [(0,9),(0,4),(4,9)]:
        n = end-start
        window = timestamps[start:end+1]
        seconds = max(window)-min(window)
        assert seconds > 0
        elapsed_rate = n*work/seconds/1e18
        print(height+start, height+end, n, seconds,
              f"{seconds/n:.2f} s", f"{elapsed_rate:.2f} EH/s")

```

With a synchronized Bitcoin Core node, `bitcoin-cli getnetworkhashps 9 982319` is a possible independent check of the full 2026 window, provided its active-chain hashes match the sample. This is a proposed verification command, not a reported RPC result.

## Implications and limitations

- Proof-of-work block arrivals vary even at constant hardware hashrate. The observed interval estimator also responds to an actual change in hashpower; this exercise does not identify which cause produced a particular gap.
- Miner-supplied header timestamps are not precise observed arrival times; they obey consensus constraints but can be irregular. Recent chain data can reorganize, so preserve block hashes and record retrieval time. The 2026 endpoint may return a different chain if reorganized.
- Four or five intervals are extremely noisy. A longer lookback is generally more informative, at the cost of smoothing short-lived changes. Windows crossing a difficulty boundary require individual chainwork deltas rather than a constant-work assumption.
- A dashboard or article should identify whether a displayed number is a 600-second difficulty-implied rate or a lookback-based estimate, and state the sample/interval count and timestamp convention for the latter. Neither directly measures online mining hardware.

BTCMox's [difficulty dashboard](https://www.btcmox.com/bitcoin-difficulty-hashrate-dashboard/) was checked live against the same provider's fixed-height response; its 906.74 EH/s display and 600-second formula matched the offline calculation. The dashboard explicitly describes its result as implied, not measured, and cites the underlying data and Bitcoin RPC references.
