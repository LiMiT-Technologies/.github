// Node.js 20+. This checks a single market on Bitpont's stateless JSON endpoint.
import { pathToFileURL } from 'node:url'

const endpoint = 'https://www.bitpont.com/api/v1/mcp'
const protocolVersion = '2025-06-18'
const search = 'bitpont_earnOfferingSearch'
const input = { network: 'base', protocol: 'aave', asset: 'USDC', category: 'lend', limit: 3 }
// Base mainnet, https://developers.circle.com/stablecoins/usdc-contract-addresses
const usdc = '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913'
const path = '/earn/base/aave/usdc/'

async function post(message) {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' }
  if (message.method !== 'initialize') headers['MCP-Protocol-Version'] = protocolVersion
  const response = await fetch(endpoint, {
    method: 'POST', headers, body: JSON.stringify(message),
    redirect: 'error', signal: AbortSignal.timeout(15000),
  })
  if (response.headers.has('mcp-session-id')) throw Error('Unexpected session requirement')
  if (message.id === undefined && response.status === 202) return
  if (response.status !== 200 || !/^application\/json\b/i.test(response.headers.get('content-type'))) {
    throw Error('Expected JSON over HTTP 200. Received HTTP ' + response.status)
  }
  let bytes = 0
  const chunks = []
  for await (const chunk of response.body) {
    bytes += chunk.length
    if (bytes > 1024 * 1024) throw Error('Response exceeds 1 MiB')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

export async function lookup(send = post) {
  async function rpc(id, method, params) {
    const reply = await send({ jsonrpc: '2.0', id, method, params })
    if (reply?.jsonrpc !== '2.0' || reply.id !== id || 'error' in reply ||
        !reply.result || reply.result.isError) throw Error(method + ' failed')
    return reply.result
  }
  const hello = await rpc(1, 'initialize', {
    protocolVersion, capabilities: {}, clientInfo: { name: 'limit-example', version: '1.0' },
  })
  if (hello.protocolVersion !== protocolVersion || hello.serverInfo?.name !== 'bitpont') {
    throw Error('Unexpected protocol or server')
  }
  const ack = await send({ jsonrpc: '2.0', method: 'notifications/initialized' })
  if (ack !== undefined) throw Error('Unexpected initialization response')
  const list = await rpc(2, 'tools/list', {})
  const matches = list.tools.filter(tool => tool.name === search)
  const hints = matches[0]?.annotations
  if (list.nextCursor || matches.length !== 1 || hints?.readOnlyHint !== true ||
      hints.destructiveHint !== false) throw Error('Review the starter catalogue before proceeding')

  const result = await rpc(3, 'tools/call', { name: search, arguments: input })
  const { state, data } = result.structuredContent
  if (state !== 'available' || data?.network !== 'base' || data.total !== 1 ||
      data.nextPage !== null || !Array.isArray(data.items) || data.items.length !== 1) {
    throw Error('Expected one available Base market')
  }
  const [item] = data.items
  if (item.network !== 'base' || item.protocol !== 'aave' || item.workspace !== path ||
      !Array.isArray(item.types) || !item.types.includes('lend') ||
      item.identity?.toLowerCase() !== usdc || !Array.isArray(item.assets) ||
      item.assets.length !== 1 || item.assets[0].symbol !== 'USDC' ||
      item.assets[0].address?.toLowerCase() !== usdc) throw Error('Market or asset mismatch')
  return 'https://www.bitpont.com' + path
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.length === 2) {
    console.log(JSON.stringify({ name: search, arguments: input }, null, 2))
  } else if (process.argv.length === 3 && process.argv[2] === '--live') {
    try {
      console.log(await lookup())
    } catch (error) {
      console.error('Market unverified.', error.message)
      process.exitCode = 1
    }
  } else {
    console.error('Usage: node examples/base-usdc.mjs [--live]')
    process.exitCode = 2
  }
}
