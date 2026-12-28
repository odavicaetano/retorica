import { useEffect, useMemo, useRef, useState } from 'react'
import { listarSessoes } from '../armazenamento/banco'
import { usePreferencias } from '../armazenamento/preferencias'
import { dataCurta, Fichas, MarcaNivel, NOMES, ORDEM, tempoEscrito } from '../componentes/basicos'
import { EXERCICIOS, obterExercicio } from '../dados/exercicios'
import type { NomeIndicador, SessaoSalva } from '../dominio/tipos'

function inicioDaSemana() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d.getTime()
}

export function Evolucao() {
  const [lista, setLista] = useState<SessaoSalva[] | null>(null)
  const [falha, setFalha] = useState(false)
  const [ind, setInd] = useState<NomeIndicador>('ritmo')
  const [qual, setQual] = useState('todos')
  const [mostrar, setMostrar] = useState(12)
  const { metaMinutos } = usePreferencias()
  useEffect(() => { listarSessoes().then(setLista).catch(() => { setFalha(true); setLista([]) }) }, [])

  const repetidos = useMemo(() => {
    const m = new Map<string, SessaoSalva[]>()
    lista?.forEach((s) => { if (s.exercicioId !== 'personalizado') m.set(s.exercicioId, [...(m.get(s.exercicioId) ?? []), s]) })
    return [...m.values()].filter((v) => v.length > 1)
  }, [lista])
  if (!lista) return <p className="cabeca suave">Abrindo suas sessões.</p>
  if (!lista.length) return (
    <div className="cabeca falha">
      <h1>Minha evolução</h1>
      <p>{falha ? 'Este navegador não permitiu guardar dados. Em uma janela comum, fora do modo privado, seu histórico aparece aqui.' : 'Depois da primeira sessão, você acompanha aqui o tempo de treino e os seus indicadores.'}</p>
      <a className="botao cheio" href="#estudio">Fazer a primeira sessão</a>
    </div>
  )

  const total = lista.reduce((t, s) => t + s.analise.metricas.duracao, 0)
  const semana = lista.filter((s) => s.data >= inicioDaSemana()).reduce((t, s) => t + s.analise.metricas.duracao, 0)
  const doGrafico = lista.filter((s) => qual === 'todos' || s.exercicioId === qual)
  const pontos = doGrafico.filter((s) => s.analise.indicadores[ind].valor !== null).map((s) => ({ v: s.analise.indicadores[ind].valor!, d: s.data })).reverse().slice(-30)
  const par = qual === 'todos' ? repetidos[0] : repetidos.find((v) => v[0].exercicioId === qual)
  const feitos = new Set(lista.map((s) => s.exercicioId))
  const sugeridos = [...new Set([...lista[0].analise.recomendados, ...EXERCICIOS.map((e) => e.id)])].filter((i) => !feitos.has(i)).slice(0, 3).map(obterExercicio).filter((e) => !!e)

  return (
    <>
      <div className="cabeca"><h1>Minha evolução</h1><p className="suave">{tempoEscrito(total)} de treino em {lista.length} {lista.length === 1 ? 'sessão' : 'sessões'}, com {feitos.size} {feitos.size === 1 ? 'exercício diferente' : 'exercícios diferentes'}.</p></div>
      <div className="secoes">
        <section className="meta">
          <h2 className="oculto">Meta da semana</h2>
          <strong>{tempoEscrito(semana)} nesta semana</strong>
          <div className="trilho" aria-hidden="true"><i style={{ width: `${Math.min(100, (semana / 60 / metaMinutos) * 100)}%` }} /></div>
          <p className="suave">{semana / 60 >= metaMinutos ? `Você chegou à sua meta de ${metaMinutos} minutos.` : `Sua meta é de ${metaMinutos} minutos.`} <a href="#perfil">Mudar meta</a></p>
        </section>

        <section className="bloco">
          <h2>Indicadores ao longo do tempo</h2>
          <div className="filtros">
            <Fichas rotulo="Indicador" valor={ind} aoMudar={setInd} opcoes={ORDEM.map((n) => [n, NOMES[n]])} />
            {!!repetidos.length && <label className="campo"><span className="oculto">Exercício</span><select value={qual} onChange={(e) => setQual(e.target.value)}><option value="todos">Todas as sessões</option>{repetidos.map((v) => <option key={v[0].exercicioId} value={v[0].exercicioId}>{v[0].titulo}</option>)}</select></label>}
          </div>
          {pontos.length >= 2 ? <Grafico pontos={pontos} nome={NOMES[ind]} /> : <p className="suave">{pontos.length ? 'Faça mais uma sessão com este indicador para ver a linha.' : `Nenhuma sessão tem ${NOMES[ind].toLowerCase()} calculada ainda.${ind === 'diccao' ? ' Ela aparece em exercícios com texto.' : ''}`}</p>}
          <p className="pequeno suave">Exercícios diferentes pedem coisas diferentes da voz. Para comparar de forma justa, escolha um exercício que você já repetiu.</p>
        </section>

        {par && <section className="bloco">
          <h2>{par[0].titulo}: a última e a primeira vez</h2>
          <Comparacao antes={par[par.length - 1]} depois={par[0]} />
        </section>}

        <section className="bloco">
          <h2>Sessões</h2>
          <ul className="lista">{lista.slice(0, mostrar).map((s) => (
            <li key={s.id}><a className="item" href={`#relatorio-${s.id}`}><span><h3>{s.titulo}</h3><span className="suave">{dataCurta(s.data)}{s.temAudio && ', com gravação'}</span></span><span className="suave">{tempoEscrito(s.analise.metricas.duracao)}</span></a></li>
          ))}</ul>
          {lista.length > mostrar && <div><button className="botao" onClick={() => setMostrar(mostrar + 24)}>Mostrar mais sessões</button></div>}
        </section>

        {!!sugeridos.length && <section className="bloco"><h2>Ainda não experimentou</h2><ul className="lista">{sugeridos.map((e) => (
          <li key={e.id}><a className="item" href={`#estudio-${e.id}`}><span><h3>{e.titulo}</h3><span className="suave">{e.modalidade}</span></span><MarcaNivel nivel={e.nivel} /></a></li>
        ))}</ul></section>}
      </div>
    </>
  )
}

