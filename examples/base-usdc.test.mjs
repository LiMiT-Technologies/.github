import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lookup } from './base-usdc.mjs'

function fixture() {
  const address = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913'
  const item = {
    network: 'base', protocol: 'aave', types: ['lend', 'borrow'],
    workspace: '/earn/base/aave/usdc/', identity: address,
    assets: [{ symbol: 'USDC', address }],
  }
  const tool = {
    name: 'bitpont_earnOfferingSearch',
    annotations: { readOnlyHint: true, destructiveHint: false },
  }
  const data = { network: 'base', total: 1, nextPage: null, items: [item] }
  const calls = []
  const replies = {
    initialize: { protocolVersion: '2025-06-18', serverInfo: { name: 'bitpont' } },
    'tools/list': { tools: [tool] },
    'tools/call': { structuredContent: { state: 'available', data } },
  }
  const send = async request => {
    calls.push(request)
    if (request.method === 'notifications/initialized') return
    return { jsonrpc: '2.0', id: request.id, result: replies[request.method] }
  }
  return { send, calls, replies, item, data, tool }
}

test('one public catalogue lookup, no wallet inputs', async () => {
  const { send, calls } = fixture()
  assert.equal(await lookup(send), 'https://www.bitpont.com/earn/base/aave/usdc/')
  assert.deepEqual(calls.map(c => c.method),
    ['initialize', 'notifications/initialized', 'tools/list', 'tools/call'])
  assert.deepEqual(calls[3].params, {
    name: 'bitpont_earnOfferingSearch',
    arguments: { network: 'base', asset: 'USDC', category: 'lend', protocol: 'aave', limit: 3 },
  })
})

for (const [label, change] of Object.entries({
  'different server': f => { f.replies.initialize.serverInfo.name = 'other' },
  'incomplete tool list': f => { f.replies['tools/list'].nextCursor = 'more' },
  'missing tool': f => { f.replies['tools/list'].tools = [] },
  'changed permission': f => { f.tool.annotations.readOnlyHint = false },
  'destructive tool': f => { f.tool.annotations.destructiveHint = true },
})) {
  test('stop before lookup on ' + label, async () => {
    const f = fixture()
    change(f)
    await assert.rejects(lookup(f.send))
    assert.ok(!f.calls.some(c => c.method === 'tools/call'))
  })
}

for (const [label, change] of Object.entries({
  'error response': f => { f.replies['tools/call'].isError = true },
  'unavailable catalogue': f => { f.replies['tools/call'].structuredContent.state = 'unavailable' },
  'ambiguous offering': f => { f.data.items.push(f.item) },
  'incomplete result': f => { f.data.nextPage = 2 },
  'different network': f => { f.item.network = 'ethereum' },
  'symbol match on wrong contract': f => { f.item.assets[0].address = '0x' + '1'.repeat(40) },
  'different protocol': f => { f.item.protocol = 'other' },
  'borrow only': f => { f.item.types = ['borrow'] },
  'unexpected workspace': f => { f.item.workspace = '//example.org' },
})) {
  test('reject ' + label, async () => {
    const f = fixture()
    change(f)
    await assert.rejects(lookup(f.send))
  })
}
