import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { readdir, stat } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))
const variableIconDirectory = new URL('./assets/variable-icons/', import.meta.url)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
}
const port = Number(process.env.PORT ?? 4173)

createServer(async (request, response) => {
  try {
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
    if (path === '/assets/variable-icons/catalog.json') {
      const entries = await readdir(variableIconDirectory, { withFileTypes: true })
      const files = entries.filter(entry => entry.isFile() && extname(entry.name).toLowerCase() === '.svg')
        .map(entry => entry.name).sort()
      response.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      })
      response.end(request.method === 'HEAD' ? undefined : JSON.stringify(files))
      return
    }
    const file = resolve(root, '.' + (path === '/' ? '/index.html' : path))
    const type = path === '/package.json' ? 'application/json; charset=utf-8' : types[extname(file).toLowerCase()]
    if (!file.startsWith(root.endsWith(sep) ? root : root + sep) || !type) {
      response.writeHead(404).end()
      return
    }

    if (!(await stat(file)).isFile()) {
      response.writeHead(404).end()
      return
    }

    response.writeHead(200, {
      'Content-Type': type,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    })
    if (request.method === 'HEAD') response.end()
    else createReadStream(file).on('error', () => response.destroy()).pipe(response)
  } catch {
    response.writeHead(404).end()
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`CYOA Engine · http://127.0.0.1:${port}`)
})
