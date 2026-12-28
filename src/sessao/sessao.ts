/** Orquestra uma sessão de treino: captação, análise acústica, transcrição e orientações. */
import { useSyncExternalStore } from 'react'
import { Captura, ErroDeCaptura, type CodigoErro } from '../audio/captura'
import { Reamostrador } from '../audio/reamostrador'
import { ExtratorAcustico, detectarAtividade } from '../analise/acustica'
import { analisar } from '../analise/avaliacao'
import { preferencias, referencia } from '../armazenamento/preferencias'
import { salvarGravacao, salvarSessao, semTranscricao } from '../armazenamento/banco'
import type { Exercicio, IdMotor, Indicadores, Palavra, SessaoSalva } from '../dominio/tipos'
import { prepararTexto } from '../dominio/texto'
import { SeguidorDeTexto } from '../fonetica/alinhamento'
import { Orientador, TEXTOS } from '../orientacao/orientador'
import { MotorLocal } from '../transcricao/local'
import type { MotorTranscricao } from '../transcricao/motor'
import { MotorNavegador, suportaMotorNavegador } from '../transcricao/navegador'

export type Fase = 'pronta' | 'abrindo' | 'gravando' | 'pausada' | 'finalizando'
export interface EstadoSessao {
  fase: Fase
  tempo: number
  volume: number
  palavras: Palavra[]
  parcial: string
  indicadores: Indicadores | null
  orientacao: { texto: string; chave: number } | null
  aviso: string | null
  erro: CodigoErro | null
  /** 0 a 1 durante o download do modelo; null quando não há download. */
  baixando: number | null
  motorPronto: boolean
  posicao: number
  motor: IdMotor
}
const INICIAL: EstadoSessao = {
  fase: 'pronta', tempo: 0, volume: 0, palavras: [], parcial: '', indicadores: null, orientacao: null, aviso: null, erro: null,
  baixando: null, motorPronto: false, posicao: 0, motor: 'nenhum',
}
export const LIMITE_MINUTOS = 30

/** Resultado mais recente, em memória, para o relatório abrir sem depender do armazenamento. */
export let ultimoResultado: { sessao: SessaoSalva; audio: Blob | null } | null = null
export const esquecerUltimo = () => { ultimoResultado = null }

class Sessao {
  estado: EstadoSessao = INICIAL
  private ouvintes = new Set<() => void>()
  private captura: Captura | null = null
  private extrator = new ExtratorAcustico()
  private reamostrador: Reamostrador | null = null
  private motor: MotorTranscricao | null = null
  private orientador = new Orientador()
  private seguidor: SeguidorDeTexto | null = null
  private exercicio!: Exercicio
  private amostras = 0
  private relogio: ReturnType<typeof setInterval> | null = null
  private ciclo = 0
  private trava: WakeLockSentinel | null = null
  private vez = 0

  assinar = (f: () => void) => { this.ouvintes.add(f); return () => { this.ouvintes.delete(f) } }
  ler = () => this.estado
  private mudar(p: Partial<EstadoSessao>) { this.estado = { ...this.estado, ...p }; this.ouvintes.forEach((f) => f()) }
  get analisador() { return this.captura?.analisador ?? null }
  get emAndamento() { return this.estado.fase !== 'pronta' }
  private agora = () => this.amostras / 16000

  async iniciar(ex: Exercicio) {
    if (this.emAndamento) return
    const vez = ++this.vez
    const p = preferencias()
    let id: IdMotor = p.motor ?? 'nenhum'
    if (id === 'navegador' && !suportaMotorNavegador()) id = 'nenhum'
    this.exercicio = ex
    this.extrator = new ExtratorAcustico()
    this.orientador = new Orientador()
    this.amostras = 0
    this.ciclo = 0
    this.seguidor = ex.texto ? new SeguidorDeTexto(prepararTexto(ex.texto).palavras) : null
    this.mudar({ ...INICIAL, fase: 'abrindo', motor: id })
    let c: Captura
    try { c = await Captura.abrir(p.microfone || undefined) } catch (e) {
      if (vez === this.vez) this.mudar({ fase: 'pronta', erro: e instanceof ErroDeCaptura ? e.codigo : 'desconhecido' })
      return
    }
    if (vez !== this.vez) { c.soltar(); return }
    this.captura = c
    this.reamostrador = new Reamostrador(c.ctx.sampleRate)
    c.aoAudio = this.aoAudio
    c.aoInterromper = (motivo) => {
      if (this.estado.fase !== 'gravando') return
      this.pausar()
      this.mudar({ aviso: motivo === 'desconectado' ? 'O microfone foi desconectado. Sua gravação até aqui está guardada: finalize para ver o relatório.' : 'O áudio foi interrompido e a gravação pausou. Toque em continuar quando quiser.' })
    }
    this.motor = id === 'local' ? new MotorLocal() : id === 'navegador' ? new MotorNavegador() : null
    this.motor?.iniciar({
      aoParcial: (t) => { this.mudar({ parcial: t }); this.seguir(t) },
      aoFinal: (ps) => { this.mudar({ palavras: [...this.estado.palavras, ...ps], parcial: '' }); this.seguir('') },
      aoProgresso: (f) => this.mudar({ baixando: f }),
      aoPronto: () => this.mudar({ baixando: null, motorPronto: true }),
      aoFalhar: (m) => this.mudar({ baixando: null, aviso: m, motorPronto: false }),
    }, this.agora)
    c.iniciar()
    this.mudar({ fase: 'gravando' })
    this.relogio = setInterval(this.pulsar, 250)
    void this.manterTelaAcesa()
  }

