import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { Reamostrador } from '../src/audio/reamostrador'
import { ExtratorAcustico, detectarAtividade, nucleosSilabicos, pausas } from '../src/analise/acustica'
import { analisar } from '../src/analise/avaliacao'
import { encontrarVicios } from '../src/analise/vicios'
import { alinhar, SeguidorDeTexto } from '../src/fonetica/alinhamento'
import { contarSilabas, numeroPorExtenso, proximidade, textoFalado } from '../src/fonetica/portugues'
import { prepararTexto } from '../src/dominio/texto'
import type { Palavra } from '../src/dominio/tipos'

function wav(nome: string) {
  const b = readFileSync(new URL(`./amostras/${nome}.wav`, import.meta.url))
  const i = b.indexOf('data') + 8
  const x = new Float32Array((b.length - i) >> 1)
  for (let k = 0; k < x.length; k++) x[k] = b.readInt16LE(i + k * 2) / 32768
  const r = new Reamostrador(48000), e = new ExtratorAcustico()
  for (let k = 0; k < x.length; k += 2048) e.alimentar(r.processar(x.subarray(k, k + 2048)))
  return e
}
const ditas = (t: string, c = 0.95): Palavra[] => t.split(' ').map((w, i) => ({ texto: w, inicio: i * 0.4, fim: i * 0.4 + 0.35, confianca: c, tempo: 'exato' }))
const NORMAL = 'O rato roeu a roupa do rei de Roma. A rainha, com raiva, resolveu remendar. A comunicação clara começa com uma respiração tranquila e termina com uma ideia bem contada.'

describe('acústica', () => {
  it('mede F0 de tons conhecidos depois da reamostragem', () => {
    for (const taxa of [44100, 48000]) for (const f of [90, 140, 220, 380]) {
      const r = new Reamostrador(taxa), e = new ExtratorAcustico()
      const x = Float32Array.from({ length: taxa }, (_, i) => 0.2 * Math.sin((2 * Math.PI * f * i) / taxa) + 0.1 * Math.sin((4 * Math.PI * f * i) / taxa))
      for (let i = 0; i < x.length; i += 2048) e.alimentar(r.processar(x.subarray(i, i + 2048)))
      expect(Math.abs(e.f0[50] / f - 1)).toBeLessThan(0.01)
      expect(e.db.length).toBeGreaterThan(94)
    }
  })
  it('separa fala, pausa e ruído nas amostras', () => {
    const r: Record<string, any> = {}
    for (const n of ['normal', 'rapido', 'vicios', 'errado', 'ruido']) {
      const e = wav(n), a = detectarAtividade(e.db)
      const x = analisar({ db: e.db, f0: e.f0, palavras: [], motor: 'nenhum', ppm: [100, 150] })
      r[n] = { snr: a.relacaoSinalRuido, pausas: pausas(a.fala).length, silabas: nucleosSilabicos(e.db, e.f0, a).length, ppm: x.metricas.ppm, ritmo: x.indicadores.ritmo.valor }
    }
    expect(r.normal.snr).toBeGreaterThan(25)
    expect(r.ruido.snr).toBeLessThan(12)
    expect(r.ruido.ritmo).toBeNull()
    expect(r.normal.pausas).toBe(2)
    // Texto de 29 palavras em 10,3 s: cerca de 170 por minuto. Tolerância declarada de 15%.
    expect(Math.abs(r.normal.ppm / 170 - 1)).toBeLessThan(0.15)
    expect(r.rapido.ppm).toBeGreaterThan(r.normal.ppm)
  })
  it('silêncio não gera nenhuma pontuação', () => {
    const a = analisar({ db: Array(1000).fill(-80), f0: Array(1000).fill(0), palavras: [], motor: 'local', texto: NORMAL, ppm: [100, 150] })
    expect(Object.values(a.indicadores).every((i) => i.valor === null)).toBe(true)
  })
})

