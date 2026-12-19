const { promisify } = require('node:util'),
  crypto = require('node:crypto'),
  fs = require('node:fs'),
  path = require('node:path')
const { check, input, hash, random } = require('./db.cjs')
const derive = promisify(crypto.scrypt)
async function password(s, salt = random()) {
  const key = await derive(s, salt, 64, { N: 32768, r: 8, p: 2, maxmem: 67108864 })
  return salt + '.' + key.toString('hex')
}
function session(d, req, res) {
  let sid = req.headers.cookie?.match(/(?:^|; *)sid=([a-f0-9]{64})(?:;|$)/)?.[1]
  const s = sid && d.get('SELECT * FROM sessions WHERE id=? AND expires>?', hash(sid), d.clock())
  function create(user) {
    if (sid) d.run('DELETE FROM sessions WHERE id=?', hash(sid))
    sid = random()
    const val = { id: hash(sid), user, csrf: random(), expires: d.clock() + 28800000 }
    d.add('sessions', val)
    res.setHeader(
      'Set-Cookie',
      'sid=' +
        sid +
        '; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800' +
        (req.socket.encrypted ? '; Secure' : ''),
    )
    return val
  }
  const u = s?.user && d.get('SELECT id,name,email,role FROM users WHERE id=? AND locked=0', s.user)
  if (req.method === 'POST')
    check(
      s && req.headers['x-csrf'] === s.csrf,
      'Phiên đã hết hoặc yêu cầu không hợp lệ. Hãy tải lại trang.',
      403,
    )
  return { s: s || create(null), u: u || null, create }
}
function limitRequests() {
  const attempts = new Map()
  return (key, max) => {
    const t = Date.now()
    for (const [k, v] of attempts) if (t >= v.until) attempts.delete(k)
    if (!attempts.has(key)) attempts.set(key, { n: 0, until: t + 600000 })
    check(++attempts.get(key).n <= max, 'Quá nhiều lần thử. Vui lòng chờ 10 phút.', 429)
  }
}
async function auth(d, ctx, action, b, limit) {
  const { str, email, num, one } = input(b),
    { create, u } = ctx
  const revoke = (user) => {
    d.run('DELETE FROM sessions WHERE user=?', user)
    d.run('DELETE FROM tokens WHERE user=?', user)
  }
  if (action === 'logout') {
    create(null)
    return {}
  }
  if (action === 'manage') {
    check(u?.role === 'admin' && num('id') !== u.id, 'Không có quyền', 403)
    const id = b.id,
      role = one('role', ['admin', 'owner', 'tenant']),
      locked = num('locked', 0, 1)
    const old = d.get('SELECT role FROM users WHERE id=?', id)
    check(old, 'Không có tài khoản')
    check(
      role === old.role ||
        !d.get(
          'SELECT id FROM sites WHERE owner=? UNION SELECT id FROM people WHERE owner=? OR user=?',
          id,
          id,
          id,
        ),
      'Tài khoản đã gắn dữ liệu, chỉ có thể đổi trạng thái',
    )
    return d.tx(() => {
      d.edit('users', id, { role, locked })
      revoke(id)
      d.add('audit', {
        user: u.id,
        at: d.now(),
        action:
          'Phân quyền ' +
          { admin: 'Quản trị viên', owner: 'Chủ nhà', tenant: 'Người thuê' }[role] +
          ' · khóa ' +
          locked,
        target: id,
      })
      return {}
    })
  }
  limit('chung', 100)
  if (action === 'reset') {
    limit('reset', 12)
    const id = hash(str('token')),
      key = await password(str('password', 128, 8))
    return d.tx(() => {
      const token = d.get('SELECT * FROM tokens WHERE id=? AND expires>?', id, d.clock())
      check(token, 'Liên kết không còn hiệu lực')
      d.edit('users', token.user, { password: key })
      revoke(token.user)
      return {}
    })
  }
  const mail = email()
  limit(action + mail, 8)
  const user = d.get('SELECT * FROM users WHERE email=?', mail)
  if (action === 'forgot') {
    if (user && !user.locked) {
      const token = random(),
        folder = path.join(d.folder, 'outbox')
      fs.mkdirSync(folder, { recursive: true })
      d.add('tokens', { id: hash(token), user: user.id, expires: d.clock() + 900000 })
      fs.writeFileSync(
        path.join(folder, d.clock() + '-' + random().slice(0, 6) + '.txt'),
        'Đặt lại mật khẩu cho ' +
          mail +
          ' trong 15 phút. Mở liên kết trên máy đang chạy ứng dụng.\n' +
          ctx.origin +
          '/#reset=' +
          token +
          '\nHoặc dán mã vào mục Đặt lại mật khẩu.\n' +
          token,
      )
    }
    return { message: 'Nếu tài khoản hợp lệ, thư đã được tạo trong hộp thư cục bộ.' }
  }
  if (action === 'register') {
    check(!('role' in b), 'Không được tự chọn vai trò', 403)
    const key = await password(str('password', 128, 8))
    d.add('users', { email: mail, name: str('name', 80), role: 'tenant', password: key })
    return { message: 'Đã đăng ký. Hãy đăng nhập.' }
  }
  const key = await password(str('password', 128, 8), user?.password.split('.')[0])
  check(
    user &&
      !user.locked &&
      crypto.timingSafeEqual(Buffer.from(user.password), Buffer.from(key)) &&
      d.get('SELECT id FROM users WHERE id=? AND password=? AND locked=0', user.id, key),
    'Email hoặc mật khẩu không đúng, hoặc tài khoản bị khóa',
    401,
  )
  create(user.id)
  d.add('audit', { at: d.now(), user: user.id, action: 'Đăng nhập' })
  return {}
}
module.exports = { password, session, auth, limitRequests }
