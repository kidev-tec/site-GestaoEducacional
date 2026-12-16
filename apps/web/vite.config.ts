import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: './', // relativo: necessário para file:// no Electron (G6b)
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['test/setup.ts'],
    include: ['test/**/*.test.tsx', 'test/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary'],
      all: true,
      include: [
        'src/hooks/useData.ts',
        'src/hooks/useTenant.ts',
        'src/hooks/useApiStatus.ts',
        'src/components/DevBanner.tsx',
        'src/lib/**/*.ts',
        'src/api-client/client.ts',
      ],
      exclude: ['src/api-client/openapi.snapshot.json'],
      thresholds: { statements: 100, branches: 100, functions: 100, lines: 100, perFile: true },
    },
  },
})
