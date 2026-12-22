// Đăng nhập ChatGPT (OAuth) cho dsh. Đặt file này ở thư mục gốc dsh-acp-interactive.
import { writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { boot, loadLayeredEnv } from '@deepseek-ai/dsh-app-boot'
import { credentialKey } from '@deepseek-ai/dsh-credentials'
import { DSH_LAUNCH_ENVIRONMENT_KEY } from '@deepseek-ai/dsh-launch-environment'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const url = name => JSON.stringify(pathToFileURL(require.resolve(name)).href)
// File cấu hình tạm đặt cạnh script để Node tìm được các gói
const cfg = fileURLToPath(new URL('./config/login-chatgpt.tmp.yml', import.meta.url))
writeFileSync(cfg, ['credentials-local', 'authorization', 'llm', 'llm-pi-ai']
  .map(n => `- id: ${n}\n  name: '@deepseek-ai/dsh-${n}'\n`).join(''))

const env = loadLayeredEnv('dsh-acp-interactive')
const ctx = await boot('dsh-acp-interactive', cfg, undefined, host => host.provide(DSH_LAUNCH_ENVIRONMENT_KEY, env))
const rl = createInterface({ input: process.stdin, output: process.stdout })
try {
  const key = credentialKey('llm-pi-ai', 'openai-codex')
  for (let i = 0; i < 100 && !ctx.get('authorization')?.describe?.(key); i++) await new Promise(r => setTimeout(r, 100))
  await ctx.authorization.begin({
    key,
    method: 'oauth',
    interaction: {
      notify: n => console.log(['', n.message, n.url, n.code && `Mã: ${n.code}`].filter(Boolean).join('\n')),
      prompt: async p => {
        if (p.kind === 'select') p.options.forEach((o, i) => console.log(`  ${i + 1}. ${o.label}`))
        const a = (await rl.question(`${p.message} `, { signal: p.signal })).trim()
        return p.kind === 'select' ? (p.options[Number(a) - 1] ?? p.options[0]).id : a
      },
    },
  })
  console.log('\nĐăng nhập ChatGPT xong.')
} finally {
  rl.close()
  await ctx.fiber.dispose()
  rmSync(cfg, { force: true })
}
