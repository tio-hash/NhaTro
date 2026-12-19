const { test } = require('node:test'),
  { fixture, setup, assert } = require('../scripts/fixture.cjs')
test('A01 · truy xuất theo khu, thay đổi nội quy, quyền khách', async (t) => {
  const { client } = await fixture(t),
    a = await client('a'),
    g = await client(),
    { site, room } = await setup(a)
  await g('chat', { question: 'noi quy', site }, 403)
  await a('listing', { room, detail: 'Bếp', visible: 1 })
  await a('rates', { site, kind: 'Internet', price: 100000, period: '2026-05', qty: 1 })
  const ask = async (question) => (await g('chat', { question, site })).answer
  assert.match(await ask('wifi gia bao nhieu'), /100.000/)
  assert.match(await ask('phòng trống'), /101/)
  assert.match(await ask('may gio dong cua'), /23/)
  await a('sites', { id: site, address: 'Huế', name: 'An Bình', rules: 'Về trước 22 giờ' })
  assert.match(await ask('quy định'), /22/)
  assert.match(await ask('thời tiết'), /Bạn muốn/)
})
