<p align="center"><a href="https://www.limit.ro/"><img src="https://www.limit.ro/images/favicon.png" width="72" alt="LiMiT"></a></p>

# LiMiT | Institute of Applied Technologies

**Oradea, Romania · Founded in 2007 · Software, automation and onchain finance**

[Company](https://www.limit.ro/) · [Project directory](https://www.limit.ro/ecosistem.html) · [Developer API](https://www.limit.ro/documentatie/api/) · [Contact](https://www.limit.ro/contact.htm)

LiMiT builds and operates software for people who work with financial markets, documents, energy and commerce. Founded by [Viorel Ciprian Brisc](https://www.limit.ro/viorel-brisc.html), the company develops both the applications people use directly and the interfaces developers use to integrate them.

## Developer launchpad

**[Agent integration lab](https://github.com/LiMiT-Technologies/.github#readme)** · [Six Python test cases](https://github.com/LiMiT-Technologies/.github/blob/main/examples/checks.py) · [Node.js catalogue search](https://github.com/LiMiT-Technologies/.github/blob/main/examples/discover.mjs)

| Build | Explore | Integrate | First test |
| --- | --- | --- | --- |
| Onchain assistant | [Bitpont](https://www.bitpont.com/) | [API](https://www.bitpont.com/developers/) · [MCP](https://www.bitpont.com/developers/mcp-endpoints/) | Find a bridge quote schema without connecting a wallet. |
| Market research assistant | [BTCMox](https://www.btcmox.com/) | [Public API and MCP](https://www.btcmox.com/api-documentation/) | Estimate a Bitcoin fee from transaction size and fee rate. |
| Calculation assistant | [FeuTex](https://feutex.com/) | [REST API](https://feutex.com/developers/) · [MCP](https://feutex.com/developers/mcp/) | Check an area calculation and its units. |
| Public feed monitor | [LiMiT Quant](https://www.limitquant.com/) | [API and OpenAPI](https://www.limitquant.com/api/) · [Python monitor](https://github.com/LiMiT-Technologies/.github/blob/main/examples/quant.py) | Reject stale snapshots and expose only locked ticket metadata. |

## Bitpont Onchain Finance

[Bitpont](https://www.bitpont.com/) is LiMiT’s non-custodial exchange. Use the web app to explore a market, the [hosted API](https://www.bitpont.com/developers/) to integrate it into software, or [Model Context Protocol (MCP)](https://www.bitpont.com/help/ai-agents/connect-bitpont-mcp/) to connect an assistant.

| Product | Start here | What to verify |
| --- | --- | --- |
| [Swap](https://www.bitpont.com/swap/networks/) | Choose a network and identify both tokens by address. Compare quotes for the same input amount. | Minimum received, fees, price impact and quote expiry |
| [Bridge](https://www.bitpont.com/bridge/) | Select the source network, destination, asset and recipient. Compare expected delivery amounts. | Destination token contract, gas requirements and delivery receipt |
| [Earn](https://www.bitpont.com/earn/) | Compare lending, staking and liquidity positions by protocol and underlying asset. | Variable rates, withdrawal conditions, liquidity and any collateral requirements |
| [Derivatives](https://www.bitpont.com/derivatives/) | Compare instruments by venue, settlement asset and funding interval. | Mark price, margin, liquidation exposure and order status |

A bridge illustrates why these checks matter. A source transaction can be confirmed while delivery is still pending. Keep the route identifier and source transaction hash, then verify the destination receipt before marking the transfer complete.

### Choose a connection

Use one hosted MCP connection per client. Paste the URL into a client that supports Streamable HTTP. The [endpoint directory](https://www.bitpont.com/developers/mcp-endpoints/) describes permissions for each specialist connection.

| Connection | Hosted URL | When to use it |
| --- | --- | --- |
| Adaptive | `https://www.bitpont.com/api/v1/mcp/adaptive` | Start with 12 tools and load schemas on demand. |
| Complete | `https://www.bitpont.com/api/v1/mcp` | Load all 1,253 tool definitions by default. |
| Discovery | `https://www.bitpont.com/api/v1/mcp/discovery` | Search the catalogue and restrict execution to permitted reads. |
| Read-Only | `https://www.bitpont.com/api/v1/mcp/readonly` | Build a public data assistant. |

For a narrower integration, append one of these paths to `https://www.bitpont.com/api/v1/mcp`.

- **Data** · `/markets` for market comparisons, `/tokens` for asset identity, `/portfolio` for public balances and positions.
- **Wallet workflows** · `/swap`, `/bridge`, `/earn` and `/derivatives` cover the four products above. Use `/treasury` for Safe proposals and `/payments` for payment batches.

Start with a read-only question such as *Which tools compare bridge quotes, and what inputs do they require?* Review the returned schema before building a request. Keep wallet authorization separate from discovery. Never put recovery phrases or private keys in prompts, issues or configuration files.

### Try the API without a wallet

The [Node.js example](https://github.com/LiMiT-Technologies/.github/blob/main/examples/discover.mjs) searches tool descriptions. It sends one request per command and prints the JSON response. It cannot sign or submit a transaction.

```sh
git clone https://github.com/LiMiT-Technologies/.github.git limit-examples
cd limit-examples
# Node.js 20 or newer, no packages required
node examples/discover.mjs swap quote
node examples/discover.mjs bridge quote
node examples/discover.mjs earn position
node examples/discover.mjs derivatives market
```

For a direct HTTP request, use the same search endpoint. Change the search words to narrow the results.

```sh
curl -fsS https://www.bitpont.com/api/v1/agent/tools \
  -H 'Content-Type: application/json' \
  -d '{"product":"bridge","q":"quote","limit":5}'
```

## Across the LiMiT ecosystem

### Markets and Web3

Alongside Bitpont, [BTCMox](https://www.btcmox.com/) provides charts, liquidity and funding comparisons. [LiMiT Quant](https://www.limitquant.com/) publishes signals for Bitcoin, Ethereum and Solana through a dashboard and API. [Onooks](https://www.onooks.org/) documents OOKS on Ethereum. [Splonky](https://splonky.art/) brings together a digital art collection and its Solana community.

### Tools and services

| Project | What you can do |
| --- | --- |
| [FeuTex](https://feutex.com/) | Convert units, calculate values and process documents in a browser, or integrate tools through REST and MCP. |
| [Hulaho](https://www.hulaho.com/) | Ask questions and analyse saved reference material with an AI assistant. |
| [Elek](https://www.elek.ro/) | Compare Romanian energy offers, locate EV chargers and request electrical or solar installation quotes. |
| [Aximo](https://www.aximo.ro/) | Compare vehicle rentals offered directly by owners in Romania. |
| [Cupid Hive](https://www.cupidhive.com/) | Discover local dating profiles and exchange messages. |
| [LiMiT Agency](https://www.limit.agency/) | Work with LiMiT’s marketing division on search, social and email campaigns. |

### Learning, publishing and commerce

- [Onooks.com](https://www.onooks.com/) offers programming tutorials and API debugging exercises. [Zax News](https://www.zaxnews.com/) covers technology, science and international affairs. [VGO Promo](https://www.vgopromo.com/) explains promotional terms and eligibility.
- [Amado](https://www.amado.ro/) offers fashion and home goods in Romania. [Omeda](https://www.omeda.es/) serves Spanish-speaking fashion shoppers. [Daoox](https://www.daoox.com/) supplies professional equipment for workshops, stores and kitchens.

## Build with LiMiT

For company and service information, use the [LiMiT JSON API](https://www.limit.ro/documentatie/api/), [LiMiT MCP server](https://www.limit.ro/documentatie/mcp/) or [Markdown pages for agents](https://www.limit.ro/documentatie/markdown/). For example, retrieve the Romanian service directory with a single request.

```sh
curl -fsS https://www.limit.ro/api/v1/ro/services.json
```

We welcome corrections, reproducible examples and documentation improvements. [Fork the repository](https://github.com/LiMiT-Technologies/.github/fork), make a focused change and open a pull request with the command you tested and a redacted result. For integration enquiries, email [contact@limit.ro](mailto:contact@limit.ro).

[LinkedIn](https://www.linkedin.com/company/limitgrp/) · [X](https://x.com/limitwebdesign) · [Facebook](https://www.facebook.com/limitdev/) · [Pinterest](https://www.pinterest.com/limitdev/)
