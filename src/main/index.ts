import { join } from 'node:path'
import { app, BrowserWindow, Menu, nativeImage, shell, Tray } from 'electron'
import { runCapture } from './capture'
import { registerIpc } from './ipc'
import { resolvePaths } from './paths'
import { Stack } from './stack'

let win: BrowserWindow | undefined
let tray: Tray | undefined
let stack: Stack
let quitting = false

const ICON = join(__dirname, '../../resources/icon.png')

function createWindow(): void {
  win = new BrowserWindow({
    width: 1240,
    height: 800,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    show: false,
    backgroundColor: '#0a0e1a',
    title: 'StackPilot',
    icon: ICON,
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })
  win.once('ready-to-show', () => win?.show())
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void shell.openExternal(url)
    return { action: 'deny' }
  })
  win.on('close', (e) => {
    if (!quitting) {
      e.preventDefault()
      win?.hide()
    }
  })
  win.on('query-session-end', (e) => {
    if (stack.mariadb.running || stack.apache.status.state === 'running') {
      e.preventDefault()
      void stack.shutdown().finally(() => {
        quitting = true
        app.quit()
      })
    }
  })
  win.on('session-end', () => {
    void stack.shutdown()
  })
  if (process.env.ELECTRON_RENDERER_URL) void win.loadURL(process.env.ELECTRON_RENDERER_URL)
  else void win.loadFile(join(__dirname, '../renderer/index.html'))
}

function showWindow(): void {
  if (!win) createWindow()
  win?.show()
  win?.focus()
}

function createTray(): void {
  tray = new Tray(nativeImage.createFromPath(ICON).resize({ width: 16, height: 16 }))
  tray.setToolTip('StackPilot')
  const menu = Menu.buildFromTemplate([
    { label: 'Open StackPilot', click: showWindow },
    { type: 'separator' },
    { label: 'Start all services', click: () => void stack.startAll().catch(() => undefined) },
    { label: 'Stop all services', click: () => void stack.stopAll() },
    { type: 'separator' },
    { label: 'Quit (stops services safely)', click: () => app.quit() }
  ])
  tray.setContextMenu(menu)
  tray.on('double-click', showWindow)
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', showWindow)

  app.whenReady().then(() => {
    app.setAppUserModelId('io.github.sadeghtaheryfar.stackpilot')
    stack = new Stack(resolvePaths())
    registerIpc(stack, () => win)
    createWindow()
    createTray()
    stack.startScheduler()
    if (stack.store.settings.startOnLaunch) void stack.startAll().catch(() => undefined)
    const captureDir = process.env.STACKPILOT_CAPTURE
    if (captureDir && win) {
      const target = win
      target.webContents.once('did-finish-load', () => {
        void runCapture(stack, target, captureDir)
          .catch((err: unknown) => console.error(err))
          .finally(() => app.quit())
      })
    }
  })

  app.on('before-quit', (e) => {
    if (quitting) return
    e.preventDefault()
    quitting = true
    void stack.shutdown().finally(() => {
      tray?.destroy()
      app.exit(0)
    })
  })

  app.on('window-all-closed', () => undefined)
}
