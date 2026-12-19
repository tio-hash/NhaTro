const { rank, norm } = require('./search.cjs')
const { input, check, days, month, money, last } = require('./db.cjs')
const { filter, series, sum } = require('./report.cjs')
const { missingPeriods } = require('./rental.cjs')
const { anomalies } = require('./analytics.cjs')
const samples = [
  [
    'phòng chưa đóng tiền tháng này',
    'còn phòng nào nợ tiền',
    'liệt kê hóa đơn chưa thanh toán',
    'ai còn thiếu tiền thuê',
    'danh sách phòng chưa trả đủ',
    'công nợ tháng',
  ],
  [
    'mức tiêu thụ điện tăng trên so với tháng trước',
    'phòng dùng điện tăng bao nhiêu phần trăm',
    'điện tăng vượt ngưỡng',
    'so sánh số điện kwh',
    'nước tăng mạnh',
    'tiêu thụ nước tăng',
  ],
  [
    'hợp đồng hết hạn trong ngày tới',
    'đếm hợp đồng sắp đáo hạn',
    'bao nhiêu hợp đồng cần gia hạn',
    'sắp hết hạn thuê',
    'hợp đồng kết thúc trong ngày',
  ],
  [
    'tổng lợi nhuận tháng gần nhất',
    'lãi bao nhiêu tháng qua',
    'tính lời lỗ',
    'thu trừ chi tháng vừa rồi',
    'lợi nhuận ròng',
    'lãi ròng nửa năm',
  ],
].flatMap((group, i) => group.map((text) => ({ text, intent: i + 1 })))
function ask(d, x, b) {
  const raw = input(b).str('question', 400),
    q = norm(raw)
  const unknown = {
    answer:
      'Tôi chỉ đọc dữ liệu của bạn. Hãy hỏi riêng về nợ, mức tăng điện nước, hạn hợp đồng hoặc lợi nhuận.',
  }
  if (
    /\b(xoa|sua|them|cap nhat|huy|ghi|drop|select|insert|update|delete|chu khac|mat khau|toan he thong|chu nha khac)\b/.test(
      q,
    )
  )
    return unknown
  const scores = rank(q, samples),
    best = scores[0],
    second = scores.find((a) => a.intent !== best.intent)
  if (best.score < 0.15 || best.score - second.score < 0.03) return unknown
  const intent = best.intent
  const clues = [
    null,
    /\b(no|chua|thieu)\b/,
    /\b(dien|kwh|nuoc)\b/,
    /\b(han|hop dong|dao han)\b/,
    /loi nhuan|\b(lai|loi lo|thu tru chi)\b/,
  ]
  if (!clues[intent].test(q) || clues.filter((a) => a && a.test(q)).length > 1) return unknown
  const zones = x.sites.filter((a) => (' ' + q + ' ').includes(' ' + norm(a.name) + ' '))
  if (zones.length > 1 || (!zones.length && /\bkhu\b/.test(q)))
    return { answer: 'Hãy chọn một khu thuộc tài khoản của bạn.' }
  let { site, period } = filter(x, { site: zones[0]?.id || b.site, period: b.period })
  const explicit = q.match(/\b(20\d\d) (\d{1,2})\b/),
    vn = q.match(/\b(?:thang )?(\d{1,2}) (?:nam )?(20\d\d)\b/)
  if (explicit || vn)
    period = input({
      period: explicit
        ? explicit[1] + '-' + explicit[2].padStart(2, '0')
        : vn[2] + '-' + vn[1].padStart(2, '0'),
    }).period()
  else if (/thang nay|hien tai|gan nhat/.test(q)) period = month(x.today)
  else if (q.includes('thang truoc') && !q.includes('so voi') && intent !== 2)
    period = month(x.today, -1)
  const zone = site ? x.sites.find((a) => a.id === site).name : 'Tất cả khu'
  const rooms = new Map(x.rooms.filter((r) => !site || r.site === site).map((r) => [r.id, r.name]))
  const leases = x.leases.filter((l) => rooms.has(l.room)),
    room = (l) => rooms.get(l.room) + ' (#' + l.id + ')'
  const result = { intent, site, period, page: ['', 'bills', 'meters', 'leases', 'dashboard'][intent] }
  let answer = zone + ' · ' + (intent === 3 ? x.today : period) + '\n'
  if (intent === 1) {
    const rows = x.bills.filter(
      (z) => z.period === period && z.debt > 0 && leases.some((l) => l.id === z.lease),
    )
    const missing = missingPeriods(d, x).filter((z) => rooms.has(z.room) && z.period === period)
    result.ids = rows.map((z) => z.id)
    answer +=
      rows.length +
      ' hóa đơn còn nợ · ' +
      money(sum(rows, 'debt')) +
      '\n' +
      rows
        .map(
          (z) =>
            room(leases.find((l) => l.id === z.lease)) +
            ' · ' +
            (z.total === z.debt ? 'chưa trả' : 'trả thiếu') +
            ' · ' +
            money(z.debt),
        )
        .join('\n')
    answer += '\nChưa lập hóa đơn · ' + (missing.map((z) => rooms.get(z.room)).join(', ') || 'không có')
  } else if (intent === 2) {
    const threshold = Number(
      raw.match(/(\d+(?:[.,]\d+)?)\s*%/)?.[1]?.replace(',', '.') ||
        q.match(/(\d+) phan tram/)?.[1] ||
        30,
    )
    check(threshold <= 100000, 'Ngưỡng không hợp lệ')
    const kind = q.includes('nuoc') ? 'Nước' : 'Điện',
      unit = kind === 'Điện' ? 'kWh' : 'm³'
    const rows = anomalies(x, site, period).filter(
      (a) =>
        a.kind === kind &&
        a.previous > 0 &&
        a.current != null &&
        Math.round(a.diff * 1000) * 100 > Math.round(a.previous * 1000) * threshold,
    )
    result.ids = rows.map((a) => a.room)
    answer +=
      kind +
      ' tăng trên ' +
      threshold +
      '% so với ' +
      month(period, -1) +
      ' · ' +
      rows.length +
      ' phòng\n' +
      rows
        .map(
          (a) =>
            a.name +
            ' · ' +
            a.previous +
            ' → ' +
            a.current +
            ' ' +
            unit +
            ' (+' +
            a.pct.toFixed(2) +
            '%)',
        )
        .join('\n')
  } else if (intent === 3) {
    const n = Number(q.match(/(\d+) ngay/)?.[1] ?? 30)
    check(n <= 3650, 'Khoảng ngày quá dài')
    const end = days(x.today, n)
    const rows = leases.filter(
      (l) => !l.closed && l.start <= x.today && l.end >= x.today && l.end <= end,
    )
    result.ids = rows.map((l) => l.id)
    answer +=
      'Đến hết ' +
      end +
      ' · ' +
      rows.length +
      ' hợp đồng\n' +
      rows.map((l) => room(l) + ' · ' + l.end).join('\n')
  } else {
    const n = Number(
      (!explicit && !vn && q.match(/(\d+) thang/)?.[1]) ||
        (/thang nay|thang truoc/.test(q) || explicit || vn ? 1 : 6),
    )
    check(n >= 1 && n <= 60, 'Chọn từ 1 đến 60 tháng')
    const rows = series(x, site, period, n)
    result.total = sum(rows, 'profit')
    answer +=
      rows[0].period +
      '-01 đến ' +
      (period === month(x.today) ? x.today : last(period)) +
      '\nThực thu ' +
      money(sum(rows, 'received')) +
      ' + thu khác ' +
      money(sum(rows, 'other')) +
      ' − thực chi ' +
      money(sum(rows, 'expense')) +
      '\nLợi nhuận dòng tiền · ' +
      money(result.total) +
      ' (loại cọc hoàn lại)'
  }
  return { ...result, answer }
}
module.exports = { ask }
