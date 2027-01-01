# LiMiT Technologies

[Organization profile](https://github.com/LiMiT-Technologies) · [Company](https://www.limit.ro/despre.htm) · [Ecosystem](https://www.limit.ro/en/ecosystem/) · [Contact](https://www.limit.ro/contact.htm)

LiMiT builds web applications, business software, online stores and data services. This repository brings together our public organization profile, developer examples and ways to contribute.

## Find your starting point

| I want to | Start here |
| --- | --- |
| Understand LiMiT’s history and engineering work | [Company profile and 17 projects](profile/README.md) |
| Explore web, commerce and automation services | [Services](https://www.limit.ro/servicii.htm) · [Applied AI](https://www.limit.ro/servicii-ai.html) |
| Integrate company information | [JSON API](https://www.limit.ro/documentatie/api/) · [Markdown](https://www.limit.ro/documentatie/markdown/) · [MCP](https://www.limit.ro/documentatie/mcp/) |
| Validate translation files | [Locale Check](https://github.com/LiMiT-Technologies/locale-check) |
| Inspect local JSON and CSV files | [Local Data Workbench](https://github.com/viorelbrisc/local-data-workbench) |
| Find broken documentation paths | [Markdown Path Check](https://github.com/viorelbrisc/markdown-path-check) |
| Diagnose missing replies in an AI integration | [RPC Trace Check](https://github.com/LiMiT-Technologies/rpc-trace-check) |
| Check exported pages for usability issues | [HTML Preflight](https://github.com/LiMiT-Technologies/html-preflight) · [Romanian example](https://github.com/LiMiT-Technologies/html-preflight/blob/main/examples/ro.html) |
| Check ERC-4626 withdrawal rounding | [BTCMox reference model, browser cases and OpenZeppelin comparison](research/erc4626/) |
| Check a public energy dataset | [Elek developer documentation](https://www.elek.ro/dezvoltatori/) |
| Find USDC on Base in a wallet or app | [Connect to Bitpont](https://www.bitpont.com/help/ai-agents/connect-bitpont-mcp/) · [Try a public market lookup](AGENT-LAB.md#find-usdc-on-base-with-bitpont) · [Configure a widget](https://www.bitpont.com/developers/widgets/) |
| Test an agent or compare two tool catalogues | [Agent integration lab](AGENT-LAB.md) · [Examples](examples/) |
| Report a website problem privately | [Technical support](https://www.limit.ro/suport/incident/) |

## Agent integration lab

The [complete guide](AGENT-LAB.md) includes six reproducible API cases, hosted MCP configuration, market data freshness checks and example prompts. Start locally with Python 3.10 or later. These commands do not make network requests.

```sh
python3 examples/checks.py
python3 examples/connection.py
python3 -m unittest discover -s examples -p 'test_*.py'
```

| Example | What it checks |
| --- | --- |
| [Catalogue comparison](examples/catalogue_diff.py) | Removed tools, schema changes, repeated cursors and incomplete exports |
| [Connection helper](examples/connection.py) | One client configuration at a time from the [hosted server directory](examples/servers.json) |
| [Public feed monitor](examples/quant.py) | UTC freshness and locked fields in LiMiT Quant snapshots |
| [Base USDC market check](examples/base-usdc.mjs) | Verify a hosted Bitpont result against the expected token contract and market page with Node.js 20 or later |
| [Node.js catalogue search](examples/discover.mjs) | Tool discovery for four Bitpont products using Node.js 20 or later |

## Check documentation coverage before deploying an agent

A catalogue can list a new service while a retrieval system still reads an older index. [Check both snapshots](examples/check_index.py) with Python 3.9+ and the standard library. Run from the repository root in a fresh checkout.

```sh
curl -fsS https://www.limit.ro/api/v1/ro/services.json -o services.json
curl -fsS https://www.limit.ro/llms.txt -o llms.txt
python3 examples/check_index.py services.json llms.txt
python3 -m unittest discover -s examples -p test_check_index.py
```

Each service needs a unique ID and a unique HTTPS Markdown URL appearing exactly once as a simple list link. The checker reports the first failing record by position and exits with status 1. It allows unrelated index entries. It reads local files only and cannot establish page availability or MCP connectivity.

Adapt the [OpenAPI definition](https://www.limit.ro/api/v1/openapi.json) and [API guide](https://www.limit.ro/documentatie/api/) example to your own catalogue by mapping records to `services[].id` and `services[].markdown`. Use matching locales for both snapshots.

## Contributing

For documentation fixes, link to the page and explain what a reader would misunderstand. For code, include a small test with synthetic data. For web usability reports, name the browser, viewport and keyboard or pointer steps. Keep credentials, private customer data and unpublished reports out of public issues.

[Careers](https://www.limit.ro/cariere.html) · [Press](https://www.limit.ro/presa.html) · [Founder](https://www.limit.ro/viorel-brisc.html)
