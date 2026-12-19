const { rental, missingPeriods } = require('./rental.cjs')
const { file, filter, series } = require('./report.cjs')
function view(d, x, q) {
  x.pending = missingPeriods(d, x)
  if (x.me.role !== 'tenant') {
    const { site, period } = filter(x, q)
    x.stats = series(x, site, period)
    if (x.me.role === 'owner') {
      const { anomalies, forecast } = require('./analytics.cjs')
      x.anomalies = anomalies(x, site, period)
      x.forecast = forecast(x, site)
    }
  }
  return x
}
const { community, booking, alerts } = require('./community.cjs')
function command(d, x, a, b) {
  const r = rental(d, x, a, b) ?? community(d, x, a, b)
  if (['lease', 'renew', 'link'].includes(a)) alerts(d)
  return r
}
function publicAction(d, u, a, b) {
  if (a === 'chat') return require('./search.cjs').chat(d, u, b)
  return d.tx(() => booking(d, b))
}
function jobs(d) {
  alerts(d)
  d.tx(() =>
    missingPeriods(
      d,
      { leases: d.all('SELECT * FROM leases'), rooms: d.all('SELECT * FROM units') },
      true,
    ),
  )
}
module.exports = { ask: require('./assistant.cjs').ask, view, command, publicAction, jobs, file }
