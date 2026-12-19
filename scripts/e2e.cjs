const { openBrowser } = require('../kit/browser.cjs'),
  { seed } = require('./seed.cjs')
const { connect, month } = require('../server/db.cjs'),
  { start } = require('../app.cjs')
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path')
const { sheet, pdfText } = require('./check-files.cjs')
const live = new Set()
const button = (p, name) => p.getByRole('button', { name, exact: true }).first()
const field = (p, name) => p.locator('dialog [name="' + name + '"]')
const click = (p, k) => button(p, k).click()
const shot = (p, k) =>
  p.screenshot({ path: (process.env.NHATRO_SHOTS || 'docs/anh') + '/' + k + '.png' })
const nav = async (p, k) => {
  if (await p.locator('main .menu').isVisible()) await p.locator('main .menu').click()
  await p.locator('nav').getByRole('button', { name: k }).first().click()
}
async function run() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nha-e2e-')),
    d = connect(path.join(dir, 'app.sqlite'))
  let browser, server
  try {
    const accounts = await seed(d)
    assert.equal(await seed(d), null)
    server = start(d, 0)
    await require('node:events').once(server, 'listening')
    server.on('request', (req, res) => {
      if (req.url.startsWith('/events')) {
        live.add(res)
        res.on('close', () => live.delete(res))
      }
    })
    const url = 'http://127.0.0.1:' + server.address().port,
      errors = []
    browser = await openBrowser()
    async function open(i, width = 1366) {
      const context = await browser.newContext({
        viewport: { width, height: 880 },
        locale: 'vi-VN',
        serviceWorkers: 'block',
      })
      await context.route('**/*', (r) => {
        const u = new URL(r.request().url())
        if (u.origin === url || ['blob:', 'data:'].includes(u.protocol)) return r.continue()
        errors.push(u.origin)
        return r.abort()
      })
      const p = await context.newPage()
      p.setDefaultTimeout(5000)
      p.on('pageerror', (err) => {
        errors.push(err.message)
        console.error(err)
      })
      p.on('console', (m) => {
        if (m.type() === 'error') {
          console.error(m.text())
          errors.push(m.text())
        }
      })
      await p.goto(url)
      await p.locator('#market').waitFor()
      if (i === null) return p
      await click(p, 'Đăng nhập')
      await field(p, 'email').fill(accounts[i].email)
      await field(p, 'password').fill(accounts[i].pass)
      await click(p.locator('dialog'), 'Đăng nhập')
      await p.locator('main').waitFor()
      return p
    }
    const g = await open(null)
    await shot(g, 'trang-chu')
    await click(g, 'Hỏi về phòng')
    await field(g, 'question').fill('gia dien bao nhieu')
    await click(g, 'Hỏi')
    await g.locator('.answer').filter({ hasText: '3.500' }).waitFor()
    await shot(g, 'hoi-dap')
    console.log('A01 · khách hỏi giá từ tin phòng')
    const a = await open(1)
    await shot(a, 'tong-quan')
    await nav(a, 'Phòng trọ')
    await shot(a, 'so-do')
    console.log('C03 N01 · sơ đồ')
    await enhancements({ a, d, open, errors })
    assert.deepEqual(errors, [])
    console.log('Không lỗi console, không truy cập ngoài loopback')
  } finally {
    await browser?.close()
    if (server) server.shutdown()
    else d.db.close()
    fs.rmSync(dir, { recursive: true, force: true })
  }
}
async function enhancements({ a, d, open, errors }) {
  await nav(a, 'Điện nước')
  await click(a, '+ Ghi chỉ số')
  const f = a.locator('dialog'),
    png = f.locator('[type=file]').first(),
    canvas = f.locator('canvas')
  const n = d.get('SELECT count(*) n FROM readings').n
  await png.setInputFiles({ name: 'loi.png', mimeType: 'image/png', buffer: Buffer.from('lỗi') })
  await f.getByText(/Ảnh lỗi/).waitFor()
  for (const [kind, num] of [
    ['Điện', '12345'],
    ['Nước', '60789'],
  ]) {
    await field(a, 'kind').selectOption(kind)
    await png.setInputFiles({
      name: 'khong-co-so.png',
      mimeType: 'image/png',
      buffer: fs.readFileSync('vi-du/' + num + '.png'),
    })
    await canvas.waitFor()
    await canvas.scrollIntoViewIfNeeded()
    const r = await canvas.boundingBox()
    await a.mouse.move(r.x + 2, r.y + 2)
    await a.mouse.down()
    await a.mouse.move(r.x + r.width - 2, r.y + r.height - 2, { steps: 6 })
    await a.mouse.up()
    await click(a, 'Đọc ảnh')
    await f
      .locator('#ocr p')
      .filter({ hasText: 'Gợi ý ' + num })
      .waitFor({ timeout: 35000 })
    assert.equal(await field(a, 'value').inputValue(), num)
    await field(a, 'value').fill('22222')
    assert.equal(await f.locator('#confirmed').isChecked(), false)
  }
  assert.equal(d.get('SELECT count(*) n FROM readings').n, n)
  await shot(a, 'ocr')
  await click(a, 'Đóng')
  console.log('A02 · OCR điện nước đổi tên, kéo cắt, sửa, ảnh lỗi, chưa ghi')
  await analytics({ a, d, open, errors })
}
async function analytics({ a, d, open, errors }) {
  await nav(a, 'Trợ lý')
  await a
    .getByText(/Vượt ngưỡng nền/)
    .first()
    .waitFor()
  await shot(a, 'canh-bao')
  console.log('A03 · bất thường trên màn chủ nhà')
  await forecast({ a, d, open, errors })
}
async function forecast({ a, d, open, errors }) {
  assert.equal(await a.locator('.future').count(), 6)
  await a.getByText(/MAE/).first().scrollIntoViewIfNeeded()
  await shot(a, 'du-bao')
  console.log('A04 · 3 kỳ cho mỗi chỉ tiêu')
  await assistant({ a, d, open, errors })
}
async function assistant({ a, d, open }) {
  for (const [question, expected] of [
    ['Tháng này còn những phòng nào chưa đóng tiền?', 'trả thiếu'],
    ['Phòng nào có mức tiêu thụ điện tăng trên 30% so với tháng trước?', '131 kWh'],
    ['Có bao nhiêu hợp đồng sẽ hết hạn trong 30 ngày tới?', '4 hợp đồng'],
    ['Tổng lợi nhuận trong 6 tháng gần nhất là bao nhiêu?', 'Lợi nhuận dòng tiền'],
  ]) {
    await a.locator('#assistant input').fill(question)
    await click(a, 'Tra cứu')
    await a.locator('output').filter({ hasText: expected }).waitFor()
  }
  await shot(a, 'tro-ly')
  await click(a, 'Xem chi tiết')
  await a.locator('h1').filter({ hasText: 'Tổng quan' }).waitFor()
  console.log('A05 · Q1–Q4 trên giao diện')
  const current = month(d.today())
  await a.selectOption('#site', '1')
  await a.waitForFunction(() => document.querySelector('a[href*="site=1"]'))
  const income = d.get(
    "SELECT sum(p.amount) n FROM payments p JOIN bills b ON b.id=p.bill JOIN leases l ON l.id=b.lease JOIN units r ON r.id=l.room WHERE site=1 AND p.day LIKE ? AND p.status='Đã thu'",
    current + '%',
  ).n
  async function download(p, label) {
    const done = p.waitForEvent('download')
    await p.getByRole('link', { name: label, exact: true }).first().click()
    return fs.readFileSync(await (await done).path())
  }
  const xml = sheet(await download(a, 'Excel')),
    text = pdfText(await download(a, 'PDF'))
  for (const content of [xml, text]) {
    assert.ok(content.includes(current))
    assert.ok(content.includes('An Bình'))
    assert.ok(!content.includes('Vườn Nắng'))
  }
  assert.ok(xml.includes('<v>' + income + '</v>'))
  assert.ok(text.replace(/\s/g, '').includes(income.toLocaleString('vi-VN')))
  assert.ok((await a.locator('.kpi').textContent()).includes(income.toLocaleString('vi-VN')))
  console.log('N06 · đối chiếu PDF, Excel, SQLite và dashboard')
  const c = await open(4, 390),
    admin = await open(0, 768)
  await shot(admin, 'quan-tri')
  await shot(c, 'nguoi-thue')
  await click(c, 'Xem')
  assert.match(pdfText(await download(c, 'Tải PDF')), /Hóa đơn/)
  await click(c, 'Đóng')
  await click(c, 'Báo đã trả')
  await field(c, 'amount').fill('123456')
  await click(c, 'Gửi xác nhận')
  await c.locator('dialog').waitFor({ state: 'hidden' })
  await nav(a, 'Thanh toán')
  const row = a.getByRole('row').filter({ hasText: '123.456' })
  await row.getByRole('button', { name: 'Đã thu' }).click()
  await click(a, 'Xác nhận')
  await row.getByRole('link', { name: 'Biên nhận' }).waitFor()
  assert.match(pdfText(await download(a, 'Biên nhận')), /123.456/)
  console.log('C08–09 · báo trả từ di động, duyệt, biên nhận')
  await nav(c, 'Thông báo')
  await nav(a, 'Thông báo')
  async function send(message) {
    await click(a, 'Gửi · Khu')
    await field(a, 'detail').fill(message)
    await click(a, 'Gửi')
    await a
      .locator('dialog')
      .getByText(/Đã gửi tới/)
      .waitFor()
    await click(a, 'Đóng')
    await c.getByText('Tiền phòng · ' + message, { exact: true }).waitFor({ timeout: 10000 })
  }
  await send('Thử trực tiếp')
  assert.ok(live.size >= 3)
  for (const res of live) res.end()
  await send('Thử nối lại')
  assert.equal(await c.getByText(/Thử trực tiếp/).count(), 1)
  await shot(c, 'thong-bao')
  await click(c, 'Đánh dấu đã đọc')
  console.log('N05 · trực tiếp và nối lại SSE')
  for (const width of [360, 390, 768, 1366]) {
    await a.setViewportSize({ width, height: 850 })
    for (const title of [
      'Tổng quan',
      'Phòng trọ',
      'Điện nước',
      'Trợ lý',
      'Hóa đơn',
      'Thanh toán',
      'Người thuê',
      'Tin & lịch',
      'Khu trọ',
      'Sự cố',
      'Tài sản',
      'Dịch vụ',
      'Tòa nhà',
      'Tầng',
      'Hợp đồng',
      'Thu chi',
      'Tìm phòng',
      'Hỏi đáp',
    ]) {
      await nav(a, title)
      if (title === 'Điện nước') {
        await click(a, '+ Ghi chỉ số')
        await a.locator('dialog [type=file]').first().setInputFiles('vi-du/00432.png')
        await a.locator('canvas').waitFor()
        assert.ok(await a.locator('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
        await click(a, 'Đóng')
      }
      assert.ok(
        await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        title + ' tràn ở ' + width,
      )
      if (title === 'Tổng quan' && width === 360) await shot(a, 'di-dong')
    }
    console.log('N07 · ' + width + ' px')
  }
  await lifecycle(a, d)
  await click(a, 'Đăng xuất')
  await a.locator('.welcome').waitFor()
  assert.equal(
    await a.evaluate(() =>
      fetch('/api')
        .then((r) => r.json())
        .then((x) => !!x.me),
    ),
    false,
  )
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})

async function lifecycle(a, d) {
  async function submit(label = 'Lưu') {
    const f = a.locator('dialog')
    await click(f, label)
    await f.waitFor({ state: 'hidden' })
  }
  const fill = (k, v) => field(a, k).fill(String(v))
  const select = (k, v) => field(a, k).selectOption(String(v))
  await nav(a, 'Người thuê')
  await click(a, '+ Thêm mới')
  await fill('name', 'Hồ sơ trình duyệt')
  await fill('email', 'khach@example.test')
  await fill('phone', '0000000000')
  await submit()
  const person = d.get("SELECT id FROM people WHERE email='khach@example.test'").id
  await nav(a, 'Phòng trọ')
  await click(a, '+ Thêm mới')
  await fill('name', 'P909')
  await fill('price', 3000000)
  await fill('amenities', 'Bếp')
  await submit()
  const room = d.get("SELECT id FROM rooms WHERE name='P909'").id
  await nav(a, 'Hợp đồng')
  await click(a, '+ Lập hợp đồng')
  await select('room', room)
  await fill('end', month(d.today(), 2) + '-20')
  await fill('deposit', 3000000)
  await fill('Điện', 1200)
  await fill('Nước', 90)
  await a.locator('dialog input[type=checkbox][value="' + person + '"]').check()
  await submit('Ký và nhận cọc')
  const lease = d.get('SELECT id FROM leases WHERE room=?', room).id
  await nav(a, 'Điện nước')
  for (const [kind, value] of [
    ['Điện', 1250],
    ['Nước', 94],
  ]) {
    await click(a, '+ Ghi chỉ số')
    await select('lease', lease)
    await select('kind', kind)
    await a.locator('dialog [type=file]').first().setInputFiles('vi-du/12345.png')
    await click(a, 'Đọc ảnh')
    await a.locator('#ocr p').filter({ hasText: 'Gợi ý 12345' }).waitFor({ timeout: 35000 })
    await fill('value', value)
    await a.locator('#confirmed').check()
    await submit('Chốt chỉ số')
  }
  const z = d.get('SELECT * FROM balances WHERE lease=?', lease)
  assert.ok(z.total >= 235000)
  await nav(a, 'Hóa đơn')
  await a.locator('#query').fill('P909')
  await click(a, 'Xem')
  await shot(a, 'hoa-don')
  await click(a, 'Đóng')
  await click(a, 'Thu tiền')
  await submit('Ghi nhận')
  assert.equal(d.get('SELECT debt FROM balances WHERE id=?', z.id).debt, 0)
  await nav(a, 'Hợp đồng')
  await a.locator('#query').fill('P909')
  await click(a, 'Thanh lý')
  await fill('reason', 'Hoàn cọc')
  await submit('Hoàn phần cọc còn lại')
  assert.equal(d.get('SELECT closed FROM leases WHERE id=?', lease).closed, d.today())
  const settled = d.get('SELECT * FROM balances WHERE id=?', z.id)
  if (d.today() !== require('../server/db.cjs').last(z.period)) {
    assert.ok(settled.refund > 0)
    await nav(a, 'Hóa đơn')
    await a.locator('#query').fill('P909')
    await a.getByRole('button', { name: /Xác nhận đã hoàn/ }).click()
    await click(a, 'Xác nhận')
    await a.locator('dialog').waitFor({ state: 'hidden' })
    assert.equal(d.get('SELECT refund FROM balances WHERE id=?', z.id).refund, 0)
  }
  console.log('C03–09 · tạo người và phòng, ký, sửa kết quả OCR, chốt, thu, thanh lý trên trình duyệt')
}
