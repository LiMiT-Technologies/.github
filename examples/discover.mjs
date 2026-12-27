// Node.js 20+. Search public tool metadata only. No wallet or credentials.
const searches = new Map([
  ['swap', 'swapQuote'],
  ['bridge', 'bridgeQuote'],
  ['earn', 'earnWalletExposure'],
  ['perps', 'perpMarkets'],
])
const [selection, ...words] = process.argv.slice(2)
// Keep the original CLI spelling. The REST catalogue uses perps for this market search.
const product = selection === 'derivatives' ? 'perps' : selection
if (!searches.has(product)) {
  console.error('Usage: node discover.mjs <swap|bridge|earn|perps|derivatives> [search words]')
  process.exitCode = 2
} else {
  const query = words.join(' ').trim()
  const request = { product, q: query || searches.get(product), limit: 5 }
  try {
    const response = await fetch('https://www.bitpont.com/api/v1/agent/tools', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(request),
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    })
    if (!response.ok) throw new Error('HTTP ' + response.status)
    const result = await response.json()
    const items = result?.data?.items
    if (result?.state !== 'available' || !Array.isArray(items)) throw Error('Catalogue unavailable')
    if (!query && !items.some(item => item?.mcp === 'bitpont_' + request.q &&
      Array.isArray(item.products) && item.products.includes(product))) {
      throw Error('Expected capability missing for ' + product)
    }
    console.log(JSON.stringify(result, null, 2))
  } catch (error) {
    console.error('Catalogue search failed:', error.message)
    process.exitCode = 1
  }
}
