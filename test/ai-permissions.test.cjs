const { test } = require('node:test')
const { fixture, setup, assert } = require('../scripts/fixture.cjs')

test('AI roles: guest/tenant blocked from A05; owner scoped; admin read-only A05', async (t) => {
  const { client } = await fixture(t)
  const [guest, a, b, tenant, admin] = await Promise.all([undefined, 'a', 'b', 'c', 'e'].map(client))
  const first = await setup(a), second = await setup(b, 'd')
  const question = 'Có bao nhiêu phòng trống?'
  for (const user of [guest, tenant, a, b, admin]) {
    assert.equal(typeof (await user('chat', { question })).answer, 'string')
  }
  await guest('ask', { question }, 401)
  await tenant('ask', { question }, 403)
  await tenant('ask', { question, role: 'admin', owner_id: 1, site: first.site }, 403)
  assert.equal((await a('ask', { question })).total, 1)
  assert.equal((await b('ask', { question })).total, 1)
  await a('ask', { question, site: second.site }, 403)
  assert.equal((await admin('ask', { question })).total, 2)
  assert.equal((await admin('ask', { question, site: first.site })).total, 1)
  assert.equal((await admin('ask', { question, site: second.site })).total, 1)
  await admin('ask', { question, site: 999999 }, 403)
  await admin('rooms', { ...first.roomData, name: 'no-write' }, 403)
  await admin('remove', { type: 'rooms', id: first.room }, 403)
  assert.equal((await a('ask', { question })).total, 1)
})
