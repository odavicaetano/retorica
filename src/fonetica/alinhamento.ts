/** Compara o texto esperado com as palavras reconhecidas. */
import type { Palavra, PalavraEsperada, SomParaPraticar } from '../dominio/tipos'
import { normalizar, proximidade, REGRAS_DE_SONS, semAcento, separarPalavras, textoFalado } from './portugues'

export const LIMITE_PARECIDA = 0.68
const FALTA = 0.75
const SOBRA = 0.6

export interface Alinhamento {
  esperadas: PalavraEsperada[]
  /** Índices de palavras ditas que não estavam no texto. */
  extras: number[]
  repeticoes: number
}

export function alinhar(texto: string, ditas: Palavra[]): Alinhamento {
  const base = separarPalavras(textoFalado(texto))
  const razao = ditas.length / Math.max(1, base.length)
  const repeticoes = razao >= 1.5 ? Math.min(12, Math.round(razao)) : 1
  const alvo = Array.from({ length: repeticoes }, () => base).flat()
  const n = alvo.length, m = ditas.length
  if (!n || !m) return { esperadas: alvo.map((t) => ({ texto: t, estado: 'nao-lida' })), extras: [], repeticoes }

  const largura = m + 1
  const custo = new Float32Array((n + 1) * largura).fill(1e9)
  const volta = new Uint8Array((n + 1) * largura)
  custo[0] = 0
  for (let j = 1; j <= m; j++) { custo[j] = j * SOBRA; volta[j] = 3 }
  const faixa = Math.max(120, Math.abs(n - m) + 60)
  for (let i = 1; i <= n; i++) {
    custo[i * largura] = i * FALTA
    volta[i * largura] = 2
    const de = Math.max(1, i - faixa), ate = Math.min(m, i + faixa)
    for (let j = de; j <= ate; j++) {
      const s = proximidade(alvo[i - 1], ditas[j - 1].texto)
      const a = custo[(i - 1) * largura + j - 1] + (s === 1 ? 0 : (1 - s) * 1.25 + 0.05)
      const b = custo[(i - 1) * largura + j] + FALTA
      const c = custo[i * largura + j - 1] + SOBRA
      const k = i * largura + j
      if (a <= b && a <= c) { custo[k] = a; volta[k] = 1 }
      else if (b <= c) { custo[k] = b; volta[k] = 2 }
      else { custo[k] = c; volta[k] = 3 }
    }
  }
  // O fim do texto pode não ter sido lido: escolhe o melhor ponto de parada.
  let fim = n
  let melhor = custo[n * largura + m]
  for (let i = n - 1; i > 0; i--) {
    const c = custo[i * largura + m]
    if (c < melhor - 1e-4) { melhor = c; fim = i }
  }

  const esperadas: PalavraEsperada[] = alvo.map((t) => ({ texto: t, estado: 'nao-lida' as const }))
  const extras: number[] = []
  let i = fim, j = m
  while (i > 0 || j > 0) {
    const v = volta[i * largura + j]
    if (v === 1) {
      const s = proximidade(alvo[i - 1], ditas[j - 1].texto)
      const e = esperadas[i - 1]
      e.estado = s >= 0.97 ? 'reconhecida' : s >= LIMITE_PARECIDA ? 'parecida' : 'diferente'
      e.ouvida = ditas[j - 1].texto
      e.indiceOuvido = j - 1
      i--; j--
    } else if (v === 2) { esperadas[i - 1].estado = 'ausente'; i-- }
    else { extras.push(j - 1); j-- }
  }
  return { esperadas, extras: extras.reverse(), repeticoes }
}

/** Agrupa as divergências por tipo de som. Só sinaliza padrão, nunca caso isolado. */
export function sonsParaPraticar(esperadas: PalavraEsperada[]): SomParaPraticar[] {
  const lidas = esperadas.filter((e) => e.estado !== 'nao-lida' && normalizar(e.texto).length > 3)
  return REGRAS_DE_SONS.map((r) => {
    const com = lidas.filter((e) => r.teste.test(semAcento(e.texto.toLowerCase().replace(/ç/g, 'z'))))
    const div = com.filter((e) => e.estado === 'diferente')
    return {
      som: r.som, descricao: r.descricao, ocorrencias: com.length, divergentes: div.length,
      exemplos: [...new Set(div.map((d) => d.texto.toLowerCase().replace(/[.,;:!?"]/g, '')))].slice(0, 4), exercicioId: r.exercicioId,
    }
  })
    .filter((s) => s.divergentes >= 2 && s.divergentes / s.ocorrencias >= 0.25)
    .sort((a, b) => b.divergentes / b.ocorrencias - a.divergentes / a.ocorrencias)
    .slice(0, 3)
}

/** Acompanha em que palavra do texto a pessoa está, tolerando saltos e erros de reconhecimento. */
export class SeguidorDeTexto {
  readonly palavras: string[]
  /** Quantidade de palavras já lidas. */
  posicao = 0
  constructor(palavras: string[]) { this.palavras = palavras }

  atualizar(ultimas: string[]): number {
    const cauda = ultimas.slice(-6)
    if (!cauda.length) return this.posicao
    const total = this.palavras.length
    const candidatos: number[] = []
    for (let e = Math.max(1, this.posicao - 2); e <= Math.min(total, this.posicao + 18); e++) candidatos.push(e)
    if (this.posicao >= total - 2) for (let e = 1; e <= Math.min(10, total); e++) candidatos.push(e)
    let melhor = 0
    let onde = this.posicao
    for (const e of candidatos) {
      let k = e - 1
      let soma = 0
      let acertos = 0
      for (let c = cauda.length - 1; c >= 0 && k >= 0; c--) {
        const s = proximidade(this.palavras[k], cauda[c])
        const pulo = k > 0 ? proximidade(this.palavras[k - 1], cauda[c]) : 0
        if (s >= 0.7) { soma += s; acertos += normalizar(cauda[c]).length > 2 ? 1 : 0.5; k-- }
        else if (pulo >= 0.7) { soma += pulo * 0.7; acertos += 0.7; k -= 2 }
        else { soma -= 0.25; k-- }
      }
      const distancia = Math.abs(e - this.posicao)
      const suficiente = acertos >= (distancia <= 3 ? 1 : distancia <= 8 ? 2 : 2.7)
      const nota = soma - distancia * 0.04
      if (suficiente && nota > melhor) { melhor = nota; onde = e }
    }
    this.posicao = onde
    return onde
  }
}
