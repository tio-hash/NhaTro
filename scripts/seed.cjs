const { connect, random, month, days, last } = require('../server/db.cjs')
const { password } = require('../server/auth.cjs')
const { scope } = require('../server/model.cjs')
const { missingPeriods, types } = require('../server/rental.cjs')
const { alerts } = require('../server/community.cjs')
const path = require('node:path'),
  fs = require('node:fs')
async function seed(d) {
  const file = path.join(d.folder, 'tai-khoan.txt')
  if (d.get('SELECT id FROM users LIMIT 1') || fs.existsSync(file)) return null
  const accounts = []
  for (const [key, name, role] of [
    ['admin', 'Quản trị mẫu', 'admin'],
    ['chu', 'Minh An', 'owner'],
    ['chu2', 'Hải Yến', 'owner'],
    ['thue', 'Lan Chi', 'tenant'],
    ['thue2', 'Thanh Tú', 'tenant'],
    ['thue3', 'Bảo Nam', 'tenant'],
  ]) {
    const pass = random().slice(0, 16)
    accounts.push({ name, email: key + '@example.test', role, pass, password: await password(pass) })
  }
  const t = d.today(),
    p = month(t),
    first = month(p, -18),
    start = first + '-01',
    add = d.add
  return d.tx(() => {
    if (d.get('SELECT id FROM users LIMIT 1')) return null
    for (const a of accounts) {
      const { pass, ...row } = a
      a.id = add('users', row)
    }
    let index = 0
    for (const [i, name] of ['An Bình', 'Vườn Nắng', 'Sông Xanh'].entries()) {
      const owner = i === 2 ? 3 : 2
      const site = add('sites', {
        owner,
        name,
        address: ['Quận 3, TP.HCM', 'Thủ Đức, TP.HCM', 'Hải Châu, Đà Nẵng'][i],
        rules:
          'Giờ đóng cửa ' +
          (i === 0 ? '23' : '22') +
          ' giờ. Giữ yên tĩnh sau 21 giờ. Không hút thuốc trong phòng.',
      })
      types.forEach((kind, j) =>
        add('rates', {
          site,
          kind,
          period: first,
          price: [3500, 15000, 100000, 80000, 50000][j],
          qty: 1,
        }),
      )
      const building = add('buildings', { site, name: 'Tòa ' + String.fromCharCode(65 + i) })
      for (let f = 1; f <= 2; f++) {
        const floor = add('floors', { building, name: 'Tầng ' + f })
        for (let k = 1; k <= 4; k++) {
          const room = add('rooms', {
            floor,
            name: String.fromCharCode(65 + i) + f + '0' + k,
            price: 3000000 + i * 400000 + k * 100000,
            area: 18 + k * 2,
            capacity: 3,
            amenities: k % 2 ? 'Ban công, máy lạnh' : 'Bếp riêng, cửa sổ',
            since: start,
          })
          if (k === 4) {
            if (f === 2) add('repairs', { room, start: days(t, -4) })
            else {
              const listing = add('listings', {
                room,
                visible: 1,
                detail: 'Phòng thoáng sáng, có chỗ để xe, gần trạm xe buýt.',
              })
              add('appointments', {
                listing,
                name: 'Khách mẫu',
                phone: '0000000000',
                slot: days(t, 2) + 'T14:00',
                status: 'Chờ duyệt',
              })
            }
            continue
          }
          const n = index++,
            user = n === 0 ? 4 : n === 1 ? 5 : n === 12 ? 6 : null
          const person = add('people', {
            name: user ? accounts[user - 1].name : 'Người ở ' + (n + 1),
            owner,
            email: user ? accounts[user - 1].email : 'mau' + n + '@example.test',
            phone: '0000000000',
            user,
            note: 'Hồ sơ minh họa',
          })
          const begin = month(first, n % 6) + '-01',
            end = days(t, n % 6 === 0 ? 7 : n % 6 === 2 ? 30 : 150)
          const lease = add('leases', {
            room,
            start: begin,
            end,
            rent: 3000000 + i * 400000 + k * 100000,
            deposit: 3000000,
            bikes: 1,
          })
          add('members', { lease, person })
          add('history', { lease, day: begin, detail: 'Ký đến ' + end })
          add('deposits', { lease, day: begin, kind: 'Nhận cọc', amount: 3000000 })
          const asset = add('assets', { room, name: 'Tủ áo', qty: 1, condition: 'Tốt' })
          add('handovers', { lease, asset, day: begin, kind: 'Nhận', qty: 1, condition: 'Tốt' })
          if (user) add('issues', { lease, user, detail: 'Vòi nước bị rò', status: 'Mới' })
          for (const kind of types.slice(0, 2)) {
            const electric = kind === 'Điện'
            let value = electric ? 1200 : 90
            const meter = add('meters', { lease, kind, initial: value, period: month(begin) })
            for (let j = n % 6; j <= 18; j++) {
              if (j === 18 && n % 6 === 5) continue
              const old = value
              value += electric
                ? j === 18
                  ? [131, 130, 100][n % 3]
                  : j === 17
                    ? 100
                    : 90 + ((n + j) % 16)
                : j === 18 && n % 4 === 0
                  ? 30
                  : 5 + (j % 3)
              add('readings', { meter, period: month(first, j), old, value })
            }
          }
        }
      }
      for (let j = 0; j <= 18; j++)
        add('ledger', {
          site,
          day: month(first, j) + '-01',
          amount: 400000 + j * 5000,
          kind: 'Chi',
          detail: 'Vệ sinh khu chung',
        })
    }
    missingPeriods(d, scope(d, { id: 1, role: 'admin' }), true)
    for (const z of d.all('SELECT * FROM bills')) {
      const current = z.period === p,
        status = current && z.lease % 4 === 1 ? 'Chờ duyệt' : 'Đã thu'
      if (current && z.lease % 4 === 3) continue
      add('payments', {
        bill: z.id,
        user:
          status === 'Chờ duyệt'
            ? d.get(
                'SELECT p.user FROM people p JOIN members m ON p.id=m.person WHERE m.lease=?',
                z.lease,
              ).user || 2
            : z.lease <= 12
              ? 2
              : 3,
        method: 'Tiền mặt',
        amount: current && z.lease % 4 === 2 ? 2000000 : z.total,
        status,
        day: status === 'Chờ duyệt' ? null : current ? t : z.period + '-08',
        ref: random(),
      })
    }
    alerts(d)
    fs.writeFileSync(
      file,
      accounts
        .map(
          (a) =>
            a.name +
            ' · ' +
            { admin: 'Quản trị', owner: 'Chủ nhà', tenant: 'Người thuê' }[a.role] +
            ' · ' +
            a.email +
            ' · ' +
            a.pass,
        )
        .join('\r\n'),
      { flag: 'wx', mode: 0o600 },
    )
    return accounts
  })
}
if (require.main === module) {
  const d = connect()
  seed(d)
    .then((a) =>
      console.log(
        a
          ? 'Đã tạo dữ liệu mẫu. Xem ' + path.join(d.folder, 'tai-khoan.txt')
          : 'Đã có dữ liệu hoặc tệp tài khoản. Giữ nguyên.',
      ),
    )
    .finally(() => d.db.close())
}
module.exports = { seed }
