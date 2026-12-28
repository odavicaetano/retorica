/**
 * Transforma medidas em indicadores. Toda fórmula daqui está descrita em
 * docs/METRICAS.md e na tela "Como calculamos". Sem dados suficientes, o valor é null.
 */
import type { Analise, Contorno, IdMotor, Indicador, Metricas, Palavra, Trecho } from '../dominio/tipos'
import { alinhar, sonsParaPraticar } from '../fonetica/alinhamento'
import { contarSilabas, normalizar } from '../fonetica/portugues'
import { detectarAtividade, gruposDeFala, melodia, nucleosSilabicos, PASSO, pausas } from './acustica'
import { curva, desvio, limitar, media, percentil } from './estatistica'
import { encontrarVicios, repeticoesSeguidas } from './vicios'
import { escreverDevolutiva } from './devolutiva'

/** Abaixo disso (em dB), o ruído compromete transcrição e confiança. */
export const SNR_MINIMA = 12
/** Média do português (1,95) corrigida pela subcontagem medida nos testes (cerca de 13%). */
const SILABAS_POR_PALAVRA = 1.7

export interface Entrada {
  db: number[]
  f0: number[]
  palavras: Palavra[]
  motor: IdMotor
  texto?: string
  ppm: [number, number]
  exercicioId?: string
}

const sem = (leitura: string): Indicador => ({ valor: null, leitura })
const com = (v: number, leitura: string): Indicador => ({ valor: Math.round(limitar(v) * 100), leitura })

export function notaDeVelocidade(ppm: number, [min, max]: [number, number]): number {
  if (ppm < min) return limitar((ppm / min - 0.45) / 0.55)
  if (ppm > max) return limitar(1 - (ppm / max - 1) / 0.6)
  return 1
}

