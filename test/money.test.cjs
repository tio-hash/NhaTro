const { test } = require('node:test'),
  { fixture, setup, assert } = require('../scripts/fixture.cjs')
const { types } = require('../server/rental.cjs')
test('C05–10,14 · hợp đồng → điện nước → hóa đơn → thanh toán → thanh lý', async (t) => {
  const { d, client, set } = await fixture(t),
    a = await client('a'),
    c = await client('c'),
    other = await client('b'),
    stranger = await client('d')
  const { room, person, site, roomData } = await setup(a)
  const code = (await a('invite', { id: person })).message.split(' ').pop()
  await c('link', { code })
  const period = '2026-05',
    day = period + '-01'
  const asset = { room, name: 'Bàn', qty: 1, condition: 'Tốt' }
  await a('assets', asset)
  const leaseData = {
    room,
    people: [person],
    start: day,
    end: period + '-31',
    rent: 3000000,
    deposit: 3000000,
    bikes: 1,
    Điện: 1200,
    Nước: 90,
  }
  await a('lease', { ...leaseData, people: [person, 999] }, 403)
  assert.equal(d.get('SELECT count(*) n FROM leases').n, 0)
  await a('lease', { ...leaseData, people: [person, 2, 3] }, 400)
  const { id: lease } = await a('lease', leaseData)
  await a('lease', leaseData, 400)
  await a('remove', { type: 'rooms', id: room }, 409)
  await a('rooms', { ...roomData, id: room, maintenance: 1 }, 400)
  for (const [i, kind] of types.entries())
    await a('rates', { site, kind, price: [3500, 15000, 100000, 80000, 50000][i], qty: 1, period })
  const reading = { lease, period, kind: 'Điện', value: 1250, confirmed: true }
  await other('reading', reading, 403)
  await a('reading', { ...reading, confirmed: false }, 400)
  await a('reading', { ...reading, value: 1190 }, 400)
  await a('reading', reading)
  await a('reading', reading, 409)
  assert.equal((await a()).bills.length, 0)
  await a('reading', { ...reading, kind: 'Nước', value: 94 })
  await a('catchup', {})
  await a('catchup', {})
  await a('rates', { site, kind: 'Điện', price: 7000, qty: 1, period: '2026-06' })
  const x = await c(),
    bill = x.bills[0].id
  assert.equal(x.bills.length, 1)
  assert.equal(x.bills[0].total, 3465000)
  assert.deepEqual(
    x.lines.map((z) => z.amount),
    [3000000, 175000, 60000, 100000, 80000, 50000],
  )
  for (const fn of [other, stranger]) await fn('file?type=bill&id=' + bill, undefined, 403)
  assert.equal((await c('file?type=bill&id=' + bill)).subarray(0, 4).toString(), '%PDF')
  const pay = { bill, amount: 2000000, method: 'Chuyển khoản', ref: '12345678' }
  await c('pay', pay)
  await c('pay', pay, 400)
  assert.equal((await a()).bills[0].debt, 3465000)
  await a('review', { id: 1, status: 'Từ chối' })
  await c('pay', { ...pay, ref: 'abcdefgh' })
  await a('review', { id: 2, status: 'Đã thu' })
  await a('review', { id: 2, status: 'Đã thu' }, 400)
  await a('ledger', { site, kind: 'Chi', amount: 400000, day, detail: 'Sửa chữa' })
  const stats = async () => (await a()).stats.at(-1)
  assert.equal((await stats()).debt, 1465000)
  assert.equal((await stats()).profit, 1600000)
  await a('cash', pay, 400)
  await a('cash', { ...pay, amount: 1465000 })
  assert.equal((await stats()).debt, 0)
  assert.equal((await stats()).profit, 3065000)
  await a('assets', { ...asset, id: 1, condition: 'Trầy' })
  set('2026-05-31')
  const again = await client('a'),
    close = { id: lease, amount: 0, reason: 'Hoàn đủ' }
  await again('close', close)
  await again('close', close, 400)
  const end = await again()
  assert.equal(end.deposits[1].amount, 3000000)
  assert.equal(end.stats.at(-1).profit, 3065000)
  assert.deepEqual(
    end.handovers.map((h) => h.condition),
    ['Tốt', 'Trầy'],
  )
  assert.equal(end.rooms[0].status, 'Trống')
})
