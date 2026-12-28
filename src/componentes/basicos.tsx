import { useEffect, useRef, type ReactNode } from 'react'
import type { Indicador, Nivel, NomeIndicador } from '../dominio/tipos'
import { NOME_NIVEL } from '../dados/exercicios'

const TRACOS = {
  microfone: <><rect x="9" y="2.5" width="6" height="12" rx="3" /><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5V22" /></>,
  lista: <path d="M8.5 6H20M8.5 12H20M8.5 18H20M4 6h.01M4 12h.01M4 18h.01" />,
  grafico: <path d="M3.5 17.5 9 11l4 3.5 7.5-8.5M15 6h5.5v5.5" />,
  pessoa: <><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" /></>,
  pausa: <path d="M8.5 5v14M15.5 5v14" strokeWidth="3.4" />,
  parar: <rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor" />,
  tocar: <path d="M8 5.2v13.6L19 12z" fill="currentColor" />,
  descartar: <path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7" />,
  baixar: <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" />,
  expandir: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  recolher: <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />,
  fechar: <path d="m6 6 12 12M18 6 6 18" />,
  alerta: <><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.4h.01" /></>,
  certo: <path d="m4.5 12.5 5 5 10-11" />,
  ideia: <path d="M9 17.5h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5.9 1.2.9 2v1.7h5.4v-1.7c0-.8.3-1.5.9-2A6 6 0 0 0 12 3Z" />,
  seguir: <path d="m9 5 7 7-7 7" />,
  voltar: <path d="M11 5 4 12l7 7M4.5 12H20" />,
}
export function Icone({ nome, tamanho = 22 }: { nome: keyof typeof TRACOS; tamanho?: number }) {
  return <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{TRACOS[nome]}</svg>
}

export const marca = (arquivo: string) => `${import.meta.env.BASE_URL}marca/${arquivo}`

export const NOMES: Record<NomeIndicador, string> = { diccao: 'Dicção', clareza: 'Clareza', ritmo: 'Ritmo', entonacao: 'Entonação' }
export const ORDEM: NomeIndicador[] = ['diccao', 'clareza', 'ritmo', 'entonacao']

export function CartaoIndicador({ nome, dado }: { nome: NomeIndicador; dado?: Indicador }) {
  const v = dado?.valor ?? null
  return (
    <div className="indicador">
      <h3>{NOMES[nome]}</h3>
      {v === null
        ? <p className="valor vazio" aria-label="Indisponível">-</p>
        : <p className="valor" aria-label={`${v} de 100`}>{v}<small>/100</small></p>}
      <div className="trilho" aria-hidden="true"><i style={{ width: `${v ?? 0}%` }} /></div>
      <p>{dado?.leitura ?? 'Aparece enquanto você fala.'}</p>
    </div>
  )
}

export function MarcaNivel({ nivel }: { nivel: Nivel }) {
  const n = ['iniciante', 'intermediario', 'avancado'].indexOf(nivel)
  return <span className="nivel-tag"><span className="degraus" aria-hidden="true">{[0, 1, 2].map((i) => <i key={i} className={i <= n ? 'on' : ''} />)}</span>{NOME_NIVEL[nivel]}</span>
}

export function Dialogo({ aberto, aoFechar, titulo, children }: { aberto: boolean; aoFechar: () => void; titulo: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    if (aberto && !d.open) d.showModal()
    if (!aberto && d.open) d.close()
  }, [aberto])
  return (
    <dialog ref={ref} aria-label={titulo} onCancel={(e) => { e.preventDefault(); aoFechar() }} onClick={(e) => e.target === ref.current && aoFechar()}>
      {aberto && <><h2>{titulo}</h2>{children}</>}
    </dialog>
  )
}

export function Fichas<T extends string | number>({ rotulo, opcoes, valor, aoMudar }: { rotulo: string; opcoes: [T, string][]; valor: T; aoMudar: (v: T) => void }) {
  return (
    <div className="fichas" role="group" aria-label={rotulo}>
      {opcoes.map(([v, t]) => <button type="button" key={v} className="ficha" aria-pressed={v === valor} onClick={() => aoMudar(v)}>{t}</button>)}
    </div>
  )
}

export const relogio = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`
export function tempoEscrito(s: number): string {
  if (s < 60) return `${Math.round(s)} s`
  const m = Math.round(s / 60)
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60 ? `${m % 60} min` : ''}`.trim()
}
export const decimal = (n: number, casas = 1) => n.toLocaleString('pt-BR', { maximumFractionDigits: casas, minimumFractionDigits: casas })
export const dataCurta = (d: number) => new Date(d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).replace('.', '')
