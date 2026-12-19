const { test } = require('node:test'),
  { fixture, setup, assert } = require('../scripts/fixture.cjs')
const { sheet, pdfText } = require('../scripts/check-files.cjs')
const { alerts } = require('../server/community.cjs')
test('N03–04 · giữ lịch duy nhất, đổi, hủy, ẩn khi ký', async (t) => {
  const { client } = await fixture(t),
    a = await client('a'),
    g = await client(),
    h = await client(),
    { room, person } = await setup(a)
  await a('listing', { room, detail: 'Ban công', visible: 1 })
  const listing = (await g()).catalog[0].id
  const b = { op: 'new', slot: '2026-05-02T10:00', listing, name: 'Khách thử', phone: '0000000000' }
  const race = await Promise.allSettled([g('book', b), h('book', b)])
  assert.equal(race.filter((y) => y.status === 'fulfilled').length, 1)
  const code = race
    .find((y) => y.value)
    .value.message.split(' ')
    .pop()
  await a('appointment', { id: 1, status: 'Đã duyệt' })
  await g('book', { op: 'change', slot: '2026-05-03T11:30', code })
  await g('book', { op: 'cancel', code })
  await g('book', b)
  await a('lease', {
    room,
    people: [person],
    start: '2026-05-01',
    end: '2026-05-31',
    deposit: 0,
    bikes: 0,
    rent: 3000000,
    Điện: 0,
    Nước: 0,
  })
  assert.equal((await g()).catalog.length, 0)
  await g('book', b, 400)
})
test('N02, C11–12 · mốc hết hạn, thông báo và sự cố', async (t) => {
  const { client, d, set } = await fixture(t),
    a = await client('a'),
    c = await client('c'),
    other = await client('d'),
    { room, person, site } = await setup(a)
  await c('link', { code: (await a('invite', { id: person })).message.split(' ').pop() })
  const { id: lease } = await a('lease', {
    room,
    people: [person],
    start: '2026-05-01',
    end: '2026-06-01',
    deposit: 0,
    bikes: 0,
    rent: 3000000,
    Điện: 0,
    Nước: 0,
  })
  assert.equal((await a()).notices.length, 0)
  await a('notice', { type: 'site', id: site, kind: 'Nội quy', detail: 'Giữ trật tự' })
  const { id } = await c('issue', { lease, detail: 'Sửa cửa' })
  for (const status of ['Tiếp nhận', 'Đang sửa', 'Hoàn tất'])
    await a('step', { id, status, detail: 'Cửa' })
  const x = await c()
  assert.equal(x.steps.length, 3)
  assert.equal(x.notices.length, 4)
  assert.equal((await other()).notices.length, 0)
  assert.equal((await other()).issues.length, 0)
  for (const day of ['2026-05-02', '2026-05-25', '2026-05-31', '2026-06-01', '2026-06-02']) {
    set(day)
    alerts(d)
    alerts(d)
  }
  assert.equal(d.get('SELECT count(*) n FROM notices WHERE user=1 AND tag IS NOT NULL').n, 3)
})
test('N06 · đọc lại XLSX và PDF, kiểm quyền', async (t) => {
  const { client } = await fixture(t),
    a = await client('a'),
    b = await client('b'),
    { site } = await setup(a)
  await a('ledger', { site, kind: 'Thu khác', day: '2026-05-01', amount: 123456, detail: 'Thu thêm' })
  const url = 'file?type=report&site=' + site + '&period=2026-05'
  await b(url, undefined, 403)
  const xml = sheet(await a(url + '&ext=xlsx')),
    text = pdfText(await a(url))
  assert.match(xml, /An Bình/)
  assert.match(xml, /<v>123456<\/v>/)
  assert.match(xml, /2026-05/)
  assert.match(text, /An Bình/)
  assert.match(text, /2026-05/)
  assert.match(text, /123.456/)
})
