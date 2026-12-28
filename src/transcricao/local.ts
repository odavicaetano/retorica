/**
 * Reconhecimento de fala no próprio aparelho (Vosk em WebAssembly).
 * O áudio não sai do navegador. O modelo é baixado uma vez e fica guardado em IndexedDB.
 */
import type { Palavra } from '../dominio/tipos'
import type { EventosMotor, MotorTranscricao } from './motor'

const PARTES = 4
export const TAMANHO_MODELO = 32_440_432
const CHAVE = 'retorica:modelo-pronto'
const BLOCO = 4000

let trabalhador: Worker | null = null
let carregando: Promise<Worker> | null = null
const ouvintesProgresso = new Set<(f: number) => void>()

export const suportaMotorLocal = () => typeof WebAssembly === 'object' && typeof Worker === 'function' && typeof indexedDB === 'object'
export function modeloJaBaixado(): boolean {
  try { return localStorage.getItem(CHAVE) === '1' } catch { return false }
}

export function carregarModelo(aoProgresso?: (f: number) => void): Promise<Worker> {
  if (aoProgresso) ouvintesProgresso.add(aoProgresso)
  if (carregando) return carregando
  carregando = new Promise<Worker>((ok, falha) => {
    const base = new URL('vosk/', document.baseURI)
    let w: Worker
    try { w = new Worker(new URL('vosk-worker.js', base)) } catch (e) { falha(e); return }
    w.onmessage = (e) => {
      const d = e.data
      if (d?.event === 'progresso') ouvintesProgresso.forEach((f) => f(d.lido / d.total))
      else if (d?.event === 'load' && d.result) {
        try { localStorage.setItem(CHAVE, '1') } catch { /* sem armazenamento */ }
        trabalhador = w
        ouvintesProgresso.clear()
        ok(w)
      } else if (d?.event === 'error') { w.terminate(); falha(new Error(d.error ?? 'modelo')) }
    }
    w.onerror = (e) => { w.terminate(); falha(new Error(e.message || 'worker')) }
    w.postMessage({ action: 'configurar', total: TAMANHO_MODELO, partes: Array.from({ length: PARTES }, (_, i) => new URL(`modelo-pt-${i}.bin`, base).href) })
    w.postMessage({ action: 'set', key: 'logLevel', value: -2 })
    w.postMessage({ action: 'load', modelUrl: 'https://retorica.local/modelo-local-pt.tar.gz' })
  })
  carregando.catch(() => { carregando = null; ouvintesProgresso.clear() })
  return carregando
}

/** Remove o modelo guardado e libera a memória. */
export async function removerModelo() {
  trabalhador?.terminate()
  trabalhador = null
  carregando = null
  try { localStorage.removeItem(CHAVE) } catch { /* sem armazenamento */ }
  await new Promise<void>((r) => { const q = indexedDB.deleteDatabase('/vosk'); q.onsuccess = q.onerror = q.onblocked = () => r() })
}

export class MotorLocal implements MotorTranscricao {
  readonly id = 'local' as const
  private w: Worker | null = null
  private chave = 'r' + Math.random().toString(36).slice(2)
  private fila: Float32Array[] = []
  private acumulado = new Float32Array(0)
  private enviados = 0
  private respondidos = 0
  private ev!: EventosMotor
  private morto = false
  private falhou = false
  private espera: (() => void) | null = null
  private ouvinte = (e: MessageEvent) => this.receber(e.data)

  iniciar(ev: EventosMotor) {
    this.ev = ev
    carregarModelo(ev.aoProgresso).then((w) => {
      if (this.morto) return
      this.w = w
      w.addEventListener('message', this.ouvinte)
      w.postMessage({ action: 'create', recognizerId: this.chave, sampleRate: 16000 })
      w.postMessage({ action: 'set', recognizerId: this.chave, key: 'words', value: true })
      ev.aoPronto?.()
      this.fila.splice(0).forEach((b) => this.enviar(b))
    }).catch(() => {
      this.falhou = true
      this.espera?.()
      if (!this.morto) ev.aoFalhar(navigator.onLine
        ? 'Não foi possível preparar a transcrição neste aparelho. A gravação e a análise da voz continuam.'
        : 'Sem conexão para baixar a transcrição. A gravação e a análise da voz continuam.')
    })
  }

  /** Segundos de áudio ainda na fila de reconhecimento. */
  get atraso() { return ((this.enviados - this.respondidos + this.fila.length) * BLOCO) / 16000 }

  private receber(d: any) {
    if (d?.recognizerId !== this.chave) return
    if (d.event === 'partialresult') { this.respondidos++; this.ev.aoParcial(d.result.partial ?? '') }
    else if (d.event === 'result') {
      this.respondidos++
      const ps: Palavra[] = (d.result.result ?? []).map((p: any) => ({
        texto: p.word.replace(/ü/g, 'u'), inicio: p.start, fim: p.end, confianca: Math.min(1, p.conf), tempo: 'exato' as const,
      }))
      this.ev.aoParcial('')
      if (ps.length) this.ev.aoFinal(ps)
    } else if (d.event === 'error') this.respondidos++
    if (this.respondidos >= this.enviados) this.espera?.()
  }

  private enviar(bloco: Float32Array) {
    if (!this.w) { this.fila.push(bloco); return }
    this.enviados++
    const pcm = bloco.map((v) => v * 32768)
    this.w.postMessage({ action: 'audioChunk', data: pcm, recognizerId: this.chave, sampleRate: 16000 }, [pcm.buffer])
  }

  alimentar(audio: Float32Array) {
    if (this.falhou) return
    const x = new Float32Array(this.acumulado.length + audio.length)
    x.set(this.acumulado)
    x.set(audio, this.acumulado.length)
    let p = 0
    for (; p + BLOCO <= x.length; p += BLOCO) this.enviar(x.slice(p, p + BLOCO))
    this.acumulado = x.slice(p)
  }
  pausar() {}
  retomar() {}

  async finalizar() {
    if (this.falhou) return
    if (this.acumulado.length) { this.enviar(this.acumulado); this.acumulado = new Float32Array(0) }
    await carregarModelo().catch(() => {})
    if (!this.w) return
    this.enviados++
    const fim = new Promise<void>((r) => { this.espera = r })
    this.w.postMessage({ action: 'retrieveFinalResult', recognizerId: this.chave })
    await fim
    this.descartar()
  }

  descartar() {
    if (this.morto) return
    this.morto = true
    this.fila = []
    this.w?.removeEventListener('message', this.ouvinte)
    this.w?.postMessage({ action: 'remove', recognizerId: this.chave })
  }
}
