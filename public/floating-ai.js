let widget, current, context, controller, generation = 0
const transcripts = { general: [], property: [], owner: [] }
let mode = 'general', busy = false
const welcome = {
  general: 'Xin chào! Tôi là Nhà Mình AI. Bạn có thể hỏi kiến thức, dịch thuật, lập trình hoặc trò chuyện cùng tôi.',
  property: 'Bạn muốn tìm phòng, hỏi giá dịch vụ hay nội quy? Chế độ này dùng dữ liệu tra cứu hiện tại của website.',
  owner: 'Bạn muốn tra cứu doanh thu, công nợ, điện nước hay hợp đồng? Chế độ này dùng dữ liệu thuộc tài khoản chủ nhà.'
}
function canUseOwnerMode(role) { return role === 'owner' || role === 'admin' }
function el(id) { return widget.querySelector('#' + id) }
function status(text) { el('nm-ai-status').textContent = text }
function refresh() {
  const out = el('nm-ai-log')
  out.replaceChildren()
  const add = (role, content) => {
    const row = document.createElement('div'); row.className = 'nm-ai-row ' + role
    const label = document.createElement('span'); label.className = 'nm-ai-label'; label.textContent = role === 'user' ? 'Bạn' : 'Nhà Mình AI'
    const bubble = document.createElement('div'); bubble.className = 'nm-ai-text'; bubble.textContent = content
    row.append(label, bubble)
    if (role === 'assistant' && content !== 'Đang trả lời…') {
      const copy = document.createElement('button'); copy.type = 'button'; copy.className = 'nm-ai-copy'; copy.textContent = 'Sao chép'
      copy.onclick = async () => {
        try { await navigator.clipboard.writeText(bubble.textContent); copy.textContent = 'Đã sao chép' }
        catch { status('Không sao chép tự động được; hãy bôi đen nội dung.') }
      }
      row.append(copy)
    }
    out.append(row); return bubble
  }
  add('assistant', welcome[mode])
  for (const m of transcripts[mode]) add(m.role, m.content)
  out.scrollTop = out.scrollHeight
  return add
}
function controls() {
  el('nm-ai-send').disabled = busy
  el('nm-ai-stop').hidden = !busy
  el('nm-ai-mode').disabled = busy
  el('nm-ai-new').disabled = busy
  el('nm-ai-check').disabled = busy
}
function clearAll() {
  generation++
  controller?.abort(); controller = null; busy = false
  for (const list of Object.values(transcripts)) list.length = 0
  mode = 'general'
  el('nm-ai-mode').value = mode
  el('nm-ai-input').value = ''
  refresh(); controls()
}
async function checkStatus() {
  if (busy) return
  const stamp = generation, selected = mode
  if (selected !== 'general') { status('Tra cứu dữ liệu · không cần Ollama'); return }
  status('Đang kiểm tra AI Local…')
  try {
    const r = await fetch('/ai-status'); if (!r.ok) throw Error()
    const v = await r.json()
    if (stamp === generation && mode === selected && !busy) status(v.ready ? 'AI Local · ' + v.model : 'AI chưa sẵn sàng · kiểm tra Ollama')
  } catch { if (stamp === generation && mode === selected && !busy) status('Không kiểm tra được AI') }
}
async function readReply(r, onDelta) {
  if (!r.ok) { const v = await r.json().catch(() => ({})); throw Error(v.error || 'Yêu cầu thất bại') }
  const reader = r.body.getReader(), decoder = new TextDecoder()
  let buffer = '', completed = false
  function consume(line) {
    if (!line.trim()) return
    const v = JSON.parse(line)
    if (v.error) throw Error(v.error)
    if (v.delta) onDelta(v.delta)
    if (v.done) completed = true
  }
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) { buffer += decoder.decode(); break }
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n'); buffer = lines.pop()
      for (const line of lines) consume(line)
    }
    if (buffer.trim()) consume(buffer)
    if (!completed) throw Error('Kết nối AI bị gián đoạn')
  } finally { try { await reader.cancel() } catch {} }
}
function modelHistory(history, question) {
  const ms = [{ role: 'user', content: question }]
  let total = question.length
  for (let i = history.length - 2; i >= 0 && ms.length < 9; i -= 2) {
    const a = history[i], b = history[i + 1]
    if (a.role !== 'user' || b.role !== 'assistant') break
    const user = { role: 'user', content: a.content.slice(0, 2400) }, assistant = { role: 'assistant', content: b.content.slice(0, 2400) }
    if (total + user.content.length + assistant.content.length > 6500) break
    ms.unshift(user, assistant); total += user.content.length + assistant.content.length
  }
  return ms
}
async function send(ev) {
  ev.preventDefault()
  if (busy || !current) return
  const input = el('nm-ai-input'), question = input.value.trim(), selected = mode
  if (!question) return
  if (selected === 'owner' && !canUseOwnerMode(current.me?.role)) { status('Bạn không có quyền sử dụng chế độ này.'); return }
  if (selected !== 'general' && question.length > 400) { status('Câu hỏi tra cứu tối đa 400 ký tự.'); return }
  const list = transcripts[selected]
  const messages = modelHistory(list, question)
  const token = ++generation, ac = new AbortController()
  controller = ac; busy = true; input.value = ''; controls()
  list.push({ role: 'user', content: question })
  const add = refresh(), bubble = add('assistant', 'Đang trả lời…')
  let answer = ''
  const headers = { 'Content-Type': 'application/json', 'X-CSRF': current.csrf }
  status('Đang xử lý…')
  try {
    const path = selected === 'general' ? '/ai-chat' : selected === 'property' ? '/chat' : '/ask'
    const body = selected === 'general' ? { messages } : { question, site: Number(context?.site || 0), period: context?.period || current.today.slice(0, 7) }
    const r = await fetch(path, { method: 'POST', headers, body: JSON.stringify(body), signal: ac.signal })
    if (selected === 'general') {
      await readReply(r, delta => {
        if (token !== generation) return
        answer += delta; bubble.textContent = answer
        const out = el('nm-ai-log'); out.scrollTop = out.scrollHeight
      })
    } else {
      const v = await r.json(); if (!r.ok) throw Error(v.error || 'Không thể tra cứu')
      answer = v.answer || 'Không có kết quả.'
    }
    if (token !== generation) return
    if (!answer.trim()) throw Error('AI chưa trả lời')
    list.push({ role: 'assistant', content: answer })
    if (list.length > 80) list.splice(0, 2)
    refresh(); status(selected === 'general' ? 'AI Local · đã trả lời' : 'Kết quả tra cứu từ website')
  } catch (err) {
    if (token !== generation) return
    // Failed or cancelled messages are not sent as trusted history on retry.
    list.pop(); refresh(); input.value = question
    status(ac.signal.aborted ? 'Đã dừng. Bạn có thể gửi lại.' : err.message)
  } finally {
    if (token === generation) { busy = false; controller = null; controls(); input.focus() }
  }
}
function mount() {
  widget = document.createElement('div'); widget.id = 'nm-ai'
  widget.innerHTML = `<button type="button" id="nm-ai-toggle" aria-label="Mở Nhà Mình AI" aria-expanded="false">✦ <span>AI</span></button>
  <section id="nm-ai-panel" aria-label="Nhà Mình AI" hidden>
    <div class="nm-ai-head"><div><strong>✦ Nhà Mình AI</strong><small id="nm-ai-status" role="status">Trợ lý cục bộ</small></div><div><button type="button" id="nm-ai-new" title="Cuộc trò chuyện mới" aria-label="Cuộc trò chuyện mới">＋</button><button type="button" id="nm-ai-close" aria-label="Thu nhỏ">×</button></div></div>
    <div class="nm-ai-tools"><label for="nm-ai-mode">Chế độ</label><select id="nm-ai-mode"><option value="general">AI phổ thông</option><option value="property">Tra cứu nhà trọ</option></select><button type="button" id="nm-ai-check">Kiểm tra AI</button></div>
    <div id="nm-ai-log" role="log" aria-label="Hội thoại" aria-live="off"></div>
    <form id="nm-ai-form"><textarea id="nm-ai-input" rows="2" maxlength="2000" required placeholder="Nhập câu hỏi..." aria-label="Câu hỏi"></textarea><div class="nm-ai-sendrow"><button type="button" id="nm-ai-stop" hidden>Dừng</button><button type="submit" id="nm-ai-send">Gửi ↑</button></div></form>
    <small class="nm-ai-foot">AI có thể mắc lỗi. Hội thoại chỉ lưu trong phiên trang này.</small>
  </section>`
  document.body.append(widget)
  const toggle = el('nm-ai-toggle'), panel = el('nm-ai-panel')
  function open(value) { panel.hidden = !value; toggle.setAttribute('aria-expanded', String(value)); if (value) { checkStatus(); el('nm-ai-input').focus() } else toggle.focus() }
  toggle.onclick = () => open(panel.hidden)
  el('nm-ai-close').onclick = () => open(false)
  el('nm-ai-check').onclick = checkStatus
  el('nm-ai-new').onclick = () => { if (busy) return; transcripts[mode].length = 0; el('nm-ai-input').value = ''; refresh(); checkStatus() }
  el('nm-ai-mode').onchange = ev => {
    const next = ev.target.value
    if (!['general', 'property'].includes(next) && !(next === 'owner' && canUseOwnerMode(current?.me?.role))) {
      ev.target.value = mode; status('Bạn không có quyền sử dụng chế độ này.'); return
    }
    mode = next; generation++; el('nm-ai-input').value = ''; refresh(); checkStatus()
  }
  el('nm-ai-stop').onclick = () => controller?.abort()
  el('nm-ai-form').onsubmit = send
  el('nm-ai-input').onkeydown = ev => { if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); if (!busy) el('nm-ai-form').requestSubmit() } }
  panel.addEventListener('keydown', ev => { if (ev.key === 'Escape') open(false) })
  refresh(); controls()
}
export function syncFloatingChat(data, state) {
  if (!widget) mount()
  const changed = current && (current.csrf !== data.csrf || current.me?.id !== data.me?.id || current.me?.role !== data.me?.role)
  current = { csrf: data.csrf, today: data.today, me: data.me ? { id: data.me.id, role: data.me.role } : null }
  context = state
  const select = el('nm-ai-mode'), option = select.querySelector('[value=owner]')
  const allowed = canUseOwnerMode(current.me?.role)
  if (allowed && !option) {
    const item = document.createElement('option')
    item.value = 'owner'; item.textContent = 'Trợ lý chủ nhà'; select.append(item)
  } else if (!allowed && option) option.remove()
  if (changed || (!allowed && mode === 'owner')) { clearAll(); if (!el('nm-ai-panel').hidden) checkStatus() }
}