describe('entonação', () => {
  const base = wav('normal')
  const nota = (f0: number[]) => analisar({ db: base.db, f0, palavras: [], motor: 'nenhum', ppm: [100, 150] }).indicadores.entonacao.valor!
  it('não depende de a voz ser grave ou aguda', () => {
    expect(Math.abs(nota(base.f0) - nota(base.f0.map((f) => f * 1.7)))).toBeLessThanOrEqual(1)
  })
  it('cai quando a melodia é achatada', () => {
    expect(nota(base.f0.map((f) => (f ? 120 * (f / 120) ** 0.2 : 0)))).toBeLessThan(nota(base.f0) - 15)
  })
})

describe('fonética', () => {
  it('trata como iguais grafias com o mesmo som', () => {
    expect(proximidade('casa', 'caza')).toBe(1)
    expect(proximidade('comer', 'comê')).toBe(1)
    expect(proximidade('você', 'voce')).toBe(1)
  })
  it('separa parecidas de diferentes', () => {
    expect(proximidade('planta', 'pranta')).toBeGreaterThan(0.68)
    expect(proximidade('comida', 'roupa')).toBeLessThan(0.5)
    expect(proximidade('respiração', 'viagem')).toBeLessThan(0.4)
  })
  it('conta sílabas', () => {
    const c: [string, number][] = [['comunicação', 5], ['rainha', 3], ['rei', 1], ['tranquila', 3], ['água', 2], ['história', 3], ['coração', 3], ['não', 1]]
    for (const [p, n] of c) expect([p, contarSilabas(p) === n]).toEqual([p, true])
  })
  it('escreve números', () => {
    expect(numeroPorExtenso(1945)).toBe('mil novecentos e quarenta e cinco')
    expect(textoFalado('São 25% de 1.200')).toBe('São vinte e cinco por cento de mil e duzentos')
  })
})

describe('leitura', () => {
  it('leitura correta e leitura com trocas têm notas bem diferentes', () => {
    const e = wav('normal')
    const nota = (t: string) => analisar({ db: e.db, f0: e.f0, palavras: ditas(t), motor: 'local', texto: NORMAL, ppm: [100, 150] }).indicadores.diccao.valor!
    const boa = nota('o rato foi a roupa do rei de rumo a rainha com raiva resolveu remendar a comunicação clara começa com uma respiração tranqüila e termina com uma ideia bem contada')
    const ruim = nota('o rato rua a comida do gato de roma a rainha resolveu a comunicação clara começa com uma viagem tranquila e termina com contada')
    expect(boa).toBeGreaterThan(88)
    expect(ruim).toBeLessThan(boa - 15)
  })
  it('não pune o que ainda não foi lido', () => {
    const a = alinhar(NORMAL, ditas('o rato roeu a roupa do rei de roma'))
    expect(a.esperadas.filter((x) => x.estado === 'nao-lida').length).toBe(a.esperadas.length - 9)
  })
  it('aceita o texto repetido várias vezes', () => {
    const t = 'A aranha arranha a rã.'
    const a = alinhar(t, ditas('a aranha arranha a rã a aranha arranha a rã a aranha arranha a rã'))
    expect(a.repeticoes).toBe(3)
    expect(a.esperadas.every((x) => x.estado === 'reconhecida')).toBe(true)
  })
  it('o teleprompter acompanha a voz, tolera erros e recomeça', () => {
    const s = new SeguidorDeTexto(prepararTexto(NORMAL).palavras)
    expect(s.atualizar(['o', 'rato'])).toBe(2)
    expect(s.atualizar(['o', 'rato', 'foi', 'a', 'roupa'])).toBe(5)
    expect(s.atualizar(['rei', 'de', 'rumo', 'a', 'rainha', 'com', 'raiva'])).toBe(13)
    expect(s.atualizar(['banana', 'elefante'])).toBe(13)
    expect(s.atualizar(['uma', 'ideia', 'bem', 'contada'])).toBe(s.palavras.length)
    expect(s.atualizar(['contada', 'o', 'rato', 'roeu', 'a', 'roupa'])).toBe(5)
  })
})

describe('expressões de apoio', () => {
  it('considera o contexto', () => {
    const v = encontrarVicios(ditas('então né eu acho que tipo a gente precisa de um tipo de material né'))
    expect(Object.fromEntries(v.map((x) => [x.expressao, x.total]))).toEqual({ né: 2, tipo: 1, então: 1 })
  })
})
