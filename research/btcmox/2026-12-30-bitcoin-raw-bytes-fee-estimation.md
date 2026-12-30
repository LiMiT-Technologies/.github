# Raw bytes are not virtual bytes: a reproducible 24-transaction Bitcoin fee exercise

LiMiT / BTCMox research note · 30 December 2026

**Finding.** In the first 24 non-coinbase transactions of Bitcoin block 840144, the total serialized size was 7,645 bytes; the sum of individually rounded BIP 141 virtual sizes was 5,249 vB. Using the raw sizes as if they were virtual sizes would overstate the modeled fee by 45.65% in aggregate at the same positive integer fee rate. This is a fixed historical illustration, not a population-wide estimate.

## Data and method

- Block height 840144 (144 heights after the 2024 halving), hash `00000000000000000002eae78d33bc8144817c548d0f0e06215bd173c40544bd`, header timestamp 2024-04-21 01:57:08 UTC.
- Retrieved on 30 December 2026 from the public [Mempool block-height lookup](https://mempool.space/api/block-height/840144) and [first page of block transactions](https://mempool.space/api/block/00000000000000000002eae78d33bc8144817c548d0f0e06215bd173c40544bd/txs/0). We used all 24 non-coinbase rows returned by that first page, excluding its coinbase at position 0. No address ownership or off-chain identity was inferred.
- [BIP 141, Transaction size calculations](https://github.com/bitcoin/bips/blob/master/bip-0141.mediawiki#transaction-size-calculations) specifies weight from stripped and total serialization sizes, and virtual size from weight divided by four, rounded up. For each confirmed transaction use `v = (weight + 3) // 4`. For a target integer fee rate r in sat/vB compare `v*r` against the erroneous `raw_bytes*r`; use separate per-transaction rounding. The modeled fees are counterfactual size-only calculations, distinct from the actual recorded fee.
- Neither calculation accounts for the sigop-adjusted virtual size or dependencies used for miner selection. See [Mempool's adjusted-vsize and CPFP discussion](https://mempool.space/docs/faq). There is no confirmation-time or fee-rate recommendation here.

## Results and sensitivity

| Hypothetical fee rate | Correct size-only sum | Raw-byte misuse | Difference |
| --- | ---: | ---: | ---: |
| 1 sat/vB | 5,249 sat | 7,645 sat | 2,396 sat |
| 7 sat/vB | 36,743 sat | 53,515 sat | 16,772 sat |
| 20 sat/vB | 104,980 sat | 152,900 sat | 47,920 sat |

The absolute difference scales with the rate in these integer-rate scenarios. The ratio is not universal: the first 12 transactions have 4,359 B and 3,141 vB (38.78% overstatement); the second 12 have 3,286 B and 2,108 vB (55.88%). Across individual rows the median ratio overstatement is 57.04% (unweighted); the range is 8.30% to 103.18%.

A separate rounding pitfall: 18 of 24 transaction weights are not divisible by four. Rounding the aggregate 20,947 WU once gives 5,237 vB, 12 vB less than summing the individually rounded sizes. The aggregate rounding result is not the sum of individual fee size inputs.

### Reproduce a single example

At position 10, [this confirmed transaction](https://mempool.space/tx/8b4789a0fa949d562a71da2a09d04c49ab7dae132a364d00b8805ea4bbc7d99d) has 638 raw bytes and 1,253 WU: ceil(1,253/4) is 314 vB. At a hypothetical 7 sat/vB, a size-only quote is 2,198 sat, compared with 4,466 sat if raw bytes are entered by mistake. Its recorded historical fee was 379,940 sat, not either hypothetical quote.

LiMiT operates BTCMox. Our [transaction fee calculator](https://www.btcmox.com/bitcoin-fee-calculator/) returned 2,198 and 4,466 sat when entering the two sizes and 7 sat/vB on 30 December 2026. It expects vB, computes locally, rounds the fee up to whole sats and uses the optional BTC price only for USD conversion. It does not derive signed transaction size or predict confirmation. The [bytes and virtual bytes guide](https://www.btcmox.com/virtual-bytes-vs-bytes/) provides further explanation.

## Limitations

This deterministic leading page of one historical block is not randomly selected. Transaction contents, selection order, signatures and witness mix influence the disparity. No inference about current fees or the total blockchain is justified. For a non-witness transaction, raw bytes and vB match; the same calculation does not produce an overstatement. Bitcoin miners may evaluate adjusted sizes, packages and policy constraints rather than the simple standalone fee density. The provider may alter its API; the observed integers below allow offline verification.

## Observations

CSV (save as `sample.csv`):

```csv
position,txid,raw_bytes,weight,fee_sats
1,6011688a9a38e906e258bc5510f881421c61bd3ee3133a5ec8e53cb313147897,658,2302,969984
2,d3cf46cbb201fc7b244d5765767d8ec155a94e3528c7fddf7cef20e198a1d58e,254,686,289304
3,04117ab506eb09deea456061ba25d5f944d646afcb73f7b7bb1a579655152bdb,224,566,228520
4,e91d480319eb67caae5382fb59649069e13e6b27daf2353c15b7a1eadb39d4aa,191,437,173360
5,5bc764a31fb96882f6468d5728ff2b1081474163ff6c898fd98f68bebe7cce1b,223,565,219248
6,63b1ca9026e86733c3592266bb2c36bf0ad47ed1a19c600abf11a76894196f4f,223,565,201924
7,151f03087bad8258299565ce781d8f0ef6acb658c99e10d547f1199fa98159eb,223,565,201924
8,f061caf57971d80b70a8d3cc811d3a72be64046a121f4c5ab26695bbe912b543,223,565,199195
9,f8f5f0b407404f1ff61b9049ac4a899c941913d8ed921fff2a77f4fe2f53a9fd,222,561,196280
10,8b4789a0fa949d562a71da2a09d04c49ab7dae132a364d00b8805ea4bbc7d99d,638,1253,379940
11,3ed9c4226531a4f0c7f574255aba51b4d8487825b0381b355a7f892cfed5b9a8,1057,3901,1180960
12,9ec00fdd76a365452e92f4b8172dda179c22e6a35ca6897cbf1c807615e34c3a,223,565,171215
13,866de9adcfbbf4f7cb306e75b325fbb52f2b0274c76218f2fa5fb82fe51f9670,222,561,162573
14,9c4a9ec85bfe19f2d9111f6655e49354929037f7d5bdad4deb2880eb8fe7082b,222,561,162573
15,697738b8aaba7f72232ee6e1a1819e4f08fa607a885ac793659da53a09c27774,191,437,115200
16,53fb4af3cf2c6351478dc2b6cd82c81abf30ab5abe14d7241a66243203c78f57,256,697,175000
17,302649575628d4952464904b331646a30df83517e00049c2472b11c16efe8639,464,1526,286500
18,73ed7224f60a53283d4d4d1f6b9f861f751be27dd662b4b3d4446ee61ab5ee85,183,528,87500
19,1e32beed68f31ed6ed255fcc797aa0ba614c4a12e1bb3a6af5ba5101496a2424,183,528,87500
20,a2f02d05206717673af5171ebc708f5dd7351161430be2028643908820b13052,183,528,87500
21,27f7ef04ebdef19f088b676e3632f67b072557b01af1f1ced26070bfe8459b8b,183,528,87500
22,d11cb4639e55cbe991d7f51e674cf195a5f567cf959ce5cb3863a6be36b30e78,223,562,78719
23,241a0e48b346df4c368ffa1fb6b46ec870e9d5f8f7cc15bd84c56e7946d36911,488,980,136400
24,a7285807383a5f4007c76689458c749618add2fc7df5ffd67d218184b2cf7dbd,488,980,136400
```

## Reproduction code

Python 3 standard library. The default path is offline, using the embedded CSV. The optional fetch checks the same fixed block page.

```python
import csv, io, json, statistics, urllib.request, re
from fractions import Fraction

BLOCK = "00000000000000000002eae78d33bc8144817c548d0f0e06215bd173c40544bd"
URL = f"https://mempool.space/api/block/{BLOCK}/txs/0"

def summarize(observations):
    assert [r["position"] for r in observations] == list(range(1, 25))
    assert len({r["txid"] for r in observations}) == 24
    assert all(re.fullmatch(r"[0-9a-f]{64}", r["txid"]) for r in observations)
    for r in observations:
        b, w = r["raw_bytes"], r["weight"]
        assert b <= w <= 4*b and (w-b)%3 == 0
    v = [(r["weight"] + 3)//4 for r in observations]
    b = [r["raw_bytes"] for r in observations]
    w = sum(r["weight"] for r in observations)
    assert (sum(b), sum(v), w) == (7645, 5249, 20947)
    assert (w+3)//4 == 5237
    assert sum(r["weight"]%4 != 0 for r in observations) == 18
    print("raw B, summed vB, weight:", sum(b), sum(v), w)
    print("Aggregate size-input overstatement:", float(Fraction(sum(b)-sum(v),sum(v))*100))
    print("Median individual overstatement:", float(statistics.median(Fraction(x-y,y) for x,y in zip(b,v))*100))
    print("First and second halves:", [(sum(b[i:i+12]),sum(v[i:i+12])) for i in (0,12)])
    for rate in (1,7,20):
        print(rate, sum(v)*rate, sum(b)*rate, (sum(b)-sum(v))*rate)
    assert v[9] == 314 and b[9] == 638

def fetch():
    request = urllib.request.Request(URL, headers={"User-Agent":"BTCMox research replication"})
    with urllib.request.urlopen(request, timeout=30) as response:
        txs = json.load(response)
    assert len(txs) == 25 and txs[0]["vin"][0]["is_coinbase"]
    rows = []
    for i, t in enumerate(txs[1:], 1):
        assert not t["vin"][0]["is_coinbase"]
        assert t["status"]["confirmed"] and t["status"]["block_hash"] == BLOCK
        assert t["status"]["block_height"] == 840144 and t["status"]["block_time"] == 1713664628
        rows.append(dict(position=i, txid=t["txid"], raw_bytes=t["size"], weight=t["weight"], fee_sats=t["fee"]))
    return rows

# Copy the CSV above to sample.csv. This path works offline.
with open("sample.csv", newline="") as src:
    observations = [dict(position=int(r["position"]), txid=r["txid"],
        raw_bytes=int(r["raw_bytes"]), weight=int(r["weight"]),
        fee_sats=int(r["fee_sats"])) for r in csv.DictReader(src)]
summarize(observations)
# Optional live replication: uncomment to assert the current provider data.
# assert fetch() == observations
```
