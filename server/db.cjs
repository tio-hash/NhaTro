const fs = require('node:fs'),
  path = require('node:path'),
  crypto = require('node:crypto')
const { openDb } = require('../kit/sqlite.cjs')
function check(ok, message = 'Dữ liệu không hợp lệ', status = 400, field) {
  if (!ok) throw Object.assign(new Error(message), { status, field })
}
const random = () => crypto.randomBytes(32).toString('hex')
const hash = (s) => crypto.createHash('sha256').update(s).digest('hex')
const date = (t) => new Date(t + 25200000).toISOString().slice(0, 16)
const days = (d, n) => new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10)
const month = (p, n = 0) =>
  new Date(Date.UTC(+p.slice(0, 4), +p.slice(5, 7) - 1 + n, 1)).toISOString().slice(0, 7)
const last = (p) => days(month(p, 1) + '-01', -1)
const money = (n) => n.toLocaleString('vi-VN') + ' đ'
function input(b) {
  function str(k, max = 200, min = 1) {
    check(
      typeof b[k] === 'string' && b[k].trim().length >= min && b[k].trim().length <= max,
      'Nhập từ ' + min + ' đến ' + max + ' ký tự',
      400,
      k,
    )
    return b[k].trim()
  }
  function num(k, min = 1, max = 1e10, scale = 1) {
    let n = b[k]
    check(
      typeof n === 'number' &&
        n >= min &&
        n <= max &&
        Math.abs(n * scale - Math.round(n * scale)) < 1e-7,
      'Kiểm tra số từ ' + min + ' đến ' + max,
      400,
      k,
    )
    return Math.round(n * scale) / scale
  }
  function one(k, list) {
    check(list.includes(b[k]), 'Lựa chọn không hợp lệ', 400, k)
    return b[k]
  }
  function day(k) {
    let s = str(k)
    check(
      /^20\d\d-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && days(s, 0) === s,
      'Ngày không hợp lệ',
      400,
      k,
    )
    return s
  }
  function period() {
    let s = str('period')
    check(/^20\d\d-(0[1-9]|1[012])$/.test(s), 'Kỳ không hợp lệ', 400, 'period')
    return s
  }
  function email() {
    let e = str('email').toLowerCase()
    check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e), 'Email không hợp lệ', 400, 'email')
    return e
  }
  function phone() {
    let p = str('phone')
    check(/^\+?\d{9,12}$/.test(p), 'Nhập 9–12 chữ số', 400, 'phone')
    return p
  }
  return { str, num, one, day, period, email, phone }
}
function connect(file = process.env.DB_PATH || '.local/nha.sqlite', clock = Date.now) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const db = openDb(file)
  const all = (sql, ...p) => db.prepare(sql).all(...p),
    get = (sql, ...p) => db.prepare(sql).get(...p)
  const run = (sql, ...p) => db.prepare(sql).run(...p)
  function tx(fn) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const r = fn()
      db.exec('COMMIT')
      return r
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }
  if (!get('PRAGMA user_version').user_version)
    tx(() => db.exec(fs.readFileSync(path.join(__dirname, '001.sql'), 'utf8')))
  if (get('PRAGMA user_version').user_version === 1)
    tx(() => db.exec(fs.readFileSync(path.join(__dirname, '002.sql'), 'utf8')))
  // Tên cột và tên bảng chỉ do các mô-đun máy chủ chỉ định.
  function add(table, obj) {
    return run(
      'INSERT INTO ' +
        table +
        ' (' +
        Object.keys(obj) +
        ') VALUES (' +
        Object.keys(obj).map(() => '?') +
        ')',
      ...Object.values(obj),
    ).lastInsertRowid
  }
  function edit(table, id, obj) {
    run(
      'UPDATE ' + table + ' SET ' + Object.keys(obj).map((k) => k + '=?') + ' WHERE id=?',
      ...Object.values(obj),
      id,
    )
  }
  return {
    db,
    all,
    get,
    run,
    tx,
    add,
    edit,
    clock,
    now: () => date(clock()),
    today: () => date(clock()).slice(0, 10),
    folder: path.dirname(file),
  }
}
module.exports = { connect, check, input, random, hash, date, days, month, last, money }
