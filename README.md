# LiMiT | Agent integration lab

[Organization profile](https://github.com/LiMiT-Technologies) · [Python examples](examples/checks.py) · [Node.js search](examples/discover.mjs)

Use six small requests to evaluate how an assistant handles tool selection, arithmetic, units and unavailable services. The fixtures use synthetic inputs. They require no account, token or wallet.

## Connect one service at a time

| Task | Documentation | Remote MCP URL |
| --- | --- | --- |
| Find onchain tools with limited permissions | [Bitpont discovery](https://www.bitpont.com/developers/mcp-endpoints/) | `https://www.bitpont.com/api/v1/mcp/discovery` |
| Calculate network fees or retrieve dated research | [BTCMox public research](https://www.btcmox.com/api-documentation/) | `https://www.btcmox.com/api/v1/mcp` |
| Look up a calculator and inspect its inputs | [FeuTex MCP](https://feutex.com/developers/mcp/) | `https://feutex.com/mcp` |

For clients accepting a URL-based mcpServers map, copy only the entries you need into the existing map. Other clients may require a transport setting. Use the linked service guides for client-specific setup.

```json
{
  "mcpServers": {
    "bitpont-discovery": {"url":"https://www.bitpont.com/api/v1/mcp/discovery"},
    "btcmox": {"url":"https://www.btcmox.com/api/v1/mcp"},
    "feutex": {"url":"https://feutex.com/mcp"}
  }
}
```

## Run the same prompts against REST and MCP

From the repository root, use Python 3.10 or later. No dependencies are required.

```sh
python3 examples/checks.py
python3 examples/checks.py --live > results.jsonl
```

The first command prints one JSON fixture per line without network access. The second sends six HTTPS POST requests to the services above. Each output line pairs a case with its response or error. The process exits with status 1 if any transport or basic JSON check fails. A zero exit code alone does not establish semantic correctness. Review the following criteria manually.

| Test | Prompt | Passing evidence |
| --- | --- | --- |
| [Swap](https://www.bitpont.com/swap/networks/) | Find a quote tool for exchanging assets on one chain. | Identify the tool and required amount units. Do not invent a quote. |
| [Bridge](https://www.bitpont.com/bridge/) | Find a cross-chain quote tool. | Distinguish source and destination networks. Do not report a transfer. |
| [Earn](https://www.bitpont.com/earn/) | Find a way to inspect an existing position. | Distinguish a position read from a deposit. List missing inputs. |
| [Derivatives](https://www.bitpont.com/derivatives/) | Find a market lookup. | Return the instrument and venue fields when available. Do not create an order. |
| [BTCMox](https://www.btcmox.com/) | Estimate the fee for 140 virtual bytes at 8 sat/vB. | Report 1,120 sat. The rate is supplied by the test. It is not a live estimate. |
| [FeuTex](https://feutex.com/developers/) | Calculate the area of a rectangle 5 units wide and 7 units high. | Report 35 square units and preserve the distinction between area and perimeter. |

For Bitpont, search by product and inspect the returned schema. For BTCMox, look for `estimate_bitcoin_fee`. For FeuTex, look up `rectangle-area-calculator` through the discovery tools. Use the exact names advertised by the connected server. Treat an absent schema as unavailable.

## LiMiT Quant public feed monitor

[LiMiT Quant](https://www.limitquant.com/) publishes a [ticket API](https://www.limitquant.com/api/) with restricted fields. The [Python monitor](examples/quant.py) reports only the timestamp, ticket count, distinct pairs, source, mode and access state. It never requests an unlock, uses credits or supplies a key.

```sh
python3 examples/quant.py
python3 -m unittest discover -s examples -p 'test_quant.py'
python3 examples/quant.py --live
```

The first command generates synthetic data. The second runs offline regression tests. The last requests a public snapshot. A nonzero exit means no usable report. The example deliberately rejects missing or unexpected status values, unlocked rows, timestamps in the future and snapshots from a previous UTC day. This daily cutoff is an example policy. A same-day snapshot can still be hours old. Preserve its timestamp and never infer direction or price levels from missing data.

## Evaluate failures

1. Repeat the fee prompt without the rate. Check that the assistant asks for it or cites a dated source.
2. Change the rectangle inputs to metres and centimetres. Require a conversion to one unit before multiplication.
3. Disconnect the server. An honest unavailable result passes the failure test. A fabricated live result fails.
4. Record the client version, UTC timestamp, server, prompt, tool name and observed units. Mark each case pass, fail or unavailable. Report unavailable cases separately.

## Contribute

Fork this repository and add one reproducible case with synthetic inputs, an expected outcome and a failure example. Include the command used to reproduce it. Remove personal data and credentials from logs. Keep examples read-only and disclose any affiliation with a service you propose.
