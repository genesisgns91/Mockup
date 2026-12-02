import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import modelosJson from './scripts/modelos-plugin.mjs'

export default defineConfig(({ command }) => ({
  plugins: [react(), modelosJson()],
  base: command === 'build' ? '/Mockup/' : '/',

  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.js'],
    include: ['tests/**/*.test.{js,jsx}'],
  },
}))
