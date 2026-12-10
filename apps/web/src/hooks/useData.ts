/** Hooks de dados (RF-013/014/016): estados loading/erro/vazio explícitos. */
import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError, getV1AuditCount, getV1LedgerBalance } from '../api-client/client'
import { humanError } from '../lib/domain'

export type AsyncState<T> =
  | { status: 'loading' }
  | { status: 'ok'; data: T }
  | { status: 'error'; message: string }

function toMessage(e: unknown): string {
  if (e instanceof ApiError) return humanError(e.status, String(e.body))
  return 'Falha de conexão com a API. Verifique se ela está rodando.'
}

/** Looping de carga simples com retry manual. */
export function useAsync<T>(fn: () => Promise<T>): {
  state: AsyncState<T>
  reload: () => void
} {
  const [state, setState] = useState<AsyncState<T>>({ status: 'loading' })
  const [_attempt, setAttempt] = useState(0)
  // fn por REF: identidade nova a cada render NÃO refire o effect (loop infinito
  // de fetch → OOM). Refetch só via reload (attempt) — fn capturado é sempre o último.
  const fnRef = useRef(fn)
  fnRef.current = fn

  // biome-ignore lint/correctness/useExhaustiveDependencies: _attempt não é lido no corpo — é o TRIGGER de reload()
  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading' })
    fnRef.current().then(
      (data) => {
        if (!cancelled) setState({ status: 'ok', data })
      },
      (e: unknown) => {
        if (!cancelled) setState({ status: 'error', message: toMessage(e) })
      },
    )
    return () => {
      cancelled = true
    }
  }, [_attempt])

  const reload = useCallback(() => setAttempt((a) => a + 1), [])
  return { state, reload }
}

export function useLedgerBalance() {
  return useAsync(async () => {
    const r = (await getV1LedgerBalance()) as { balanceCents: number }
    return r.balanceCents
  })
}

export function useAuditCount() {
  return useAsync(async () => {
    const r = (await getV1AuditCount()) as { count: number }
    return r.count
  })
}