export function analisar(e: Entrada): Analise {
  const { db, f0, motor, texto } = e
  const palavras = e.palavras.map((p) => ({ ...p, marcas: undefined as Palavra['marcas'] }))
  const at = detectarAtividade(db)
  const { fala } = at
  const snr = at.relacaoSinalRuido
  const ps = pausas(fala)
  const grupos = gruposDeFala(fala)
  const tempoFalado = fala.reduce((s, x) => s + x.fim - x.ini, 0) * PASSO
  const trechoTotal = fala.length ? (fala[fala.length - 1].fim - fala[0].ini) * PASSO : 0
  const ruidoso = snr < SNR_MINIMA
  const temTexto = motor !== 'nenhum' && palavras.length > 0

  // ---------- Ritmo ----------
  const nucleos = nucleosSilabicos(db, f0, at)
  const ppmEstimada = !temTexto
  const totalPalavras = temTexto ? palavras.length : nucleos.length / SILABAS_POR_PALAVRA
  const suficiente = trechoTotal >= 5 && totalPalavras >= 8
  const ppm = suficiente && !ruidoso ? totalPalavras / (trechoTotal / 60) : null

  const exatas = temTexto && palavras.every((p) => p.tempo === 'exato')
  const blocos = grupos.map((g) => {
    const ini = g.ini * PASSO, fim = g.fim * PASSO
    const dentro = exatas ? palavras.filter((p) => (p.inicio + p.fim) / 2 >= ini && (p.inicio + p.fim) / 2 < fim) : []
    const silabas = exatas ? dentro.reduce((s, p) => s + contarSilabas(p.texto), 0) : nucleos.filter((n) => n >= g.ini && n < g.fim).length
    return { ini, fim, silabas, taxa: silabas / Math.max(0.1, fim - ini), texto: dentro.map((p) => p.texto).join(' ') }
  }).filter((b) => b.silabas >= 5)
  const taxas = blocos.map((b) => b.taxa)
  const regularidade = taxas.length >= 3 ? 1 - limitar((desvio(taxas) / media(taxas) - 0.12) / 0.4) : null
  const taxaMediana = percentil(taxas, 0.5)
  const trechos: Trecho[] = blocos.length >= 3
    ? blocos.filter((b) => b.taxa > taxaMediana * 1.35 && b.silabas >= 6).map((b) => ({ inicio: b.ini, fim: b.fim, tipo: 'aceleracao' as const, texto: b.texto }))
    : []
  const tempoPausas = ps.reduce((s, p) => s + p.fim - p.ini, 0) * PASSO
  const proporcaoPausas = trechoTotal ? tempoPausas / trechoTotal : 0

  let ritmo: Indicador
  if (!suficiente) ritmo = sem('Fale por pelo menos 5 segundos seguidos.')
  else if (ruidoso) ritmo = sem('O ambiente está ruidoso para medir.')
  else {
    const partes: [number, number][] = [[notaDeVelocidade(ppm!, e.ppm), 0.55]]
    if (regularidade !== null) partes.push([regularidade, 0.25])
    if (trechoTotal >= 12) partes.push([curva(proporcaoPausas, [[0, 0.35], [0.08, 1], [0.32, 1], [0.6, 0.2]]), 0.2])
    const v = partes.reduce((s, [x, w]) => s + x * w, 0) / partes.reduce((s, [, w]) => s + w, 0)
    const r = Math.round(ppm!)
    ritmo = com(v, `${ppmEstimada ? 'Cerca de ' : ''}${r} palavras por minuto${r > e.ppm[1] ? ', acima da referência' : r < e.ppm[0] ? ', abaixo da referência' : ''}`)
  }

  // ---------- Entonação ----------
  const mel = melodia(f0, fala)
  const st = mel.semitons.map((s) => s.st)
  const sonoro = st.length * PASSO
  let variacaoSemitons: number | null = null, faixaSemitons: number | null = null, variacaoIntensidade: number | null = null
  let finaisAscendentes = 0, finaisDescendentes = 0
  let entonacao: Indicador
  if (sonoro < 2.5) entonacao = sem('Ainda há pouca voz para medir a melodia.')
  else if (snr < 8) entonacao = sem('Ruído alto demais para medir a melodia.')
  else {
    variacaoSemitons = desvio(st)
    faixaSemitons = percentil(st, 0.95) - percentil(st, 0.05)
    variacaoIntensidade = desvio(mel.semitons.map((s) => db[s.i]))
    for (const g of grupos) {
      const fim = mel.semitons.filter((s) => s.i >= g.fim - 45 && s.i < g.fim)
      if (g.fim - g.ini < 60 || fim.length < 12) continue
      const t = Math.floor(fim.length / 3)
      const dif = media(fim.slice(-t).map((s) => s.st)) - media(fim.slice(0, t).map((s) => s.st))
      if (dif > 1.2) finaisAscendentes++
      else if (dif < -1.2) finaisDescendentes++
    }
    const m = curva(variacaoSemitons, [[0.3, 0.15], [1, 0.4], [2, 0.7], [3, 0.92], [3.8, 1]])
    const i = curva(variacaoIntensidade, [[1.5, 0.3], [3, 0.7], [5, 1]])
    entonacao = com(m * 0.8 + i * 0.2, variacaoSemitons < 1.3 ? 'Melodia mais estável' : variacaoSemitons < 2.6 ? 'Melodia com variação moderada' : 'Melodia bastante variada')
  }

  // ---------- Clareza ----------
  const confs = palavras.filter((p) => p.confianca !== null && normalizar(p.texto).length > 2)
  const confiancaMedia = confs.length ? media(confs.map((p) => p.confianca!)) : null
  let clareza: Indicador
  if (motor === 'nenhum') clareza = sem('Precisa da transcrição ligada.')
  else if (!temTexto) clareza = sem('Nenhuma palavra reconhecida ainda.')
  else if (ruidoso) clareza = sem('O ambiente está ruidoso para avaliar.')
  else if (!confs.length) clareza = sem('Este navegador não informa a confiança.')
  else if (confs.length < 6) clareza = sem('Fale um pouco mais para avaliar.')
  else {
    const altas = confs.filter((p) => p.confianca! >= 0.7).length / confs.length
    const v = confiancaMedia! * 0.7 + altas * 0.3
    clareza = com(v, v >= 0.85 ? 'Fala fácil de compreender' : v >= 0.65 ? 'Compreensível, com alguns trechos incertos' : 'Vários trechos incertos')
  }

  // ---------- Dicção (só com texto de referência) ----------
  let leitura: Analise['leitura'] = null
  let sons: Analise['sons'] = []
  let diccao: Indicador
  const doTexto = new Set<number>()
  if (!texto) diccao = sem('Disponível em exercícios com texto.')
  else if (motor === 'nenhum') diccao = sem('Precisa da transcrição ligada.')
  else if (!temTexto) diccao = sem('Nenhuma palavra reconhecida ainda.')
  else {
    const al = alinhar(texto, palavras)
    leitura = al.esperadas
    for (const x of leitura) if (x.indiceOuvido !== undefined) {
      if (x.estado === 'diferente') {
        const p = palavras[x.indiceOuvido]
        // Só chama atenção quando o reconhecedor tem confiança no que ouviu.
        if (p.confianca === null || p.confianca >= 0.6) p.marcas = ['atencao']
      } else doTexto.add(x.indiceOuvido)
    }
    const lidas = leitura.filter((x) => x.estado !== 'nao-lida')
    if (ruidoso) diccao = sem('O ambiente está ruidoso para avaliar.')
    else if (lidas.length < 6) diccao = sem('Leia um trecho maior do texto.')
    else {
      sons = sonsParaPraticar(leitura)
      let soma = 0, peso = 0
      for (const x of lidas) {
        const w = normalizar(x.texto).length <= 2 ? 0.4 : 1
        // Divergência que o próprio reconhecedor marcou como incerta pesa menos.
        const c = x.indiceOuvido !== undefined ? palavras[x.indiceOuvido].confianca : null
        const duvida = x.estado === 'diferente' && c !== null && c < 0.6
        const nota = x.estado === 'reconhecida' ? 1 : x.estado === 'parecida' ? 0.9 : duvida ? 0.5 : x.estado === 'diferente' ? 0.2 : 0
        soma += nota * w
        peso += w
      }
      const ok = lidas.filter((x) => x.estado === 'reconhecida' || x.estado === 'parecida').length
      diccao = com(soma / peso, `${ok} de ${lidas.length} palavras do texto reconhecidas`)
    }
  }

  // ---------- Marcas na transcrição ----------
  const marcar = (i: number, m: NonNullable<Palavra['marcas']>[number]) => { palavras[i].marcas = [...(palavras[i].marcas ?? []), m] }
  const vicios = encontrarVicios(palavras, doTexto)
  vicios.forEach((v) => v.indices.forEach((i) => marcar(i, 'vicio')))
  repeticoesSeguidas(palavras, doTexto).forEach((i) => marcar(i, 'repetida'))
  palavras.forEach((p, i) => { if (p.confianca !== null && p.confianca < 0.55) marcar(i, 'baixa-confianca') })
  if (exatas && !ruidoso) {
    for (let i = 0; i < palavras.length; i++) {
      let j = i
      while (j < palavras.length && palavras[j].confianca !== null && palavras[j].confianca! < 0.62) j++
      if (j - i >= 2) trechos.push({ inicio: palavras[i].inicio, fim: palavras[j - 1].fim, tipo: 'baixa-inteligibilidade', texto: palavras.slice(i, j).map((p) => p.texto).join(' ') })
      if (j > i) i = j
    }
  }
  trechos.sort((a, b) => a.inicio - b.inicio)

  // ---------- Ênfase ----------
  const enfases: string[] = []
  if (exatas && variacaoSemitons !== null) {
    const porIndice = new Map(mel.semitons.map((s) => [s.i, s.st]))
    const notas = palavras.map((p) => {
      let maxDb = -99, maxSt = -99
      for (let i = Math.floor(p.inicio / PASSO); i < p.fim / PASSO; i++) { maxDb = Math.max(maxDb, db[i] ?? -99); maxSt = Math.max(maxSt, porIndice.get(i) ?? -99) }
      return { t: p.texto, n: (maxDb - at.nivel) / 4 + maxSt / Math.max(1, variacaoSemitons!), db: maxDb, st: maxSt }
    })
    notas.filter((x) => normalizar(x.t).length > 3 && x.db > at.nivel + 2 && x.st > variacaoSemitons!).sort((a, b) => b.n - a.n)
      .forEach((x) => { if (enfases.length < 4 && !enfases.includes(x.t)) enfases.push(x.t) })
  }

  const metricas: Metricas = {
    duracao: db.length * PASSO, tempoFalado, palavras: temTexto ? palavras.length : null, ppm, ppmEstimada,
    pausas: ps.length, pausaMedia: ps.length ? tempoPausas / ps.length : 0, proporcaoPausas, regularidade,
    relacaoSinalRuido: snr, f0Mediana: sonoro >= 2.5 ? mel.mediana : null, variacaoSemitons, faixaSemitons, variacaoIntensidade,
    finaisAscendentes, finaisDescendentes, confiancaMedia, enfases,
  }
  const parcial = { indicadores: { diccao, clareza, ritmo, entonacao }, metricas, vicios, trechos, sons, leitura, contorno: resumirContorno(db, f0, fala) }
  e.palavras.forEach((p, i) => { p.marcas = palavras[i].marcas })
  return { ...parcial, ...escreverDevolutiva(parcial, e) }
}

/** Reduz a curva para guardar e desenhar sem pesar no aparelho. */
function resumirContorno(db: number[], f0: number[], fala: { ini: number; fim: number }[]): Contorno {
  const g = Math.max(5, Math.ceil(db.length / 1200))
  const c: Contorno = { passo: g * PASSO, db: [], f0: [], fala: [] }
  const ativo = new Uint8Array(db.length)
  fala.forEach((s) => ativo.fill(1, s.ini, s.fim))
  for (let i = 0; i < db.length; i += g) {
    const fim = Math.min(db.length, i + g)
    let m = -99, a = 0
    const fs: number[] = []
    for (let k = i; k < fim; k++) { m = Math.max(m, db[k]); a += ativo[k]; if (f0[k] && ativo[k]) fs.push(f0[k]) }
    c.db.push(Math.round(m * 10) / 10)
    c.f0.push(fs.length * 2 >= fim - i ? Math.round(percentil(fs, 0.5) * 10) / 10 : 0)
    c.fala.push(a * 2 >= fim - i ? 1 : 0)
  }
  return c
}
