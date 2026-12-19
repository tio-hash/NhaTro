import {
  data as x,
  data,
  name,
  choices,
  btn,
  form,
  save,
  show,
  esc as e,
  badge,
  table,
  list,
  select,
  state as s,
  get,
  go,
  cash,
  date,
  confirmAction,
  bind,
  render,
} from './main.js'
import { community } from './community.js'
import { smart, ocr } from './ai.js'
export function options() {
  const buildings = data.buildings.map((a) => [a.id, name('sites', a.site) + ' / ' + a.name])
  const floors = data.floors.map((a) => [
    a.id,
    buildings.find((b) => b[0] === a.building)?.[1] + ' / ' + a.name,
  ])
  return { sites: choices('sites'), buildings, floors }
}
const pages = {
  dashboard: 'Tổng quan',
  bills: 'Hóa đơn',
  payments: 'Thanh toán',
  leases: 'Hợp đồng',
  meters: 'Điện nước',
  rates: 'Dịch vụ',
  ledger: 'Thu chi',
  assets: 'Tài sản',
  issues: 'Sự cố',
  notices: 'Thông báo',
  market: 'Tìm phòng',
  chat: 'Hỏi đáp',
}
export const nav = (r, b) =>
  r === 'admin'
    ? { users: 'Tài khoản', audit: 'Nhật ký', ...pages, ...b }
    : r === 'owner'
      ? { ...pages, ai: 'Trợ lý & dự báo', ...b, listings: 'Tin & lịch hẹn' }
      : {
          bills: 'Hóa đơn',
          payments: 'Thanh toán',
          leases: 'Phòng của tôi',
          rates: 'Dịch vụ',
          meters: 'Điện nước',
          assets: 'Tài sản',
          issues: 'Sự cố',
          notices: 'Thông báo',
          market: 'Tìm phòng',
          chat: 'Hỏi đáp',
        }
const types = ['Điện', 'Nước', 'Internet', 'Giữ xe', 'Vệ sinh']
export const roomName = (id) => {
  const r = get('rooms', id)
  return name('sites', r.site) + ' / ' + r.name
}
export const leaseName = (id) => roomName(get('leases', id).room) + ' · #' + id
export const roomOK = (id) => !s.site || get('rooms', id).site === s.site
export const leaseOK = (id) => roomOK(get('leases', id).room)
export const roomOpts = () => x.rooms.filter((a) => roomOK(a.id)).map((a) => [a.id, roomName(a.id)])
export const leaseOpts = () => x.leases.filter((a) => roomOK(a.room)).map((a) => [a.id, leaseName(a.id)])
const header = (title, actions = '') =>
  '<header><h2>' + title + '</h2><div>' + actions + '</div></header>'
