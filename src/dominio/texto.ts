import { separarPalavras, textoFalado } from '../fonetica/portugues'

export interface Ficha { texto: string; de: number; ate: number; frase: number; quebra: boolean }
export interface TextoPreparado { fichas: Ficha[]; palavras: string[]; frases: number }

/** Relaciona o que aparece na tela com as palavras que serão faladas. */
export function prepararTexto(texto: string): TextoPreparado {
  const fichas: Ficha[] = []
  const palavras: string[] = []
  let frase = 0
  texto.trim().split(/\n+/).forEach((linha, i) => {
    linha.trim().split(/\s+/).filter(Boolean).forEach((t, j) => {
      const ps = separarPalavras(textoFalado(t))
      fichas.push({ texto: t, de: palavras.length, ate: palavras.length + ps.length, frase, quebra: i > 0 && j === 0 })
      palavras.push(...ps)
      if (/[.!?;:]["”']?$/.test(t)) frase++
    })
    if (fichas.length && fichas[fichas.length - 1].frase === frase) frase++
  })
  return { fichas, palavras, frases: frase }
}
