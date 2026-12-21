import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:18322', changeOrigin: true },
      '/dav': { target: 'http://localhost:18322', changeOrigin: true }
    }
  },
  build: {
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        // 按第三方库拆包：单文件的库改动只失效对应 chunk（提升缓存命中率），
        // 且避免"改一个应用就把整包 vendor 缓存打掉"。
        // 函数式而非对象式：对象式会把 Vite 的 preload/ESM interop 共享 helper
        // 错误卷入 officepreview/excalidraw 大 chunk，令入口 chunk 对二者产生静态
        // import 边 → 首屏无条件 modulepreload ~2.7MB（2026-12-20 性能优化，实测
        // react chunk 仅 1 字节即对象式失效的证据）。此处只按包路径精确归属，
        // 其余模块（含共享 helper）交由 Rollup 默认拆分。
        manualChunks(id) {
          // 共享 helper 虚拟模块（Vite preload / commonjs interop）归属独立小 chunk：
          // 不指定时 Rollup 会把它们并入 players/excalidraw 等大 chunk，入口对后者产生
          // 静态 import 边 → 首屏被 modulepreload 数 MB 大 chunk（2026-12-20 实测）。
          // cp-helpers 仅 ~1KB，预载无害。
          if (id.startsWith('\0') && /preload-helper|commonjsHelpers/.test(id)) return 'cp-helpers'
          if (!id.includes('node_modules')) return
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react'
          // 只归主包（与原对象式意图一致）；@excalidraw 其余子包交默认拆分，避免单 chunk 过大
          if (id.includes('node_modules/@excalidraw/excalidraw/')) return 'excalidraw'
          if (id.includes('node_modules/xlsx/')) return 'xlsx'
          if (/node_modules\/(artplayer|aplayer)\//.test(id)) return 'players'
          if (id.includes('node_modules/@xterm/')) return 'xterm'
          if (/node_modules\/(docx-preview|pptx-preview)\//.test(id)) return 'officepreview'
        }
      }
    }
  }
})