export function detail(rows) {
  const filters = ['building', 'floor', 'status']
  const { buildings, floors } = options()
  const selects = filters
    .map(
      (k, i) =>
        '<select aria-label="' +
        ['Tòa', 'Tầng', 'Trạng thái'][i] +
        '" id="map' +
        i +
        '">' +
        select(
          [
            [0, ['Mọi tòa', 'Mọi tầng', 'Mọi trạng thái'][i]],
            ...[buildings, floors, ['Trống', 'Đang thuê', 'Giữ chỗ', 'Bảo trì']][i],
          ],
          s[k] || 0,
        ) +
        '</select>',
    )
    .join('')
  queueMicrotask(() =>
    filters.forEach((k, i) => {
      const el = document.querySelector('#map' + i)
      if (el)
        el.onchange = () => {
          s[k] = i < 2 ? +el.value : el.value === '0' ? '' : el.value
          render()
        }
    }),
  )
  for (let i = rows.length - 1; i >= 0; i--)
    if (filters.some((k) => s[k] && rows[i][k] !== s[k])) rows.splice(i, 1)
  return (
    '<div class="tools">' +
    selects +
    '</div>' +
    floors
      .map(([id, title]) => {
        const group = rows.filter((r) => r.floor === id)
        return group.length
          ? '<h3>' +
              e(title) +
              '</h3><div class="grid">' +
              group
                .map(
                  (r) =>
                    '<button class="unit" ' +
                    bind(() =>
                      show(
                        r.name,
                        '<p>' +
                          e(title) +
                          ' · ' +
                          cash(r.price) +
                          ' · ' +
                          r.area +
                          ' m² · ' +
                          r.capacity +
                          ' người</p><p>' +
                          e(r.amenities) +
                          '</p>' +
                          badge(r.status),
                      ),
                    ) +
                    '>' +
                    e(r.name) +
                    ' ' +
                    badge(r.status) +
                    '</button>',
                )
                .join('') +
              '</div>'
          : ''
      })
      .join('')
  )
}
function sign() {
  const rooms = x.rooms.filter((r) => roomOK(r.id) && r.status !== 'Bảo trì')
  if (!rooms.length || !x.people.length)
    return show('Lập hợp đồng', 'Cần phòng cho thuê và hồ sơ người thuê trước.')
  const f = form(
    'Lập hợp đồng',
    'lease',
    [
      ['room', 'Phòng', rooms.map((r) => [r.id, roomName(r.id)])],
      ['start', 'Bắt đầu', 'date', x.today],
      ['end', 'Kết thúc', 'date'],
      ['rent', 'Tiền phòng mỗi tháng', 'number', rooms[0].price],
      ['deposit', 'Cọc đã nhận', 'number', 0],
      ['bikes', 'Số xe', 'number', 0],
      ['Điện', 'Điện đầu kỳ (kWh)', 'number', 0, 'step="0.001"'],
      ['Nước', 'Nước đầu kỳ (m³)', 'number', 0, 'step="0.001"'],
    ],
    {},
    {},
    'Ký và nhận cọc',
    '<fieldset><legend>Người ở cùng hợp đồng</legend>' +
      x.people
        .map(
          (p) =>
            '<label class="check"><input type="checkbox" value="' +
            p.id +
            '">' +
            e(p.name) +
            ' · ' +
            e(p.email) +
            '</label>',
        )
        .join('') +
      '</fieldset>',
    (b) =>
      save('lease', {
        ...b,
        people: [...f.querySelectorAll(':checked')]
          .filter((a) => a.type === 'checkbox')
          .map((a) => +a.value),
      }),
  )
  f.elements.room.onchange = () => (f.elements.rent.value = get('rooms', +f.elements.room.value).price)
}
function leaseInfo(l) {
  const room = get('rooms', l.room),
    site = get('sites', room.site),
    of = (n) => x[n].filter((z) => z.lease === l.id)
  show(
    leaseName(l.id),
    '<p>' +
      e(site.address) +
      ' · ' +
      room.area +
      ' m² · ' +
      e(room.amenities) +
      '</p><p>' +
      e(site.rules) +
      '</p><p>' +
      of('members')
        .map((m) => e(name('people', m.person)))
        .join(', ') +
      '</p>' +
      table(
        ['Ngày', 'Diễn biến'],
        of('history').map((z) => [date(z.day), e(z.detail)]),
      ) +
      table(
        ['Cọc', 'Giá trị', 'Ghi chú'],
        of('deposits').map((z) => [z.kind, cash(z.amount), e(z.reason)]),
      ) +
      table(
        ['Bàn giao', 'Thiết bị', 'SL', 'Tình trạng'],
        of('handovers').map((z) => [
          z.kind + ' ' + date(z.day),
          e(name('assets', z.asset)),
          z.qty,
          e(z.condition),
        ]),
      ),
  )
}
function reading() {
  const f = form(
    'Ghi chỉ số',
    'reading',
    [
      ['lease', 'Hợp đồng', leaseOpts()],
      ['period', 'Kỳ', 'month', s.period],
      ['kind', 'Đồng hồ', types.slice(0, 2)],
      ['value', 'Chỉ số mới', 'number', '', 'step="0.001"'],
    ],
    {},
    {},
    'Chốt chỉ số',
    '<p id="old"></p><div id="ocr"></div><label class="check"><input type="checkbox" required id="confirmed">Tôi đã đối chiếu chỉ số, loại đồng hồ và kỳ</label>',
    (b) => save('reading', { ...b, confirmed: f.querySelector('#confirmed').checked }),
  )
  f.oninput = () => {
    const { period, kind, lease, value } = f.elements
    const m = x.meters
      .filter((a) => a.lease === +lease.value && a.kind === kind.value && a.period <= period.value)
      .sort((a, b) => b.period.localeCompare(a.period))[0]
    const old =
      m &&
      (m.period === period.value
        ? m.initial
        : x.readings.find(
            (r) =>
              r.meter === m.id &&
              new Date(r.period + '-01').setUTCMonth(+r.period.slice(5)) ===
                Date.parse(period.value + '-01'),
          )?.value)
    const rate = x.rates
      .filter(
        (a) =>
          a.site === get('rooms', get('leases', +lease.value)?.room)?.site &&
          a.kind === kind.value &&
          a.period <= period.value,
      )
      .sort((a, b) => b.period.localeCompare(a.period))[0]
    f.querySelector('#old').textContent =
      old == null
        ? 'Thiếu kỳ trước'
        : 'Chỉ số cũ ' +
          old +
          (rate && value.value
            ? ' · Tạm tính ' + cash(Math.round((+value.value - old) * rate.price))
            : '')
  }
  f.oninput()
  ocr(f)
}
const download = (type, id, label) => '<a href="/file?type=' + type + '&id=' + id + '">' + label + '</a>'
function invoice(z) {
  show(
    'Hóa đơn #' + z.id,
    '<p>' +
      e(leaseName(z.lease)) +
      ' · ' +
      z.period +
      ' · Hạn ' +
      date(z.due) +
      '</p>' +
      table(
        ['Khoản', 'Đầu → cuối', 'SL', 'Giá', 'Tiền'],
        x.lines
          .filter((y) => y.bill === z.id)
          .map((y) => [
            y.kind,
            y.old == null ? '—' : y.old + ' → ' + y.value,
            +y.qty.toFixed(5),
            cash(y.price),
            cash(y.amount),
          ]),
      ) +
      (z.reduction
        ? '<p>Gốc ' +
          cash(z.original) +
          ' · Giảm khi thanh lý ' +
          cash(z.reduction) +
          ' · Đã thu ' +
          cash(z.paid) +
          '</p>'
        : '') +
      (z.excess
        ? '<p>' +
          (z.refunded ? 'Đã hoàn ' + date(z.refunded) : 'Cần hoàn') +
          ' · ' +
          cash(z.excess) +
          '</p>'
        : '') +
      '<h3>Tổng ' +
      cash(z.total) +
      ' · Còn ' +
      cash(z.debt) +
      '</h3>' +
      download('bill', z.id, 'Tải PDF') +
      btn('In hóa đơn', () => window.print()),
  )
}
function payment(z, owner) {
  form(
    owner ? 'Thu tiền mặt' : 'Báo đã trả',
    owner ? 'cash' : 'pay',
    [
      ['amount', 'Số tiền (đ)', 'number', z.debt, 'max="' + z.debt + '"'],
      ...(owner ? [] : [['method', 'Phương thức', ['Chuyển khoản', 'Tiền mặt']]]),
    ],
    {},
    { bill: z.id, ref: crypto.randomUUID() },
    owner ? 'Ghi nhận' : 'Gửi xác nhận',
    '<p>Đối soát thủ công, không chuyển tiền ngân hàng. Khoản chờ duyệt chưa giảm nợ.</p>',
  )
}
export function extra(p) {
  if (p === 'market' || p === 'listings' || p === 'issues' || p === 'notices') return community(p)
  if (p === 'chat' || p === 'ai') return smart(p)
  const owner = x.me.role === 'owner',
    tenant = x.me.role === 'tenant',
    period = ['period', 'Kỳ', 'month', s.period],
    site = ['site', 'Khu', choices('sites'), s.site],
    inSite = (r) => !s.site || r.site === s.site
  const add = (title, fn) => (owner ? btn(title, fn, 'primary') : '')
  if (p === 'dashboard') return dashboard()
  if (p === 'leases')
    return (
      header(
        'Hồ sơ thuê',
        add('+ Lập hợp đồng', sign) +
          (tenant
            ? btn('Liên kết hồ sơ', () => form('Nhận lời mời', 'link', [['code', 'Mã mời từ chủ nhà']]))
            : ''),
      ) +
      list(
        ['Phòng', 'Thời hạn', 'Giá / tháng', 'Thao tác'],
        x.leases
          .filter((l) => roomOK(l.room))
          .map((l) => [
            e(leaseName(l.id)),
            date(l.start) +
              ' – ' +
              date(l.closed || l.end) +
              badge(
                l.closed
                  ? 'Đã thanh lý'
                  : l.start > x.today
                    ? 'Sắp tới'
                    : l.end < x.today
                      ? 'Hết hạn'
                      : 'Hiệu lực',
              ),
            cash(l.rent),
            btn('Chi tiết', () => leaseInfo(l)) +
              (owner && !l.closed
                ? (l.end >= x.today
                    ? btn('Gia hạn', () =>
                        form('Gia hạn', 'renew', [['end', 'Ngày hết hạn mới', 'date']], l, { id: l.id }),
                      )
                    : '') +
                  (l.start <= x.today
                    ? btn('Thanh lý', () =>
                        form(
                          'Thanh lý · cọc ' + cash(l.deposit),
                          'close',
                          [
                            ['amount', 'Khấu trừ phí (đ)', 'number', 0],
                            ['reason', 'Lý do và ghi chú bàn giao'],
                          ],
                          {},
                          { id: l.id },
                          'Hoàn phần cọc còn lại',
                          '<p>Cập nhật tài sản trước khi trả. Công nợ giữ riêng. Giảm phí ngày dư trên hóa đơn. Nếu đã thu vượt, xác nhận sau khi trả lại tiền tại Hóa đơn.</p>',
                        ),
                      )
                    : '')
                : ''),
          ]),
      )
    )
  if (p === 'assets') {
    const edit = (a) =>
      form(
        'Tài sản',
        'assets',
        [
          ['room', 'Phòng', roomOpts()],
          ['name', 'Tên tài sản'],
          ['qty', 'Số lượng', 'number', 1],
          ['condition', 'Tình trạng'],
        ],
        a,
        a ? { id: a.id } : {},
      )
    return (
      header(
        'Thiết bị và nội thất',
        add('+ Tài sản', () => edit()),
      ) +
      list(
        ['Phòng', 'Thiết bị', 'SL', 'Tình trạng', ''],
        x.assets
          .filter((a) => roomOK(a.room))
          .map((a) => [
            e(roomName(a.room)),
            e(a.name),
            a.qty,
            e(a.condition),
            owner ? btn('Cập nhật', () => edit(a)) : '',
          ]),
      )
    )
  }
  if (p === 'rates')
    return (
      header(
        'Bảng giá theo kỳ',
        add('+ Đơn giá', () =>
          form(
            'Đơn giá mới',
            'rates',
            [
              site,
              ['kind', 'Dịch vụ', types],
              period,
              ['price', 'Đơn giá (đ)', 'number'],
              ['qty', 'Số lượng mỗi phòng (giữ xe tính mỗi xe)', 'number', 1],
            ],
            {},
            {},
            'Áp dụng',
            '<p>Điện và nước tính theo kWh và m³ thực dùng. Giá có hiệu lực đến lần điều chỉnh sau. Tạo đủ cả 5 loại, nhập 0 nếu miễn phí.</p>',
          ),
        ),
      ) +
      list(
        ['Khu', 'Dịch vụ', 'Từ kỳ', 'Giá', 'SL'],
        x.rates
          .filter(inSite)
          .reverse()
          .map((a) => [
            e(name('sites', a.site)),
            a.kind,
            a.period,
            cash(a.price),
            types.indexOf(a.kind) < 2 ? 'Theo số đo' : a.qty,
          ]),
      )
    )
  if (p === 'meters')
    return (
      header(
        'Chỉ số theo tháng',
        add('+ Ghi chỉ số', reading) +
          add('Đổi đồng hồ', () =>
            form('Thay đồng hồ từ đầu kỳ', 'meter', [
              ['lease', 'Hợp đồng', leaseOpts()],
              period,
              ['kind', 'Loại', types.slice(0, 2)],
              ['initial', 'Chỉ số ban đầu', 'number', 0, 'step="0.001"'],
            ]),
          ),
      ) +
      list(
        ['Hợp đồng', 'Kỳ', 'Loại', 'Đầu', 'Cuối', 'Tiêu thụ'],
        x.readings
          .slice()
          .reverse()
          .flatMap((r) => {
            const m = get('meters', r.meter)
            return leaseOK(m.lease)
              ? [
                  [
                    e(leaseName(m.lease)),
                    r.period,
                    m.kind,
                    r.old,
                    r.value,
                    +(r.value - r.old).toFixed(3),
                  ],
                ]
              : []
          }),
      )
    )
  if (p === 'bills') {
    const pending = x.pending.filter((z) => roomOK(z.room)),
      bills = x.bills.filter(
        (z) => leaseOK(z.lease) && (s.mode === 'allDebt' ? z.debt > 0 : z.period === s.period),
      )
    return (
      header(
        s.mode === 'allDebt' ? 'Nợ tất cả các kỳ' : 'Kỳ ' + s.period,
        btn(s.mode === 'allDebt' ? 'Theo kỳ' : 'Nợ mọi kỳ', () =>
          go('bills', s.mode === 'allDebt' ? '' : 'allDebt'),
        ) +
          add('Chạy bù', () => save('catchup', {})) +
          (tenant
            ? btn('Liên kết hồ sơ', () => form('Nhận lời mời', 'link', [['code', 'Mã mời từ chủ nhà']]))
            : ''),
      ) +
      '<h2>' +
      (tenant ? 'Còn phải trả' : 'Còn phải thu') +
      ' · ' +
      cash(bills.reduce((v, z) => v + z.debt, 0)) +
      '</h2>' +
      list(
        ['Phòng', 'Hạn trả', 'Tổng', 'Còn nợ', 'Trạng thái', ''],
        bills
          .sort((a, b) => b.debt - a.debt)
          .map((z) => [
            e(leaseName(z.lease)) + ' · ' + z.period,
            date(z.due),
            cash(z.total),
            cash(z.debt),
            badge(
              z.refund
                ? 'Cần hoàn'
                : z.refunded
                  ? 'Đã hoàn'
                  : !z.debt
                    ? 'Đã thu'
                    : z.debt === z.total
                      ? 'Chưa thu'
                      : 'Thu một phần',
            ) + (z.debt && z.due < x.today ? badge('Quá hạn') : ''),
            btn('Xem', () => invoice(z)) +
              (owner && z.refund
                ? btn('Xác nhận đã hoàn ' + cash(z.refund), () =>
                    confirmAction(
                      'Bạn đã trả lại ' + cash(z.refund) + ' cho hóa đơn #' + z.id + '?',
                      'refund',
                      { id: z.id },
                    ),
                  )
                : '') +
              (z.debt && (owner || tenant)
                ? tenant && x.payments.some((a) => a.bill === z.id && a.mine && a.status === 'Chờ duyệt')
                  ? badge('Chờ duyệt')
                  : btn(owner ? 'Thu tiền' : 'Báo đã trả', () => payment(z, owner))
                : ''),
          ]),
      ) +
      (pending.length
        ? '<h3>Chưa lập · mọi kỳ</h3>' +
          table(
            ['Phòng', 'Kỳ', 'Còn thiếu'],
            pending.map((z) => [e(leaseName(z.lease)), z.period, e(z.missing.join(', '))]),
          )
        : '')
    )
  }
  if (p === 'payments') {
    const scoped = x.payments.filter((a) => leaseOK(get('bills', a.bill).lease))
    const received = scoped.filter((a) => a.status === 'Đã thu' && a.day.startsWith(s.period))
    const rows =
      s.mode === 'pending'
        ? scoped.filter((a) => a.status === 'Chờ duyệt')
        : s.mode === 'received'
          ? received
          : scoped.filter((a) =>
              a.status === 'Đã thu'
                ? a.day.startsWith(s.period)
                : get('bills', a.bill).period === s.period,
            )
    return (
      '<h2>Thực thu ' +
      s.period +
      ' · ' +
      cash(received.reduce((n, a) => n + a.amount, 0)) +
      '</h2>' +
      [
        ['', 'Theo kỳ'],
        ['received', 'Chỉ thực thu'],
        ['pending', 'Chờ duyệt mọi kỳ'],
      ]
        .map(([mode, title]) =>
          btn(title, () => go(p, mode), (s.mode || '') === mode ? 'primary' : 'soft'),
        )
        .join('') +
      '<p>Đã thu theo ngày xác nhận. Chờ duyệt và từ chối theo kỳ hóa đơn.</p>' +
      '<p>Đối soát thủ công, không chuyển tiền ngân hàng.</p>' +
      list(
        ['Hóa đơn', 'Số tiền', 'Phương thức', 'Duyệt', 'Ngày thu', ''],
        rows
          .slice()
          .reverse()
          .map((a) => [
            '#' +
              a.bill +
              ' · ' +
              get('bills', a.bill).period +
              ' · ' +
              e(leaseName(get('bills', a.bill).lease)),
            cash(a.amount),
            a.method,
            badge(a.status),
            date(a.day),
            a.status === 'Đã thu'
              ? download('receipt', a.id, 'Biên nhận')
              : a.status === 'Chờ duyệt' && owner
                ? ['Đã thu', 'Từ chối']
                    .map((status) =>
                      btn(status, () =>
                        confirmAction(status + ' ' + cash(a.amount) + '?', 'review', {
                          id: a.id,
                          status,
                        }),
                      ),
                    )
                    .join('')
                : '',
          ]),
      )
    )
  }
  if (p === 'ledger')
    return (
      header(
        'Sổ thu khác và chi phí',
        add('+ Ghi sổ', () =>
          form('Ghi sổ', 'ledger', [
            site,
            ['day', 'Ngày thực hiện', 'date', x.today],
            ['kind', 'Loại', ['Chi', 'Thu khác']],
            ['amount', 'Số tiền', 'number'],
            ['detail', 'Nội dung'],
          ]),
        ),
      ) +
      '<h3>Chi ' +
      cash(x.stats.at(-1).expense) +
      ' · Thu khác ' +
      cash(x.stats.at(-1).other) +
      '</h3><p>Tiền hóa đơn đã duyệt được tổng hợp riêng ở Thanh toán.</p>' +
      list(
        ['Khu', 'Ngày', 'Loại', 'Số tiền', 'Nội dung'],
        x.ledger
          .filter((a) => inSite(a) && a.day.startsWith(s.period))
          .reverse()
          .map((a) => [e(name('sites', a.site)), date(a.day), a.kind, cash(a.amount), e(a.detail)]),
      )
    )
}

