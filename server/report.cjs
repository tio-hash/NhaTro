const { input, month, last, check, money } = require('./db.cjs'),
  { find } = require('./model.cjs')
const { pdf } = require('../kit/pdf.cjs'),
  { xlsx } = require('../kit/xlsx.cjs')
const sum = (rows, k = 'amount') => rows.reduce((s, r) => s + r[k], 0)
function filter(x, q) {
  const site = Number(q.site || 0),
    period = input({ period: q.period || month(x.today) }).period()
  if (site) find(x, 'sites', site)
  return { site, period }
}
function metrics(x, site, p) {
  const rooms = x.rooms.filter((r) => !site || r.site === site)
  const ids = new Set(rooms.map((a) => a.id)),
    leases = x.leases.filter((l) => ids.has(l.room)),
    ls = new Set(leases.map((l) => l.id))
  const bills = x.bills.filter((a) => ls.has(a.lease)),
    bs = new Set(bills.map((z) => z.id)),
    invoices = bills.filter((z) => z.period === p)
  const received = sum(
    x.payments.filter((a) => bs.has(a.bill) && a.status === 'Đã thu' && a.day.startsWith(p)),
  )
  const ledger = x.ledger.filter((a) => (!site || a.site === site) && a.day.startsWith(p))
  const other = sum(ledger.filter((a) => a.kind === 'Thu khác')),
    expense = sum(ledger.filter((a) => a.kind === 'Chi'))
  const day = last(p) < x.today ? last(p) : x.today
  const usable = rooms.filter(
    (r) =>
      r.since <= day &&
      !x.repairs.some((m) => m.room === r.id && m.start <= day && (!m.end || m.end > day)),
  )
  const occupiedRooms = usable.filter((r) =>
    leases.some(
      (l) => l.room === r.id && l.start <= day && l.end >= day && (!l.closed || l.closed > day),
    ),
  )
  const occupied = occupiedRooms.length
  const occupancy = usable.length ? +((occupied * 100) / usable.length).toFixed(2) : null
  return {
    period: p,
    due: sum(invoices, 'total'),
    debt: sum(invoices, 'debt'),
    received,
    other,
    expense,
    profit: received + other - expense,
    occupancy,
    availableIds: usable.map((r) => r.id),
    occupiedIds: occupiedRooms.map((r) => r.id),
    occupied,
    usable: usable.length,
    vacancy: occupancy == null ? null : +(100 - occupancy).toFixed(2),
    day,
  }
}
function series(x, site, p, n = 6) {
  return Array.from({ length: n }, (_, i) => metrics(x, site, month(p, i + 1 - n)))
}
function file(res, x, q) {
  let file,
    ext = 'pdf',
    title
  if (q.type === 'report') {
    check(x.me.role !== 'tenant', 'Không có quyền', 403)
    const { site, period } = filter(x, q),
      zone = site ? find(x, 'sites', site).name : 'Tất cả khu'
    const headers = [
      'Khu',
      'Kỳ',
      'Phải thu',
      'Đã thu',
      'Thu khác',
      'Chi',
      'Lợi nhuận',
      'Còn nợ',
      'Lấp đầy %',
    ]
    const stats = series(x, site, period)
    const rows = stats.map((a) => [
      zone,
      a.period,
      a.due,
      a.received,
      a.other,
      a.expense,
      a.profit,
      a.debt,
      a.occupancy ?? '—',
    ])
    rows.push([
      zone,
      'Tổng',
      ...['due', 'received', 'other', 'expense', 'profit', 'debt'].map((k) => sum(stats, k)),
      '—',
    ])
    title = 'Báo cáo dòng tiền'
    if (q.ext === 'xlsx') {
      ext = 'xlsx'
      file = xlsx({ headers, rows })
    } else
      file = pdf({
        title,
        subtitle: zone + ' · 6 kỳ đến ' + period + ' · VND',
        headers,
        rows,
        footer: 'Lấp đầy cuối kỳ hoặc hôm nay. Nợ theo số dư hiện tại.',
      })
  } else {
    const receipt = q.type === 'receipt',
      a = receipt ? find(x, 'payments', Number(q.id)) : null
    if (a) check(a.status === 'Đã thu', 'Giao dịch chưa xác nhận')
    const z = find(x, 'bills', a?.bill || Number(q.id)),
      l = find(x, 'leases', z.lease),
      r = find(x, 'rooms', l.room)
    title = (receipt ? 'Biên nhận #' + a.id + ' · ' : '') + 'Hóa đơn #' + z.id
    const rows = x.lines
      .filter((y) => y.bill === z.id)
      .map((y) => [y.kind, y.old ?? '—', y.value ?? '—', +y.qty.toFixed(5), y.price, y.amount])
    if (z.reduction)
      rows.push(
        ['Hóa đơn gốc', '', '', '', '', z.original],
        ['Giảm khi thanh lý', '', '', '', '', -z.reduction],
      )
    if (z.excess)
      rows.push([z.refunded ? 'Đã hoàn ' + z.refunded : 'Cần hoàn', '', '', '', '', z.excess])
    rows.push(['Tổng', '', '', '', '', z.total], ['Còn nợ', '', '', '', '', z.debt])
    file = pdf({
      title,
      subtitle:
        find(x, 'sites', r.site).name + ' · Phòng ' + r.name + ' · Kỳ ' + z.period + ' · Hạn ' + z.due,
      headers: ['Khoản', 'Đầu', 'Cuối', 'Số lượng', 'Đơn giá', 'Thành tiền'],
      rows,
      footer: a
        ? 'Đã nhận ' + money(a.amount) + ' · ' + a.method + ' · ' + a.day
        : 'Đã thu ' + money(z.paid) + ' · Đơn vị VND',
    })
  }
  res.setHeader(
    'Content-Type',
    ext === 'pdf'
      ? 'application/pdf'
      : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  )
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="nha-minh-' + (q.type === 'report' ? 'bao-cao' : 'chung-tu') + '.' + ext + '"',
  )
  res.end(file)
}
module.exports = { metrics, series, sum, file, filter }
