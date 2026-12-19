const http = require('node:http')
const { connect } = require('./server/db.cjs')
const { router } = require('./server/router.cjs')
function start(d = connect(), port = Number(process.env.PORT || 3000)) {
  const api = router(d)
  const server = http.createServer(api.handle)
  server.shutdown = () => {
    api.close()
    server.close()
    server.closeAllConnections()
    d.db.close()
  }
  server.listen(port, '127.0.0.1', () =>
    console.log('Nhà Mình · http://127.0.0.1:' + server.address().port),
  )
  return server
}
if (require.main === module) start()
module.exports = { start }
