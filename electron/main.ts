import { app, BrowserWindow, Tray, Menu, nativeImage, shell } from 'electron'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null
let serverUrl = ''

function getIconPath(): string {
  const candidates = [
    path.join(__dirname, '..', '..', 'build', 'icon.png'),
    path.join(__dirname, '..', 'build', 'icon.png'),
    path.join(process.resourcesPath || '', 'build', 'icon.png'),
  ]
  return candidates.find((p) => { try { return fs.existsSync(p) } catch { return false } }) || candidates[0]
}

function createTray() {
  const iconPath = getIconPath()
  let trayIcon: nativeImage
  try {
    trayIcon = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 })
  } catch {
    trayIcon = nativeImage.createEmpty()
  }

  tray = new Tray(trayIcon)
  tray.setToolTip('SkillManage')

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示主窗口',
      click: () => {
        mainWindow?.show()
        mainWindow?.focus()
      },
    },
    { type: 'separator' },
    {
      label: '在浏览器中打开',
      click: () => {
        if (serverUrl) shell.openExternal(serverUrl)
      },
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        app.quit()
      },
    },
  ])

  tray.setContextMenu(contextMenu)
  tray.on('double-click', () => {
    mainWindow?.show()
    mainWindow?.focus()
  })
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: 'SkillManage',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  mainWindow.setMenuBarVisibility(false)

  mainWindow.on('close', (e) => {
    if (process.platform !== 'darwin' && tray) {
      e.preventDefault()
      mainWindow?.hide()
    }
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })
}

app.whenReady().then(async () => {
  process.env.ELECTRON = '1'

  createWindow()
  createTray()

  try {
    const { startServer } = await import('../server/index.js')
    const result = await startServer()
    serverUrl = result.url

    mainWindow?.loadURL(result.url)
    console.log(`SkillManage Electron ready at ${result.url}`)
  } catch (err) {
    console.error('Failed to start embedded server:', err)

    mainWindow?.loadURL(
      `data:text/html;charset=utf-8,${encodeURIComponent(`
        <!DOCTYPE html>
        <html>
        <head><meta charset="utf-8"><title>启动失败</title></head>
        <body style="font-family:system-ui;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#1a1a2e;color:#e0e0e0">
          <div style="text-align:center">
            <h1 style="color:#e74c3c">启动失败</h1>
            <p>${String(err)}</p>
            <p style="color:#888">请检查控制台日志</p>
          </div>
        </body>
        </html>
      `)}`
    )
  }
})

app.on('activate', () => {
  if (mainWindow) {
    mainWindow.show()
    mainWindow.focus()
  } else {
    createWindow()
    if (serverUrl) mainWindow?.loadURL(serverUrl)
  }
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    // On non-mac, keep running in tray; app.quit() is in tray menu
  }
})

app.on('before-quit', () => {
  tray?.destroy()
})
