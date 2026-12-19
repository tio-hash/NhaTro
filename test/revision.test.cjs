const { test } = require('node:test')
const { fixture, setup, assert } = require('../scripts/fixture.cjs')
const { types, dueDate } = require('../server/rental.cjs')
test('Hạn theo ngày nhận và kỳ chạy bù', () => {
  for (const [start, expected] of [
    ['05-01', '05-10'],
    ['05-10', '05-10'],
    ['05-16', '05-23'],
    ['05-28', '06-04'],
    ['05-31', '06-07'],
    ['02-28', '03-07'],
  ])
    assert.equal(dueDate('2026-' + start, '2026-' + start.slice(0, 2)), '2026-' + expected)
  assert.equal(dueDate('2024-02-29', '2024-02'), '2024-03-07')
  assert.equal(dueDate('2025-12-31', '2025-12'), '2026-01-07')
  assert.equal(dueDate('2025-12-31', '2026-01'), '2026-01-10')
})
async function prepare(t, fees = false) {
  const ctx = await fixture(t),
    a = await ctx.client('a'),
    { site, room, person } = await setup(a)
  const period = '2026-05'
  for (const kind of types) await a('rates', { kind, site, period, price: fees ? 31000 : 0, qty: 1 })
  const { id } = await a('lease', {
    room,
    people: [person],
    start: '2026-05-01',
    end: '2026-07-31',
    rent: 3100000,
    deposit: 500000,
    bikes: 1,
    Điện: 0,
    Nước: 0,
  })
  for (const kind of types.slice(0, 2))
    await a('reading', { lease: id, period, kind, value: 1, confirmed: true })
  return { ...ctx, a, id, bill: (await a()).bills[0].id }
}
for (const [paid, debt, refund, day, fees = false] of [
  [0, 1500000, 0, 15],
  [1000000, 500000, 0, 15],
  [2000000, 0, 500000, 15],
  [3100000, 0, 1600000, 15],
  [0, 3100000, 0, 31],
  [0, 1607000, 0, 15, true],
]) {
  test('Thanh lý ngày ' + day + ' đã thu ' + paid + ' dịch vụ ' + fees, async (t) => {
    const { d, a, id, client, set, bill } = await prepare(t, fees)
    if (paid) await a('cash', { bill, amount: paid, ref: 'payment1' })
    set('2026-05-' + day)
    const owner = await client('a')
    const close = { id, amount: fees ? 100000 : 0, reason: 'Đã bàn giao' }
    await owner('close', close)
    await owner('close', close, 400)
    const x = await owner(),
      z = x.bills[0]
    assert.equal(z.debt, debt)
    assert.equal(z.refund, refund)
    assert.equal(z.total, debt + paid - refund)
    assert.equal(x.stats.at(-1).expense, 0)
    assert.equal(x.stats.at(-1).other, close.amount)
    assert.equal(x.stats.at(-1).due, z.total)
    assert.equal(d.get('select total from bills').total, fees ? 3255000 : 3100000)
    assert.equal(d.get('select count(*) n from adjustments').n, day === 31 ? 0 : 1)
    if (refund) {
      await owner('refund', { id: bill })
      assert.equal((await owner()).stats.at(-1).expense, refund)
      assert.equal((await owner()).bills[0].refund, 0)
    }
    await owner('refund', { id: bill }, 400)
  })
}
test('Thu hóa đơn cũ theo ngày xác nhận', async (t) => {
  const { client, set, bill } = await prepare(t)
  set('2026-06-02')
  const a = await client('a')
  await a('cash', { bill, amount: 700000, ref: 'payment1' })
  const { stats } = await a()
  assert.equal(stats.at(-1).received, 700000)
  assert.equal(stats.at(-2).received, 0)
  assert.equal(stats.at(-2).debt, 2400000)
})
test('Trợ lý giữ kỳ mục tiêu, chuyển năm, truy vấn bổ sung', async (t) => {
  const { d, a, bill } = await prepare(t)
  await a('cash', { bill, amount: 700000, ref: 'payment1' })
  const ask = (question) => a('ask', { question })
  for (const q of [
    'Thu trừ chi tháng vừa rồi',
    'Tháng trước phòng nào tăng điện trên 30%',
    'lợi nhuận tháng gần nhất đã kết thúc',
  ]) {
    const r = await ask(q)
    assert.equal(r.period, '2026-04', q)
    if (r.intent === 4) assert.match(r.answer, /2026-04-01/)
  }
  assert.equal((await ask('Điện tháng này tăng trên 30% so với tháng trước')).period, '2026-05')
  for (const q of ['tháng 5/2026', 'tháng 5 năm 2026'])
    assert.equal((await ask('doanh thu ' + q)).total, 700000)
  for (const n of [3, 6, 12])
    assert.equal((await ask('lợi nhuận ' + n + ' tháng gần nhất')).total, 700000)
  for (const [q, v] of [
    ['Doanh thu tháng này bao nhiêu?', 700000],
    ['Tổng chi phí tháng này bao nhiêu?', 0],
    ['Tổng công nợ hiện tại bao nhiêu?', 2400000],
    ['Có bao nhiêu phòng trống?', 0],
    ['Tỷ lệ lấp đầy hiện tại bao nhiêu?', 100],
    ['Những phòng nào đang bảo trì?', 0],
    ['Có bao nhiêu người đang thuê?', 1],
  ])
    assert.equal((await ask(q)).total, v, q)
  const x = require('../server/model.cjs').scope(d, { id: 1, role: 'owner' })
  x.today = '2027-01-01'
  assert.equal(
    require('../server/assistant.cjs').ask(d, x, { question: 'Thu trừ chi tháng vừa rồi' }).period,
    '2026-12',
  )
})

