/**
 * Converte o áudio do aparelho (44,1 ou 48 kHz) para 16 kHz em fluxo contínuo,
 * com filtro passa-baixas do tipo sinc janelado (Hann) para evitar aliasing.
 */
export const TAXA = 16000

export class Reamostrador {
  private resto = new Float32Array(0)
  private pos = 0
  private meia: number
  private razao: number
  private corte: number

  constructor(taxaEntrada: number) {
    this.razao = taxaEntrada / TAXA
    this.corte = Math.min(1, 1 / this.razao) * 0.92
    this.meia = Math.ceil(10 / this.corte)
    this.pos = this.meia
    this.resto = new Float32Array(this.meia)
  }

  processar(bloco: Float32Array): Float32Array {
    if (this.razao === 1) return bloco.slice()
    const x = new Float32Array(this.resto.length + bloco.length)
    x.set(this.resto)
    x.set(bloco, this.resto.length)
    const saida: number[] = []
    const { meia, corte } = this
    let p = this.pos
    while (p + meia < x.length) {
      const c = Math.floor(p)
      let soma = 0
      let peso = 0
      for (let i = c - meia + 1; i <= c + meia; i++) {
        const d = i - p
        const s = d === 0 ? 1 : Math.sin(Math.PI * d * corte) / (Math.PI * d * corte)
        const w = s * (0.5 + 0.5 * Math.cos((Math.PI * d) / (meia + 1)))
        soma += (x[i] ?? 0) * w
        peso += w
      }
      saida.push(soma / peso)
      p += this.razao
    }
    const corteResto = Math.max(0, Math.floor(p) - meia)
    this.resto = x.slice(corteResto)
    this.pos = p - corteResto
    return Float32Array.from(saida)
  }
}
