const http = require('node:http'),
  fs = require('node:fs'),
  path = require('node:path')
const types = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css',
  json: 'application/json',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  woff2: 'font/woff2',
}
http
  .createServer((req, res) => {
    let file = req.url.split('?')[0].slice(1) || 'index.html'
    if(file==='developers/')file+='index.html'
    const portal=/^developers\/(?:index\.html|app\.js|icons\.js|style\.css|openapi\.json|vocab\.js|assets\/[\w-]+\.(?:woff2|svg|webp))$/.test(file)
    if (!portal &&
      !/^(index.html|app.js|delivery.js|delivery.css|icons.js|numbers.js|style.css|cover.svg|(assets|vendor)\/[\w.-]+)$/.test(
        file,
      )
    ) {
      res.writeHead(404)
      res.end()
      return
    }
    fs.readFile(path.join(__dirname, file), (err, buf) => {
      if (err) {
        res.writeHead(404)
        res.end()
        return
      }
      res.writeHead(200, {
        'Content-Type': types[file.split('.').pop()],
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
      })
      res.end(buf)
    })
  })
  .listen(4844, '127.0.0.1', () => console.log('http://127.0.0.1:4844'))
