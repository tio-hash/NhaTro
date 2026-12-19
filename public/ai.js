import {
  data as x,
  state as s,
  show,
  form,
  api,
  esc as e,
  select,
  choices,
  btn,
  table,
  cash,
  go,
  load,
} from './main.js'
export function chat(listing) {
  const sites = new Map(x.catalog.map((z) => [z.site, z.zone]))
  for (const a of x.sites || []) sites.set(a.id, a.name)
  const fields = [['question', 'Câu hỏi về phòng, giá dịch vụ, nội quy']]
  if (!listing) fields.unshift(['site', 'Khu', [[0, 'Tự nhận diện'], ...[...sites]], s.site])
  const f = form(
    'Hỏi đáp nhà trọ',
    'chat',
    fields,
    {},
    { listing },
    'Hỏi',
    '<p class="answer" aria-live="polite"></p>',
    async (b) => {
      const r = await api('chat', b)
      f.querySelector('.answer').textContent = r.answer
      if (r.site && f.elements.site) f.elements.site.value = r.site
    },
  )
}
export function smart(p) {
  return p === 'chat'
    ? '<h2>Tra cứu phòng và dịch vụ</h2>' + btn('Đặt câu hỏi', () => chat(), 'primary')
    : analysis()
}
export function ocr(f) {
  const root = f.querySelector('#ocr')
  root.innerHTML =
    '<label>Ảnh đồng hồ (JPEG hoặc PNG)<input type="file" accept="image/png,image/jpeg"></label><label class="check">Chụp bằng camera<input type="file" accept="image/*" capture="environment"></label><div hidden><p>Kéo trên ảnh để khoanh một dòng số.</p><canvas></canvas><label>Tương phản<input type="range" min="70" max="240" value="120"></label><button type="button">Đọc ảnh</button><button type="button">Chọn cả ảnh</button><button type="button">Xoay 90°</button></div><p aria-live="polite"></p>'
  const panel = root.querySelector('div'),
    canvas = panel.querySelector('canvas'),
    ctx = canvas.getContext('2d'),
    out = root.lastElementChild,
    range = panel.querySelector('input')
  const [read, clear, rotate] = panel.querySelectorAll('button')
  let source = document.createElement('canvas'),
    box,
    start
  function reset() {
    f.querySelector('#confirmed').checked = false
  }
  function draw() {
    ctx.drawImage(source, 0, 0)
    if (box) {
      ctx.strokeStyle = '#009477'
      ctx.lineWidth = 3
      ctx.strokeRect(...box)
    }
  }
  function display() {
    canvas.width = source.width
    canvas.height = source.height
    panel.hidden = false
    box = null
    draw()
    reset()
  }
  for (const file of root.querySelectorAll('[type=file]'))
    file.onchange = async () => {
      const a = file.files[0]
      if (!a) return
      try {
        if (!['image/png', 'image/jpeg'].includes(a.type) || a.size > 12000000) throw Error()
        const img = await createImageBitmap(a)
        const scale = Math.min(1, 1700 / Math.max(img.width, img.height))
        source.width = Math.round(img.width * scale)
        source.height = Math.round(img.height * scale)
        source.getContext('2d').drawImage(img, 0, 0, source.width, source.height)
        img.close()
        display()
        out.textContent = ''
      } catch {
        panel.hidden = true
        out.textContent = 'Ảnh lỗi hoặc quá 12 MB. Hãy chọn ảnh khác.'
      }
    }
  clear.onclick = () => {
    box = null
    draw()
  }
  rotate.onclick = () => {
    const c = document.createElement('canvas')
    c.width = source.height
    c.height = source.width
    const v = c.getContext('2d')
    v.translate(c.width, 0)
    v.rotate(Math.PI / 2)
    v.drawImage(source, 0, 0)
    source = c
    display()
  }
  function point(ev) {
    const r = canvas.getBoundingClientRect()
    return [
      Math.max(0, Math.min(canvas.width, ((ev.clientX - r.left) * canvas.width) / r.width)),
      Math.max(0, Math.min(canvas.height, ((ev.clientY - r.top) * canvas.height) / r.height)),
    ]
  }
  canvas.onpointerdown = (ev) => {
    start = point(ev)
    canvas.setPointerCapture(ev.pointerId)
  }
  canvas.onpointermove = (ev) => {
    if (!start) return
    const [x, y] = point(ev)
    box = [Math.min(start[0], x), Math.min(start[1], y), Math.abs(x - start[0]), Math.abs(y - start[1])]
    draw()
  }
  canvas.onpointerup = canvas.onpointercancel = () => {
    start = null
  }
  read.onclick = async () => {
    read.disabled = true
    out.textContent = 'Đang đọc trên máy…'
    reset()
    try {
      const [x, y, w, h] = box || [0, 0, source.width, source.height]
      if (w < 8 || h < 8) throw Error('Vùng chọn quá nhỏ.')
      const c = document.createElement('canvas'),
        v = c.getContext('2d')
      c.width = Math.round(w)
      c.height = Math.round(h)
      v.filter = 'grayscale(100%) contrast(' + range.value + '%)'
      v.drawImage(source, x, y, w, h, 0, 0, c.width, c.height)
      const r = await api('ocr', await new Promise((ok) => c.toBlob(ok, 'image/png')))
      out.textContent =
        'Văn bản · ' +
        (r.text || '—') +
        ' · Gợi ý ' +
        (r.digits ?? 'chưa rõ') +
        ' · Tin cậy ' +
        r.confidence +
        '/100'
      if (r.digits == null || r.confidence < 80)
        out.textContent += ' · Kết quả chưa chắc chắn. Kiểm tra ảnh và nhập lại nếu cần.'
      f.elements.value.value = r.digits ?? ''
      reset()
      f.oninput()
    } catch (err) {
      out.textContent = err.message
    } finally {
      read.disabled = false
    }
  }
  f.addEventListener('input', (ev) => {
    if (ev.target.id !== 'confirmed') reset()
  })
}

