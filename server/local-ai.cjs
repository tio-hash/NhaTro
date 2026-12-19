const { check } = require('./db.cjs')
const { once } = require('node:events')
const model = process.env.AI_MODEL || 'qwen3.5:4b'
const base = (process.env.OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/+$/, '')
const system = `Bạn là Nhà Mình AI, trợ lý AI chạy cục bộ. Trả lời tự nhiên, hữu ích, ưu tiên tiếng Việt. Bạn có thể trả lời câu hỏi phổ thông, giải thích, dịch, viết mã và hỗ trợ học tập. Nếu không chắc chắn, nói rõ. Bạn không có Internet, không có quyền đọc cơ sở dữ liệu, tài khoản hoặc thao tác trên website. Không tự tạo số liệu nhà trọ; hướng dẫn người dùng chuyển sang chế độ tra cứu nhà trọ hoặc trợ lý chủ nhà. Không yêu cầu mật khẩu hay dữ liệu bí mật.`
let busy = false
async function aiStatus() {
  try {
    const r = await fetch(base + '/api/tags', { signal: AbortSignal.timeout(2500) })
    if (!r.ok) throw Error()
    const v = await r.json()
    return { ready: Array.isArray(v.models) && v.models.some(m => m.name === model || m.model === model), model }
  } catch {
    return { ready: false, model }
  }
}
function validateMessages(b) {
  const ms = b.messages
  check(Array.isArray(ms) && ms.length > 0 && ms.length <= 9, 'Lịch sử không hợp lệ')
  let chars = 0
  const clean = ms.map((m, i) => {
    check(m && ['user', 'assistant'].includes(m.role) && m.role === (i % 2 ? 'assistant' : 'user') && typeof m.content === 'string' && m.content.trim() && m.content.length <= 2400, 'Tin nhắn không hợp lệ')
    chars += m.content.length
    return { role: m.role, content: m.content }
  })
  check(clean.at(-1).role === 'user' && chars <= 6500, 'Hội thoại quá dài hoặc thiếu câu hỏi')
  return clean
}
async function aiChat(req, res, b) {
  const messages = validateMessages(b)
  check(!busy, 'AI đang phục vụ một câu hỏi khác. Hãy thử lại.', 429)
  busy = true
  const controller = new AbortController()
  const disconnected = () => controller.abort()
  res.on('close', disconnected)
  const timer = setTimeout(() => controller.abort(), 120000)
  let reader
  async function send(obj) {
    if (res.destroyed || res.writableEnded) throw Error('closed')
    if (!res.write(JSON.stringify(obj) + '\n')) await once(res, 'drain', { signal: controller.signal })
  }
  try {
    const r = await fetch(base + '/api/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ model, messages: [{ role: 'system', content: system }, ...messages], stream: true, think: false, keep_alive: '5m', options: { num_ctx: 4096, num_predict: 768, temperature: 0.4 } })
    })
    if (!r.ok || !r.body) {
      if (r.status === 404) check(false, 'Chưa có model. Hãy kiểm tra ollama list.', 503)
      check(false, 'Ollama không thể xử lý câu hỏi. Hãy kiểm tra ứng dụng Ollama.', 503)
    }
    res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8' })
    reader = r.body.getReader()
    const decoder = new TextDecoder()
    let buffer = '', done = false, hasText = false
    async function consume(line) {
      if (!line.trim()) return
      const v = JSON.parse(line)
      if (v.error) throw Error('model error')
      const text = v.message?.content
      if (typeof text === 'string' && text) { hasText = true; await send({ delta: text }) }
      if (v.done) done = true
    }
    while (!done) {
      const part = await reader.read()
      if (part.done) { buffer += decoder.decode(); break }
      buffer += decoder.decode(part.value, { stream: true })
      const lines = buffer.split('\n'); buffer = lines.pop()
      for (const line of lines) await consume(line)
      if (buffer.length > 262144) throw Error('invalid stream')
    }
    if (buffer.trim()) await consume(buffer)
    if (!done || !hasText) throw Error('empty or incomplete response')
    await send({ done: true })
    res.end()
  } catch (err) {
    if (res.destroyed) return
    if (!res.headersSent) {
      if (err.status) throw err
      check(false, 'Không kết nối được AI Local hoặc đã quá thời gian chờ.', 503)
    } else {
      if (!res.writableEnded) res.end(JSON.stringify({ error: 'Câu trả lời AI bị gián đoạn. Hãy thử lại.' }) + '\n')
    }
  } finally {
    clearTimeout(timer)
    res.off('close', disconnected)
    controller.abort()
    if (reader) { try { await reader.cancel() } catch {} }
    busy = false
  }
}
module.exports = { aiStatus, aiChat }
