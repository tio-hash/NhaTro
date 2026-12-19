const { input, check, month, money } = require('./db.cjs')
const { scope, catalog } = require('./model.cjs')
function norm(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('đ', 'd')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}
function words(text) {
  const a = norm(text)
    .replace(/wifi|wi fi|mang/g, 'internet')
    .replace(/giu oto|gui xe|de xe/g, 'giu xe')
    .replace(/dien nang|dien luc/g, 'dien')
    .replace(/quy dinh|quy tac/g, 'noi quy')
    .split(' ')
    .filter(
      (k) =>
        k &&
        ![
          'la',
          'gi',
          'co',
          'cho',
          'xin',
          'toi',
          'minh',
          'va',
          'hay',
          'the',
          'bao',
          'nhieu',
          'nao',
        ].includes(k),
    )
  return [...a, ...a.slice(1).map((v, i) => a[i] + ' ' + v)]
}
// Tính trọng số theo chính tập tài liệu được phép xem.
function rank(question, docs) {
  const corpus = docs.map((z) => words(z.text)),
    df = new Map()
  for (const doc of corpus) for (const k of new Set(doc)) df.set(k, (df.get(k) || 0) + 1)
  function vector(tokens) {
    const v = new Map()
    for (const k of tokens)
      v.set(k, (v.get(k) || 0) + 1 + Math.log((1 + docs.length) / (1 + (df.get(k) || 0))))
    const length = Math.hypot(...v.values()) || 1
    for (const [k, n] of v) v.set(k, n / length)
    return v
  }
  const q = vector(words(question))
  return docs
    .map((doc, i) => {
      let score = 0
      for (const [k, n] of vector(corpus[i])) score += n * (q.get(k) || 0)
      return { ...doc, score }
    })
    .sort((a, b) => b.score - a.score)
}
function chat(d, u, b) {
  const q = input(b).str('question', 400),
    text = norm(q),
    list = catalog(d),
    x = u ? scope(d, u) : null
  const sites = new Map(list.map((r) => [r.site, { id: r.site, name: r.zone, rules: r.rules }]))
  for (const a of x?.sites || []) sites.set(a.id, a)
  const explicit = [...sites.values()].filter((a) => text.includes(norm(a.name)))
  const context = b.listing ? list.find((r) => r.id === b.listing) : null
  if (b.listing) check(context, 'Phòng không còn công khai')
  const matched =
    list.find((r) => text.split(' ').includes(norm(r.name))) ||
    x?.rooms.find((r) => text.split(' ').includes(norm(r.name)))
  const site = context?.site || explicit[0]?.id || matched?.site || b.site || 0
  if (site) check(sites.has(site), 'Không có dữ liệu khu này', 403)
  const docs = []
  for (const r of list.filter((r) => !site || r.site === site)) {
    docs.push({
      type: 'room',
      text:
        'phòng trống còn thuê giá phòng diện tích tiện ích ' +
        r.name +
        ' ' +
        r.amenities +
        ' ' +
        r.detail,
      answer:
        r.name +
        ' · ' +
        money(r.price) +
        '/tháng · ' +
        r.area +
        ' m² · ' +
        r.amenities +
        ' · ' +
        r.detail,
      source: 'Tin #' + r.id + ' · ' + r.zone,
    })
  }
  for (const a of sites.values()) {
    if (site && site !== a.id) continue
    docs.push({
      type: 'rules',
      text: 'nội quy giờ giấc mở cửa đóng cửa mấy giờ về khuya ' + a.rules,
      answer: a.rules,
      source: 'Nội quy · ' + a.name,
    })
    const rates = d.all(
      'SELECT * FROM rates WHERE site=? AND period<=? ORDER BY period DESC',
      a.id,
      month(d.today()),
    )
    const seen = new Set()
    for (const r of rates)
      if (!seen.has(r.kind)) {
        seen.add(r.kind)
        docs.push({
          type: 'rate',
          text: 'dịch vụ đơn giá tiền phí ' + r.kind,
          answer:
            r.kind +
            ' · ' +
            money(r.price) +
            ({ Điện: '/kWh', Nước: '/m³', 'Giữ xe': '/xe' }[r.kind] || '/đơn vị'),
          source: 'Bảng giá ' + a.name + ' · ' + r.period,
        })
      }
  }
  const results = rank(q, docs),
    top = results[0]
  if (!top || top.score < 0.085)
    return { answer: 'Bạn muốn hỏi phòng trống, nội quy hay giá dịch vụ ở khu nào?' }
  if (!site && sites.size > 1 && top.type !== 'room')
    return { answer: 'Bạn muốn hỏi khu nào? ' + [...sites.values()].map((a) => a.name).join(', ') }
  const hit = results.filter(
    (z) =>
      z.type === top.type &&
      (top.type === 'room'
        ? (!context || z.source.startsWith('Tin #' + context.id + ' ')) &&
          (!matched || z.answer.startsWith(matched.name + ' · '))
        : z.score >= top.score * 0.65),
  )
  return {
    answer:
      hit
        .slice(0, 6)
        .map((z) => z.answer + '\nNguồn · ' + z.source)
        .join('\n\n') || 'Chưa có thông tin công khai phù hợp.',
    site,
  }
}
module.exports = { rank, norm, chat }