import { chart } from './views.js'
function analysis() {
  const n = (v) => (v == null ? '—' : +v.toFixed(2))
  queueMicrotask(() => {
    const f = document.querySelector('#assistant')
    if (!f) return
    f.onsubmit = async (ev) => {
      ev.preventDefault()
      const out = f.querySelector('output')
      try {
        const r = await api('ask', {
          question: f.elements.question.value,
          site: s.site,
          period: s.period,
        })
        out.innerHTML =
          e(r.answer) +
          (r.page
            ? '<br>' +
              btn('Xem chi tiết', async () => {
                s.site = r.site
                s.period = r.period
                await load()
                go(r.page, r.mode)
              })
            : '')
      } catch (err) {
        out.textContent = err.message
      }
    }
  })
  return (
    '<form id="assistant" class="card"><h2>Trợ lý chủ nhà</h2><label>Hỏi về thu chi, công nợ, phòng, người thuê, điện nước hoặc hợp đồng<input required name="question" maxlength="400" placeholder="Tháng này còn những phòng nào chưa đóng tiền?"></label><button class="primary">Tra cứu</button><output class="answer"></output></form>' +
    prediction() +
    '<h2>Tiêu thụ · ' +
    s.period +
    '</h2><p>So kỳ trước và tối đa 6 kỳ cùng đồng hồ. Ngưỡng nền bằng trung vị cộng giá trị lớn nhất giữa 4,4478 × MAD, 30% trung vị và 1 đơn vị.</p>' +
    table(
      ['Phòng', 'Loại', 'Kỳ trước → nay', 'Chênh', 'Nền · MAD', 'Số kỳ', 'Ngưỡng', 'Nhận định'],
      x.anomalies.map((a) => [
        e(a.name),
        a.kind + (a.kind === 'Điện' ? ' (kWh)' : ' (m³)'),
        n(a.previous) + ' → ' + n(a.current),
        n(a.diff) + ' · ' + n(a.pct) + '%',
        n(a.base) + ' · ' + n(a.mad),
        a.n,
        n(a.limit),
        a.alert ? '<strong class="error">' + a.reason + '</strong>' : a.reason,
      ]),
    )
  )
}

function prediction() {
  const f = x.forecast
  return (
    '<h2>Dự báo 3 tháng tới</h2><p>Chọn phương pháp có MAE thấp hơn trên tối đa 18 tháng đã kết thúc. Bỏ qua tháng đang mở. Cột cam là dự báo. MAE đo sai số tuyệt đối trung bình khi dự đoán lần lượt từng tháng từ tháng thứ 5.</p><div class="grid">' +
    [
      ['income', 'Thực thu', 'received'],
      ['empty', 'Phòng trống', 'vacancy'],
    ]
      .map(([k, title, col]) => {
        const r = f[k],
          fmt = (v) => (k === 'income' ? cash(v) : v.toLocaleString('vi-VN') + ' điểm %')
        const unit = (v) => (k === 'income' ? v / 1e6 : v)
        return (
          '<section class="card"><h3>' +
          title +
          '</h3>' +
          (r
            ? chart(
                [
                  ...f.history.slice(-Math.min(6, r.n)).map((a) => [a.period, unit(a[col])]),
                  ...f.periods.map((a, i) => [a, unit(r.future[i])]),
                ],
                k === 'income' ? 'Triệu đồng' : '%',
                3,
              ) +
              '<p>Chọn <b>' +
              r.method +
              '</b> · ' +
              r.n +
              ' kỳ<br>MAE hồi quy · ' +
              fmt(r.mae) +
              '<br>Giữ tháng trước · ' +
              fmt(r.baseline) +
              '</p>' +
              table(
                ['Kỳ', title],
                r.future.map((v, i) => [
                  f.periods[i],
                  k === 'income' ? cash(v) : v.toLocaleString('vi-VN') + '%',
                ]),
              )
            : 'Cần ít nhất 6 tháng dữ liệu liên tục.') +
          '</section>'
        )
      })
      .join('') +
    '</div>'
  )
}
