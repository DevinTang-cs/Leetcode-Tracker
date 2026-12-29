// 本地静态服务器：仅服务构建产物 dist/，只绑定 127.0.0.1（仅本机可访问），端口固定 5173。
// 端口与开发服务器一致，保证 http://localhost:5173 这一 LocalStorage 来源不变，已有数据可直接读取。
// 用法：node scripts/serve.mjs [--open]
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HOST = '127.0.0.1'
const PORT = 5173
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist')
const URL_ADDR = `http://localhost:${PORT}/`
const OPEN = process.argv.includes('--open')

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8'
}

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', ...headers })
  res.end(body)
}

async function handle(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return send(res, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' })
  }

  let pathname
  try {
    pathname = decodeURIComponent(new URL(req.url ?? '/', URL_ADDR).pathname)
  } catch {
    return send(res, 400, 'Bad Request')
  }
  if (pathname.endsWith('/')) pathname += 'index.html'

  const filePath = path.resolve(ROOT, `.${pathname}`)
  // 防目录穿越：解析后必须仍位于 dist/ 内
  if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) {
    return send(res, 403, 'Forbidden')
  }

  try {
    const info = await stat(filePath)
    if (!info.isFile()) return send(res, 404, 'Not Found')
    const body = await readFile(filePath)
    // Vite 产物带内容哈希，可长期缓存；入口 HTML 不缓存，重新构建后立即生效
    const cacheControl = pathname.startsWith('/assets/')
      ? 'public, max-age=31536000, immutable'
      : 'no-cache'
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream',
      'Content-Length': info.size,
      'Cache-Control': cacheControl
    })
    res.end(req.method === 'HEAD' ? undefined : body)
  } catch {
    return send(res, 404, 'Not Found')
  }
}

function openBrowser() {
  const chromeCandidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    process.env.LOCALAPPDATA
      ? path.join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe')
      : ''
  ]
  const chrome = chromeCandidates.find((p) => p && existsSync(p))
  if (chrome) {
    spawn(chrome, [URL_ADDR], { detached: true, stdio: 'ignore' }).unref()
  } else if (process.platform === 'win32') {
    spawn('cmd', ['/c', 'start', '', URL_ADDR], { detached: true, stdio: 'ignore' }).unref()
  } else {
    const opener = process.platform === 'darwin' ? 'open' : 'xdg-open'
    spawn(opener, [URL_ADDR], { detached: true, stdio: 'ignore' }).unref()
  }
}

if (!existsSync(path.join(ROOT, 'index.html'))) {
  console.error(`未找到 ${path.join(ROOT, 'index.html')}。请先运行 npm run build，或使用 scripts\\start-tracker.bat 一键构建并启动。`)
  process.exit(1)
}

const server = createServer((req, res) => {
  handle(req, res).catch(() => {
    if (!res.headersSent) send(res, 500, 'Internal Server Error')
    else res.end()
  })
})

server.on('error', async (err) => {
  if (err.code === 'EADDRINUSE') {
    // 可能已有一个刷题记录服务在运行：确认是本应用后直接打开浏览器
    try {
      const existing = await fetch(URL_ADDR).then((r) => r.text())
      if (existing.includes('HOT 100')) {
        console.log(`服务已在 ${URL_ADDR} 运行，直接打开浏览器。`)
        if (OPEN) openBrowser()
        process.exit(0)
      }
    } catch {
      // 探测失败则按端口冲突处理
    }
    console.error(`端口 ${PORT} 已被其他程序占用，无法启动。请关闭占用该端口的程序后重试。`)
    process.exit(1)
  }
  console.error(`启动失败：${err.message}`)
  process.exit(1)
})

server.listen(PORT, HOST, () => {
  console.log('HOT 100 刷题记录 已启动')
  console.log(`  打开地址：${URL_ADDR}`)
  console.log('  仅本机可访问；关闭此窗口即停止服务。')
  if (OPEN) openBrowser()
})
