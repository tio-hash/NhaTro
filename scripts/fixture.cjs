const { connect } = require('../server/db.cjs'),
  { password } = require('../server/auth.cjs'),
  { start } = require('../app.cjs')
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os'),
  assert = require('node:assert/strict')
async function fixture(t) {
  let time = Date.parse('2026-05-01T10:00+07:00')
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nha-')),
    d = connect(path.join(dir, 'test.sqlite'), () => time)
  const key = await password('MatKhau1')
  for (const name of ['a', 'b', 'c', 'd', 'e'])
    d.add('users', {
      name,
      email: name + '@example.test',
      password: key,
      role: name < 'c' ? 'owner' : name === 'e' ? 'admin' : 'tenant',
    })
  const server = start(d, 0)
  await require('node:events').once(server, 'listening')
  t.after(() => {
    server.shutdown()
    fs.rmSync(dir, { recursive: true, force: true })
  })
  const url = 'http://127.0.0.1:' + server.address().port
  async function client(name) {
    let cookie = '',
      csrf = ''
    async function req(action = 'api', body, code = 200) {
      const r = await fetch(url + '/' + action, {
        method: body ? 'POST' : 'GET',
        headers: { cookie, 'x-csrf': csrf, 'content-type': 'application/json' },
        body: JSON.stringify(body),
      })
      cookie = r.headers.get('set-cookie')?.split(';')[0] || cookie
      if (r.headers.get('content-type')?.includes('application/')) {
        if (!r.headers.get('content-type').includes('json')) {
          assert.equal(r.status, code)
          return Buffer.from(await r.arrayBuffer())
        }
      }
      const v = await r.json()
      assert.equal(r.status, code, action + ' ' + v.error)
      csrf = v.csrf || csrf
      return v
    }
    await req()
    if (name) {
      await req('login', { email: name + '@example.test', password: 'MatKhau1' })
      await req()
    }
    return req
  }
  return { d, client, url, set: (s) => (time = Date.parse(s + 'T10:00+07:00')) }
}
async function setup(a, user = 'c') {
  const { id: site } = await a('sites', { name: 'An Bình', address: 'Huế', rules: 'Đóng cửa 23 giờ' })
  const { id: building } = await a('buildings', { site, name: 'A' })
  const { id: floor } = await a('floors', { building, name: '1' })
  const roomData = {
    floor,
    name: '101',
    price: 3000000,
    capacity: 2,
    area: 20,
    amenities: 'Máy lạnh',
    maintenance: 0,
  }
  const { id: room } = await a('rooms', roomData)
  const { id: person } = await a('people', {
    name: user,
    email: user + '@example.test',
    phone: '0000000000',
    note: '',
  })
  return { site, building, floor, room, roomData, person }
}
module.exports = { fixture, setup, assert }
