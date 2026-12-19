const { connect } = require('../server/db.cjs'),
  fs = require('node:fs')
const d = connect(':memory:')
const groups = {
  'Tài khoản và thông tin': ['users', 'sessions', 'tokens', 'audit', 'notices'],
  'Không gian cho thuê': ['sites', 'buildings', 'floors', 'rooms', 'repairs', 'people'],
  'Thuê và bàn giao': ['leases', 'members', 'history', 'deposits', 'assets', 'handovers'],
  'Đo đếm và tài chính': ['rates', 'meters', 'readings', 'bills', 'lines', 'payments', 'ledger', 'adjustments'],
  'Vận hành và tìm phòng': ['issues', 'steps', 'listings', 'appointments'],
}
const labels = [
  'Tài khoản',
  'Phiên',
  'Mã khôi phục',
  'Nhật ký',
  'Hộp thư',
  'Khu',
  'Tòa',
  'Tầng',
  'Phòng',
  'Đợt bảo trì',
  'Hồ sơ thuê',
  'Hợp đồng',
  'Thành viên',
  'Lịch sử',
  'Sổ cọc',
  'Thiết bị',
  'Bàn giao',
  'Bảng giá',
  'Đồng hồ',
  'Chỉ số',
  'Hóa đơn',
  'Dòng hóa đơn',
  'Thanh toán',
  'Thu chi khác',
  'Giảm nghĩa vụ',
  'Sự cố',
  'Tiến độ',
  'Tin đăng',
  'Lịch xem',
]
const tables = Object.values(groups).flat()
const columns = {
  id: 'Khóa chính, bản băm đối với phiên và mã khôi phục',
  name: 'Tên hoặc mã hiển thị',
  email: 'Thư điện tử',
  password: 'Salt và khóa dẫn xuất scrypt',
  role: 'Vai trò',
  locked: 'Khóa đăng nhập',
  csrf: 'Mã chống giả mạo',
  expires: 'Hết hạn theo mili giây Unix',
  at: 'Thời gian Việt Nam',
  action: 'Thao tác',
  target: 'Mã đối tượng',
  address: 'Địa chỉ',
  rules: 'Nội quy',
  price: 'Đơn giá VND',
  area: 'Diện tích m²',
  capacity: 'Số người tối đa',
  amenities: 'Tiện ích',
  since: 'Ngày bắt đầu quản lý',
  start: 'Ngày bắt đầu',
  end: 'Ngày kết thúc',
  phone: 'Điện thoại',
  note: 'Ghi chú',
  invite: 'Băm mã mời',
  closed: 'Ngày thanh lý',
  rent: 'Giá thuê đã ký',
  deposit: 'Cọc nhận',
  bikes: 'Số xe',
  day: 'Ngày nghiệp vụ',
  detail: 'Nội dung',
  kind: 'Phân loại',
  amount: 'Số tiền VND',
  reason: 'Lý do',
  qty: 'Số lượng hoặc hệ số kỳ',
  condition: 'Tình trạng',
  period: 'Tháng YYYY-MM',
  initial: 'Chỉ số khởi tạo',
  old: 'Số đầu',
  value: 'Số cuối',
  due: 'Hạn trả',
  total: 'Tổng VND',
  method: 'Phương thức',
  status: 'Trạng thái',
  ref: 'Mã chống ghi lặp',
  seen: 'Đã đọc',
  tag: 'Mốc chống gửi lặp',
  visible: 'Hiển thị công khai',
  slot: 'Giờ hẹn',
  secret: 'Băm mã quản lý lịch',
}
const label = (k) => labels[tables.indexOf(k)]
let doc =
  '# Sơ đồ và từ điển SQLite\n\nMở [sơ đồ ngoại tuyến](ERD.html) bằng trình duyệt. Chạy lại bằng `node scripts/erd.cjs`. Nguồn là migration server/001.sql và server/002.sql. Mỗi mũi tên đi từ bảng con sang khóa id của bảng cha. PK là khóa chính, FK là khóa ngoại. Dấu ! là NOT NULL hoặc PK. Đối chiếu CHECK, UNIQUE và giá trị mặc định trong DDL dưới từng bảng.\n'
