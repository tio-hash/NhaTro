import {
  data as x,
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
  choices,
  api,
} from './main.js'
import { roomOK, leaseOK, roomName, leaseName, roomOpts, leaseOpts } from './views.js'
import { chat } from './ai.js'
function book(id, code) {
  form(
    code ? 'Đổi lịch' : 'Đặt lịch xem',
    'book',
    [
      ...(code
        ? []
        : [
            ['name', 'Họ và tên'],
            ['phone', 'Điện thoại', 'tel'],
          ]),
      ['slot', 'Giờ Việt Nam (phút 00 hoặc 30)', 'datetime-local', '', 'step="1800"'],
    ],
    {},
    code ? { op: 'change', code } : { op: 'new', listing: id },
    'Giữ lịch',
  )
}
function lookup() {
  form(
    'Quản lý lịch hẹn',
    'book',
    [['code', 'Mã giữ lịch']],
    {},
    { op: 'status' },
    'Tra cứu',
    '',
    async (b) => {
      const r = await api('book', b)
      show(
        'Lịch hẹn',
        date(r.slot) +
          ' ' +
          badge(r.status) +
          '<br>' +
          (['Chờ duyệt', 'Đã duyệt'].includes(r.status)
            ? btn('Đổi giờ', () => book(null, b.code)) +
              btn('Hủy lịch', () => confirmAction('Hủy lịch?', 'book', { op: 'cancel', code: b.code }))
            : ''),
      )
    },
  )
}
function market() {
  queueMicrotask(() => {
    const f = document.querySelector('#market')
    if (!f) return
    f.oninput = () => {
      const q = f.elements,
        filter = x.catalog.filter(
          (r) =>
            (r.zone + ' ' + r.address + ' ' + r.name + ' ' + r.amenities + ' ' + r.detail)
              .toLowerCase()
              .includes(q.search.value.toLowerCase()) &&
            r.area >= +q.area.value &&
            (!q.price.value || r.price <= +q.price.value),
        )
      document.querySelector('#results').innerHTML =
        filter
          .map(
            (z) =>
              '<section class="card">' +
              badge(z.zone) +
              '<h2>' +
              e(z.name) +
              ' · ' +
              cash(z.price) +
              '</h2><p>' +
              e(z.address) +
              ' · ' +
              z.area +
              ' m²</p><p>' +
              e(z.amenities) +
              ' · ' +
              e(z.detail) +
              '</p>' +
              btn('Đặt lịch xem', () => book(z.id), 'primary') +
              btn('Hỏi về phòng', () => chat(z.id)) +
              '</section>',
          )
          .join('') || '<p>Chưa có phòng phù hợp.</p>'
    }
    f.onsubmit = (ev) => ev.preventDefault()
    f.oninput()
  })
  return (
    '<header><h2>Phòng đang cho thuê</h2><div>' +
    btn('Tra lịch hẹn', lookup) +
    btn('Hỏi đáp', () => chat()) +
    '</div></header><form class="tools" id="market"><input name="search" aria-label="Tìm phòng" placeholder="Khu, tiện ích, địa chỉ…"><input name="area" type="number" min="0" aria-label="Diện tích từ" placeholder="Diện tích từ (m²)"><input name="price" type="number" min="0" aria-label="Giá tối đa" placeholder="Giá tối đa (đ)"></form><div id="results" class="grid"></div>'
  )
}
export function community(p) {
  if (p === 'market') return market()
  const owner = x.me.role === 'owner',
    tenant = x.me.role === 'tenant'
  if (p === 'issues')
    return (
      (tenant
        ? btn(
            '+ Báo sự cố',
            () =>
              form('Báo sự cố', 'issue', [
                ['lease', 'Hợp đồng', leaseOpts()],
                ['detail', 'Mô tả', 'area'],
              ]),
            'primary',
          )
        : '') +
      list(
        ['Phòng', 'Sự cố', 'Trạng thái', 'Diễn biến', ''],
        x.issues
          .filter((a) => leaseOK(a.lease))
          .reverse()
          .map((a) => [
            e(leaseName(a.lease)),
            e(a.detail),
            badge(a.status),
            x.steps
              .filter((z) => z.issue === a.id)
              .map((z) => date(z.day) + ' ' + e(z.detail))
              .join('<br>'),
            owner && a.status !== 'Hoàn tất'
              ? btn('Xử lý', () =>
                  form(
                    'Xử lý sự cố',
                    'step',
                    [
                      ['status', 'Tiến độ', ['Tiếp nhận', 'Đang sửa', 'Hoàn tất']],
                      ['detail', 'Ghi chú'],
                    ],
                    {},
                    { id: a.id },
                  ),
                )
              : '',
          ]),
      )
    )
  if (p === 'notices')
    return (
      (owner
        ? [
            ['site', 'Khu', choices('sites')],
            ['room', 'Phòng', roomOpts()],
            ['person', 'Cá nhân', choices('people')],
          ]
            .map(([type, label, opts]) =>
              btn('Gửi · ' + label, () =>
                form(
                  'Thông báo',
                  'notice',
                  [
                    ['id', label, opts],
                    ['kind', 'Chủ đề', ['Tiền phòng', 'Bảo trì', 'Nội quy']],
                    ['detail', 'Nội dung', 'area'],
                  ],
                  {},
                  { type },
                  'Gửi',
                ),
              ),
            )
            .join('')
        : '') +
      list(
        ['Thời gian', 'Nội dung', ''],
        x.notices.map((n) => [
          date(n.at),
          e(n.detail),
          n.seen ? 'Đã đọc' : btn('Đánh dấu đã đọc', () => save('seen', { id: n.id })),
        ]),
      )
    )
  const edit = (r) =>
    form(
      'Tin cho thuê',
      'listing',
      [
        ['room', 'Phòng', r ? [[r.room, roomName(r.room)]] : roomOpts()],
        ['detail', 'Mô tả', 'area'],
        [
          'visible',
          'Hiển thị',
          [
            [1, 'Công khai'],
            [0, 'Ẩn và hủy lịch tương lai'],
          ],
        ],
      ],
      r,
    )
  return (
    btn('+ Đăng tin', () => edit(), 'primary') +
    table(
      ['Phòng', 'Nội dung', 'Hiển thị', ''],
      x.listings
        .filter((a) => roomOK(a.room))
        .map((a) => [
          e(roomName(a.room)),
          e(a.detail),
          a.visible ? 'Công khai' : 'Ẩn',
          btn('Sửa', () => edit(a)),
        ]),
    ) +
    '<h2>Lịch xem phòng</h2>' +
    list(
      ['Phòng', 'Giờ xem', 'Khách', 'Trạng thái', ''],
      x.appointments
        .filter((a) => roomOK(get('listings', a.listing).room))
        .reverse()
        .map((a) => [
          e(roomName(get('listings', a.listing).room)),
          date(a.slot),
          e(a.name) + ' · ' + e(a.phone),
          badge(a.status),
          a.status === 'Chờ duyệt'
            ? ['Đã duyệt', 'Từ chối']
                .map((status) => btn(status, () => save('appointment', { id: a.id, status })))
                .join('')
            : '',
        ]),
    )
  )
}
