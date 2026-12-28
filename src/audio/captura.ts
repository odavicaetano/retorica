/** Captação real do microfone: getUserMedia, AudioWorklet, AnalyserNode e MediaRecorder. */

export type CodigoErro = 'negado' | 'sem-microfone' | 'em-uso' | 'inseguro' | 'incompativel' | 'desconhecido'
export class ErroDeCaptura extends Error {
  codigo: CodigoErro
  constructor(codigo: CodigoErro) { super(codigo); this.codigo = codigo }
}

export const MENSAGENS: Record<CodigoErro, { titulo: string; texto: string }> = {
  negado: { titulo: 'O microfone está bloqueado', texto: 'Para treinar com a voz, libere o microfone para este site. Toque no ícone ao lado do endereço, escolha Permissões e permita o microfone. Depois, tente de novo.' },
  'sem-microfone': { titulo: 'Nenhum microfone encontrado', texto: 'Conecte um microfone ou fone com microfone e tente de novo.' },
  'em-uso': { titulo: 'O microfone está ocupado', texto: 'Outro aplicativo pode estar usando o microfone. Feche chamadas ou gravadores e tente de novo.' },
  inseguro: { titulo: 'Endereço sem conexão segura', texto: 'O navegador só libera o microfone em endereços https. Abra a Retórica pelo endereço seguro.' },
  incompativel: { titulo: 'Este navegador não grava áudio', texto: 'Atualize o navegador ou abra a Retórica no Chrome, Safari, Edge ou Firefox mais recente. Você ainda pode ler os exercícios e usar o teleprompter.' },
  desconhecido: { titulo: 'Não foi possível abrir o microfone', texto: 'Verifique se ele está conectado e liberado para o navegador e tente de novo.' },
}

export function verificarSuporte(): CodigoErro | null {
  if (!window.isSecureContext) return 'inseguro'
  if (!navigator.mediaDevices?.getUserMedia || typeof AudioWorkletNode === 'undefined') return 'incompativel'
  return null
}

const FORMATOS = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm']

export class Captura {
  readonly ctx: AudioContext
  readonly analisador: AnalyserNode
  private fluxo: MediaStream
  private no: AudioWorkletNode
  private gravador: MediaRecorder | null = null
  private pedacos: Blob[] = []
  aoAudio: (bloco: Float32Array) => void = () => {}
  aoInterromper: (motivo: 'desconectado' | 'interrompido') => void = () => {}
  private encerrada = false

  private constructor(ctx: AudioContext, fluxo: MediaStream, no: AudioWorkletNode) {
    this.ctx = ctx
    this.fluxo = fluxo
    this.no = no
    const fonte = ctx.createMediaStreamSource(fluxo)
    this.analisador = ctx.createAnalyser()
    this.analisador.fftSize = 2048
    this.analisador.smoothingTimeConstant = 0
    fonte.connect(this.analisador)
    fonte.connect(no)
    // O Safari só processa nós ligados à saída. O ganho zero garante silêncio.
    const mudo = ctx.createGain()
    mudo.gain.value = 0
    no.connect(mudo).connect(ctx.destination)
    no.port.onmessage = (e) => { if (e.data instanceof Float32Array) this.aoAudio(e.data) }
    const faixa = fluxo.getAudioTracks()[0]
    faixa.onended = () => !this.encerrada && this.aoInterromper('desconectado')
    faixa.onmute = () => !this.encerrada && this.aoInterromper('interrompido')
    ctx.onstatechange = () => { if (!this.encerrada && ctx.state !== 'running') this.aoInterromper('interrompido') }
    if (typeof MediaRecorder !== 'undefined') {
      const mimeType = FORMATOS.find((f) => MediaRecorder.isTypeSupported(f))
      this.gravador = new MediaRecorder(fluxo, { ...(mimeType && { mimeType }), audioBitsPerSecond: 96000 })
      this.gravador.ondataavailable = (e) => { if (e.data.size) this.pedacos.push(e.data) }
    }
  }

  static async abrir(idMicrofone?: string): Promise<Captura> {
    const erro = verificarSuporte()
    if (erro) throw new ErroDeCaptura(erro)
    // Criado antes de qualquer espera: o iOS exige que nasça do toque da pessoa.
    const ctx = new AudioContext({ latencyHint: 'balanced' })
    let fluxo: MediaStream | null = null
    try {
      const base = { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 }
      const pedir = (id?: string) => navigator.mediaDevices.getUserMedia({ audio: { ...base, ...(id && { deviceId: { exact: id } }) } })
      fluxo = await pedir(idMicrofone).catch((e) => {
        if (idMicrofone && (e.name === 'OverconstrainedError' || e.name === 'NotFoundError')) return pedir()
        throw e
      })
      await ctx.audioWorklet.addModule(new URL('captura-worklet.js', document.baseURI).href)
      if (ctx.state !== 'running') await ctx.resume()
      return new Captura(ctx, fluxo, new AudioWorkletNode(ctx, 'retorica-captura', { numberOfInputs: 1, numberOfOutputs: 1 }))
    } catch (e) {
      fluxo?.getTracks().forEach((t) => t.stop())
      void ctx.close()
      const n = (e as DOMException).name
      throw new ErroDeCaptura(n === 'NotAllowedError' || n === 'SecurityError' ? 'negado' : n === 'NotFoundError' ? 'sem-microfone' : n === 'NotReadableError' || n === 'AbortError' ? 'em-uso' : 'desconhecido')
    }
  }

  iniciar() {
    this.gravador?.start(1000)
    this.no.port.postMessage(true)
  }
  pausar() {
    this.no.port.postMessage(false)
    if (this.gravador?.state === 'recording') this.gravador.pause()
  }
  async retomar() {
    if (this.fluxo.getAudioTracks()[0].readyState === 'ended') throw new ErroDeCaptura('sem-microfone')
    if (this.ctx.state !== 'running') await this.ctx.resume()
    if (this.gravador?.state === 'paused') this.gravador.resume()
    this.no.port.postMessage(true)
  }

  /** Encerra a captação, solta o microfone e devolve a gravação. */
  async encerrar(): Promise<Blob | null> {
    if (this.encerrada) return null
    this.encerrada = true
    this.no.port.postMessage(false)
    await Promise.race([
      new Promise<void>((r) => { const antes = this.no.port.onmessage; this.no.port.onmessage = (e) => { if (e.data === 'fim') r(); else antes?.call(this.no.port, e) }; this.no.port.postMessage('descarregar') }),
      new Promise<void>((r) => setTimeout(r, 400)),
    ])
    const g = this.gravador
    if (g && g.state !== 'inactive') await new Promise<void>((r) => { g.onstop = () => r(); g.stop() })
    this.soltar()
    return this.pedacos.length ? new Blob(this.pedacos, { type: g?.mimeType || this.pedacos[0].type }) : null
  }

  soltar() {
    this.encerrada = true
    this.fluxo.getTracks().forEach((t) => t.stop())
    if (this.ctx.state !== 'closed') void this.ctx.close()
  }
}
