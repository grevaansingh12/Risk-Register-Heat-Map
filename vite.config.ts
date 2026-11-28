import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react()],
  // exceljs is loaded on demand, only when someone exports to Excel.
  build: { chunkSizeWarningLimit: 1000 },
})
