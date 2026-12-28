/** Orientações durante a gravação: poucas, sem repetir e, de preferência, em uma pausa da fala. */
import type { Palavra } from '../dominio/tipos'
import { detectarAtividade, melodia, PASSO, pausas } from '../analise/acustica'
import { desvio, media } from '../analise/estatistica'
import { contarSilabas } from '../fonetica/portugues'

export type Frequencia = 'desligadas' | 'poucas' | 'normais' | 'muitas'
export const INTERVALO: Record<Frequencia, number> = { desligadas: Infinity, poucas: 40, normais: 20, muitas: 11 }

export type IdOrientacao = 'ruido' | 'baixo' | 'devagar' | 'pausa' | 'entonacao' | 'calma' | 'clareza' | 'pausas-boas' | 'ritmo-bom'
export const TEXTOS: Record<IdOrientacao, string> = {
  ruido: 'O ambiente está muito ruidoso para uma análise confiável.',
  baixo: 'O som está chegando baixo. Aproxime um pouco o microfone.',
  devagar: 'Experimente falar um pouco mais devagar.',
  pausa: 'Faça uma pequena pausa.',
  entonacao: 'Experimente variar a entonação.',
  calma: 'Este trecho pode ser repetido com mais calma.',
  clareza: 'Boa clareza na última frase.',
  'pausas-boas': 'Boas pausas. Continue assim.',
  'ritmo-bom': 'Seu ritmo está confortável.',
}
const POSITIVAS = new Set<IdOrientacao>(['clareza', 'pausas-boas', 'ritmo-bom'])

export interface Situacao {
  tempo: number
  db: number[]
  f0: number[]
  palavras: Palavra[]
  ppmMax: number
}

const JANELA = 15

export class Orientador {
  private ultima = -Infinity
  private anterior: IdOrientacao | null = null
  private quando = new Map<IdOrientacao, number>()

  /** Regras avaliadas sobre os últimos 15 segundos de fala. */
  candidatas(s: Situacao): IdOrientacao[] {
    const n = s.db.length
    if (n < 400) return []
    const geral = detectarAtividade(s.db.slice(-6000))
    const de = Math.max(0, n - JANELA / PASSO)
    const db = s.db.slice(de)
    const f0 = s.f0.slice(de)
    const fala = geral.fala.map((x) => ({ ini: x.ini + Math.max(0, n - 6000) - de, fim: x.fim + Math.max(0, n - 6000) - de }))
      .filter((x) => x.fim > 0).map((x) => ({ ini: Math.max(0, x.ini), fim: x.fim }))
    const falado = fala.reduce((t, x) => t + x.fim - x.ini, 0) * PASSO
    const r: IdOrientacao[] = []
    if (falado > 1.5 && geral.relacaoSinalRuido < 12) return ['ruido']
    if (falado > 2 && geral.nivel < -52) return ['baixo']
    if (falado < 4) return []

    const recentes = s.palavras.filter((p) => p.inicio > s.tempo - JANELA && p.tempo === 'exato')
    const silabas = recentes.reduce((t, p) => t + contarSilabas(p.texto), 0)
    const falaComPalavras = recentes.length ? recentes[recentes.length - 1].fim - recentes[0].inicio : 0
    const taxa = falaComPalavras > 4 ? (silabas / falaComPalavras) * 60 / 1.95 : null
    if (taxa !== null && taxa > s.ppmMax * 1.12) r.push('devagar')
    const ps = pausas(fala)
    const ultimaPausa = ps.length ? ps[ps.length - 1].fim : 0
    if (db.length >= JANELA / PASSO - 5 && (db.length - ultimaPausa) * PASSO > 13 && falado > 11) r.push('pausa')

    const frase = ultimaFrase(s.palavras)
    const confs = frase.filter((p) => p.confianca !== null).map((p) => p.confianca!)
    const recente = frase.length > 0 && s.tempo - frase[frase.length - 1].fim < 6
    if (recente && confs.length >= 3 && media(confs) < 0.55) r.push('calma')
    const st = melodia(f0, fala).semitons.map((x) => x.st)
    if (st.length > 450 && desvio(st) < 1.15) r.push('entonacao')
    if (recente && confs.length >= 5 && media(confs) > 0.88) r.push('clareza')
    if (ps.length >= 2 && ps.every((p) => (p.fim - p.ini) * PASSO < 1.6)) r.push('pausas-boas')
    if (taxa !== null && taxa <= s.ppmMax && taxa >= s.ppmMax * 0.6) r.push('ritmo-bom')
    return r
  }

  proxima(s: Situacao, frequencia: Frequencia): IdOrientacao | null {
    const intervalo = INTERVALO[frequencia]
    if (s.tempo - this.ultima < intervalo || (this.ultima === -Infinity && s.tempo < 6)) return null
    // Espera uma pausa de fala por até 6 segundos além do intervalo.
    const agora = detectarAtividade(s.db.slice(-1500))
    const fim = agora.fala.length ? agora.fala[agora.fala.length - 1].fim : 0
    const emPausa = Math.min(1500, s.db.length) - fim > 20
    if (!emPausa && s.tempo - this.ultima < intervalo + 6 && s.tempo > 12) return null
    const lista = this.candidatas(s).filter((c) => c !== this.anterior && s.tempo - (this.quando.get(c) ?? -Infinity) > intervalo * 3)
    if (!lista.length) return null
    // Alterna entre sugestões e reforços positivos.
    const quer = this.anterior && !POSITIVAS.has(this.anterior) ? lista.find((c) => POSITIVAS.has(c)) : undefined
    const id = quer ?? lista[0]
    this.ultima = s.tempo
    this.anterior = id
    this.quando.set(id, s.tempo)
    return id
  }
}

function ultimaFrase(p: Palavra[]): Palavra[] {
  let i = p.length - 1
  while (i > 0 && p[i].inicio - p[i - 1].fim < 0.35) i--
  return p.slice(Math.max(0, i))
}
