import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as client from '../src/api-client/client'
import { EnrollmentsView } from '../src/views/EnrollmentsView'
import { PeopleView } from '../src/views/PeopleView'

beforeEach(() => {
  cleanup()
  vi.restoreAllMocks()
})
afterEach(() => cleanup())

describe('EnrollmentsView (GOV-2 W4)', () => {
  async function fill(student = 's1', offer = 'o1') {
    await userEvent.type(screen.getByLabelText('Aluno'), student)
    await userEvent.type(screen.getByLabelText('Oferta'), offer)
  }

  it('estado vazio e botão Matricular desabilitado sem campos', () => {
    render(<EnrollmentsView />)
    expect(screen.getByText(/Nenhuma matrícula criada ainda/)).toBeTruthy()
    expect((screen.getByText('Matricular') as HTMLButtonElement).disabled).toBe(true)
  })

  it('cria matrícula (idempotency-key), lista e limpa o formulário', async () => {
    const post = vi
      .spyOn(client, 'postV1Enrollments')
      .mockResolvedValueOnce({ id: 'm-1', state: 'DRAFT', replay: false })
    render(<EnrollmentsView />)
    await fill()
    await userEvent.click(screen.getByText('Matricular'))
    expect(await screen.findByText('Matrícula m-1 criada.')).toBeTruthy()
    expect(post.mock.calls[0]?.[0]).toEqual({ studentId: 's1', offerId: 'o1' })
    expect(post.mock.calls[0]?.[1]).toMatch(/^[0-9a-f-]{36}$/)
    expect((screen.getByLabelText('Aluno') as HTMLInputElement).value).toBe('')
    expect(screen.getByText('m-1')).toBeTruthy()
    expect(screen.getByText('DRAFT')).toBeTruthy()
  })

  it('replay de idempotência informa que não duplicou', async () => {
    vi.spyOn(client, 'postV1Enrollments').mockResolvedValueOnce({
      id: 'm-9',
      state: 'DRAFT',
      replay: true,
    })
    render(<EnrollmentsView />)
    await fill()
    await userEvent.click(screen.getByText('Matricular'))
    expect(await screen.findByText(/Reenvio detectado — matrícula existente m-9/)).toBeTruthy()
  })

  it('erro ApiError 409 e erro genérico viram mensagens humanas', async () => {
    vi.spyOn(client, 'postV1Enrollments')
      .mockRejectedValueOnce(new client.ApiError(409, {}))
      .mockRejectedValueOnce(new Error('rede'))
    render(<EnrollmentsView />)
    await fill()
    await userEvent.click(screen.getByText('Matricular'))
    expect(await screen.findByText(/idempotência/)).toBeTruthy()
    await userEvent.click(screen.getByText('Matricular'))
    expect(await screen.findByText('Erro inesperado. Tente novamente.')).toBeTruthy()
  })

  it('avança estado pela transição e exibe estado final sem botões', async () => {
    vi.spyOn(client, 'postV1Enrollments').mockResolvedValueOnce({
      id: 'm-2',
      state: 'ACTIVE',
      replay: false,
    })
    const trans = vi
      .spyOn(client, 'postV1EnrollmentsIdTransition')
      .mockResolvedValueOnce({ state: 'COMPLETED' })
    render(<EnrollmentsView />)
    await fill()
    await userEvent.click(screen.getByText('Matricular'))
    await screen.findByText('m-2')
    await userEvent.click(screen.getByLabelText('Avançar matrícula m-2 para Concluída'))
    expect(await screen.findByText('Matrícula agora está Concluída.')).toBeTruthy()
    expect(trans).toHaveBeenCalledWith('m-2', { to: 'COMPLETED' })
    expect(screen.getByText('estado final')).toBeTruthy()
  })

  it('transição rejeitada (422) mostra erro humano e mantém o estado', async () => {
    vi.spyOn(client, 'postV1Enrollments').mockResolvedValueOnce({
      id: 'm-3',
      state: 'DRAFT',
      replay: false,
    })
    vi.spyOn(client, 'postV1EnrollmentsIdTransition').mockRejectedValueOnce(
      new client.ApiError(422, {}),
    )
    render(<EnrollmentsView />)
    await fill()
    await userEvent.click(screen.getByText('Matricular'))
    await screen.findByText('m-3')
    await userEvent.click(screen.getByLabelText(/Avançar matrícula m-3 para/))
    expect(await screen.findByText(/Transição de estado inválida/)).toBeTruthy()
    expect(screen.getByText('DRAFT')).toBeTruthy()
  })

  it('transição com erro genérico usa 500; estado fora do mapa NEXT = estado final', async () => {
    vi.spyOn(client, 'postV1Enrollments')
      .mockResolvedValueOnce({ id: 'm-4', state: 'DRAFT', replay: false })
      .mockResolvedValueOnce({ id: 'm-5', state: 'CANCELED', replay: false })
    vi.spyOn(client, 'postV1EnrollmentsIdTransition').mockRejectedValueOnce(new Error('rede'))
    render(<EnrollmentsView />)
    await fill()
    await userEvent.click(screen.getByText('Matricular'))
    await screen.findByText('m-4')
    await userEvent.click(screen.getByLabelText(/Avançar matrícula m-4 para/))
    expect(await screen.findByText('Erro inesperado. Tente novamente.')).toBeTruthy()
    await fill('s2', 'o2')
    await userEvent.click(screen.getByText('Matricular'))
    await screen.findByText('m-5')
    expect(screen.getAllByText('estado final')).toHaveLength(1)
  })
})

