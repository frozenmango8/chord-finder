import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: '/chord-finder/',
  test: {
    include: ['src/**/*.test.ts'],
  },
})