  private aoAudio = (bloco: Float32Array) => {
    const x = this.reamostrador!.processar(bloco)
    if (!x.length) return
    this.amostras += x.length
    this.extrator.alimentar(x)
    this.motor?.alimentar(x)
  }

  private seguir(parcial: string) {
    if (!this.seguidor) return
    const fim = this.estado.palavras.slice(-6).map((p) => p.texto)
    const posicao = this.seguidor.atualizar([...fim, ...parcial.split(/\s+/).filter(Boolean)])
    if (posicao !== this.estado.posicao) this.mudar({ posicao })
  }

  private pulsar = () => {
    if (this.estado.fase !== 'gravando') return
    const { db, f0 } = this.extrator
    const n = db.length
    const recente = n ? Math.max(...db.slice(-20)) : -80
    const p: Partial<EstadoSessao> = { tempo: this.agora(), volume: Math.min(1, Math.max(0, (recente + 60) / 54)) }
    this.ciclo++
    // Indicadores a cada 3 s: leve para a bateria e calmo para quem fala.
    if (this.ciclo % 12 === 0 && n > 300) {
      p.indicadores = analisar({ db, f0, palavras: this.estado.palavras.map((w) => ({ ...w })), motor: this.estado.motor, texto: this.exercicio.texto, ppm: referencia(this.exercicio.ppm) }).indicadores
    }
    if (this.ciclo % 4 === 0) {
      const id = this.orientador.proxima({ tempo: this.agora(), db, f0, palavras: this.estado.palavras, ppmMax: referencia(this.exercicio.ppm)[1] }, preferencias().orientacoes)
      if (id) p.orientacao = { texto: TEXTOS[id], chave: Date.now() }
      if (this.extrator.estourados > 60 && !this.estado.aviso) p.aviso = 'O som está chegando alto demais. Afaste um pouco o microfone.'
    }
    this.mudar(p)
    if (this.agora() > LIMITE_MINUTOS * 60) { this.pausar(); this.mudar({ aviso: `A sessão chegou a ${LIMITE_MINUTOS} minutos e pausou para poupar o aparelho. Finalize para ver o relatório.` }) }
  }

  pausar() {
    if (this.estado.fase !== 'gravando') return
    this.captura?.pausar()
    this.motor?.pausar()
    this.mudar({ fase: 'pausada', volume: 0 })
    void this.trava?.release().catch(() => {})
  }

  async continuar() {
    if (this.estado.fase !== 'pausada') return
    if (this.agora() > LIMITE_MINUTOS * 60) return
    try {
      await this.captura?.retomar()
      this.motor?.retomar()
      this.mudar({ fase: 'gravando', aviso: null })
      void this.manterTelaAcesa()
    } catch { this.mudar({ aviso: 'O microfone não está mais disponível. Finalize para ver o relatório do que já foi gravado.' }) }
  }

  dispensarAviso() { this.mudar({ aviso: null }) }
  dispensarErro() { this.mudar({ erro: null }) }

  async finalizar(): Promise<SessaoSalva | null> {
    if (this.estado.fase !== 'gravando' && this.estado.fase !== 'pausada') return null
    const vez = this.vez
    this.parar()
    this.mudar({ fase: 'finalizando', volume: 0 })
    const audio = (await this.captura?.encerrar()) ?? null
    this.captura = null
    // Espera o reconhecimento terminar a fila, com limite proporcional à duração.
    await Promise.race([this.motor?.finalizar(), new Promise((r) => setTimeout(r, 20000 + this.agora() * 1000))])
    if (vez !== this.vez) return null
    this.motor?.descartar()
    const ex = this.exercicio
    const { palavras, motor } = this.estado
    const { db, f0 } = this.extrator
    const analise = analisar({ db, f0, palavras, motor, texto: ex.texto, ppm: referencia(ex.ppm), exercicioId: ex.id })
    const id = Date.now().toString(36)
    const fala = detectarAtividade(db).fala.length > 0
    const sessao: SessaoSalva = { id, data: Date.now(), exercicioId: ex.id, titulo: ex.titulo, modalidade: ex.modalidade, motor, analise, palavras, texto: ex.texto, temAudio: false }
    ultimoResultado = { sessao, audio }
    const p = preferencias()
    try {
      if (fala) {
        await salvarSessao(p.guardarTranscricoes ? sessao : semTranscricao(sessao))
        if (p.guardarGravacoes && audio) { await salvarGravacao(id, audio); sessao.temAudio = true }
      }
    } catch { /* sem espaço ou navegação privada: o relatório abre mesmo assim */ }
    this.mudar(INICIAL)
    return sessao
  }

  /** Sai sem guardar nada e solta o microfone. */
  descartar() {
    this.vez++
    this.parar()
    this.motor?.descartar()
    this.motor = null
    this.captura?.soltar()
    this.captura = null
    this.mudar(INICIAL)
  }

  private parar() {
    if (this.relogio) clearInterval(this.relogio)
    this.relogio = null
    void this.trava?.release().catch(() => {})
  }
  private async manterTelaAcesa() {
    try { this.trava = (await navigator.wakeLock?.request('screen')) ?? null } catch { this.trava = null }
  }
}

export const sessao = new Sessao()
export const useSessao = () => useSyncExternalStore(sessao.assinar, sessao.ler)

// Ao sair da página, o microfone é solto. No celular, trocar de aplicativo pausa a gravação.
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => { if (sessao.emAndamento) sessao.descartar() })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && matchMedia('(pointer: coarse)').matches) sessao.pausar()
  })
}