describe('PeopleView (GOV-2 W4)', () => {
  const units = { units: [{ id: 'u1', name: 'Unidade 1' }] }
  const people = {
    people: [
      { id: 'p1', kind: 'STUDENT', name: 'Ana', active: true, unitId: 'u1' },
      { id: 'p2', kind: 'GUARDIAN', name: 'Bia', active: false, unitId: 'u1' },
    ],
  }

  function mockLoad() {
    vi.spyOn(client, 'getV1Units').mockResolvedValue(units)
    vi.spyOn(client, 'getV1People').mockResolvedValue(people)
  }

  it('carrega unidades+pessoas em paralelo e seleciona a primeira unidade', async () => {
    mockLoad()
    render(<PeopleView />)
    expect(await screen.findByRole('cell', { name: 'Ana' })).toBeTruthy()
    expect(screen.getByText('Ativa')).toBeTruthy()
    expect(screen.getByText('Inativa')).toBeTruthy()
    expect((screen.getByLabelText('Unidade') as HTMLSelectElement).value).toBe('u1')
  })

  it('falha no carregamento mostra mensagem humana', async () => {
    vi.spyOn(client, 'getV1Units').mockRejectedValue(new client.ApiError(401, {}))
    vi.spyOn(client, 'getV1People').mockResolvedValue(people)
    render(<PeopleView />)
    expect(await screen.findByText(/Tenant desconhecido/)).toBeTruthy()
  })

  it('cria unidade: sucesso limpa campo e recarrega; erro mostra mensagem', async () => {
    mockLoad()
    const create = vi
      .spyOn(client, 'postV1Units')
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(new client.ApiError(400, {}))
    render(<PeopleView />)
    await screen.findByRole('cell', { name: 'Ana' })
    await userEvent.type(screen.getByLabelText('Nova unidade'), 'Nova')
    await userEvent.click(screen.getByText('Criar unidade'))
    expect(await screen.findByText('Unidade criada.')).toBeTruthy()
    expect(create).toHaveBeenCalledWith({ name: 'Nova' })
    expect((screen.getByLabelText('Nova unidade') as HTMLInputElement).value).toBe('')
    await userEvent.type(screen.getByLabelText('Nova unidade'), 'Outra')
    await userEvent.click(screen.getByText('Criar unidade'))
    expect(await screen.findByText('Dados inválidos.')).toBeTruthy()
  })

  it('cadastra pessoa (tipo STAFF) e trata erro', async () => {
    mockLoad()
    const create = vi
      .spyOn(client, 'postV1People')
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(new Error('rede'))
    render(<PeopleView />)
    await screen.findByRole('cell', { name: 'Ana' })
    await userEvent.type(screen.getByLabelText('Nome'), 'Caio')
    await userEvent.selectOptions(screen.getByLabelText('Tipo'), 'STAFF')
    await userEvent.click(screen.getByText('Cadastrar pessoa'))
    expect(await screen.findByText('Pessoa cadastrada.')).toBeTruthy()
    expect(create).toHaveBeenCalledWith({ name: 'Caio', kind: 'STAFF', unitId: 'u1' })
    await userEvent.type(screen.getByLabelText('Nome'), 'Dani')
    await userEvent.click(screen.getByText('Cadastrar pessoa'))
    expect(await screen.findByText('Erro inesperado. Tente novamente.')).toBeTruthy()
  })

  it('desativa pessoa ativa e reativa inativa; erro no toggle', async () => {
    mockLoad()
    const patch = vi
      .spyOn(client, 'patchV1PeopleId')
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(new client.ApiError(404, {}))
    render(<PeopleView />)
    await screen.findByRole('cell', { name: 'Ana' })
    await userEvent.click(screen.getByText('Desativar'))
    expect(await screen.findByText('Pessoa desativada.')).toBeTruthy()
    expect(patch).toHaveBeenNthCalledWith(1, 'p1', { active: false })
    await userEvent.click(screen.getByText('Reativar'))
    expect(await screen.findByText('Pessoa reativada.')).toBeTruthy()
    expect(patch).toHaveBeenNthCalledWith(2, 'p2', { active: true })
    await userEvent.click(screen.getByText('Desativar'))
    expect(await screen.findByText(/Registro não encontrado/)).toBeTruthy()
  })

  it('vincula responsável ao aluno; erro mostra mensagem; botão exige seleção', async () => {
    mockLoad()
    const link = vi
      .spyOn(client, 'postV1PeopleIdGuardians')
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(new client.ApiError(422, {}))
    render(<PeopleView />)
    await screen.findByRole('cell', { name: 'Ana' })
    const btn = screen.getByText('Vincular responsável') as HTMLButtonElement
    expect(btn.disabled).toBe(true)
    await userEvent.selectOptions(screen.getByLabelText('Aluno'), 'p1')
    await userEvent.selectOptions(screen.getByLabelText('Responsável'), 'p2')
    await userEvent.click(btn)
    expect(await screen.findByText('Responsável vinculado.')).toBeTruthy()
    expect(link).toHaveBeenCalledWith('p1', {
      guardianId: 'p2',
      relation: 'responsável',
      isPrimary: true,
    })
    await userEvent.click(btn)
    await waitFor(() => expect(screen.getByText(/Transição de estado inválida/)).toBeTruthy())
  })
})
