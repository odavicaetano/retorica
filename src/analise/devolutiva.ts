/** Textos do relatório. Cada frase depende de uma medida real da sessão. */
import type { Analise } from '../dominio/tipos'
import type { Entrada } from './avaliacao'

type Parcial = Omit<Analise, 'pontosPositivos' | 'sugestoes' | 'recomendados'>

export function escreverDevolutiva(a: Parcial, e: Entrada): Pick<Analise, 'pontosPositivos' | 'sugestoes' | 'recomendados'> {
  const { indicadores: i, metricas: m } = a
  const bons: string[] = []
  const dicas: string[] = []
  const rec: string[] = []

  if (m.relacaoSinalRuido < 12 && m.duracao > 4) dicas.push('O ambiente estava ruidoso. Em um lugar mais silencioso, ou com o microfone mais perto, a análise fica mais completa.')

  if (i.diccao.valor !== null) {
    if (i.diccao.valor >= 85) bons.push('A maior parte do texto foi reconhecida palavra por palavra.')
    else dicas.push('Algumas palavras do texto foram ouvidas de outro jeito. Pode ser falha do reconhecimento: ouça os trechos marcados antes de tirar conclusões.')
  }
  for (const s of a.sons) {
    dicas.push(`${s.som} (${s.descricao}) apareceu em ${s.divergentes} palavras ouvidas de forma diferente. Experimente praticar esse som mais devagar.`)
    if (s.exercicioId) rec.push(s.exercicioId)
  }
  const omitidas = a.leitura?.filter((x) => x.estado === 'ausente').length ?? 0
  if (omitidas >= 3) dicas.push(`${omitidas} palavras do texto não foram ouvidas. Tente ler no seu tempo, chegando ao fim de cada palavra.`)

  if (i.clareza.valor !== null) {
    if (i.clareza.valor >= 85) bons.push('Sua fala foi fácil de compreender durante a sessão.')
    else if (i.clareza.valor < 65) { dicas.push('Alguns trechos ficaram incertos para o reconhecimento. Abrir um pouco mais a boca nas vogais costuma ajudar.'); rec.push('vogais') }
  }

  if (i.ritmo.valor !== null && m.ppm !== null) {
    const [min, max] = e.ppm
    const v = Math.round(m.ppm)
    if (m.ppm > max * 1.05) { dicas.push(`Sua velocidade ficou em ${v} palavras por minuto. Para este exercício, a referência vai de ${min} a ${max}. Experimente falar um pouco mais devagar.`); rec.push('leitura-pausada') }
    else if (m.ppm < min * 0.9) dicas.push(`Sua velocidade ficou em ${v} palavras por minuto. Se quiser mais fluidez neste tipo de texto, a referência vai de ${min} a ${max}.`)
    else bons.push(`Velocidade confortável para este exercício: ${v} palavras por minuto.`)
    if (m.regularidade !== null && m.regularidade >= 0.75) bons.push('O ritmo se manteve regular entre um trecho e outro.')
    if (a.trechos.some((t) => t.tipo === 'aceleracao')) dicas.push('Houve acelerações em alguns trechos. Você pode ouvi-los no mapa da fala.')
    if (m.tempoFalado > 15 && m.pausas === 0) { dicas.push('Você falou sem pausas. Uma pausa curta entre as ideias dá tempo para quem ouve.'); rec.push('leitura-pausada') }
    else if (m.proporcaoPausas >= 0.08 && m.proporcaoPausas <= 0.32 && m.pausas >= 2) bons.push('As pausas ficaram bem distribuídas.')
  }

  if (m.variacaoSemitons !== null) {
    if (m.variacaoSemitons >= 2.2) bons.push('Sua melodia variou bastante, o que ajuda a manter a atenção de quem ouve.')
    else if (m.variacaoSemitons < 1.3) { dicas.push('A melodia ficou mais estável. É uma característica, não um defeito. Se quiser mais expressividade, escolha uma palavra por frase para destacar.'); rec.push('publicidade-cafe') }
  }

  for (const v of a.vicios.slice(0, 2)) {
    if (v.total >= 3 && v.porMinuto >= 2) dicas.push(`Você usou "${v.expressao}" ${v.total} vezes. Quando sentir vontade de dizer, experimente uma pausa no lugar.`)
  }
  if (!e.texto && a.vicios.reduce((s, v) => s + v.total, 0) >= 5) rec.push('apresentacao-pessoal')
  if (!a.vicios.length && !e.texto && (m.palavras ?? 0) >= 60) bons.push('Nenhuma expressão repetida em excesso foi encontrada.')

  const padrao = e.texto ? ['leitura-pausada', 'narracao-documental', 'encontros-r'] : ['apresentacao-pessoal', 'conte-uma-historia', 'leitura-pausada']
  const recomendados = [...new Set([...rec, ...padrao])].filter((x) => x !== e.exercicioId).slice(0, 3)
  return { pontosPositivos: bons.slice(0, 4), sugestoes: dicas.slice(0, 4), recomendados }
}