export function chart(values, unit, forecast = 0) {
  const max = Math.max(1, ...values.map((a) => a[1] || 0))
  return (
    '<div class="chart">' +
    values
      .map(
        ([label, v], i) =>
          '<div><small>' +
          (v === null ? '—' : (+v.toFixed(2)).toLocaleString('vi-VN')) +
          '</small><div class="bar ' +
          (forecast && i >= values.length - forecast ? 'future' : '') +
          '" style="height:' +
          (((v || 0) / max) * 115 + 2) +
          'px"></div><small>' +
          label.slice(5) +
          '/' +
          label.slice(2, 4) +
          '</small></div>',
      )
      .join('') +
    '</div><small>' +
    unit +
    '</small>'
  )
}
function dashboard() {
  const z = x.stats.at(-1),
    soon = x.leases.filter(
      (l) =>
        roomOK(l.room) &&
        !l.closed &&
        l.start <= x.today &&
        l.end >= x.today &&
        Date.parse(l.end) - Date.parse(x.today) <= 30 * 86400000,
    )
  const file = (ext) =>
    '<a href="/file?type=report&site=' +
    s.site +
    '&period=' +
    s.period +
    '&ext=' +
    ext +
    '">' +
    (ext === 'pdf' ? 'PDF' : 'Excel') +
    '</a>'
  const kpis = [
    ['Thực thu', cash(z.received), 'payments'],
    ['Còn phải thu', cash(z.debt), 'bills'],
    ['Lấp đầy', z.occupancy === null ? '—' : z.occupancy + '%', 'rooms'],
    ['Sắp hết hạn', soon.length + ' hợp đồng', 'leases'],
  ]
  function openKpi(page) {
    if (page === 'rooms')
      return show(
        'Phòng khả dụng ngày ' + date(z.day),
        table(
          ['Phòng', 'Trạng thái'],
          z.availableIds.map((id) => [
            e(roomName(id)),
            badge(z.occupiedIds.includes(id) ? 'Đang thuê' : 'Trống'),
          ]),
        ),
      )
    if (page === 'leases')
      return show(
        'Hết hạn trong 30 ngày',
        table(
          ['Hợp đồng', 'Hết hạn'],
          soon.map((l) => [e(leaseName(l.id)), date(l.end)]),
        ),
      )
    go(page, page === 'payments' ? 'received' : '')
  }
  const rows = x.stats.map((a) => [
    a.period,
    ...[a.due, a.received, a.other, a.expense, a.profit, a.debt].map(cash),
    a.occupancy === null ? '—' : a.occupancy + '%',
  ])
  const total = x.stats.reduce((n, a) => n + a.profit, 0)
  return (
    header('Dòng tiền · ' + s.period, file('xlsx') + file('pdf')) +
    '<div class="grid kpi">' +
    kpis
      .map(
        ([k, v, page]) =>
          '<button ' + bind(() => openKpi(page)) + '>' + k + '<strong>' + v + '</strong></button>',
      )
      .join('') +
    '</div><div class="grid plots">' +
    [
      ['Thực thu', 'received'],
      ['Dư nợ', 'debt'],
      ['Lấp đầy', 'occupancy'],
    ]
      .map(
        ([title, k]) =>
          '<div class="card"><h3>' +
          title +
          '</h3>' +
          chart(
            x.stats.map((a) => [a.period, k === 'occupancy' ? a[k] : a[k] / 1e6]),
            k === 'occupancy' ? '% phòng khả dụng' : 'Triệu đồng',
          ) +
          '</div>',
      )
      .join('') +
    '</div><h2>Lợi nhuận 6 tháng · ' +
    cash(total) +
    '</h2>' +
    table(['Kỳ', 'Phải thu', 'Thực thu', 'Thu khác', 'Chi', 'Lợi nhuận', 'Dư nợ', 'Lấp đầy'], rows) +
    '<p class="muted">Lấp đầy ngày ' +
    date(z.day) +
    ' · ' +
    z.occupied +
    '/' +
    z.usable +
    ' phòng, loại trừ bảo trì. Thực thu theo ngày duyệt. Nợ còn lại theo kỳ hóa đơn.</p><h2>Việc cần xử lý hôm nay</h2>' +
    btn(
      'Chờ duyệt · ' +
        x.payments.filter((a) => a.status === 'Chờ duyệt' && leaseOK(get('bills', a.bill).lease)).length,
      () => go('payments', 'pending'),
    ) +
    btn('Thiếu dữ liệu · ' + x.pending.filter((a) => roomOK(a.room)).length, () => go('bills')) +
    btn('Sự cố mở · ' + x.issues.filter((a) => leaseOK(a.lease) && a.status !== 'Hoàn tất').length, () =>
      go('issues'),
    ) +
    '<h3>Hết hạn trong 30 ngày</h3>' +
    table(
      ['Hợp đồng', 'Ngày hết hạn', ''],
      soon.map((l) => [e(leaseName(l.id)), date(l.end), btn('Chi tiết', () => leaseInfo(l))]),
    )
  )
}
