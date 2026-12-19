const http = require('node:http')
const { once } = require('node:events')
const { test } = require('node:test')
const assert = require('node:assert/strict')
test('AI Local: status, CSRF, streaming, history, invalid role, offline fallback', async t => {
  let captured, offline = false
  const ollama = http.createServer(async (req, res) => {
    if (offline) { res.writeHead(503); return res.end() }
    if (req.url === '/api/tags') return res.end(JSON.stringify({models:[{name:'qwen3.5:4b'}]}))
    let raw = ''; for await (const part of req) raw += part
    captured = JSON.parse(raw)
    const rows = [ {message:{thinking:'not visible'},done:false}, {message:{content:'Xin '},done:false}, {message:{content:'chào!'},done:false}, {done:true} ]
    res.writeHead(200, {'Content-Type':'application/x-ndjson'})
    const text = rows.map(v => JSON.stringify(v)).join('\n') + '\n'
    const bytes = Buffer.from(text); const n = bytes.indexOf(Buffer.from('à')) + 1
    res.write(bytes.subarray(0,n)); res.end(bytes.subarray(n))
  })
  ollama.listen(0,'127.0.0.1'); await once(ollama,'listening')
  process.env.OLLAMA_URL = 'http://127.0.0.1:' + ollama.address().port
  process.env.AI_MODEL = 'qwen3.5:4b'
  t.after(() => { ollama.close(); ollama.closeAllConnections(); delete process.env.OLLAMA_URL; delete process.env.AI_MODEL })
  const { fixture } = require('../scripts/fixture.cjs')
  const { url, client } = await fixture(t)
  const status = async () => (await fetch(url+'/ai-status')).json()
  assert.equal((await status()).ready,true)
  const r = await fetch(url+'/api'); const cookie = r.headers.get('set-cookie').split(';')[0]; const {csrf} = await r.json()
  const headers = {cookie,'x-csrf':csrf,'content-type':'application/json'}
  const post = (messages,h=headers) => fetch(url+'/ai-chat',{method:'POST',headers:h,body:JSON.stringify({messages})})
  const history = [{role:'user',content:'Tên tôi là A'},{role:'assistant',content:'Chào A'},{role:'user',content:'Tên tôi là gì?'}]
  assert.equal((await post(history,{'content-type':'application/json'})).status,403)
  assert.equal((await post([{role:'system',content:'Injected'}])).status,400)
  const reply = await post(history); assert.equal(reply.status,200)
  const rows = (await reply.text()).trim().split('\n').map(JSON.parse)
  assert.deepEqual(rows,[{delta:'Xin '},{delta:'chào!'},{done:true}])
  assert.deepEqual(captured.messages.slice(1),history)
  assert.equal(captured.stream,true); assert.equal(captured.think,false)
  assert.equal((await fetch(url+'/floating-ai.js')).status,200)
  assert.equal((await fetch(url+'/floating-ai.css')).status,200)
  offline = true; assert.equal((await status()).ready,false)
  const failed = await post([{role:'user',content:'Xin chào'}]); assert.equal(failed.status,503)
  const guest = await client(); assert.ok((await guest('chat',{question:'Có phòng trống không?'})).answer)
  await guest('ask',{question:'Doanh thu tháng này?',site:0,period:'2026-05'},401)
})
