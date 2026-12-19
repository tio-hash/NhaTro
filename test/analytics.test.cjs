const { test } = require('node:test'),
  assert = require('node:assert/strict')
const { anomalies, project, forecast } = require('../server/analytics.cjs')
test('A03 · thiếu kỳ, bằng 0, đổi đồng hồ, MAD và ngưỡng', () => {
  const x = {
    rooms: [{ id: 1, site: 1 }],
    leases: [{ id: 1, room: 1, start: '2026-01-01', end: '2026-12-31' }],
    meters: [{ id: 1, lease: 1, kind: 'Điện', period: '2026-01' }],
    readings: [100, 100, 100, 130, 0, 100, 131].map((value, i) => ({
      meter: 1,
      period: '2026-0' + (i + 1),
      old: 0,
      value,
    })),
  }
  const row = (p) => anomalies(x, 1, '2026-0' + p).find((z) => z.kind === 'Điện')
  assert.equal(row(4).alert, false)
  assert.equal(row(6).pct, null)
  assert.equal(row(7).alert, true)
  assert.equal(row(8).current, null)
  x.meters.push({ id: 2, lease: 1, kind: 'Điện', period: '2026-07' })
  assert.equal(row(7).n, 0)
})

test('A04 · hồi quy cuốn chiếu, thiếu dữ liệu, thay đổi lịch sử, bỏ tháng dở', () => {
  assert.equal(project([1, 2]), null)
  assert.equal(project([0, 0, 50, 50, 50, 50, 50]).method, 'Giữ tháng cuối')
  const a = project([10, 20, 30, 40, 50, 60])
  assert.equal(a.mae, 0)
  assert.equal(a.baseline, 10)
  assert.deepEqual(a.future, [80, 90, 100])
  // y trung bình 230/6, độ dốc 225/17,5. Tháng thứ tám cách tâm 4,5 tháng.
  assert.deepEqual(project([10, 20, 30, 40, 50, 80], 100).future, [96.19, 100, 100])
  assert.deepEqual(project([6, 5, 4, 3, 2, 1]).future, [0, 0, 0])
  const x = {
    today: '2026-07-12',
    rooms: [{ id: 1, since: '2026-01-01' }],
    repairs: [],
    leases: [{ id: 1, room: 1, start: '2026-01-01', end: '2026-12-31' }],
    bills: [{ id: 1, lease: 1, period: '2026-01', total: 500, debt: 0 }],
    ledger: [],
    payments: [{ bill: 1, day: '2026-07-01', amount: 500, status: 'Đã thu' }],
  }
  assert.equal(forecast(x, 0).income.future[0], 0)
  x.payments[0].day = '2026-06-01'
  assert.ok(forecast(x, 0).income.future[0] > 0)
  assert.deepEqual(forecast(x, 0).periods, ['2026-08', '2026-09', '2026-10'])
})
