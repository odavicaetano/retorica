import { useSyncExternalStore } from 'react'
import type { IdMotor } from '../dominio/tipos'
import type { Frequencia } from '../orientacao/orientador'

export interface Preferencias {
  /** null = ainda não escolheu. */
  motor: IdMotor | null
  orientacoes: Frequencia
  reduzirAnimacoes: boolean
  poucosEstimulos: boolean
  tamanhoTexto: 1 | 1.15 | 1.3
  guardarGravacoes: boolean
  guardarTranscricoes: boolean
  ritmo: 'calmo' | 'padrao' | 'agil'
  metaMinutos: number
  microfone: string
  teleprompter: { fonte: number; ppm: number; modo: 'voz' | 'automatico' | 'manual' }
  textoProprio: string
}
const PADRAO: Preferencias = {
  motor: null, orientacoes: 'normais', reduzirAnimacoes: false, poucosEstimulos: false, tamanhoTexto: 1,
  guardarGravacoes: false, guardarTranscricoes: true, ritmo: 'padrao', metaMinutos: 20, microfone: '',
  teleprompter: { fonte: 26, ppm: 130, modo: 'voz' }, textoProprio: '',
}
const CHAVE = 'retorica:preferencias'
function ler(): Preferencias {
  try { return { ...PADRAO, ...JSON.parse(localStorage.getItem(CHAVE) ?? '{}') } } catch { return PADRAO }
}
let atual = ler()
const ouvintes = new Set<() => void>()
export const preferencias = () => atual
export function mudar(p: Partial<Preferencias>) {
  atual = { ...atual, ...p }
  try { localStorage.setItem(CHAVE, JSON.stringify(atual)) } catch { /* segue só na memória */ }
  ouvintes.forEach((f) => f())
}
export const usePreferencias = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => { ouvintes.delete(f) } }, preferencias)

const FATOR = { calmo: 0.82, padrao: 1, agil: 1.15 }
/** Ajusta a referência de velocidade ao jeito de falar escolhido no Perfil. */
export function referencia([a, b]: [number, number]): [number, number] {
  const f = FATOR[atual.ritmo]
  return [Math.round((a * f) / 5) * 5, Math.round((b * f) / 5) * 5]
}
