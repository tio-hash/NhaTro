const { test } = require('node:test'),
  { fixture, setup, assert } = require('../scripts/fixture.cjs')
test('C01–04 · cách ly chủ và người thuê, lời mời một lần, bảo trì', async (t) => {
  const { client } = await fixture(t),
    [a, b, c, d] = await Promise.all(['a', 'b', 'c', 'd'].map(client))
  const x = await setup(a),
    y = await setup(b, 'd')
  await a('remove', { id: x.site, type: 'sites' }, 409)
  await a('rooms', { id: y.room, ...x.roomData }, 403)
  await b('rooms', { ...x.roomData }, 403)
  await a('rooms', { id: x.room, ...x.roomData, maintenance: 1 })
  assert.equal((await a()).rooms[0].status, 'Bảo trì')
  const code = (await a('invite', { id: x.person })).message.split(' ').pop()
  await d('link', { code }, 400)
  await c('link', { code })
  await c('link', { code }, 400)
  assert.equal((await d()).people.length, 0)
  assert.equal((await c()).people.length, 1)
  await c('remove', { id: x.room, type: 'rooms' }, 403)
  await a('remove', { id: x.room, type: 'rooms' })
  assert.equal((await a()).rooms.length, 0)
})
test('C01 · cấp quyền, đặt lại, thu hồi, hết hạn, CSRF', async (t) => {
  const { client, d, set, url } = await fixture(t),
    a = await client('a'),
    g = await client(),
    e = await client('e')
  const email = 'f@example.test',
    password = 'MatKhau1'
  await g('register', { email, password, name: 'F', role: 'admin' }, 403)
  await g('register', { email, password, name: 'F' })
  await e('manage', { id: 6, role: 'owner', locked: 0 })
  await g('forgot', { email: 'a@example.test' })
  const token = d.all('SELECT * FROM tokens')[0]
  const fs = require('node:fs'),
    folder = d.folder + '/outbox/'
  const code = fs
    .readFileSync(folder + fs.readdirSync(folder)[0], 'utf8')
    .split('\n')
    .pop()
  assert.notEqual(code, token.id)
  await g('reset', { token: code, password: 'MatKhau2' })
  await g('reset', { token: code, password }, 400)
  assert.ok(!(await a()).me)
  await g('forgot', { email })
  set('2026-05-02')
  const expired = fs
    .readdirSync(folder)
    .map((f) => fs.readFileSync(folder + f, 'utf8'))
    .find((s) => s.includes(email))
    .split('\n')
    .pop()
  await g()
  await g('reset', { token: expired, password }, 400)
  assert.equal((await fetch(url + '/remove', { method: 'POST' })).status, 403)
})
