import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { modelsPlugin } from './vite-plugin-models.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), modelsPlugin()],
})
