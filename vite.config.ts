import { defineConfig } from 'vite'
// 生成传统延迟脚本，让静态构建既能托管，也可解压后直接打开。
export default defineConfig({
  base: './',
  server: { port: 5173 },
  build: {
    target: 'es2020',
    assetsInlineLimit: 2048,
    modulePreload: false,
    rollupOptions: { output: { format: 'iife', inlineDynamicImports: true } },
  },
  plugins: [
    {
      name: 'offline-entry',
      apply: 'build',
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          return html
            .replace('type="module" crossorigin', 'defer')
            .replace('rel="stylesheet" crossorigin', 'rel="stylesheet"')
            .replace(/<link rel="preload"[^>]*>/, '')
        },
      },
    },
  ],
})
