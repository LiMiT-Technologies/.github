// Node.js 20+. Search public tool metadata only. No wallet or credentials.
const searches = new Map([
  ['swap', 'quote'],
  ['bridge', 'quote'],
  ['earn', 'position'],
  ['derivatives', 'market'],
])
const [product, ...words] = process.argv.slice(2)
if (!searches.has(product)) {
  console.error('Usage: node discover.mjs <swap|bridge|earn|derivatives> [search words]')
  process.exitCode = 2
} else {
  const request = { product, q: words.join(' ').trim() || searches.get(product), limit: 5 }
  try {
    const response = await fetch('https://www.bitpont.com/api/v1/agent/tools', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(request),
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    })
    if (!response.ok) throw new Error('HTTP ' + response.status)
    console.log(JSON.stringify(await response.json(), null, 2))
  } catch (error) {
    console.error('Catalogue search failed:', error.message)
    process.exitCode = 1
  }
}
