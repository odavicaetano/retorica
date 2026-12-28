/**
 * Avaliação fonética do português brasileiro baseada em regras.
 * Converte escrita em uma sequência simplificada de sons para medir a proximidade entre
 * a palavra esperada e a palavra reconhecida. Não mede a pronúncia direto do áudio.
 */
export const semAcento = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export function normalizar(palavra: string): string {
  return semAcento(palavra.toLowerCase()).replace(/[^a-z0-9]/g, '')
}

/** Divide o texto em palavras com letras ou números, preservando a grafia. */
export function separarPalavras(texto: string): string[] {
  return texto.split(/[\s\-\u2010-\u2015/]+/).filter((p) => normalizar(p))
}

const UNIDADES = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove']
const DEZENAS = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa']
const CENTENAS = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos']

export function numeroPorExtenso(n: number): string {
  if (n < 20) return UNIDADES[n]
  if (n < 100) return DEZENAS[Math.floor(n / 10)] + (n % 10 ? ' e ' + UNIDADES[n % 10] : '')
  if (n === 100) return 'cem'
  if (n < 1000) return CENTENAS[Math.floor(n / 100)] + (n % 100 ? ' e ' + numeroPorExtenso(n % 100) : '')
  if (n < 1e6) {
    const m = Math.floor(n / 1000), r = n % 1000
    return (m === 1 ? 'mil' : numeroPorExtenso(m) + ' mil') + (r ? (r < 100 || r % 100 === 0 ? ' e ' : ' ') + numeroPorExtenso(r) : '')
  }
  return String(n)
}

/** Escreve números por extenso para que possam ser comparados com a fala. */
export function textoFalado(texto: string): string {
  return texto
    .replace(/(\d)\.(?=\d{3}(\D|$))/g, '$1')
    .replace(/(\d+)\s*%/g, '$1 por cento')
    .replace(/\d+/g, (d) => (d.length <= 6 ? numeroPorExtenso(+d) : d))
}

const VOGAIS = 'aeiou'

/** Transcrição larga: um símbolo por som, com variações regionais unificadas. */
export function sons(palavra: string): string {
  let p = palavra.toLowerCase().replace(/[^a-zà-ÿ]/g, '')
  p = p.replace(/ç/g, 'S').replace(/[ãâá]o$/g, 'aN').replace(/ões$/g, 'oNs').replace(/ã/g, 'aN').replace(/õ/g, 'oN')
  p = semAcento(p)
  p = p
    .replace(/ch|sh/g, 'X').replace(/lh/g, 'L').replace(/nh/g, 'Y').replace(/rr/g, 'R').replace(/^r/g, 'R')
    .replace(/ss/g, 'S').replace(/sc(?=[ei])/g, 'S').replace(/xc(?=[ei])/g, 'S')
    .replace(/qu(?=[ei])/g, 'k').replace(/gu(?=[ei])/g, 'g').replace(/q/g, 'k')
    .replace(/c(?=[ei])/g, 'S').replace(/g(?=[ei])/g, 'J').replace(/c/g, 'k').replace(/j/g, 'J')
    .replace(/^h|h/g, '').replace(/ph/g, 'f').replace(/w/g, 'u').replace(/y/g, 'i')
    .replace(/([aeiou])s(?=[aeiou])/g, '$1z').replace(/^s|s/g, 'S').replace(/z$/g, 'S')
    .replace(/^ex(?=[aeiou])/g, 'ez').replace(/x/g, 'X')
    .replace(/([aeiou])[mn](?![aeiouN])/g, '$1N').replace(/aN$|am$/g, 'aN')
    .replace(/l(?![aeiou])/g, 'u')
    .replace(/r$/g, '')
    .replace(/ou/g, 'o').replace(/ei(?=[rJX])/g, 'e')
    .replace(/o(S?)$/g, 'u$1').replace(/e(S?)$/g, 'i$1')
  return p.replace(/(.)\1+/g, '$1')
}

