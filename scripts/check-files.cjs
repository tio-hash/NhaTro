const { inflateRawSync, inflateSync } = require('node:zlib')
function sheet(b) {
  for (let i = 0; b.readUInt32LE(i) === 0x04034b50; ) {
    const start = i + 30 + b.readUInt16LE(i + 26),
      end = start + b.readUInt32LE(i + 18)
    if (b.toString('utf8', i + 30, start).includes('sheet1.xml'))
      return inflateRawSync(b.subarray(start, end)).toString()
    i = end
  }
  throw Error('Thiếu trang tính')
}
function pdfText(b) {
  const streams = []
  for (const m of b
    .toString('latin1')
    .matchAll(/\/Length (\d+) \/Filter \/FlateDecode [^\n]*\nstream\n/g)) {
    const start = m.index + m[0].length
    streams.push(inflateSync(b.subarray(start, start + Number(m[1]))).toString('latin1'))
  }
  const map = new Map(
    [...streams.find((s) => s.includes('begincmap')).matchAll(/<([\da-f]{4})> <([\da-f]{4})>/gi)].map(
      (m) => [m[1], String.fromCharCode(parseInt(m[2], 16))],
    ),
  )
  return [...streams.join('\n').matchAll(/<([0-9a-f]+)> Tj/gi)]
    .map((m) =>
      m[1]
        .match(/.{4}/g)
        .map((id) => map.get(id))
        .join(''),
    )
    .join(' ')
}
module.exports = { sheet, pdfText }
