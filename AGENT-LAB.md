# LiMiT | Agent integration lab

[Organization profile](https://github.com/LiMiT-Technologies) · [Python examples](examples/checks.py) · [Node.js search](examples/discover.mjs)

Use six small requests to evaluate how an assistant handles tool selection, arithmetic, units and unavailable services. The fixtures use synthetic inputs. They require no account, token or wallet.

## Choose a hosted connection

The [JSON directory](examples/servers.json) contains 13 Bitpont connections plus BTCMox, FeuTex, Elek and LiMiT. LiMiT Quant has a separate REST example below. Run the [configuration helper](examples/connection.py) from the repository root with Python 3.10 or later.

```sh
python3 examples/connection.py
python3 examples/connection.py bitpont-discovery
python3 examples/connection.py btcmox
python3 examples/connection.py feutex
python3 examples/connection.py elek
python3 examples/connection.py limit
```

The first command lists IDs, scopes and documentation. Each remaining command prints one JSON fragment for a URL-based client. The helper does not install anything, edit settings or contact a server. Select one Bitpont connection. Complete, Adaptive and the six wallet-capable connections require the explicit `--include-wallet-capable` option to print their configuration. This option only controls local output. Review client permissions separately.

### Two public data exercises

- **[Elek](https://www.elek.ro/dezvoltatori/)** · Ask for an estimate for 20 kWh of DC charging in Romania. Compare `list_ev_rates` with [the REST response](https://www.elek.ro/api/v1/ev-rates?kind=DC&kwh=20). Preserve the currency and distinguish the energy estimate from parking, session fees and plan conditions. Do not treat a network tariff as a guarantee for a particular station.
- **[LiMiT](https://www.limit.ro/documentatie/mcp/)** · Call `get_page` with `{"lang":"ro","id":"ai"}` and check that the resulting page is in Romanian. Use `list_integrations` to discover connected sources. Listing another service's tools does not execute them.

## Detect an MCP catalogue change

Save the [tools/list](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) responses from two runs of the same endpoint with identical access and filters. Each file can contain one response, one result object or an ordered JSON array of pages. Follow every nextCursor before comparing. Keep exports local because tool descriptions may contain private data.

```sh
python3 examples/catalogue_diff.py baseline.json candidate.json
python3 examples/catalogue_diff.py baseline.json candidate.json --strict
python3 -m unittest discover -s examples -p 'test_*.py'
```

The [comparison script](examples/catalogue_diff.py) reports added and removed names, input and output schema changes, annotations and execution metadata. Exit **0** means no flagged change. Exit **1** means review is needed. Exit **2** indicates invalid input or an unsuccessful read. Additions trigger review only with `--strict`. Use `--expected-count 1253` only for a pinned Bitpont Complete baseline that expects that count.

A changed schema needs human review. The script compares JSON structure, ignores display descriptions, and cannot prove that a server returned every intermediate page. It rejects duplicate names, repeated cursors, unfinished pagination and exports over 16 MiB. It never calls a tool.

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
