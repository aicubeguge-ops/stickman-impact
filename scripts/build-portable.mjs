import { build } from 'vite'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const root = fileURLToPath(new URL('..', import.meta.url))
const resources = resolve(root, 'public')
const outputDir = resolve(root, 'portable')
const target = resolve(outputDir, 'STICKMAN-IMPACT.html')

// 单独运行一次内存构建，保留正常的多文件 dist 及其加载方式。
const result = await build({
  root,
  mode: 'portable',
  build: { write: false, copyPublicDir: false },
  plugins: [
    {
      name: 'inline-portable-fonts',
      enforce: 'pre',
      transform(source, id) {
        if (!id.endsWith('.css')) return
        return source.replace(/url\(['"]?\/fonts\/([\w-]+\.woff2)['"]?\)/g, (_, file) => {
          const data = readFileSync(resolve(resources, 'fonts', file)).toString('base64')
          return 'url("data:font/woff2;base64,' + data + '")'
        })
      },
    },
  ],
})

const files = result.output
const entry = files.find((f) => f.type === 'chunk' && f.isEntry)
const page = files.find((f) => f.fileName === 'index.html')
assert(entry && page && files.length === 2, '意外的构建输出，请核对入口和资源')
assert(!entry.code.includes('/fonts/') && !entry.code.includes('./art/'), '脚本仍引用外部资源')

const icon = await readFile(resolve(resources, 'mark.svg'), 'base64')
const licenses = []
for (const file of (await readdir(resolve(resources, 'fonts'))).sort()) {
  if (file.endsWith('-LICENSE.txt'))
    licenses.push(await readFile(resolve(resources, 'fonts', file), 'utf8'))
}
const embedded = []
for (const file of (await readdir(resolve(resources, 'art'))).sort()) {
  const match = /^(\d+)\.png$/.exec(file)
  if (!match) continue
  const data = await readFile(resolve(resources, 'art', file), 'base64')
  embedded.push(
    '<script type="application/octet-stream" id="stage-png-' + match[1] + '">' + data + '</script>'
  )
}
assert(embedded.length >= 5)
const scriptTag = '<script defer src="./' + entry.fileName + '"></script>'
assert(page.source.includes(scriptTag), '主脚本载入方式已变化')
const html = page.source
  .replace(scriptTag, '')
  .replace('./mark.svg', 'data:image/svg+xml;base64,' + icon)
  .replace(
    '<title>',
    `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src blob: data:; font-src data:; base-uri 'none';" />
    <title>`
  )
  .replace('</title>', ' · 单文件版</title>')
  .replace('</body>', () =>
    [
      '<script type="text/plain" id="font-licenses">' + licenses.join('\n\n') + '</script>',
      ...embedded,
      // 内联代码必须在游戏所需 DOM 之后执行。
      '<script>' + entry.code.replace(/<\/script/gi, '<\\/script') + '</script>',
      '</body>',
    ].join('\n')
  )
assert(!/<script[^>]+\bsrc=|<link[^>]+href="(?!data:)/i.test(html), '存在未打包的外部引用')
await mkdir(outputDir, { recursive: true })
await writeFile(target, html)
console.log('已生成', target, (Buffer.byteLength(html) / 1048576).toFixed(2) + ' MiB')
