/** Rotas por âncora: funcionam no GitHub Pages sem configuração de servidor. */
import { useSyncExternalStore } from 'react'
export type Rota = { tela: 'inicio' | 'estudio' | 'exercicios' | 'evolucao' | 'perfil' | 'relatorio' | 'metricas'; id?: string }
export function lerRota(hash = location.hash): Rota {
  const [, tela = '', id] = /^#?(estudio|exercicios|evolucao|perfil|relatorio|metricas)(?:-(.+))?$/.exec(hash) ?? []
  return tela ? { tela: tela as Rota['tela'], id } : { tela: 'inicio' }
}
export const ir = (h: string) => { location.hash = h }
export const useHash = () => useSyncExternalStore((f) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, () => location.hash)
