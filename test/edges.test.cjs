const { test } = require('node:test'),
  { fixture, setup, assert } = require('../scripts/fixture.cjs')
const { types } = require('../server/rental.cjs')
const { scope } = require('../server/model.cjs')
const { metrics } = require('../server/report.cjs')
test('Đổi người giữa tháng, cọc, lịch sử, ngày chốt và chạy bù tại máy chủ', async (t) => {
  const { d, set, client } = await fixture(t)
  let a = await client('a')
  const { site, room, roomData, person } = await setup(a)
  const period = '2026-05'
  const { id: second } = await a('people', {
    email: 'd@example.test',
    name: 'Khách 2',
    phone: '0000000000',
    note: '',
  })
  const contract = {
    room,
    start: '2026-05-01',
    end: '2026-05-31',
    people: [person],
    rent: 3100000,
    deposit: 2000000,
    bikes: 0,
    Điện: 0,
    Nước: 0,
  }
  await a('rooms', { ...roomData, id: room, maintenance: 1 })
  await a('lease', contract, 400)
  await a('rooms', { ...roomData, id: room, maintenance: 0 })
  for (const kind of types) await a('rates', { kind, site, qty: 1, price: 0, period })
  const { id } = await a('lease', contract)
  await a('renew', { id, end: '2026-06-30' })
  set('2026-05-15')
  a = await client('a')
  await a('close', { id, amount: 50000, reason: '' }, 400)
  await a('close', { id, amount: 50000, reason: 'Vỡ kính' })
  const read = async (lease, p = period) => {
    for (const kind of types.slice(0, 2))
      await a('reading', { lease, period: p, kind, value: 20, confirmed: true })
  }
  await read(id)
  assert.equal((await a()).bills[0].total, 1500000)
  const { id: next } = await a('lease', { ...contract, start: '2026-05-16', people: [second] })
  assert.equal((await a()).rooms[0].status, 'Giữ chỗ')
  set('2026-05-31')
  a = await client('a')
  await read(next)
  const stats = (await a()).stats.at(-1)
  assert.equal(stats.due, 3100000)
  assert.equal(stats.profit, 50000)
  await a('close', { id: next, amount: 0, reason: 'Đủ' })
  set('2026-06-01')
  a = await client('a')
  const { id: last } = await a('lease', {
    ...contract,
    start: '2026-06-01',
    end: '2026-09-30',
    Điện: 20,
    Nước: 20,
  })
  await read(last, '2026-06')
  assert.equal((await a()).members.filter((m) => m.person === person).length, 2)
  assert.equal(d.all('PRAGMA foreign_key_check').length, 0)
  set('2026-07-01')
  a = await client('a')
  await a('meter', { lease: last, kind: 'Điện', period: '2026-07', initial: 0 })
  await a('reading', { lease: last, kind: 'Điện', period: '2026-07', value: 5, confirmed: true })
  assert.equal((await a()).readings.at(-1).old, 0)
  const m = d.get("SELECT id FROM meters WHERE lease=? AND kind='Nước'", last)
  d.add('readings', { meter: m.id, period: '2026-07', old: 20, value: 22 })
  require('../server/features.cjs').jobs(d)
  assert.equal((await a()).bills.length, 4)
})
test('Hạn quyền, phiên, dữ liệu sai kiểu, ngày Việt Nam và mẫu số bằng 0', async (t) => {
  const { client, d, url } = await fixture(t),
    a = await client('a'),
    e = await client('e'),
    c = await client('c')
  const { site, roomData } = await setup(a)
  const { id } = await a('sites', { name: 'Cơ sở hai', address: 'A', rules: 'Yên tĩnh' })
  await a('sites', { id, name: 'Khu mới', address: 'B', rules: 'Yên tĩnh' })
  assert.equal(metrics(scope(d, { id: 1, role: 'owner' }), id, '2026-05').occupancy, null)
  await a('rooms', { ...roomData, price: '100' }, 400)
  await a('rooms', { ...roomData, price: -1 }, 400)
  await a('ledger', { site, kind: 'Chi', amount: 1, detail: 'Chi', day: '2026-02-30' }, 400)
  await a('remove', { id, type: 'sites' })
  await c('ask', { question: 'công nợ' }, 403)
  await c('file?type=report', undefined, 403)
  await e('manage', { id: 1, role: 'owner', locked: 1 })
  await a('file?type=report', undefined, 401)
  await c('logout', {})
  await c('events', undefined, 401)
  assert.equal((await fetch(url + '/.local/tai-khoan.txt')).status, 401)
  assert.equal(require('../server/db.cjs').date(Date.parse('2026-12-31T17:00:00Z')), '2027-01-01T00:00')
})
