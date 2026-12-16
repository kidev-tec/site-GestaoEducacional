import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// GOV-2 D-3 — execução FLOOR: mesma suíte do CORE, include = T1 ∪ T2 do
// .github/quality-floor.json, SEM thresholds (gate = scripts/verify-quality-floor.mjs).
// O include DEVE ser igual a T1∪T2 (verificado pelo script). Config CORE (vite.config.ts) intocada.
export default defineConfig({
  base: './',
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['test/setup.ts'],
    include: ['test/**/*.test.tsx', 'test/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['json-summary'],
      reportsDirectory: 'coverage-floor',
      all: true,
      include: [
        'src/api-client/client.ts',
        'src/components/DevBanner.tsx',
        'src/hooks/useApiStatus.ts',
        'src/hooks/useData.ts',
        'src/hooks/useTenant.ts',
        'src/lib/domain.ts',
        'src/views/AuditView.tsx',
        'src/views/EnrollmentsView.tsx',
        'src/views/LedgerView.tsx',
        'src/views/PeopleView.tsx',
      ],
    },
  },
})