let html =
  '<!doctype html><html lang="vi"><meta charset="utf-8"><title>Nhà Mình · Sơ đồ dữ liệu</title><style>body{max-width:1100px;margin:auto;padding:24px;background:#eef5f3;color:#12413c;font:16px system-ui}svg{background:white;width:100%;border-radius:16px}text{font:15px system-ui;fill:#12413c}.key{font-weight:700}.field{font-size:13px}section{break-inside:avoid}a{color:teal}h1{margin-bottom:10px}</style><h1>Nhà Mình · ' +
  tables.length +
  ' bảng</h1><p>Bảng con ở trái, bảng cha ở phải. Mỗi hàng là một khóa ngoại. N → 1 cho phép nhiều con, 1 → 1 giới hạn một con. Dấu ? cho phép bỏ trống. Các bảng không có khóa ngoại vẫn xuất hiện ở cột trái.</p>'
let count = 0
for (const [group, names] of Object.entries(groups)) {
  doc += '\n## ' + group + '\n'
  const edges = []
  for (const table of names) {
    const keys = d.all('PRAGMA foreign_key_list(' + table + ')'),
      cols = d.all('PRAGMA table_info(' + table + ')')
    const info = d.get('SELECT sql FROM sqlite_master WHERE name=?', table)
    doc += '\n### ' + table + ' · ' + label(table) + '\n\n| Trường | Kiểu | Ý nghĩa |\n|---|---|---|\n'
    for (const c of cols) {
      const fk = keys.find((k) => k.from === c.name)
      const comment = fk ? 'FK → ' + fk.table + '.' + fk.to + ' · ' + label(fk.table) : columns[c.name]
      if (!comment) throw Error(table + '.' + c.name)
      doc +=
        '| ' +
        c.name +
        (c.pk ? ' (PK)' : '') +
        ' | ' +
        c.type +
        (c.notnull || c.pk ? ' !' : '') +
        ' | ' +
        comment +
        ' |\n'
      if (fk) {
        count++
        edges.push([
          table,
          c.name,
          fk.table,
          (['listings','adjustments'].includes(table) ? '1' : 'N') + ' → 1' + (c.notnull ? '' : ' ?'),
        ])
      }
    }
    if (!keys.length) edges.push([table])
    doc += '\n```sql\n' + info.sql + ';\n```\n'
  }
  html +=
    '<section><h2>' +
    group +
    '</h2><svg viewBox="0 0 1000 ' +
    (edges.length * 54 + 20) +
    '"><defs><marker id="arr' +
    count +
    '" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0 0L7 3L0 6Z" fill="#188673"/></marker></defs>'
  edges.forEach(([a, key, b, rel], i) => {
    const y = i * 54 + 10
    function box(k, x) {
      return (
        '<rect x="' +
        x +
        '" y="' +
        y +
        '" width="295" height="43" fill="' +
        (x === 10 ? '#def5e9' : '#ecf0ff') +
        '" rx="8"/><text class="key" x="' +
        (x + 9) +
        '" y="' +
        (y + 18) +
        '">' +
        k +
        ' · ' +
        label(k) +
        '</text><text class="field" x="' +
        (x + 9) +
        '" y="' +
        (y + 35) +
        '">PK id</text>'
      )
    }
    html += box(a, 10)
    if (b)
      html +=
        box(b, 695) +
        '<path stroke="#188673" stroke-width="2" marker-end="url(#arr' +
        count +
        ')" d="M305 ' +
        (y + 30) +
        'H693"/><text x="500" text-anchor="middle" y="' +
        (y + 22) +
        '">' +
        a +
        '.' +
        key +
        '  ' +
        rel +
        '  ' +
        b +
        '.id</text>'
  })
  html += '</svg></section>'
}
doc +=
  '\n## Chỉ mục tường minh và khung nhìn\n\nunits nối phòng qua tầng, tòa và khu để lấy chủ. balances trừ điều chỉnh khỏi tổng gốc, đối chiếu số đã thu để tách dư nợ, thu vượt và phần còn phải hoàn. Hai khung nhìn không lưu thêm bản sao.\n\n```sql\n' +
  d
    .all("SELECT sql FROM sqlite_master WHERE type IN ('index','view') AND sql IS NOT NULL")
    .map((a) => a.sql + ';')
    .join('\n') +
  '\n```\n'
if (tables.length !== d.get("SELECT count(*) n FROM sqlite_master WHERE type='table'").n)
  throw Error('Thiếu bảng')
fs.writeFileSync('docs/ERD.md', doc)
fs.writeFileSync('docs/ERD.html', html + '</html>')
console.log(tables.length + ' bảng, ' + count + ' khóa ngoại')
d.db.close()
