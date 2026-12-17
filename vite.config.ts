import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
export default defineConfig({
 plugins:[react()],
 test:{include:['src/**/*.test.ts'],environment:'node'},
 build:{emptyOutDir:false,chunkSizeWarningLimit:1400,rollupOptions:{output:{manualChunks:{math:['katex'],react:['react','react-dom']}}}}
})
