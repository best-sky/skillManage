#!/usr/bin/env node

import { spawn } from 'child_process'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const root = path.resolve(__dirname, '..')

const serverEntry = path.join(root, 'dist', 'server', 'index.js')

if (!fs.existsSync(serverEntry)) {
  console.error('\x1b[31m❌ 未找到构建产物。请先运行 npm run build\x1b[0m')
  process.exit(1)
}

const child = spawn(process.execPath, [serverEntry], {
  stdio: 'inherit',
  cwd: root,
  env: { ...process.env },
})

child.on('exit', (code) => process.exit(code ?? 0))