function Comparacao({ antes, depois }: { antes: SessaoSalva; depois: SessaoSalva }) {
  const linhas: [string, number | null, number | null, string][] = [
    ...ORDEM.map((n) => [NOMES[n], antes.analise.indicadores[n].valor, depois.analise.indicadores[n].valor, ''] as [string, number | null, number | null, string]),
    ['Palavras por minuto', antes.analise.metricas.ppm, depois.analise.metricas.ppm, ''],
    ['Pausas', antes.analise.metricas.pausas, depois.analise.metricas.pausas, ''],
  ]
  const t = (v: number | null) => (v === null ? '-' : Math.round(v))
  return <table className="comparacao"><thead><tr><th><span className="oculto">Medida</span></th><th>{dataCurta(antes.data)}</th><th>{dataCurta(depois.data)}</th></tr></thead><tbody>{linhas.map(([n, a, b]) => <tr key={n}><th>{n}</th><td>{t(a)}</td><td>{t(b)}</td></tr>)}</tbody></table>
}

function Grafico({ pontos, nome }: { pontos: { v: number; d: number }[]; nome: string }) {
  const ref = useRef<SVGSVGElement>(null)
  const [w, setW] = useState(600)
  useEffect(() => { const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); ro.observe(ref.current!); return () => ro.disconnect() }, [])
  const x = (i: number) => 36 + (i / (pontos.length - 1)) * (w - 66)
  const y = (v: number) => 190 - (v / 100) * 170
  const dia = (d: number) => new Date(d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '')
  const u = pontos.length - 1
  return (
    <svg ref={ref} className="grafico" role="img" aria-label={`${nome}: de ${pontos[0].v} para ${pontos[u].v} em ${pontos.length} sessões`}>
      {[0, 50, 100].map((v) => <g key={v}><line x1={36} x2={w} y1={y(v)} y2={y(v)} stroke="#d9d9d9" /><text x={0} y={y(v) + 4}>{v}</text></g>)}
      <polyline fill="none" stroke="#080808" strokeWidth={2.5} strokeLinejoin="round" points={pontos.map((p, i) => `${x(i)},${y(p.v)}`).join(' ')} />
      {pontos.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.v)} r={i === u ? 7 : 4.5} fill={i === u ? '#ED161F' : '#080808'}><title>{`${dia(p.d)}: ${p.v}`}</title></circle>)}
      <text x={x(u)} y={y(pontos[u].v) + (pontos[u].v > 88 ? 26 : -14)} textAnchor="middle" style={{ fill: '#080808', fontWeight: 800, fontSize: 16 }}>{pontos[u].v}</text>
      <text x={36} y={214}>{dia(pontos[0].d)}</text>{dia(pontos[0].d) !== dia(pontos[u].d) && <text x={w} y={214} textAnchor="end">{dia(pontos[u].d)}</text>}
    </svg>
  )
}
