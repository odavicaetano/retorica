/** Expressões de apoio. Conta com contexto: nem todo uso é vício. */
import type { Palavra, Vicio } from '../dominio/tipos'
import { normalizar } from '../fonetica/portugues'

const PAUSA = 0.3

export function encontrarVicios(palavras: Palavra[], ignorar: Set<number> = new Set()): Vicio[] {
  const mapa = new Map<string, number[]>()
  const anotar = (e: string, i: number) => mapa.set(e, [...(mapa.get(e) ?? []), i])
  palavras.forEach((p, i) => {
    if (ignorar.has(i)) return
    const w = normalizar(p.texto)
    const ant = palavras[i - 1], seg = palavras[i + 1]
    const s = seg ? normalizar(seg.texto) : ''
    const exato = p.tempo === 'exato'
    const pausaAntes = !ant || p.inicio - ant.fim > PAUSA
    const pausaDepois = !seg || seg.inicio - p.fim > PAUSA
    const longa = exato && p.fim - p.inicio > 0.42
    if (w === 'ne' && /n[eé]/i.test(p.texto)) anotar('né', i)
    // "um tipo de material" e "esse tipo" são usos plenos da palavra.
    else if (w === 'tipo' && s !== 'de' && !(ant && /^(um|o|esse|este|aquele|do|algum|qualquer|cada|outro|mesmo|no|ao)$/.test(normalizar(ant.texto)))) anotar('tipo', i)
    else if (w === 'assim' && s !== 'que' && s !== 'como' && !(ant && /^(e|mesmo|ainda|foi|era)$/.test(normalizar(ant.texto)))) anotar('assim', i)
    else if (w === 'entao' && !(ant && /^(ate|desde)$/.test(normalizar(ant.texto)))) anotar('então', i)
    else if (/^(ahn?|hum+|hm+|an|eh|uhum|hein)$/.test(w)) anotar(w.startsWith('h') ? 'hum' : 'ahn', i)
    else if (exato && /^[eé]$/i.test(p.texto) && longa && pausaDepois) anotar('é...', i)
    else if (exato && /^(a|o|ah|um)$/.test(w) && p.fim - p.inicio > 0.5 && pausaDepois && pausaAntes) anotar('ahn', i)
  })
  const dur = palavras.length ? Math.max(1, palavras[palavras.length - 1].fim - palavras[0].inicio) : 1
  return [...mapa]
    .map(([expressao, indices]) => ({ expressao, indices, total: indices.length, porMinuto: indices.length / (dur / 60) }))
    .sort((a, b) => b.total - a.total)
}

/** Palavras repetidas em sequência, como "eu eu acho". */
export function repeticoesSeguidas(palavras: Palavra[], ignorar: Set<number> = new Set()): number[] {
  const r: number[] = []
  for (let i = 1; i < palavras.length; i++) {
    if (!ignorar.has(i) && normalizar(palavras[i].texto) === normalizar(palavras[i - 1].texto)) r.push(i)
  }
  return r
}
