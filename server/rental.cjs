const { input, check, month, last, days, money } = require('./db.cjs')
const { find, active } = require('./model.cjs'),
  { hide } = require('./property.cjs')
const types = ['Điện', 'Nước', 'Internet', 'Giữ xe', 'Vệ sinh']
function notice(d, user, detail, tag = null) {
  d.run('INSERT OR IGNORE INTO notices(user,at,detail,tag) VALUES(?,?,?,?)', user, d.now(), detail, tag)
}
function notifyLease(d, id, text, tag) {
  for (const r of d.all(
    'SELECT p.user FROM members m JOIN people p ON p.id=m.person WHERE m.lease=? AND p.user IS NOT NULL',
    id,
  ))
    notice(d, r.user, text, tag)
}
function handover(d, l, kind) {
  for (const a of d.all('SELECT * FROM assets WHERE room=?', l.room))
    d.add('handovers', {
      lease: l.id,
      asset: a.id,
      day: d.today(),
      kind,
      qty: a.qty,
      condition: a.condition,
    })
}
function overlap(d, room, start, end, except = 0) {
  check(
    !d.get(
      'SELECT id FROM leases WHERE room=? AND id<>? AND start<=? AND coalesce(closed,end)>=?',
      room,
      except,
      end,
      start,
    ),
    'Trùng thời hạn thuê',
  )
}
function validPeriod(l, p, t) {
  return p >= month(l.start) && p <= month(l.closed || l.end) && p <= month(t) && l.start <= t
}
function meter(d, id, kind, p) {
  return d.get(
    'SELECT * FROM meters WHERE lease=? AND kind=? AND period<=? ORDER BY period DESC LIMIT 1',
    id,
    kind,
    p,
  )
}
// Kỳ đầu và cuối tính theo ngày bao gồm cả hai đầu mút. Chốt tiền nguyên trên từng dòng.
function calculate(d, l, p, room) {
  const first = Math.max(1, l.start.slice(0, 7) === p ? +l.start.slice(8) : 1),
    end = l.closed || l.end
  const length = +last(p).slice(8),
    final = month(end) === p ? +end.slice(8) : length
  const ratio = (final - first + 1) / length
  const lines = [],
    missing = []
  function line(kind, qty, price, old = null, value = null) {
    check(Number.isSafeInteger(Math.round(qty * price)), 'Số tiền vượt giới hạn')
    lines.push({ kind, qty, price, old, value, amount: Math.round(qty * price) })
  }
  line('Tiền phòng', ratio, l.rent)
  for (const kind of types) {
    const rate = d.get(
      'SELECT * FROM rates WHERE site=? AND kind=? AND period<=? ORDER BY period DESC LIMIT 1',
      room.site,
      kind,
      p,
    )
    if (!rate) {
      missing.push('giá ' + kind)
      continue
    }
    if (types.indexOf(kind) < 2) {
      const m = meter(d, l.id, kind, p)
      const r = m && d.get('SELECT * FROM readings WHERE meter=? AND period=?', m.id, p)
      if (!r) {
        missing.push('chỉ số ' + kind)
        continue
      }
      line(kind, +(r.value - r.old).toFixed(3), rate.price, r.old, r.value)
    } else line(kind, ratio * rate.qty * (kind === 'Giữ xe' ? l.bikes : 1), rate.price)
  }
  return { lines, missing, total: lines.reduce((a, r) => a + r.amount, 0) }
}
// Neo vào kỳ gốc kể cả khi lập bù sau nhiều tháng.
function dueDate(start, period) {
  const regular = period + '-10'
  return start > regular ? days(start, 7) : regular
}
function missingPeriods(d, x, save = false) {
  const pending = []
  for (const l of x.leases) {
    const r = find(x, 'rooms', l.room)
    for (let p = month(l.start); validPeriod(l, p, d.today()); p = month(p, 1)) {
      if (d.get('SELECT id FROM bills WHERE lease=? AND period=?', l.id, p)) continue
      const { missing, lines, total } = calculate(d, l, p, r)
      if (missing.length || !save) {
        pending.push({ lease: l.id, room: l.room, period: p, missing })
        continue
      }
      const due = dueDate(l.start, p)
      const bill = d.add('bills', { lease: l.id, period: p, due, total })
      for (const row of lines) d.add('lines', { bill, ...row })
      notifyLease(
        d,
        l.id,
        'Hóa đơn ' +
          r.name +
          ' kỳ ' +
          p +
          ' · ' +
          money(total) +
          ' · hạn ' +
          due.split('-').reverse().join('/'),
      )
    }
  }
  return pending
}
function rental(d, x, action, b) {
  const { num, str, day, period, one } = input(b),
    t = d.today(),
    user = x.me.id
  const item = (n) => find(x, n, num('id'))
  switch (action) {
    case 'assets': {
      const room = find(x, 'rooms', num('room')).id
      const row = { room, name: str('name'), qty: num('qty', 1, 10000), condition: str('condition') }
      if (b.id) {
        check(item('assets').room === room, 'Sai phòng')
        d.edit('assets', b.id, row)
        return {}
      }
      return { id: d.add('assets', row) }
    }
    case 'lease': {
      const r = find(x, 'rooms', num('room')),
        start = day('start'),
        end = day('end')
      check(
        r.status !== 'Bảo trì' && start >= r.since && start <= end,
        'Phòng bảo trì hoặc thời hạn không hợp lệ',
      )
      overlap(d, r.id, start, end)
      const people = b.people
      check(
        Array.isArray(people) &&
          people.length &&
          people.length <= r.capacity &&
          new Set(people).size === people.length,
        'Kiểm tra số thành viên và sức chứa',
      )
      const deposit = num('deposit', 0),
        id = d.add('leases', {
          room: r.id,
          start,
          end,
          rent: num('rent'),
          deposit,
          bikes: num('bikes', 0, 100),
        })
      for (const person of people) {
        find(x, 'people', person)
        check(
          !d.get(
            'SELECT m.id FROM members m JOIN leases l ON l.id=m.lease WHERE m.person=? AND l.start<=? AND coalesce(l.closed,l.end)>=?',
            person,
            end,
            start,
          ),
          'Người thuê đã có hợp đồng cùng thời gian',
        )
        d.add('members', { lease: id, person })
      }
      for (const kind of types.slice(0, 2))
        d.add('meters', { lease: id, kind, period: month(start), initial: num(kind, 0, 1e8, 1000) })
      d.add('history', { lease: id, day: t, detail: 'Ký từ ' + start + ' đến ' + end })
      d.add('deposits', { lease: id, day: t, kind: 'Nhận cọc', amount: deposit })
      hide(d, r.id)
      handover(d, { id, room: r.id }, 'Nhận')
      return { id }
    }
    case 'renew': {
      const l = item('leases'),
        end = day('end')
      check(!l.closed && l.end >= t && end > l.end, 'Không thể gia hạn')
      overlap(d, l.room, l.start, end, l.id)
      check(
        !d.get(
          `SELECT a.id FROM members a JOIN members b ON b.person=a.person JOIN leases z ON z.id=b.lease WHERE a.lease=? AND z.id<>? AND z.start<=? AND coalesce(z.closed,z.end)>?`,
          l.id,
          l.id,
          end,
          l.end,
        ),
        'Thành viên đã ký hợp đồng tiếp theo',
      )
      check(
        l.end === last(month(l.end)) ||
          !x.bills.some((a) => a.lease === l.id && a.period === month(l.end)),
        'Kỳ cuối lẻ ngày đã chốt. Lập hợp đồng tiếp theo.',
      )
      d.edit('leases', l.id, { end })
      d.add('history', { lease: l.id, day: t, detail: 'Gia hạn từ ' + l.end + ' đến ' + end })
      return {}
    }
    case 'close': {
      const l = item('leases'),
        amount = num('amount', 0, l.deposit),
        reason = str('reason')
      check(!l.closed && l.start <= t, 'Hợp đồng chưa bắt đầu hoặc đã thanh lý')
      const closed = l.end < t ? l.end : t
      const unit = find(x, 'rooms', l.room)
      const bill = x.bills.find((a) => a.lease === l.id && a.period === month(closed))
      if (bill && closed < l.end && closed < last(month(closed))) {
        // Giữ giá đã chốt, giảm nghĩa vụ trước khi xét khoản hoàn.
        const before = month(l.end) === month(closed) ? +l.end.slice(-2) : +last(month(closed)).slice(-2)
        const first = month(l.start) === month(closed) ? +l.start.slice(-2) : 1
        const reduction = x.lines
          .filter((z) => z.bill === bill.id && z.old === null)
          .reduce(
            (s, z) =>
              s +
              z.amount -
              Math.round((z.price * z.qty * (+closed.slice(-2) - first + 1)) / (before - first + 1)),
            0,
          )
        if (reduction > 0) {
          d.add('adjustments', { bill: bill.id, day: t, amount: reduction })
          notifyLease(d, l.id, 'Hóa đơn #' + bill.id + ' giảm ' + money(reduction) + ' khi thanh lý')
        }
      }
      d.edit('leases', l.id, { closed })
      d.add('deposits', { lease: l.id, day: t, kind: 'Hoàn cọc', amount: l.deposit - amount, reason })
      if (amount) {
        d.add('deposits', { lease: l.id, day: t, kind: 'Khấu trừ', amount, reason })
        d.add('ledger', {
          site: unit.site,
          day: t,
          kind: 'Thu khác',
          amount,
          detail: 'Khấu trừ cọc #' + l.id + ' · ' + reason,
        })
      }
      handover(d, l, 'Trả')
      d.add('history', { lease: l.id, day: t, detail: 'Thanh lý ' + closed + ' · ' + reason })
      return {}
    }
    case 'rates': {
      const site = find(x, 'sites', num('site')).id,
        kind = one('kind', types),
        p = period()
      const id = d.add('rates', {
        site,
        kind,
        period: p,
        price: num('price', 0, 1e7),
        qty: types.indexOf(kind) < 2 ? 1 : num('qty', 0, 100),
      })
      missingPeriods(d, x, true)
      return { id }
    }
    case 'meter':
    case 'reading': {
      const l = find(x, 'leases', num('lease')),
        p = period(),
        kind = one('kind', types.slice(0, 2))
      check(validPeriod(l, p, t), 'Kỳ ngoài thời hạn')
      const m = meter(d, l.id, kind, p)
      check(
        m && !x.bills.some((z) => z.lease === l.id && z.period === p),
        'Kỳ đã chốt hoặc thiếu đồng hồ',
      )
      if (action === 'meter') {
        check(
          !x.readings.some((a) => a.meter === m.id && a.period >= p),
          'Đã có chỉ số kỳ này hoặc sau đó',
        )
        return {
          id: d.add('meters', { lease: l.id, kind, period: p, initial: num('initial', 0, 1e8, 1000) }),
        }
      }
      const prev =
        p === m.period
          ? m.initial
          : d.get('SELECT value FROM readings WHERE meter=? AND period=?', m.id, month(p, -1))?.value
      check(prev != null, 'Thiếu chỉ số kỳ trước')
      const value = num('value', prev, 1e8, 1000)
      check(b.confirmed === true, 'Hãy xác nhận chỉ số')
      const id = d.add('readings', { meter: m.id, period: p, old: prev, value })
      missingPeriods(d, { leases: [l], rooms: x.rooms }, true)
      return { id }
    }
    case 'catchup':
      return { message: 'Đã chạy bù. Số kỳ còn thiếu dữ liệu · ' + missingPeriods(d, x, true).length }
    case 'cash':
    case 'pay':
    case 'review': {
      check(action !== 'pay' || x.me.role === 'tenant', 'Sai vai trò', 403)
      const review = action === 'review',
        pending = action === 'pay'
      const payment = review ? item('payments') : null
      if (review) check(payment.status === 'Chờ duyệt', 'Đã xử lý')
      const z = find(x, 'bills', payment?.bill ?? num('bill'))
      const amount = payment?.amount ?? num('amount')
      const status = review ? one('status', ['Đã thu', 'Từ chối']) : pending ? 'Chờ duyệt' : 'Đã thu'
      if (status !== 'Từ chối') check(amount <= z.debt, 'Số tiền vượt dư nợ', 400, 'amount')
      if (pending)
        check(
          !d.get("SELECT id FROM payments WHERE bill=? AND status='Chờ duyệt' AND user=?", z.id, user),
          'Bạn đã gửi yêu cầu đang chờ duyệt',
        )
      const row = { status, day: status === 'Đã thu' ? t : null }
      if (review) d.edit('payments', payment.id, row)
      else
        d.add('payments', {
          ...row,
          bill: z.id,
          user,
          amount,
          method: pending ? one('method', ['Chuyển khoản', 'Tiền mặt']) : 'Tiền mặt',
          ref: str('ref', 100, 8),
        })
      const text = 'Hóa đơn #' + z.id + ' · ' + status + ' · ' + money(amount)
      if (pending) notice(d, find(x, 'rooms', find(x, 'leases', z.lease).room).owner, text)
      else notifyLease(d, z.lease, text)
      return {}
    }
    case 'refund': {
      const bill = item('bills')
      check(bill.refund > 0, 'Không còn tiền cần hoàn')
      const room = find(x, 'leases', bill.lease).room
      const ledger = d.add('ledger', {
        site: find(x, 'rooms', room).site,
        day: t,
        amount: bill.refund,
        kind: 'Chi',
        detail: 'Hoàn tiền đã thu vượt hóa đơn #' + bill.id,
      })
      check(
        d.run('UPDATE adjustments SET ledger=? WHERE bill=? AND ledger IS NULL', ledger, bill.id)
          .changes === 1,
        'Đã xác nhận hoàn',
      )
      notifyLease(d, bill.lease, 'Đã hoàn ' + money(bill.refund) + ' cho hóa đơn #' + bill.id)
      return {}
    }
    case 'ledger': {
      const site = find(x, 'sites', num('site')).id,
        when = day('day')
      check(when <= t, 'Chỉ ghi khoản đã thực hiện')
      return {
        id: d.add('ledger', {
          site,
          day: when,
          kind: one('kind', ['Thu khác', 'Chi']),
          amount: num('amount'),
          detail: str('detail'),
        }),
      }
    }
  }
}
module.exports = { dueDate, rental, types, missingPeriods, notice, notifyLease }
