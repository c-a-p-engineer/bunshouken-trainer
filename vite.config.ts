import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages 公開URL: https://c-a-p-engineer.github.io/bunshouken-trainer/
export default defineConfig({
  plugins: [react()],
  base: '/bunshouken-trainer/',
})
