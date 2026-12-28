// Entrega o áudio do microfone em blocos. Roda na thread de áudio, sem travar a interface.
class Captura extends AudioWorkletProcessor {
  constructor() {
    super()
    this.bloco = new Float32Array(2048)
    this.n = 0
    this.ativo = false
    this.port.onmessage = (e) => {
      if (e.data === 'descarregar') { this.enviar(); this.port.postMessage('fim') }
      else { if (this.ativo && !e.data) this.enviar(); this.ativo = e.data }
    }
  }
  enviar() {
    if (this.n) this.port.postMessage(this.bloco.slice(0, this.n))
    this.n = 0
  }
  process(entradas) {
    const canal = entradas[0] && entradas[0][0]
    if (canal && this.ativo) {
      for (let i = 0; i < canal.length; i++) {
        this.bloco[this.n++] = canal[i]
        if (this.n === this.bloco.length) this.enviar()
      }
    }
    return true
  }
}
registerProcessor('retorica-captura', Captura)
