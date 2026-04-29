#!/usr/bin/env node

import { execSync } from 'child_process'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const root = path.resolve(__dirname, '..')

if (process.env.SKILL_MANAGE_SKIP_BUILD === '1') {
  process.exit(0)
}

const distServer = path.join(root, 'dist', 'server', 'index.js')
if (fs.existsSync(distServer)) {
  process.exit(0)
}

console.log('📦 首次运行，正在构建...')
try {
  execSync('npm run build', { cwd: root, stdio: 'inherit' })
  console.log('✅ 构建完成')
} catch {
  console.error('❌ 构建失败')
  process.exit(1)
}
