const { check, input, hash, random } = require('./db.cjs')
const { find } = require('./model.cjs')
function hide(d, room) {
  d.run('UPDATE listings SET visible=0 WHERE room=?', room)
  d.run(
    "UPDATE appointments SET status='Đã hủy' WHERE listing IN (SELECT id FROM listings WHERE room=?) AND slot>? AND status IN ('Chờ duyệt','Đã duyệt')",
    room,
    d.now(),
  )
}
function property(d, x, action, b) {
  const { num, str, email, phone } = input(b),
    owner = x.me.id
  if (action === 'link') {
    const p = d.get(
      'SELECT * FROM people WHERE invite=? AND expires>? AND user IS NULL AND email=?',
      hash(str('code')),
      d.clock(),
      x.me.email,
    )
    check(p, 'Lời mời không hợp lệ, hết hạn hoặc sai email')
    d.edit('people', p.id, { invite: null, user: owner })
    return {}
  }
  if (action === 'invite') {
    const p = find(x, 'people', num('id')),
      code = random()
    check(!p.user, 'Đã liên kết')
    d.edit('people', p.id, { invite: hash(code), expires: d.clock() + 86400000 })
    return { message: 'Mã mời trong 24 giờ cho ' + p.email + ' · ' + code }
  }
  if (action === 'remove') {
    const type = input(b).one('type', ['sites', 'buildings', 'floors', 'rooms', 'people'])
    find(x, type, num('id'))
    d.run('DELETE FROM ' + type + ' WHERE id=?', b.id)
    return {}
  }
  const parent = {
    buildings: ['sites', 'site'],
    floors: ['buildings', 'building'],
    rooms: ['floors', 'floor'],
  }
  if (!['sites', 'people', ...Object.keys(parent)].includes(action)) return
  const old = b.id === undefined ? null : find(x, action, num('id'))
  const row = { name: str('name', 80) }
  if (action === 'sites')
    Object.assign(row, { owner, address: str('address'), rules: str('rules', 1500) })
  if (action === 'people') {
    Object.assign(row, { owner, phone: phone(), email: email(), note: str('note', 300, 0) })
    check(!old?.user || old.email === row.email, 'Không đổi email đã liên kết')
    if (old && row.email !== old.email) row.invite = null
  }
  if (parent[action]) {
    const [type, key] = parent[action]
    row[key] = find(x, type, num(key)).id
    check(!old || old[key] === row[key], 'Không thể chuyển cấp quản lý')
  }
  if (action === 'rooms') {
    Object.assign(row, {
      price: num('price'),
      capacity: num('capacity', 1, 50),
      area: num('area', 1, 5000, 100),
      amenities: str('amenities'),
      since: old?.since || d.today(),
    })
    check(
      !x.leases.some(
        (l) =>
          l.room === old?.id &&
          !l.closed &&
          l.end >= d.today() &&
          x.members.filter((m) => m.lease === l.id).length > row.capacity,
      ),
      'Vượt sức chứa',
    )
  }
  const id = old?.id || d.add(action, row)
  if (old) d.edit(action, id, row)
  if (action === 'rooms') {
    const repair = x.repairs.find((a) => a.room === id && !a.end)
    if (num('maintenance', 0, 1)) {
      check(
        !x.leases.some((l) => l.room === id && !l.closed && l.end >= d.today()),
        'Phòng đang có hợp đồng',
      )
      if (!repair) d.add('repairs', { room: id, start: d.today() })
      hide(d, id)
    } else if (repair) d.edit('repairs', repair.id, { end: d.today() })
  }
  return { id }
}
module.exports = { property, hide }