test('Trợ lý phân biệt khoảng tháng hoàn tất, gần nhất và tháng đơn qua năm', async (t) => {
  const { d, bill } = await prepare(t)
  const x = require('../server/model.cjs').scope(d, { id: 1, role: 'owner' })
  x.today = '2027-01-15'
  for (const [i, p] of ['2026-07', '2026-10', '2026-12', '2027-01'].entries()) {
    const day = p + '-01'
    x.payments.push({ bill, day, amount: 100 * (i+1), status: 'Đã thu' })
    x.ledger.push({ site: x.sites[0].id, day, amount: i+1, kind: 'Chi' })
  }
  for (const [phrase, units] of [
    ['tháng trước', 3], ['trong 6 tháng trước', 6],
    ['6 tháng gần nhất', 9], ['cách đây 3 tháng', 2],
  ]) {
    for (const [kind, factor] of [['doanh thu',100], ['chi phí',1], ['lợi nhuận',99]]) {
      const question = kind + ' ' + phrase
      assert.equal(require('../server/assistant.cjs').ask(d,x,{question}).total, units * factor, question)
    }
  }
})

test('Trợ lý chỉ đếm phòng Trống đúng khu và chủ, loại Giữ chỗ', async (t) => {
  const { client } = await fixture(t)
  const a = await client('a'), b = await client('b')
  const { room, roomData, person, site } = await setup(a)
  const other = await setup(b,'d')
  await a('rooms', { ...roomData, name: '102', maintenance: 1 })
  await a('rooms', { ...roomData, name: '103' })
  const question = 'Có bao nhiêu phòng trống?'
  assert.equal((await a('ask',{question,site})).total,2)
  await a('lease',{room,people:[person],start:'2026-06-01',end:'2026-08-31',rent:3000000,deposit:0,bikes:0,Điện:0,Nước:0})
  assert.equal((await a()).rooms.find(r=>r.id===room).status,'Giữ chỗ')
  assert.equal((await a('ask',{question,site})).total,1)
  assert.equal((await a('ask',{question})).total,1)
  await a('ask',{question,site:other.site},403)
})
