export function percentil(valores: ArrayLike<number>, p: number): number {
  if (!valores.length) return NaN
  const o = Float64Array.from(valores).sort()
  const i = (o.length - 1) * p
  const a = Math.floor(i)
  const b = Math.min(a + 1, o.length - 1)
  return o[a] + (o[b] - o[a]) * (i - a)
}
export const media = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN)
export function desvio(v: number[]): number {
  if (v.length < 2) return NaN
  const m = media(v)
  return Math.sqrt(media(v.map((x) => (x - m) ** 2)))
}
export const limitar = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))

/** Interpolação linear por pontos [entrada, saída], constante fora dos extremos. */
export function curva(x: number, pontos: [number, number][]): number {
  if (x <= pontos[0][0]) return pontos[0][1]
  for (let i = 1; i < pontos.length; i++) {
    const [x1, y1] = pontos[i]
    if (x <= x1) {
      const [x0, y0] = pontos[i - 1]
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
    }
  }
  return pontos[pontos.length - 1][1]
}
