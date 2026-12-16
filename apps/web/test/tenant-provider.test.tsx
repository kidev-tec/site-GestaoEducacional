import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// W2 (GOV-2): fecha o gap 100×4 de useTenant — o getTenantId entregue ao client
// (tenantProvider) deve devolver o tenant corrente, inclusive após setTenant.
describe('useTenant — provider entregue ao client (GOV-2 W2)', () => {
  beforeEach(() => {
    cleanup()
    localStorage.clear()
    vi.resetModules()
  })
  afterEach(() => {
    cleanup()
    vi.doUnmock('../src/api-client/client')
  })

  it('getTenantId devolve o tenant inicial e acompanha setTenant', async () => {
    const configureApi = vi.fn()
    vi.doMock('../src/api-client/client', () => ({ configureApi }))
    const { TenantProbe } = await import('./helpers.js')
    render(<TenantProbe />)

    // primeiro render sincroniza o client com o tenant inicial
    expect(configureApi).toHaveBeenCalledTimes(1)
    const first = configureApi.mock.calls[0]?.[0] as { getTenantId: () => string }
    expect(first.getTenantId()).toBe('A')

    await userEvent.click(screen.getByText('toB'))
    const last = configureApi.mock.calls.at(-1)?.[0] as { getTenantId: () => string }
    expect(last.getTenantId()).toBe('B')
    // provider único e fonte de verdade: o anterior também enxerga o tenant novo
    expect(first.getTenantId()).toBe('B')
  })
})
