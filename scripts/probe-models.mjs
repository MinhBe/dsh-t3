// Dò xem tài khoản ChatGPT của một hồ sơ gọi được model nào.
// Đặt ở thư mục gốc dsh-acp-interactive rồi chạy: node .\probe-models.mjs b1
import { spawn } from 'node:child_process'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const profile = process.argv[2]
const home = profile ? join(homedir(), `.dsh-${profile}`) : process.env.DSH_HOME || join(homedir(), '.dsh')
const prefix = process.env.PROBE_PREFIX || 'openai-codex:'
const bin = process.env.PROBE_BIN || fileURLToPath(new URL('./lib/bin.js', import.meta.url))
const child = spawn(process.execPath, [bin], { env: { ...process.env, DSH_HOME: home }, stdio: ['pipe', 'pipe', 'ignore'] })

let buffer = '', nextId = 0, text = ''
const waiting = new Map()
child.stdout.on('data', data => {
  buffer += data
  let i
  while ((i = buffer.indexOf('\n')) >= 0) {
    const message = JSON.parse(buffer.slice(0, i))
    buffer = buffer.slice(i + 1)
    const update = message.params?.update
    if (update?.sessionUpdate === 'agent_message_chunk') text += update.content?.text ?? ''
    if (!message.method) waiting.get(message.id)?.(message)
  }
})
const call = (method, params) => new Promise((resolve, reject) => {
  const id = ++nextId
  const timer = setTimeout(() => reject(new Error('quá 90 giây')), 90_000)
  waiting.set(id, m => { clearTimeout(timer); m.error ? reject(new Error(m.error.data?.details ?? m.error.message)) : resolve(m.result) })
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n')
})

try {
  console.log(`Hồ sơ: ${home}`)
  await call('initialize', { protocolVersion: 1, clientCapabilities: {} })
  const open = () => call('session/new', { cwd: tmpdir(), mcpServers: [] })
  const first = await open()
  const models = first.configOptions.find(o => o.id === 'model').options
    .flatMap(o => o.options ?? [o]).map(o => o.value).filter(v => v.startsWith(prefix))
  if (!models.length) console.log('Không thấy model nào. Kiểm tra cordis.patch.yml của hồ sơ này.')
  for (const value of models) {
    const { sessionId } = await open()
    text = ''
    try {
      await call('session/set_config_option', { sessionId, configId: 'model', value })
      await call('session/prompt', { sessionId, prompt: [{ type: 'text', text: 'Reply with: OK' }] })
      console.log(text.trim() ? `DÙNG ĐƯỢC  ${value}` : `KHÔNG RÕ   ${value} (không có câu trả lời)`)
    } catch (error) {
      console.log(`LỖI        ${value}: ${String(error.message).slice(0, 200)}`)
    }
  }
} finally {
  child.kill()
  process.exit()
}
