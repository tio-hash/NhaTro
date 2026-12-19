import { syncFloatingChat } from './floating-ai.js'
import { extra, options, nav, detail } from './views.js'
const $ = (s) => document.querySelector(s),
  app = $('#app'),
  modal = $('dialog')
export const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
export const cash = (n) => n.toLocaleString('vi-VN') + ' ₫',
  date = (s) => (s ? s.slice(0, 10).split('-').reverse().join('/') + ' ' + s.slice(11) : '—')
export const state = { site: 0, period: '', page: '', q: '', offset: 0 },
  get = (n, id) => data[n]?.find((a) => a.id === id),
  name = (n, id) => get(n, id)?.name || '—'
export let data = {}
const actions = new Map()
let count = 0,
  stream,
  timer,
  request = 0
export function bind(fn) {
  actions.set(++count, fn)
  return 'data-act="' + count + '"'
}
export const btn = (label, fn, cls = 'soft') =>
  '<button type="button" class="' + cls + '" ' + bind(fn) + '>' + esc(label) + '</button>'
export const badge = (s) =>
  '<span class="badge ' +
  (['Trống', 'Đã thu', 'Hoàn tất', 'Đã duyệt'].includes(s)
    ? 'green'
    : /Bảo trì|Chờ|hạn|thiếu|Chưa/.test(s)
      ? 'orange'
      : '') +
  '">' +
  esc(s) +
  '</span>'
