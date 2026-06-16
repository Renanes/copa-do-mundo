import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true, // mantém a mesma origem (localhost:5173) entre reinicializações
    open: true        // assim o localStorage dos grupos/torneio não se perde
  }
})
