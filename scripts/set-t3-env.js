const fs = require('fs'), path = require('path'), home = require('os').homedir()
const file = path.join(home, '.t3', 'userdata', 'settings.json')
const s = JSON.parse(fs.readFileSync(file, 'utf8'))
fs.copyFileSync(file, file + '.bak')
for (const n of process.argv.slice(2)) {
  const p = s.providerInstances['dsh-' + n]
  if (!p) { console.log(n, 'missing'); continue }
  const rest = (p.environment || []).filter(v => v.name !== 'DSH_HOME')
  p.environment = [...rest, { name: 'DSH_HOME', value: path.join(home, '.dsh-' + n), sensitive: false }]
  console.log(n, 'OK')
}
fs.writeFileSync(file, JSON.stringify(s, null, 2))
