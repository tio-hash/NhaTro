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
function timeRange(q, today, selected) {
  const target = q.split(/so voi|so cung/)[0]
  const iso = target.match(/\b(20\d\d) (\d{1,2})\b/)
  const vn = target.match(/\b(\d{1,2}) (?:nam )?(20\d\d)\b/)
  if (iso || vn) {
    const period = iso ? iso[1] + '-' + iso[2].padStart(2, '0') : vn[2] + '-' + vn[1].padStart(2, '0')
    return { period: input({ period }).period(), count: 1 }
  }
  const range = target.match(/\b(cach day )?(\d+) thang\b( truoc\b)?/)
  if (range) {
    const count = Number(range[2])
    check(count >= 1 && count <= 60, 'Chọn từ 1 đến 60 tháng')
    if (range[1]) return { period: month(today, -count), count: 1 }
    return { period: month(today, range[3] ? -1 : 0), count }
  }
  if (/thang (truoc|vua roi|gan nhat da ket thuc)/.test(target))
    return { period: month(today, -1), count: 1 }
  if (/thang nay|hien tai/.test(target)) return { period: month(today), count: 1 }
  return { period: selected }
}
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
  const direct = [
    /doanh thu|thuc thu/,
    /chi phi|thuc chi/,
    /tong cong no|cong no hien tai/,
    /phong trong/,
    /lap day/,
    /bao tri/,
    /nguoi (dang )?thue/,
  ].flatMap((re, i) => (re.test(q) ? [5 + i] : []))
  if (direct.length > 1 || (direct.length && /loi nhuan|thu tru chi/.test(q))) return unknown
  const scores = rank(q, samples),
    best = scores[0],
    second = scores.find((a) => a.intent !== best.intent)
  if (!direct.length && (best.score < 0.15 || best.score - second.score < 0.03)) return unknown
  const intent = direct[0] || best.intent
  const clues = [
    null,
    /\b(no|chua|thieu)\b/,
    /\b(dien|kwh|nuoc)\b/,
    /\b(han|hop dong|dao han)\b/,
    /loi nhuan|\b(lai|loi lo|thu tru chi)\b/,
  ]
  if (!direct.length && (!clues[intent].test(q) || clues.filter((a) => a && a.test(q)).length > 1))
    return unknown
  const zones = x.sites.filter((a) => (' ' + q + ' ').includes(' ' + norm(a.name) + ' '))
  if (zones.length > 1 || (!zones.length && /\bkhu\b/.test(q)))
    return { answer: 'Hãy chọn một khu thuộc tài khoản của bạn.' }
  let { site, period } = filter(x, { site: zones[0]?.id || b.site, period: b.period })
  const range = timeRange(q, x.today, period)
  period = range.period
  const zone = site ? x.sites.find((a) => a.id === site).name : 'Tất cả khu'
  const rooms = new Map(x.rooms.filter((r) => !site || r.site === site).map((r) => [r.id, r.name]))
  const leases = x.leases.filter((l) => rooms.has(l.room)),
    room = (l) => rooms.get(l.room) + ' (#' + l.id + ')'
  const result = { intent, site, period, page: ['', 'bills', 'meters', 'leases', 'dashboard'][intent] }
  let answer = zone + ' · ' + (intent === 3 ? x.today : period) + '\n'
  if (intent >= 5) {
    const rows = series(x, site, period, range.count || 1)
    const stats = rows.at(-1)
    const allDebt = intent === 7 && !/thang|20\d\d/.test(q)
    if (intent <= 7) {
      const total = allDebt
        ? sum(
            x.bills.filter((z) => leases.some((l) => l.id === z.lease)),
            'debt',
          )
        : sum(rows, ['received', 'expense', 'debt'][intent - 5])
      const label = ['Doanh thu đã thu', 'Tổng chi phí', 'Tổng công nợ'][intent - 5]
      const span = allDebt ? 'mọi kỳ đến ' + x.today : rows[0].period + ' → ' + period
      return {
        ...result,
        total,
        mode: allDebt ? 'allDebt' : intent === 5 ? 'received' : '',
        page: rows.length > 1 ? 'dashboard' : ['payments', 'ledger', 'bills'][intent - 5],
        answer: zone + ' · ' + span + '\n' + label + ' · ' + money(total),
      }
    }
    const at = stats.day
    const active = leases.filter((l) => l.start <= at && l.end >= at && (!l.closed || l.closed > at))
    const maintenance = x.repairs.filter(
      (r) => rooms.has(r.room) && r.start <= at && (!r.end || r.end > at),
    )
    const people = new Set(
      x.members.filter((m) => active.some((l) => l.id === m.lease)).map((m) => m.person),
    )
    const vacant = at === x.today
      ? x.rooms.filter((r) => rooms.has(r.id) && r.status === 'Trống').length
      : stats.availableIds.filter((id) =>
          !active.some((l) => l.room === id) &&
          !leases.some((l) => l.room === id && !l.closed && l.start > at),
        ).length
    const total = [vacant, stats.occupancy, maintenance.length, people.size][
      intent - 8
    ]
    const detail = [
      total + ' phòng trống',
      'Lấp đầy ' + (stats.occupancy == null ? 'chưa có phòng khả dụng' : stats.occupancy + '%'),
      maintenance.length + ' phòng bảo trì · ' + maintenance.map((r) => rooms.get(r.room)).join(', '),
      people.size + ' người đang thuê',
    ][intent - 8]
    return {
      ...result,
      total,
      page: intent === 11 ? 'leases' : 'rooms',
      answer: zone + ' · ' + at + '\n' + detail,
    }
  }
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
    const n = range.count ?? 6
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
