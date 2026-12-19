const { active, find, catalog } = require('./model.cjs')
const { input, check, hash, random, days } = require('./db.cjs')
const { notice, notifyLease } = require('./rental.cjs'),
  { hide } = require('./property.cjs')
function alerts(d) {
  const t = d.today()
  for (const l of d.all(
    'SELECT l.*,r.name,r.owner FROM leases l JOIN units r ON l.room=r.id WHERE l.start<=? AND l.closed IS NULL AND l.end BETWEEN ? AND ?',
    t,
    t,
    days(t, 30),
  )) {
    const n = [1, 7, 30].find((n) => l.end <= days(t, n))
    const text = 'Hợp đồng #' + l.id + ' · ' + l.name + ' hết hạn ' + l.end + ' (mốc ' + n + ' ngày)',
      tag = [l.id, l.end, n].join('/')
    notice(d, l.owner, text, tag)
    notifyLease(d, l.id, text, tag)
  }
}
function booking(d, b) {
  const { num, str, one, phone } = input(b)
  const op = one('op', ['new', 'cancel', 'change', 'status'])
  const code = op === 'new' ? random() : str('code'),
    secret = hash(code)
  const a = d.get('SELECT * FROM appointments WHERE secret=?', secret)
  if (op !== 'new') {
    check(a, 'Mã lịch không hợp lệ')
    if (op === 'status') return { slot: a.slot, status: a.status }
    check(a.slot > d.now() && ['Chờ duyệt', 'Đã duyệt'].includes(a.status), 'Không thể sửa lịch')
    if (op === 'cancel') {
      d.edit('appointments', a.id, { status: 'Đã hủy' })
      const unit = d.get(
        'SELECT r.* FROM units r JOIN listings l ON l.room=r.id WHERE l.id=?',
        a.listing,
      )
      notice(d, unit.owner, 'Đã hủy lịch ' + unit.name + ' · ' + a.slot)
      return { message: 'Đã hủy lịch' }
    }
  }
  const listing = a?.listing || num('listing')
  check(
    catalog(d).some((l) => l.id === listing),
    'Tin không còn mở',
  )
  const slot = str('slot')
  check(
    /^20\d\d-\d\d-\d\dT([01]\d|2[0-3]):(00|30)$/.test(slot) &&
      Number.isFinite(Date.parse(slot + 'Z')) &&
      new Date(slot + 'Z').toISOString().slice(0, 16) === slot &&
      slot > d.now(),
    'Chọn giờ tương lai, phút 00 hoặc 30',
    400,
    'slot',
  )
  const row = { slot, status: 'Chờ duyệt' }
  if (a) d.edit('appointments', a.id, row)
  else d.add('appointments', { listing, name: str('name'), phone: phone(), secret, ...row })
  const r = d.get('SELECT r.* FROM units r JOIN listings l ON l.room=r.id WHERE l.id=?', listing)
  notice(d, r.owner, 'Lịch xem ' + r.name + ' · ' + slot)
  return { message: 'Đã giữ lịch ' + slot + '. Lưu mã để kiểm tra, đổi hoặc hủy · ' + code }
}
function community(d, x, action, b) {
  const { num, str, one } = input(b),
    user = x.me.id,
    t = d.today()
  const item = (n) => find(x, n, num('id'))
  switch (action) {
    case 'seen':
      d.edit('notices', item('notices').id, { seen: 1 })
      return {}
    case 'notice': {
      const type = one('type', ['site', 'room', 'person']),
        id = num('id'),
        detail = one('kind', ['Tiền phòng', 'Bảo trì', 'Nội quy']) + ' · ' + str('detail', 1200)
      find(x, { site: 'sites', room: 'rooms', person: 'people' }[type], id)
      const people = new Set()
      for (const l of x.leases.filter((l) => active(l, t))) {
        const r = find(x, 'rooms', l.room)
        for (const m of x.members.filter((m) => m.lease === l.id)) {
          const p = find(x, 'people', m.person)
          if (p.user && { site: r.site, room: r.id, person: p.id }[type] === id) people.add(p.user)
        }
      }
      check(people.size, 'Chưa có người ở liên kết trong phạm vi')
      for (const id of people) notice(d, id, detail)
      return { message: 'Đã gửi tới ' + people.size + ' tài khoản' }
    }
    case 'issue': {
      const l = find(x, 'leases', num('lease'))
      check(x.me.role === 'tenant' && active(l, t), 'Cần hợp đồng hiệu lực')
      const id = d.add('issues', { lease: l.id, user, detail: str('detail', 1000), status: 'Mới' })
      notice(d, find(x, 'rooms', l.room).owner, 'Yêu cầu sửa chữa #' + id)
      return { id }
    }
    case 'step': {
      const a = item('issues'),
        status = one('status', ['Tiếp nhận', 'Đang sửa', 'Hoàn tất'])
      check(a.status !== 'Hoàn tất', 'Đã hoàn tất')
      d.edit('issues', a.id, { status })
      d.add('steps', { issue: a.id, day: t, detail: status + ' · ' + str('detail') })
      notice(d, a.user, 'Yêu cầu #' + a.id + ' · ' + status)
      return {}
    }
    case 'listing': {
      const r = find(x, 'rooms', num('room')),
        visible = num('visible', 0, 1)
      check(!visible || r.status === 'Trống', 'Phòng không trống')
      const old = x.listings.find((z) => z.room === r.id)
      const row = { room: r.id, visible, detail: str('detail', 1000) }
      if (old) d.edit('listings', old.id, row)
      else d.add('listings', row)
      if (!visible) hide(d, r.id)
      return {}
    }
    case 'appointment': {
      const a = item('appointments')
      check(a.status === 'Chờ duyệt' && a.slot > d.now(), 'Lịch đã xử lý hoặc quá hạn')
      d.edit('appointments', a.id, { status: one('status', ['Đã duyệt', 'Từ chối']) })
      return {}
    }
  }
}
module.exports = { community, booking, alerts }
