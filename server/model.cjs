const { check } = require('./db.cjs')
const active = (l, t) => l.start <= t && l.end >= t && !l.closed
function scope(d, u) {
  const { all, today } = d,
    t = today(),
    owner = u.role === 'owner',
    tenant = u.role === 'tenant',
    admin = u.role === 'admin'
  const x = { me: u, today: t }
  const ids = (name, key = 'id') => new Set(x[name].map((r) => r[key]))
  function child(name, parent, fk, table = name) {
    const ok = ids(parent)
    x[name] = all('SELECT * FROM ' + table).filter((r) => ok.has(r[fk]))
  }
  x.people = all(
    'SELECT id,owner,name,email,note,phone,user FROM people' +
      (admin ? '' : tenant ? ' WHERE user=?' : ' WHERE owner=?'),
    ...(admin ? [] : [u.id]),
  )
  child('members', 'people', 'person')
  const mine = ids('members', 'lease')
  x.rooms = all(
    'SELECT * FROM units' +
      (admin
        ? ''
        : tenant
          ? ' WHERE id IN (SELECT l.room FROM leases l JOIN members m ON l.id=m.lease JOIN people p ON p.id=m.person WHERE p.user=?)'
          : ' WHERE owner=?'),
    ...(admin ? [] : [u.id]),
  )
  child('leases', 'rooms', 'room')
  if (tenant) x.leases = x.leases.filter((l) => mine.has(l.id))
  let floors = ids('rooms', 'floor')
  x.sites = all(
    'SELECT * FROM sites' + (owner ? ' WHERE owner=?' : ''),
    ...(owner ? [u.id] : []),
  ).filter((s) => !tenant || x.rooms.some((r) => r.site === s.id))
  child('buildings', 'sites', 'site')
  if (tenant) x.buildings = x.buildings.filter((b) => x.rooms.some((r) => r.building === b.id))
  child('floors', 'buildings', 'building')
  if (tenant) x.floors = x.floors.filter((f) => floors.has(f.id))
  child('repairs', 'rooms', 'room')
  for (const r of x.rooms) {
    r.status = x.repairs.some((a) => a.room === r.id && !a.end)
      ? 'Bảo trì'
      : x.leases.some((l) => l.room === r.id && active(l, t))
        ? 'Đang thuê'
        : x.leases.some((l) => l.room === r.id && !l.closed && l.start > t)
          ? 'Giữ chỗ'
          : 'Trống'
  }
  child('rates', 'sites', 'site')
  for (const n of ['history', 'deposits', 'meters', 'handovers', 'issues', 'bills'])
    child(n, 'leases', 'lease', n === 'bills' ? 'balances' : n)
  if (tenant) x.issues = x.issues.filter((i) => i.user === u.id)
  child('steps', 'issues', 'issue')
  child('readings', 'meters', 'meter')
  child('lines', 'bills', 'bill')
  child('payments', 'bills', 'bill')
  child('assets', 'rooms', 'room')
  if (tenant) {
    x.assets = x.assets
      .filter((a) => x.handovers.some((h) => h.asset === a.id))
      .map((a) => {
        const last = x.handovers.filter((h) => h.asset === a.id).at(-1)
        return { ...a, qty: last.qty, condition: last.condition }
      })
    x.payments = x.payments.map(({ ref, user, ...a }) => ({ ...a, mine: user === u.id }))
  }
  if (!tenant) {
    child('ledger', 'sites', 'site')
    child('listings', 'rooms', 'room')
    child('appointments', 'listings', 'listing')
    x.appointments.forEach((a) => delete a.secret)
  }
  x.notices = all('SELECT * FROM notices WHERE user=? ORDER BY id DESC', u.id)
  if (admin) {
    x.users = all('SELECT id,name,email,role,locked FROM users')
    x.audit = all('SELECT * FROM audit ORDER BY id DESC')
  }
  return x
}
function find(x, type, id) {
  const r = x[type]?.find((a) => a.id === id)
  check(r, 'Không tìm thấy hoặc không có quyền', 403)
  return r
}
function catalog(d) {
  return d.all(
    `SELECT l.id,l.detail,r.name,r.price,r.area,r.amenities,r.capacity,r.site,s.name zone,s.address,s.rules
 FROM listings l JOIN units r ON r.id=l.room JOIN sites s ON s.id=r.site
 WHERE visible=1 AND NOT EXISTS(SELECT 1 FROM leases a WHERE a.room=r.id AND a.closed IS NULL AND a.end>=?)
 AND NOT EXISTS(SELECT 1 FROM repairs m WHERE m.room=r.id AND m.end IS NULL)`,
    d.today(),
  )
}
module.exports = { active, scope, find, catalog }
