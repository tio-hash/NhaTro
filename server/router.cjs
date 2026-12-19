const fs = require('node:fs'),
  path = require('node:path')
const { check } = require('./db.cjs')
const { session, auth, limitRequests } = require('./auth.cjs')
const { scope, catalog } = require('./model.cjs')
const { property } = require('./property.cjs')
const features = require('./features.cjs')
const { aiStatus, aiChat } = require('./local-ai.cjs')
async function body(req, png) {
  check(
    req.headers['content-type']?.split(';')[0] === (png ? 'image/png' : 'application/json'),
    'Sai định dạng',
  )
  const parts = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    check(size <= (png ? 3145728 : 32768), 'Dữ liệu quá lớn', 413)
    parts.push(chunk)
  }
  const buf = Buffer.concat(parts)
  if (png) return buf
  let value
  try {
    value = JSON.parse(buf)
  } catch {}
  check(value && Object.getPrototypeOf(value) === Object.prototype, 'Cần đối tượng JSON')
  return value
}
function router(d) {
  const limit = limitRequests(),
    streams = new Set()
  function push() {
    for (const c of streams) {
      if (!d.get('SELECT id FROM sessions WHERE id=? AND expires>?', c.sid, d.clock())) {
        c.res.end()
        streams.delete(c)
        continue
      }
      for (const n of d.all(
        'SELECT id FROM notices WHERE user=? AND id>? ORDER BY id',
        c.user,
        c.last,
      )) {
        c.res.write('id: ' + n.id + '\ndata: ' + n.id + '\n\n')
        c.last = n.id
      }
    }
  }
  function jobs() {
    d.run('DELETE FROM sessions WHERE expires<=?', d.clock())
    d.run('DELETE FROM tokens WHERE expires<=?', d.clock())
    features.jobs?.(d)
    push()
  }
  jobs()
  const timer = setInterval(() => {
    try {
      jobs()
      for (const c of streams) c.res.write(': giữ kết nối\n\n')
    } catch (e) {
      console.error(e)
    }
  }, 60000)
  async function handle(req, res) {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    )
    function json(data) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(JSON.stringify(data))
    }
    try {
      check(/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host), 'Máy chủ không hợp lệ', 403)
      const url = new URL(req.url, 'http://localhost'),
        route = url.pathname
      const files = {
        '/': 'text/html',
        '/ui.css': 'text/css',
        '/main.js': 'text/javascript',
        '/views.js': 'text/javascript',
        '/ai.js': 'text/javascript',
        '/floating-ai.js': 'text/javascript',
        '/floating-ai.css': 'text/css',
        '/community.js': 'text/javascript',
      }
      if (Object.hasOwn(files, route)) {
        res.setHeader('Content-Type', files[route] + '; charset=utf-8')
        return res.end(
          fs.readFileSync(
            path.join(__dirname, '../public', route === '/' ? 'index.html' : route.slice(1)),
          ),
        )
      }
      if (route === '/favicon.ico') {
        res.statusCode = 204
        return res.end()
      }
      check(['GET', 'POST'].includes(req.method), 'Sai phương thức', 405)
      if (route === '/ai-status' && req.method === 'GET') return json(await aiStatus())
      const ctx = session(d, req, res),
        { u, s } = ctx
      ctx.origin = (req.socket.encrypted ? 'https://' : 'http://') + req.headers.host
      if (req.method === 'GET') {
        if (route === '/api')
          return json({
            csrf: s.csrf,
            today: d.today(),
            catalog: catalog(d),
            ...(u ? features.view(d, scope(d, u), Object.fromEntries(url.searchParams)) : {}),
          })
        check(u, 'Cần đăng nhập', 401)
        if (route === '/events') {
          const c = {
            res,
            sid: s.id,
            user: u.id,
            last: Number(req.headers['last-event-id'] || url.searchParams.get('last') || 0),
          }
          res.writeHead(200, { 'Content-Type': 'text/event-stream', Connection: 'keep-alive' })
          res.write('retry: 1500\n\n')
          streams.add(c)
          res.on('close', () => streams.delete(c))
          return push()
        }
        if (route === '/file')
          return features.file(res, scope(d, u), Object.fromEntries(url.searchParams))
        check(false, 'Không tìm thấy', 404)
      }
      const action = route.slice(1),
        b = await body(req, action === 'ocr')
      if (action === 'ai-chat') {
        limit('ai:' + s.id, 40)
        return await aiChat(req, res, b)
      }
      let result
      if (['register', 'login', 'logout', 'reset', 'forgot', 'manage'].includes(action))
        result = await auth(d, ctx, action, b, limit)
      else if (['book', 'chat'].includes(action)) {
        limit(action, 100)
        result = features.publicAction(d, u, action, b)
      } else {
        check(
          u && d.get('SELECT id FROM sessions WHERE id=? AND expires>?', s.id, d.clock()),
          'Cần đăng nhập',
          401,
        )
        const isOwner = u.role === 'owner'
        check(
          isOwner ||
            (action === 'ask' && u.role === 'admin') ||
            action === 'seen' ||
            (u.role === 'tenant' && ['link', 'pay', 'issue'].includes(action)),
          'Không có quyền',
          403,
        )
        if (action === 'ocr') {
          limit(action, 40)
          try {
            result = await require('../kit/ocr.cjs').readMeter(b)
          } catch {
            check(false, 'Không đọc được ảnh PNG. Hãy chọn lại vùng số hoặc nhập tay.')
          }
        } else
          result = d.tx(() => {
            const x = scope(d, u)
            if (action === 'ask') return features.ask(d, x, b)
            const r = property(d, x, action, b) ?? features.command(d, x, action, b)
            check(r, 'Không có chức năng', 404)
            d.add('audit', { user: u.id, action, at: d.now(), target: String(b.id || r.id || '') })
            return r
          })
      }
      push()
      json(result)
    } catch (e) {
      const duplicate = /UNIQUE constraint/.test(e.message),
        linked = /FOREIGN KEY constraint/.test(e.message)
      res.statusCode = e.status || (duplicate || linked ? 409 : 500)
      if (res.statusCode === 500) console.error(e)
      json({
        error: e.status
          ? e.message
          : duplicate
            ? 'Dữ liệu hoặc yêu cầu bị trùng'
            : linked
              ? 'Đang có dữ liệu liên quan'
              : 'Không thể xử lý yêu cầu',
        field: e.field,
      })
    }
  }
  return {
    handle,
    jobs,
    close() {
      clearInterval(timer)
      for (const c of streams) c.res.end()
    },
  }
}
module.exports = { router }