export function toast(s) {
  clearTimeout(timer)
  $('#toast').hidden = false
  $('#toast').textContent = s
  timer = setTimeout(() => ($('#toast').hidden = true), 4200)
}
export async function api(path, b) {
  const r = await fetch(
    '/' + path,
    b
      ? {
          method: 'POST',
          headers: {
            'X-CSRF': data.csrf,
            'Content-Type': b instanceof Blob ? 'image/png' : 'application/json',
          },
          body: b instanceof Blob ? b : JSON.stringify(b),
        }
      : {},
  )
  const v = await r.json()
  if (!r.ok) throw Object.assign(new Error(v.error), { field: v.field })
  return v
}
export function show(title, html) {
  modal.innerHTML =
    '<header><h2>' +
    esc(title) +
    '</h2>' +
    btn('Đóng', () => modal.close(), 'plain') +
    '</header>' +
    html +
    '<div class="error" role="alert"></div>'
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
function error(e) {
  const field = modal.querySelector('[name="' + CSS.escape(e.field || '-') + '"]')
  if (field) {
    field.focus()
    field.closest('label')?.querySelector('small')?.replaceChildren(e.message)
  }
  if (modal.open) modal.querySelector('.error').textContent = e.message
  else toast(e.message)
}
document.addEventListener('click', async (e) => {
  const a = e.target.closest('[data-act]')
  if (!a) return
  a.disabled = true
  try {
    await actions.get(+a.dataset.act)?.(e)
  } catch (err) {
    error(err)
  } finally {
    a.disabled = false
  }
})
export async function save(path, b) {
  const r = await api(path, b)
  modal.close()
  if (['login', 'logout', 'reset'].includes(path)) {
    state.site = 0
    state.period = ''
    state.page = ''
    state.q = ''
    stream?.close()
    stream = null
  }
  await load()
  if (r.message) show('Kết quả', '<p>' + esc(r.message) + '</p>')
  else if (!['login', 'logout'].includes(path)) toast('Đã cập nhật')
  return r
}
export const confirmAction = (title, path, b) =>
  show(title, '<p>Vui lòng xác nhận thao tác này.</p>' + btn('Xác nhận', () => save(path, b), 'primary'))
export const choices = (n) => data[n].map((a) => [a.id, a.name]),
  select = (list, value) =>
    list
      .map((v) => {
        const [k, t] = Array.isArray(v) ? v : [v, v]
        return (
          '<option value="' +
          esc(k) +
          '" ' +
          (String(k) === String(value) ? 'selected' : '') +
          '>' +
          esc(t) +
          '</option>'
        )
      })
      .join('')
export function form(title, path, fields, values = {}, fixed = {}, label = 'Lưu', after = '', submit) {
  const controls = fields
    .map(([key, text, type = 'text', initial, attrs = '']) => {
      const val = values[key] ?? initial ?? '',
        props = ' name="' + key + '" ' + (attrs.includes('optional') ? '' : 'required ') + attrs
      const control = Array.isArray(type)
        ? '<select ' + props + '>' + select(type, val) + '</select>'
        : type === 'area'
          ? '<textarea ' + props + '>' + esc(val) + '</textarea>'
          : '<input type="' +
            type +
            '" ' +
            props +
            ' value="' +
            esc(val) +
            '" ' +
            (type === 'number'
              ? 'min="0"'
              : type === 'password'
                ? 'minlength="8" maxlength="128"'
                : '') +
            '>'
      return '<label>' + text + control + '<small></small></label>'
    })
    .join('')
  show(title, '<form>' + controls + after + '<button class="primary">' + label + '</button></form>')
  const f = modal.querySelector('form')
  f.onsubmit = async (e) => {
    e.preventDefault()
    const s = e.submitter
    if (s?.disabled) return
    if (s) s.disabled = true
    f.querySelectorAll('small').forEach((el) => (el.textContent = ''))
    try {
      const b = { ...fixed }
      for (const [key, , type] of fields) {
        const val = f.elements.namedItem(key).value
        b[key] =
          type === 'number' || (Array.isArray(type) && typeof type[0]?.[0] === 'number')
            ? Number(val)
            : val
      }
      await (submit ? submit(b) : save(path, b))
    } catch (err) {
      error(err)
    } finally {
      if (s) s.disabled = false
    }
  }
  return f
}
export function table(headers, rows) {
  return rows.length
    ? '<div class="scroll"><table><thead><tr>' +
        headers.map((h) => '<th>' + h + '</th>').join('') +
        '</tr></thead><tbody>' +
        rows
          .map(
            (r) =>
              '<tr>' +
              r
                .map((v, i) => '<td data-label="' + esc(headers[i]) + '"><div>' + v + '</div></td>')
                .join('') +
              '</tr>',
          )
          .join('') +
        '</tbody></table></div>'
    : '<p class="empty">Chưa có dữ liệu phù hợp</p>'
}
export function list(headers, rows) {
  const q = state.q.toLowerCase(),
    filtered = rows.filter((r) =>
      r
        .join(' ')
        .replace(/<[^>]+>/g, '')
        .toLowerCase()
        .includes(q),
    )
  let i = state.offset >= filtered.length ? 0 : state.offset
  const move = (n) => {
    state.offset = n
    render()
  }
  return (
    '<div class="tools"><input aria-label="Tìm trong bảng" id="query" placeholder="Tìm trong bảng…" value="' +
    esc(state.q) +
    '"><span>' +
    filtered.length +
    ' kết quả</span></div>' +
    table(headers, filtered.slice(i, i + 12)) +
    (filtered.length > 12
      ? '<footer>' +
        (i ? btn('Trước', () => move(i - 12)) : '') +
        ' Trang ' +
        (i / 12 + 1) +
        ' ' +
        (i + 12 < filtered.length ? btn('Tiếp', () => move(i + 12)) : '') +
        '</footer>'
      : '')
  )
}
const roles = { admin: 'Quản trị viên', owner: 'Chủ nhà', tenant: 'Người thuê' }
const basic = {
  sites: 'Khu trọ',
  buildings: 'Tòa nhà',
  floors: 'Tầng',
  rooms: 'Phòng trọ',
  people: 'Người thuê',
}
const email = ['email', 'Email', 'email'],
  pw = ['password', 'Mật khẩu', 'password'],
  nm = ['name', 'Họ và tên']
function auth(mode = 'login') {
  const [title, fields] = {
    login: ['Đăng nhập', [email, pw]],
    register: ['Đăng ký', [nm, email, pw]],
    forgot: ['Quên mật khẩu', [email]],
    reset: ['Đặt lại mật khẩu', [['token', 'Mã trong thư'], pw]],
  }[mode]
  form(title, mode, fields, {}, {}, title)
}
const brand =
  '<div class="brand"><svg width="36" height="36" viewBox="0 0 36 36"><rect width="36" height="36" rx="11" fill="#81edcb"/><path d="M8 26V15L18 7L28 15V26H21V18H15V26Z" fill="#123c3c"/></svg>Nhà Mình</div>'
function welcome() {
  return (
    '<div class="welcome"><header>' +
    brand +
    btn('Đăng ký', () => auth('register')) +
    '</header><div class="intro"><section><b class="eyebrow">QUẢN LÝ NHÀ TRỌ</b><h1>Về nhà,<br>thật nhẹ lòng.</h1><p>Từ tìm phòng đến quản lý từng kỳ thuê, mọi việc trong cùng một nơi.</p>' +
    btn('Đăng nhập', () => auth(), 'primary') +
    btn('Quên mật khẩu', () => auth('forgot'), 'plain') +
    btn('Đặt lại mật khẩu', () => auth('reset'), 'plain') +
    '</section><div class="art" aria-hidden="true"><svg viewBox="0 0 470 320"><circle cx="320" cy="130" r="116" fill="#ffd98b"/><path fill="#127463" d="M12 270Q90 100 250 220T470 180V320H0Z"/><path fill="#f6f0dc" d="M135 287V99L234 44L349 104V287Z"/><path fill="#ef9464" d="M135 99L234 44L349 104H135Z"/><path fill="#143f40" d="M140 111H215V287H140ZM233 128H269V170H233ZM290 128H326V170H290ZM233 201H269V243H233ZM290 201H326V243H290Z"/><path stroke="#73d8b2" stroke-width="7" d="M126 182H340M126 253H340"/><path stroke="#143f40" stroke-width="8" d="M85 285V212M384 285V225M36 287H436"/><ellipse cx="85" cy="191" rx="39" ry="66" fill="#35af91"/><ellipse cx="384" cy="198" rx="33" ry="56" fill="#1a8978"/></svg></div></div>' +
    extra('market') +
    '</div>'
  )
}
export function go(page, mode = '') {
  state.mode = mode
  Object.assign(state, { page, q: '', offset: 0 })
  render()
  scrollTo(0, 0)
}
function basicPage(p) {
  const opt = options(),
    label = basic[p],
    fields = {
      sites: [
        ['name', 'Tên khu'],
        ['address', 'Địa chỉ'],
        ['rules', 'Nội quy', 'area'],
      ],
      buildings: [
        ['site', 'Khu', opt.sites],
        ['name', 'Tên tòa'],
      ],
      floors: [
        ['building', 'Tòa', opt.buildings],
        ['name', 'Tên tầng'],
      ],
      rooms: [
        ['floor', 'Tầng', opt.floors],
        ['name', 'Mã phòng'],
        ['price', 'Giá thuê (đ/tháng)', 'number'],
        ['area', 'Diện tích (m²)', 'number', 20, 'step="0.01"'],
        ['capacity', 'Sức chứa', 'number', 2],
        ['amenities', 'Tiện ích'],
        [
          'maintenance',
          'Bảo trì',
          [
            [0, 'Không'],
            [1, 'Có'],
          ],
        ],
      ],
      people: [nm, email, ['phone', 'Điện thoại', 'tel'], ['note', 'Ghi chú', 'area', '', 'optional']],
    }[p]
  const edit = (r) =>
    form(
      (r ? 'Sửa ' : 'Thêm ') + label.toLowerCase(),
      p,
      fields,
      { ...r, maintenance: +(r?.status === 'Bảo trì') },
      r ? { id: r.id } : {},
    )
  const rows = data[p].filter(
    (r) =>
      !state.site ||
      p === 'people' ||
      (p === 'sites' ? r.id : p === 'floors' ? get('buildings', r.building).site : r.site) ===
        state.site,
  )
  const write = data.me.role === 'owner'
  return (
    '<header><h2>' +
    label +
    '</h2>' +
    (write ? btn('+ Thêm mới', () => edit(), 'primary') : '') +
    '</header>' +
    (p === 'rooms' ? detail(rows) : '') +
    list(
      ['Tên', 'Thông tin', 'Thao tác'],
      rows.map((r) => [
        '<strong>' + esc(r.name) + '</strong>',
        p === 'sites'
          ? esc(r.address) + '<br>' + esc(r.rules)
          : p === 'rooms'
            ? esc(opt.floors.find((a) => a[0] === r.floor)?.[1]) +
              ' · ' +
              cash(r.price) +
              ' ' +
              badge(r.status)
            : p === 'people'
              ? esc(r.email) + ' · ' + esc(r.phone) + '<br>' + esc(r.note)
              : esc(
                  opt[p === 'buildings' ? 'sites' : 'buildings'].find(
                    (a) => a[0] === (r.site || r.building),
                  )?.[1],
                ),
        (p === 'people'
          ? btn('Lịch sử', () =>
              show(
                'Lịch sử thuê',
                table(
                  ['Phòng', 'Từ', 'Đến'],
                  data.members
                    .filter((m) => m.person === r.id)
                    .map((m) => get('leases', m.lease))
                    .map((l) => [esc(name('rooms', l.room)), date(l.start), date(l.closed || l.end)]),
                ),
              ),
            ) +
            (r.user ? badge('Đã liên kết') : write ? btn('Mời', () => save('invite', { id: r.id })) : '')
          : '') +
          (write
            ? btn('Sửa', () => edit(r)) +
              btn(
                'Xóa',
                () => confirmAction('Xóa ' + r.name + '?', 'remove', { type: p, id: r.id }),
                'danger',
              )
            : ''),
      ]),
    )
  )
}
function admin(p) {
  if (p === 'audit')
    return list(
      ['Thời điểm', 'Người dùng', 'Thao tác', 'Mã'],
      data.audit.map((a) => [
        date(a.at),
        esc(name('users', a.user)),
        esc(basic[a.action] || auditNames[a.action] || a.action),
        esc(a.target),
      ]),
    )
  return list(
    ['Tài khoản', 'Vai trò', 'Trạng thái', ''],
    data.users.map((u) => [
      esc(u.name) + '<br>' + esc(u.email),
      roles[u.role],
      badge(u.locked ? 'Khóa' : 'Hoạt động'),
      u.id === data.me.id
        ? 'Bạn'
        : btn('Quản lý', () =>
            form(
              'Quản lý tài khoản',
              'manage',
              [
                ['role', 'Vai trò', Object.entries(roles)],
                [
                  'locked',
                  'Trạng thái',
                  [
                    [0, 'Hoạt động'],
                    [1, 'Khóa'],
                  ],
                ],
              ],
              u,
              { id: u.id },
            ),
          ),
    ]),
  )
}
export function render() {
  if (!modal.open) actions.clear()
  if (!data.me) {
    app.innerHTML = welcome()
    return
  }
  const u = data.me,
    links = nav(u.role, basic),
    p = (state.page = Object.hasOwn(links, state.page) ? state.page : Object.keys(links)[0])
  const body = basic[p] ? basicPage(p) : ['users', 'audit'].includes(p) ? admin(p) : extra(p)
  app.innerHTML =
    '<aside>' +
    brand +
    '<nav>' +
    Object.entries(links)
      .map(
        ([k, v]) =>
          '<button class="' +
          (k === p ? 'active' : '') +
          '" ' +
          bind(() => go(k)) +
          '>' +
          icon(k) +
          v +
          (k === 'notices' ? ' · ' + data.notices.filter((n) => !n.seen).length : '') +
          '</button>',
      )
      .join('') +
    '</nav><div class="profile">' +
    esc(u.name) +
    '<br><small>' +
    roles[u.role] +
    '</small>' +
    btn('Đăng xuất', () => save('logout', {}), 'plain') +
    '</div></aside><main><header class="top">' +
    btn('☰', () => $('aside').classList.toggle('open'), 'menu') +
    '<h1>' +
    links[p] +
    '</h1><div class="filters">' +
    (u.role !== 'tenant'
      ? '<select aria-label="Khu trọ" id="site">' +
        select([[0, 'Tất cả khu'], ...choices('sites')], state.site) +
        '</select>'
      : '') +
    '' +
    periodControl() +
    '</div></header><article>' +
    body +
    '</article></main>'
  document.querySelector('aside .brand').insertAdjacentHTML(
    'beforeend',
    btn('×', () => $('aside').classList.remove('open'), 'menu'),
  )
  $('#period').onchange = (e) => {
    if (e.target.value) {
      state.period = e.target.value
      load()
    } else
      form(
        'Chọn kỳ',
        '',
        [
          [
            'm',
            'Tháng',
            Array.from({ length: 12 }, (_, i) => [i + 1, 'Tháng ' + (i + 1)]),
            +state.period.slice(-2),
          ],
          ['y', 'Năm', 'number', +state.period.slice(0, 4), 'min="2000" max="2099"'],
        ],
        {},
        {},
        'Xem',
        '',
        async (b) => {
          state.period = b.y + '-' + String(b.m).padStart(2, '0')
          modal.close()
          await load()
        },
      )
  }
  modal.onclose = () => {
    if ($('#period')) $('#period').value = state.period
  }
  if ($('#site'))
    $('#site').onchange = (e) => {
      state.site = +e.target.value
      state.offset = 0
      load()
    }
  if ($('#query'))
    $('#query').oninput = (e) => {
      state.q = e.target.value
      state.offset = 0
      render()
      $('#query').focus()
      $('#query').setSelectionRange(state.q.length, state.q.length)
    }
}
export async function load() {
  const seq = ++request
  try {
    const v = await api('api?' + new URLSearchParams({ site: state.site, period: state.period }))
    if (seq !== request) return
    data = v
    state.period ||= v.today.slice(0, 7)
    syncFloatingChat(data, state)
    render()
    if (/^#reset=[a-f0-9]{64}$/.test(location.hash)) {
      auth('reset')
      modal.querySelector('[name=token]').value = location.hash.slice(7)
      history.replaceState(null, '', '/')
    }
    if (data.me && !stream) {
      stream = new EventSource('/events?last=' + (data.notices[0]?.id || 0))
      stream.onmessage = (e) => {
        if (+e.data > (data.notices?.[0]?.id || 0)) {
          toast('Bạn có thông báo mới')
          load()
        }
      }
      stream.onerror = async () => {
        try {
          if (!(await api('api')).me) {
            stream?.close()
            stream = null
            modal.close()
            load()
          }
        } catch {}
      }
    }
  } catch (e) {
    console.error(e)
    toast(e.message)
  }
}
load()

function periodControl() {
  const now = new Date(data.today.slice(0, 7) + '-01T00:00:00Z')
  const values = new Set([state.period])
  for (let i = -24; i <= 3; i++)
    values.add(
      new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + i, 1)).toISOString().slice(0, 7),
    )
  return (
    '<select aria-label="Kỳ" id="period">' +
    select(
      [...values]
        .sort()
        .reverse()
        .map((p) => [p, 'Tháng ' + p.slice(5) + ' / ' + p.slice(0, 4)])
        .concat([['', 'Kỳ khác…']]),
      state.period,
    ) +
    '</select>'
  )
}
const auditNames = {
  remove: 'Xóa',
  invite: 'Tạo lời mời',
  link: 'Liên kết hồ sơ',
  assets: 'Tài sản',
  lease: 'Ký hợp đồng',
  renew: 'Gia hạn',
  close: 'Thanh lý',
  rates: 'Bảng giá',
  reading: 'Ghi chỉ số',
  meter: 'Đổi đồng hồ',
  catchup: 'Chạy bù',
  cash: 'Thu tiền mặt',
  pay: 'Báo đã trả',
  review: 'Đối soát',
  refund: 'Xác nhận hoàn tiền',
  ledger: 'Thu chi',
  seen: 'Đọc thông báo',
  notice: 'Gửi thông báo',
  issue: 'Báo sự cố',
  step: 'Xử lý sự cố',
  listing: 'Đăng tin',
  appointment: 'Lịch hẹn',
}
function icon(k) {
  const paths = {
    dashboard: 'M3 3h7v9H3z M14 3h7v5h-7z M3 16h7v5H3z M14 12h7v9h-7z',
    bills: 'M5 3h14v18l-3-2-4 2-4-2-3 2z M9 8h6M9 12h6',
    payments: 'M2 5h20v14H2zM2 10h20M6 15h3',
    leases: 'M5 3h10l4 4v14H5zM14 3v6h5M9 13h6M9 17h4',
    meters: 'M13 2L4 14h7l-1 8 10-13h-8z',
    rates: 'M3 6h18M3 12h18M3 18h18M7 4v4M16 10v4M9 16v4',
    ledger: 'M7 3v17M3 16l4 4 4-4M17 21V4M13 8l4-4 4 4',
    assets: 'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10',
    issues: 'M12 3L2 20h20zM12 10v4M12 17v.1',
    notices: 'M5 11a7 7 0 0 1 14 0v4l2 3H3l2-3zM10 21h4',
    market: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
    chat: 'M3 4h18v13H9l-6 4zM7 9h10M7 13h6',
    ai: 'M11 3l2.5 7 7 2.5-7 2.5-2.5 7-2.5-7-7-2.5 7-2.5zM19 2v5M16.5 4.5h5',
    sites: 'M3 11l9-8 9 8M5 10v11h5v-7h4v7h5V10',
    buildings: 'M4 21V3h11v18M15 10h5v11M2 21h20M8 8h3M8 12h3M8 16h3',
    floors: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
    rooms: 'M5 21V3h14v18M2 21h20M15 12h.2',
    listings: 'M3 5h18v16H3zM7 3v5M17 3v5M3 11h18M8 15h3',
    audit: 'M3 12a9 9 0 1 0 2-6M3 3v5h5M12 7v5l4 2',
  }
  return (
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
    (paths[k] || 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a8 6 0 0 1 16 0v2') +
    '"/></svg>'
  )
}