const PARES = ['pb', 'td', 'kg', 'fv', 'Sz', 'XJ', 'SX', 'zJ', 'rR', 'rl', 'Ll', 'Li', 'Yn', 'mn', 'ei', 'ou', 'eo', 'lu']
function custoTroca(a: string, b: string): number {
  if (a === b) return 0
  if (PARES.some((p) => (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a))) return 0.45
  if (VOGAIS.includes(a) && VOGAIS.includes(b)) return 0.7
  return 1
}

const memoria = new Map<string, number>()

/** Proximidade sonora entre 0 (sem relação) e 1 (mesmos sons). */
export function proximidade(a: string, b: string): number {
  const na = normalizar(a), nb = normalizar(b)
  if (na === nb) return 1
  const chave = na < nb ? na + '|' + nb : nb + '|' + na
  const guardado = memoria.get(chave)
  if (guardado !== undefined) return guardado
  const x = sons(a), y = sons(b)
  let ant = Array.from({ length: y.length + 1 }, (_, j) => j as number)
  for (let i = 1; i <= x.length; i++) {
    const at = [i]
    for (let j = 1; j <= y.length; j++) {
      at[j] = Math.min(ant[j] + (x[i - 1] === 'N' ? 0.5 : 1), at[j - 1] + (y[j - 1] === 'N' ? 0.5 : 1), ant[j - 1] + custoTroca(x[i - 1], y[j - 1]))
    }
    ant = at
  }
  const r = Math.max(0, 1 - ant[y.length] / Math.max(x.length, y.length, 1))
  if (memoria.size > 20000) memoria.clear()
  memoria.set(chave, r)
  return r
}

/** Contagem aproximada de sílabas a partir da escrita. */
export function contarSilabas(palavra: string): number {
  const p = palavra.toLowerCase().replace(/[^a-zà-ÿ]/g, '').replace(/([qg])u(?=[eiéêí])/g, '$1').replace(/qu/g, 'q')
  let n = 0
  let anterior = ''
  for (const c of p) {
    const base = semAcento(c)
    if (!VOGAIS.includes(base)) { anterior = ''; continue }
    const semivogal = (c === 'i' || c === 'u') && anterior !== ''
    const nasal = (c === 'o' || c === 'e') && (anterior === 'ã' || anterior === 'õ')
    if (!semivogal && !nasal) n++
    anterior = semivogal ? '' : c
  }
  // "história" e "água" terminam em ditongo; em "rainha" o I forma sílaba própria.
  if (/[áéíóúâêô].*[iu][aoe]s?$/.test(p)) n--
  if (/[aeou]inh/.test(p)) n++
  return Math.max(1, n)
}

export interface RegraDeSom { som: string; descricao: string; teste: RegExp; exercicioId: string }

/** Sons agrupados para orientar a prática. Aplicados sobre a escrita sem acento. */
export const REGRAS_DE_SONS: RegraDeSom[] = [
  { som: 'Encontros com R', descricao: 'como em "prato", "crescer" e "trigo"', teste: /[pbtdcgfv]r/, exercicioId: 'encontros-r' },
  { som: 'Encontros com L', descricao: 'como em "planta", "claro" e "flauta"', teste: /[pbcgf]l/, exercicioId: 'encontros-l' },
  { som: 'LH e NH', descricao: 'como em "trabalho" e "ninho"', teste: /lh|nh/, exercicioId: 'palavras-lh-nh' },
  { som: 'R forte', descricao: 'como em "rato" e "carro"', teste: /^r|rr/, exercicioId: 'rato' },
  { som: 'S, Z e Ç', descricao: 'como em "sossego" e "peças"', teste: /s|z|c(?=[ei])|ç/, exercicioId: 'sibilantes' },
  { som: 'CH, X e J', descricao: 'como em "chave", "peixe" e "jeito"', teste: /ch|x|j|g(?=[ei])/, exercicioId: 'chiado' },
  { som: 'P e B, T e D', descricao: 'como em "pato", "bote", "tudo" e "dado"', teste: /p|b|t|d/, exercicioId: 'explosivas' },
]
