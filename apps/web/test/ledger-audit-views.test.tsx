import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as client from '../src/api-client/client'
import { AuditView } from '../src/views/AuditView'
import { LedgerView } from '../src/views/LedgerView'

beforeEach(() => {
  cleanup()
  vi.restoreAllMocks()
})
afterEach(() => cleanup())

describe('LedgerView (GOV-2 W3)', () => {
  it('mostra loading e depois o saldo formatado em BRL', async () => {
    vi.spyOn(client, 'getV1LedgerBalance').mockResolvedValueOnce({ balanceCents: 123456 })
    render(<LedgerView />)
    expect(screen.getByText(/Carregando saldo/)).toBeTruthy()
    const bal = await screen.findByTestId('balance')
    expect(bal.textContent).toMatch(/1\.234,56/)
  })

  it('erro de carga mostra alerta e retry recarrega', async () => {
    const spy = vi
      .spyOn(client, 'getV1LedgerBalance')
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce({ balanceCents: 500 })
    render(<LedgerView />)
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('conexão')
    await userEvent.click(screen.getByText('Tentar novamente'))
    await screen.findByTestId('balance')
    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('valor inválido não chama a API e mostra erro de validação', async () => {
    vi.spyOn(client, 'getV1LedgerBalance').mockResolvedValue({ balanceCents: 0 })
    const post = vi.spyOn(client, 'postV1LedgerEntries')
    render(<LedgerView />)
    await screen.findByTestId('balance')
    await userEvent.type(screen.getByLabelText('Valor (R$)'), '1,234')
    await userEvent.click(screen.getByText('Lançar'))
    expect(await screen.findByText(/Valor inválido/)).toBeTruthy()
    expect(post).not.toHaveBeenCalled()
  })

  it('cobrança OK: envia centavos positivos + idempotency-key, mostra id e recarrega', async () => {
    const bal = vi
      .spyOn(client, 'getV1LedgerBalance')
      .mockResolvedValueOnce({ balanceCents: 0 })
      .mockResolvedValueOnce({ balanceCents: 15000 })
    const post = vi
      .spyOn(client, 'postV1LedgerEntries')
      .mockResolvedValueOnce({ id: 'e-1', replay: false })
    render(<LedgerView />)
    await screen.findByTestId('balance')
    await userEvent.type(screen.getByLabelText('Valor (R$)'), '150,00')
    await userEvent.click(screen.getByText('Lançar'))
    expect(await screen.findByText(/Lançamento e-1 registrado/)).toBeTruthy()
    const [body, key] = post.mock.calls[0] as [{ type: string; amountCents: number }, string]
    expect(body).toEqual({ type: 'CHARGE', amountCents: 15000 })
    expect(key).toMatch(/^[0-9a-f-]{36}$/)
    await waitFor(() => expect(bal).toHaveBeenCalledTimes(2))
  })

  it('pagamento envia valor negativo', async () => {
    vi.spyOn(client, 'getV1LedgerBalance').mockResolvedValue({ balanceCents: 0 })
    const post = vi
      .spyOn(client, 'postV1LedgerEntries')
      .mockResolvedValueOnce({ id: 'e-2', replay: false })
    render(<LedgerView />)
    await screen.findByTestId('balance')
    await userEvent.selectOptions(screen.getByLabelText('Tipo'), 'PAYMENT')
    await userEvent.type(screen.getByLabelText('Valor (R$)'), '10,00')
    await userEvent.click(screen.getByText('Lançar'))
    await screen.findByText(/e-2/)
    expect(post.mock.calls[0]?.[0]).toEqual({ type: 'PAYMENT', amountCents: -1000 })
  })

  it('replay de idempotência mostra mensagem própria (sem duplicar)', async () => {
    vi.spyOn(client, 'getV1LedgerBalance').mockResolvedValue({ balanceCents: 0 })
    vi.spyOn(client, 'postV1LedgerEntries').mockResolvedValueOnce({ id: 'e-3', replay: true })
    render(<LedgerView />)
    await screen.findByTestId('balance')
    await userEvent.type(screen.getByLabelText('Valor (R$)'), '5')
    await userEvent.click(screen.getByText('Lançar'))
    expect(await screen.findByText(/Reenvio detectado/)).toBeTruthy()
  })

  it('ApiError 409 vira mensagem humana; erro genérico vira 500', async () => {
    vi.spyOn(client, 'getV1LedgerBalance').mockResolvedValue({ balanceCents: 0 })
    vi.spyOn(client, 'postV1LedgerEntries')
      .mockRejectedValueOnce(new client.ApiError(409, {}))
      .mockRejectedValueOnce(new Error('rede'))
    render(<LedgerView />)
    await screen.findByTestId('balance')
    await userEvent.type(screen.getByLabelText('Valor (R$)'), '1')
    await userEvent.click(screen.getByText('Lançar'))
    expect(await screen.findByText(/idempotência/)).toBeTruthy()
    await userEvent.click(screen.getByText('Lançar'))
    expect(await screen.findByText('Erro inesperado. Tente novamente.')).toBeTruthy()
    expect(screen.queryByText(/idempotência/)).toBeNull()
  })

  it('botão Lançar desabilitado sem valor', async () => {
    vi.spyOn(client, 'getV1LedgerBalance').mockResolvedValue({ balanceCents: 0 })
    render(<LedgerView />)
    await screen.findByTestId('balance')
    expect((screen.getByText('Lançar') as HTMLButtonElement).disabled).toBe(true)
  })
})

describe('AuditView (GOV-2 W3)', () => {
  it('loading → contagem', async () => {
    vi.spyOn(client, 'getV1AuditCount').mockResolvedValueOnce({ count: 8 })
    render(<AuditView />)
    expect(screen.getByText('Carregando…')).toBeTruthy()
    expect((await screen.findByTestId('audit-count')).textContent).toBe('8')
  })

  it('erro mostra alerta e retry recarrega', async () => {
    const spy = vi
      .spyOn(client, 'getV1AuditCount')
      .mockRejectedValueOnce(new client.ApiError(422, {}))
      .mockResolvedValueOnce({ count: 2 })
    render(<AuditView />)
    expect(await screen.findByRole('alert')).toBeTruthy()
    await userEvent.click(screen.getByText('Tentar novamente'))
    expect((await screen.findByTestId('audit-count')).textContent).toBe('2')
    expect(spy).toHaveBeenCalledTimes(2)
  })
})
