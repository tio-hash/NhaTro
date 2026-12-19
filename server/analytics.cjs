const { month } = require('./db.cjs')
const { series } = require('./report.cjs')
function median(a) {
  const v = [...a].sort((a, b) => a - b)
  return (v[Math.floor(v.length / 2)] + v[Math.ceil(v.length / 2) - 1]) / 2
}
function anomalies(x, site, p) {
  const rows = []
  for (const l of x.leases) {
    const r = x.rooms.find((a) => a.id === l.room)
    if ((site && r.site !== site) || month(l.start) > p || month(l.closed || l.end) < p) continue
    for (const kind of ['Điện', 'Nước']) {
      const m = x.meters
        .filter((m) => m.lease === l.id && m.kind === kind && m.period <= p)
        .sort((a, b) => b.period.localeCompare(a.period))[0]
      const values = new Map(
        x.readings
          .filter((a) => a.meter === m?.id)
          .map((a) => [a.period, Math.round((a.value - a.old) * 1000) / 1000]),
      )
      const current = values.get(p) ?? null,
        previous = values.get(month(p, -1)) ?? null
      const history = Array.from({ length: 6 }, (_, j) => values.get(month(p, -1 - j))).filter(
        (v) => v != null,
      )
      const base = history.length >= 3 ? median(history) : null
      const mad = base === null ? null : median(history.map((v) => Math.abs(v - base)))
      const limit = base === null ? null : base + Math.max(3 * 1.4826 * mad, 0.3 * base, 1)
      const diff = current == null || previous == null ? null : +(current - previous).toFixed(3)
      const pct = diff == null || !previous ? null : (diff * 100) / previous
      const spike = limit != null && current != null && current > limit
      const reason = [
        current == null
          ? 'Thiếu kỳ hiện tại'
          : previous == null
            ? m?.period === p
              ? 'Đầu hợp đồng hoặc đổi đồng hồ'
              : 'Thiếu kỳ trước'
            : previous === 0
              ? 'Kỳ trước bằng 0'
              : '',
        base == null ? 'Thiếu nền' : spike ? 'Vượt ngưỡng nền' : 'Trong ngưỡng nền',
        pct > 30 ? 'Tăng trên 30%' : '',
      ]
        .filter(Boolean)
        .join(' · ')
      rows.push({
        room: r.id,
        lease: l.id,
        name: r.name,
        kind,
        current,
        previous,
        diff,
        pct,
        base,
        mad,
        limit,
        n: history.length,
        reason,
        alert: spike || pct > 30,
      })
    }
  }
  return rows.sort((a, b) => Number(b.alert) - Number(a.alert))
}
function project(values, max = Infinity) {
  if (values.length < 6) return null
  const round = (v) => (max === 100 ? +v.toFixed(2) : Math.round(v))
  function fit(train, h) {
    const center = (train.length - 1) / 2,
      mean = train.reduce((n, v) => n + v, 0) / train.length
    const slope =
      train.reduce((n, v, i) => n + (i - center) * (v - mean), 0) /
      train.reduce((n, v, i) => n + (i - center) ** 2, 0)
    return Math.min(max, Math.max(0, mean + slope * (train.length - 1 + h - center)))
  }
  let error = 0,
    baseline = 0
  for (let i = 4; i < values.length; i++) {
    error += Math.abs(values[i] - fit(values.slice(0, i), 1))
    baseline += Math.abs(values[i] - values[i - 1])
  }
  // So sánh trên các tháng đã khép lại rồi chọn phương pháp cho cả ba kỳ mới.
  const persistence = baseline < error
  return {
    n: values.length,
    method: persistence ? 'Giữ tháng cuối' : 'Hồi quy',
    mae: round(error / (values.length - 4)),
    baseline: round(baseline / (values.length - 4)),
    future: [2, 3, 4].map((h) => round(persistence ? values.at(-1) : fit(values, h))),
  }
}
function forecast(x, site) {
  const p = month(x.today),
    past = series(x, site, month(p, -1), 18)
  const start = past.findIndex((a) => a.usable || a.received)
  const history = start === -1 ? [] : past.slice(start)
  const vacancy = history.map((a) => a.vacancy)
  return {
    history,
    periods: [1, 2, 3].map((i) => month(p, i)),
    income: project(history.map((a) => a.received)),
    empty: project(vacancy.slice(vacancy.lastIndexOf(null) + 1), 100),
  }
}
module.exports = { anomalies, project, forecast }
