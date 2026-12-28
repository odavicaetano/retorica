/**
 * Reconhecimento nativo do navegador (Web Speech API).
 * No Chrome e no Edge o áudio costuma ser enviado ao Google ou à Microsoft; no Safari, à Apple.
 * Só é usado depois de escolha explícita da pessoa.
 */
import type { Palavra } from '../dominio/tipos'
import type { EventosMotor, MotorTranscricao } from './motor'

const Construtor = (): any => (globalThis as any).SpeechRecognition ?? (globalThis as any).webkitSpeechRecognition
export const suportaMotorNavegador = () => typeof Construtor() === 'function'

export class MotorNavegador implements MotorTranscricao {
  readonly id = 'navegador' as const
  private r: any = null
  private ativo = false
  private inicioTrecho: number | null = null
  private falhasSeguidas = 0
  private fim: (() => void) | null = null
  private ev!: EventosMotor
  private agora!: () => number

  iniciar(ev: EventosMotor, agora: () => number) {
    this.ev = ev
    this.agora = agora
    this.ativo = true
    this.abrir()
    ev.aoPronto?.()
  }

  private abrir() {
    const r = new (Construtor())()
    r.lang = 'pt-BR'
    r.continuous = true
    r.interimResults = true
    r.onresult = (e: any) => {
      this.falhasSeguidas = 0
      let parcial = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const alt = e.results[i][0]
        if (e.results[i].isFinal) this.concluir(alt.transcript, alt.confidence)
        else { this.inicioTrecho ??= Math.max(0, this.agora() - 0.8); parcial += alt.transcript }
      }
      this.ev.aoParcial(parcial.trim())
    }
    r.onerror = (e: any) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return
      this.falhasSeguidas++
      const m: Record<string, string> = {
        'not-allowed': 'O navegador não liberou a transcrição. A gravação e a análise da voz continuam.',
        'service-not-allowed': 'A transcrição do navegador não está disponível aqui. Você pode trocar para a transcrição no aparelho, em Perfil.',
        network: 'A conexão caiu e a transcrição do navegador parou. A gravação continua.',
        'audio-capture': 'O navegador não conseguiu usar o microfone para transcrever ao mesmo tempo. Experimente a transcrição no aparelho, em Perfil.',
        'language-not-supported': 'Este navegador não transcreve em português.',
      }
      if (m[e.error] && this.ativo) { this.ativo = e.error === 'network' && this.falhasSeguidas < 3; if (!this.ativo) this.ev.aoFalhar(m[e.error]) }
    }
    // Navegadores encerram sozinhos depois de um silêncio: reabre enquanto a sessão estiver ativa.
    r.onend = () => {
      if (this.ativo) setTimeout(() => this.ativo && this.abrir(), 250)
      else this.fim?.()
    }
    this.r = r
    try { r.start() } catch { /* já iniciado */ }
  }

  private concluir(texto: string, confianca: number) {
    const ps = texto.trim().split(/\s+/).filter(Boolean)
    if (!ps.length) return
    const fim = this.agora()
    const inicio = Math.min(this.inicioTrecho ?? fim - ps.length * 0.4, fim - 0.1)
    this.inicioTrecho = null
    const total = ps.reduce((s, p) => s + p.length + 1, 0)
    let t = inicio
    const palavras: Palavra[] = ps.map((p) => {
      const d = ((fim - inicio) * (p.length + 1)) / total
      const w: Palavra = { texto: p, inicio: t, fim: t + d, confianca: confianca > 0 ? confianca : null, tempo: 'aproximado' }
      t += d
      return w
    })
    this.ev.aoFinal(palavras)
  }

  alimentar() {}
  pausar() { this.ativo = false; this.r?.stop() }
  retomar() { this.ativo = true; this.abrir() }
  finalizar() {
    const estava = this.ativo
    this.ativo = false
    if (!estava) return Promise.resolve()
    return new Promise<void>((ok) => { this.fim = ok; setTimeout(ok, 2500); try { this.r?.stop() } catch { ok() } })
  }
  descartar() { this.ativo = false; try { this.r?.abort() } catch { /* já encerrado */ } }
}
