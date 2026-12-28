/**
 * Análise acústica. Módulo independente: recebe apenas amostras de áudio em 16 kHz
 * e não conhece transcrição nem interface.
 */
import { TAXA } from '../audio/reamostrador'
import { percentil } from './estatistica'

export const PASSO = 0.01
const SALTO = TAXA * PASSO
const JANELA_YIN = 400
const TAU_MIN = Math.floor(TAXA / 500)
const TAU_MAX = Math.ceil(TAXA / 65)
const QUADRO = JANELA_YIN + TAU_MAX
const DB_MIN = -80

/** Frequência fundamental pelo método YIN (de Cheveigné e Kawahara, 2002). 0 = sem voz. */
export function frequenciaFundamental(x: Float32Array, ini: number): number {
  const d = new Float32Array(TAU_MAX + 1)
  let soma = 0
  d[0] = 1
  for (let t = 1; t <= TAU_MAX; t++) {
    let s = 0
    for (let i = 0; i < JANELA_YIN; i++) {
      const v = x[ini + i] - x[ini + i + t]
      s += v * v
    }
    soma += s
    d[t] = soma > 0 ? (s * t) / soma : 1
  }
  let tau = -1
  for (let t = TAU_MIN; t < TAU_MAX; t++) {
    if (d[t] < 0.15) {
      while (t + 1 < TAU_MAX && d[t + 1] < d[t]) t++
      tau = t
      break
    }
  }
  if (tau < 0) {
    let m = 1
    for (let t = TAU_MIN; t < TAU_MAX; t++) if (d[t] < m) { m = d[t]; tau = t }
    if (m > 0.25) return 0
  }
  const a = d[tau - 1], b = d[tau], c = d[tau + 1]
  const den = a + c - 2 * b
  return TAXA / (tau + (den ? (a - c) / (2 * den) : 0))
}

/** Extrai intensidade (dB) e F0 a cada 10 ms, em fluxo contínuo. */
export class ExtratorAcustico {
  db: number[] = []
  f0: number[] = []
  /** Quadros com amostras no limite digital (áudio estourado). */
  estourados = 0
  private fila = new Float32Array(0)

  alimentar(bloco: Float32Array) {
    const x = new Float32Array(this.fila.length + bloco.length)
    x.set(this.fila)
    x.set(bloco, this.fila.length)
    let p = 0
    for (; p + QUADRO <= x.length; p += SALTO) {
      let e = 0
      let pico = 0
      for (let i = p; i < p + JANELA_YIN; i++) {
        const v = x[i]
        e += v * v
        const a = Math.abs(v)
        if (a > pico) pico = a
      }
      const db = Math.max(DB_MIN, 10 * Math.log10(e / JANELA_YIN + 1e-12))
      if (pico > 0.985) this.estourados++
      this.db.push(db)
      this.f0.push(db > -58 ? frequenciaFundamental(x, p) : 0)
    }
    this.fila = x.slice(p)
  }
}

export interface Segmento { ini: number; fim: number }
export interface Atividade {
  piso: number
  limiar: number
  nivel: number
  relacaoSinalRuido: number
  /** Trechos de fala, em quadros de 10 ms. */
  fala: Segmento[]
}

/** Detecção de atividade vocal por energia, com piso de ruído medido na própria gravação. */
export function detectarAtividade(db: number[], de = 0): Atividade {
  const v = de ? db.slice(de) : db
  if (v.length < 30) return { piso: DB_MIN, limiar: -50, nivel: DB_MIN, relacaoSinalRuido: 0, fala: [] }
  const piso = Math.max(-72, percentil(v, 0.08))
  const alto = percentil(v, 0.95)
  const limiar = Math.max(piso + Math.min(11, Math.max(4, (alto - piso) * 0.36)), -60)
  const bruto: Segmento[] = []
  let ini = -1
  for (let i = 0; i <= v.length; i++) {
    const ativo = i < v.length && v[i] > (ini >= 0 ? limiar - 2 : limiar)
    if (ativo && ini < 0) ini = i
    if (!ativo && ini >= 0) { bruto.push({ ini, fim: i }); ini = -1 }
  }
  const juntos: Segmento[] = []
  for (const s of bruto) {
    const u = juntos[juntos.length - 1]
    if (u && s.ini - u.fim < 15) u.fim = s.fim
    else juntos.push({ ...s })
  }
  const fala = juntos.filter((s) => s.fim - s.ini >= 8).map((s) => ({ ini: s.ini + de, fim: s.fim + de }))
  const falados: number[] = []
  for (const s of fala) for (let i = s.ini; i < s.fim; i++) falados.push(db[i])
  const nivel = falados.length ? percentil(falados, 0.6) : piso
  return { piso, limiar, nivel, relacaoSinalRuido: Math.max(0, nivel - piso), fala }
}

export const PAUSA_MIN = 0.25

/** Intervalos de silêncio de pelo menos 250 ms entre trechos de fala. */
export function pausas(fala: Segmento[]): Segmento[] {
  const p: Segmento[] = []
  for (let i = 1; i < fala.length; i++) {
    if ((fala[i].ini - fala[i - 1].fim) * PASSO >= PAUSA_MIN) p.push({ ini: fala[i - 1].fim, fim: fala[i].ini })
  }
  return p
}

/** Agrupa a fala em blocos separados por pausas. */
export function gruposDeFala(fala: Segmento[]): Segmento[] {
  const g: Segmento[] = []
  for (const s of fala) {
    const u = g[g.length - 1]
    if (u && (s.ini - u.fim) * PASSO < PAUSA_MIN) u.fim = s.fim
    else g.push({ ...s })
  }
  return g
}

/**
 * Núcleos silábicos por picos de intensidade em trechos sonoros
 * (abordagem de De Jong e Wempe, 2009). Usado quando não há transcrição.
 */
export function nucleosSilabicos(db: number[], f0: number[], a: Atividade): number[] {
  const s = db.map((_, i) => {
    let t = 0, n = 0
    for (let k = Math.max(0, i - 1); k <= Math.min(db.length - 1, i + 1); k++) { t += db[k]; n++ }
    return t / n
  })
  const picos: number[] = []
  const alvo = Math.max(a.limiar, a.nivel - 18)
  let vale = Infinity
  let topo = -Infinity
  let iTopo = -1
  for (let i = 1; i < s.length; i++) {
    if (iTopo < 0) {
      vale = Math.min(vale, s[i])
      if (s[i] > vale + 0.4) { iTopo = i; topo = s[i] }
    } else if (s[i] > topo) { topo = s[i]; iTopo = i }
    else if (s[i] < topo - 0.4) {
      if (topo > alvo && f0[iTopo] > 0) picos.push(iTopo)
      iTopo = -1
      vale = s[i]
    }
  }
  return picos
}

/** F0 em semitons relativos à mediana da própria pessoa, sem saltos de oitava. */
export function melodia(f0: number[], fala: Segmento[]) {
  const validos: { i: number; f: number }[] = []
  for (const s of fala) {
    for (let i = s.ini + 1; i < s.fim - 1; i++) {
      const t = [f0[i - 1], f0[i], f0[i + 1]]
      if (t[0] && t[1] && t[2]) validos.push({ i, f: t.sort((a, b) => a - b)[1] })
    }
  }
  if (!validos.length) return { mediana: null as number | null, semitons: [] as { i: number; st: number }[] }
  const mediana = percentil(validos.map((v) => v.f), 0.5)
  return {
    mediana,
    semitons: validos.map((v) => ({ i: v.i, st: 12 * Math.log2(v.f / mediana) })).filter((v) => Math.abs(v.st) < 11),
  }
}
