const { test } = require('node:test'),
  assert = require('node:assert/strict')
const { scope } = require('../server/model.cjs'),
  { connect, month, days } = require('../server/db.cjs')
const { ask } = require('../server/assistant.cjs'),
  { seed } = require('../scripts/seed.cjs')
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os')
test('A05 · 4 câu nguyên văn, 8 biến thể, truy vấn độc lập, đổi dữ liệu', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-')),
    d = connect(path.join(dir, 'data.sqlite'), () => Date.parse('2026-08-15T16:59:00Z'))
  t.after(() => {
    d.db.close()
    fs.rmSync(dir, { recursive: true, force: true })
  })
  await seed(d)
  const query = (question, id = 2) => ask(d, scope(d, { role: 'owner', id }), { question })
  const cases = [
    [
      'Tháng này còn những phòng nào chưa đóng tiền?',
      'ai chua thanh toan tien phong',
      'phòng nào còn nợ tiền thuê',
    ],
    [
      'Phòng nào có mức tiêu thụ điện tăng trên 30% so với tháng trước?',
      'dien tang hon 30 phan tram',
      'liệt kê phòng dùng điện tăng trên 30%',
    ],
    [
      'Có bao nhiêu hợp đồng sẽ hết hạn trong 30 ngày tới?',
      'hop dong sap dao han',
      'hợp đồng kết thúc trong 30 ngày',
    ],
    [
      'Tổng lợi nhuận trong 6 tháng gần nhất là bao nhiêu?',
      'lai rong 6 thang qua',
      'tính lời lỗ trong 6 tháng',
    ],
  ]
  const ids = (sql) =>
    d
      .all(sql)
      .map((a) => a.id)
      .sort()
  const expected = [
    ids(
      "SELECT b.id FROM bills b JOIN leases l ON l.id=b.lease JOIN units r ON r.id=l.room WHERE owner=2 AND period='2026-08' AND total>coalesce((SELECT sum(amount) FROM payments WHERE bill=b.id AND status='Đã thu'),0)",
    ),
    ids(
      "SELECT r.id FROM readings a JOIN readings b ON a.meter=b.meter JOIN meters m ON a.meter=m.id JOIN leases l ON l.id=m.lease JOIN units r ON r.id=l.room WHERE r.owner=2 AND m.kind='Điện' AND a.period='2026-08' AND b.period='2026-07' AND (a.value-a.old)*10>(b.value-b.old)*13",
    ),
    ids(
      "SELECT l.id FROM leases l JOIN units r ON r.id=l.room WHERE owner=2 AND l.end BETWEEN '2026-08-15' AND '2026-09-14'",
    ),
    d.get(
      "SELECT sum(a.amount)-(SELECT sum(amount) FROM ledger WHERE site IN (1,2) AND day>='2026-03-01') n FROM payments a JOIN bills b ON a.bill=b.id JOIN leases l ON l.id=b.lease JOIN units r ON r.id=l.room WHERE owner=2 AND day>='2026-03-01'",
    ).n,
  ]
  for (const [i, sentences] of cases.entries())
    for (const q of sentences) {
      const r = query(q)
      assert.equal(r.intent, i + 1, q)
      assert.deepEqual(r.ids?.sort() ?? r.total, expected[i])
    }
  assert.ok(expected[1].includes(1) && !expected[1].includes(2))
  assert.equal(query('điện tăng trên 31%').ids.length, 0)
  assert.equal(query('hợp đồng hết hạn trong 6 ngày').ids.length, 0)
  assert.notDeepEqual(query(cases[0][0], 3).ids, expected[0])
  assert.ok(query('phòng còn nợ tiền khu An Bình').ids.length < expected[0].length)
  assert.equal(query('phong chua tra tien thang 7 nam 2026').ids.length, 0)
  for (const q of [
    'xóa hợp đồng sắp hết hạn',
    'dự báo mưa',
    'lợi nhuận chủ khác',
    'công nợ và lợi nhuận',
  ])
    assert.equal(query(q).intent, undefined)
  d.run("UPDATE payments SET status='Đã thu',day='2026-08-15' WHERE status='Chờ duyệt'")
  assert.ok(query(cases[0][0]).ids.length < expected[0].length)
  d.run("UPDATE leases SET end='2026-12-20' WHERE id=1")
  assert.equal(query(cases[2][0]).ids.length, expected[2].length - 1)
})
