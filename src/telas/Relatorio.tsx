import { useEffect, useState } from 'react'
import { apagarGravacao, apagarSessao, baixarArquivo, obterGravacao, obterSessao, salvarGravacao } from '../armazenamento/banco'
import { CartaoIndicador, dataCurta, decimal, Dialogo, Icone, MarcaNivel, ORDEM, relogio, tempoEscrito } from '../componentes/basicos'
import { MapaDaFala } from '../componentes/MapaDaFala'
import { LegendaMarcas, Transcricao } from '../componentes/Transcricao'
import { useGravacao } from '../componentes/useGravacao'
import { obterExercicio } from '../dados/exercicios'
import type { SessaoSalva } from '../dominio/tipos'
import { ir } from '../rotas'
import { esquecerUltimo, ultimoResultado } from '../sessao/sessao'

export function Relatorio({ id }: { id: string }) {
  const [s, setS] = useState<SessaoSalva | null | undefined>(() => (ultimoResultado?.sessao.id === id ? ultimoResultado.sessao : undefined))
  const [audio, setAudio] = useState<Blob | null>(() => (ultimoResultado?.sessao.id === id ? ultimoResultado.audio : null))
  const [apagando, setApagando] = useState(false)
  const [falha, setFalha] = useState('')
  const som = useGravacao(audio)

  useEffect(() => {
    if (s !== undefined) return
    void (async () => {
      const x = await obterSessao(id).catch(() => undefined)
      if (x?.temAudio) setAudio((await obterGravacao(id).catch(() => undefined)) ?? null)
      setS(x ?? null)
    })()
  }, [id, s])

  if (s === undefined) return <p className="cabeca suave">Abrindo o relatório.</p>
  if (s === null) return <div className="cabeca falha"><h1>Relatório não encontrado</h1><p>Ele pode ter sido apagado ou estar guardado em outro aparelho.</p><a className="botao cheio" href="#evolucao">Ver minhas sessões</a></div>

  const { analise: a, palavras } = s
  const m = a.metricas
  const voltar = s.exercicioId === 'livre' ? '#estudio' : `#estudio-${s.exercicioId}`
  const tocando = som.tocando ? palavras.findIndex((p) => som.tempo >= p.inicio - 0.05 && som.tempo < p.fim + 0.05) : -1
  const ouvir = (de: number, ate: number) => som.tocar(de - 0.12, ate + 0.15)
  const aproximado = palavras.some((p) => p.tempo === 'aproximado')
  const guardar = async () => {
    try { await salvarGravacao(s.id, audio!); setS({ ...s, temAudio: true }); setFalha('') } catch { setFalha('Não foi possível guardar. Verifique o espaço livre do aparelho.') }
  }
  const semFala = m.tempoFalado < 1
  const ext = audio?.type.includes('mp4') ? 'm4a' : audio?.type.includes('ogg') ? 'ogg' : 'webm'

  return (
    <>
      <div className="cabeca">
        <h1>{semFala ? 'Não ouvimos sua voz' : s.titulo}</h1>
        <p className="suave">{semFala ? 'A gravação ficou sem fala suficiente para analisar. Confira o microfone em Perfil e tente de novo.' : `${s.modalidade === s.titulo ? '' : `${s.modalidade}, `}${dataCurta(s.data)}`}</p>
        <div className="fila"><a className="botao cheio" href={voltar}>{semFala ? 'Tentar de novo' : 'Repetir exercício'}</a><a className="botao" href="#exercicios">Escolher outro</a></div>
      </div>
      {!semFala && <div className="secoes">
        <section className="indicadores quatro" aria-label="Indicadores">{ORDEM.map((n) => <CartaoIndicador key={n} nome={n} dado={a.indicadores[n]} />)}</section>

        <section className="mapa escuro">
          <div className="fila" style={{ justifyContent: 'space-between' }}>
            <h2>Mapa da fala</h2>
            {audio && <div className="fila">
              <span style={{ fontVariantNumeric: 'tabular-nums' }}>{relogio(som.tempo)} de {relogio(m.duracao)}</span>
              <button className="botao claro" onClick={() => (som.tocando ? som.pausar() : som.tocar())}><Icone nome={som.tocando ? 'pausa' : 'tocar'} tamanho={18} />{som.tocando ? 'Pausar' : 'Ouvir gravação'}</button>
            </div>}
          </div>
          <MapaDaFala contorno={a.contorno} trechos={a.trechos} tempo={som.tempo} aoTocar={audio ? (t) => som.tocar(t) : undefined} />
          <div className="legenda">
            <span><i style={{ width: 10, height: 12, background: 'var(--vermelho)' }} />Voz</span>
            <span><i style={{ width: 10, height: 5, background: '#4d4d4d' }} />Pausa ou silêncio</span>
            {!!m.f0Mediana && <span><i style={{ width: 18, height: 2, background: '#fff' }} />Melodia da voz</span>}
            {!!a.trechos.length && <span><i style={{ width: 14, height: 12, background: '#2c2c2c' }} />Trecho para rever</span>}
          </div>
        </section>

        <dl className="numeros">
          <div><dt>Tempo de treino</dt><dd>{tempoEscrito(m.duracao)}</dd></div>
          <div><dt>Velocidade{m.ppmEstimada && ' estimada'}</dt><dd>{m.ppm === null ? '-' : Math.round(m.ppm)} {m.ppm !== null && <small>palavras/min</small>}</dd></div>
          <div><dt>Pausas</dt><dd>{m.pausas} {m.pausas > 0 && <small>de {decimal(m.pausaMedia)} s em média</small>}</dd></div>
          <div><dt>Variação da melodia</dt><dd>{m.variacaoSemitons === null ? '-' : decimal(m.variacaoSemitons)} {m.variacaoSemitons !== null && <small>semitons</small>}</dd></div>
        </dl>

        <div className="dupla">
          {!!a.pontosPositivos.length && <section className="bloco"><h2>O que foi bem</h2><ul className="pontos">{a.pontosPositivos.map((t) => <li key={t}><Icone nome="certo" />{t}</li>)}</ul></section>}
          {!!a.sugestoes.length && <section className="bloco"><h2>Para experimentar</h2><ul className="pontos dicas">{a.sugestoes.map((t) => <li key={t}><Icone nome="ideia" />{t}</li>)}</ul></section>}
        </div>

        {!!palavras.length && <section className="bloco">
          <h2>O que você disse</h2>
          {audio && <p className="suave">Toque em uma palavra para ouvir {aproximado ? 'o trecho aproximado' : 'esse ponto da gravação'}.</p>}
          <Transcricao palavras={palavras} vazio="" tocando={tocando} aoTocar={audio ? (i) => { const p = palavras[i]; if (p.tempo === 'exato') ouvir(p.inicio, p.fim); else ouvir(p.inicio - 0.6, p.fim + 1) } : undefined} />
          <LegendaMarcas palavras={palavras} />
        </section>}

        {a.leitura && !!palavras.length && <section className="bloco">
          <h2>Comparação com o texto</h2>
          <div className="lida-texto" tabIndex={0}>{a.leitura.map((w, i) => <span key={i}><span className={`w-${w.estado}`} title={w.estado === 'diferente' || w.estado === 'parecida' ? `Ouvido: ${w.ouvida}` : undefined}>{w.texto}</span>{w.estado === 'diferente' && <small className="suave"> ({w.ouvida})</small>} </span>)}</div>
          <div className="legenda"><span><span className="w-diferente">Ouvida de outra forma</span></span><span><span className="w-parecida">Som parecido</span></span><span><span className="w-ausente">Não ouvida</span></span><span><span className="w-nao-lida">Não lida</span></span></div>
          <p className="pequeno suave">Uma diferença aqui pode ser falha do reconhecimento, principalmente em nomes, sotaques e palavras raras. Ouça antes de concluir.</p>
        </section>}

        <div className="dupla">
          {!!a.trechos.length && <section className="bloco"><h2>Trechos para rever</h2><div>{a.trechos.slice(0, 6).map((t, i) => (
            <button key={i} className="trecho" disabled={!audio} onClick={() => ouvir(t.inicio, t.fim)}>{audio && <Icone nome="tocar" />}<span><strong>{t.tipo === 'aceleracao' ? 'Mais rápido que o resto' : 'Difícil de reconhecer'}</strong><br /><span className="suave">{relogio(t.inicio)}{t.texto && `, "${t.texto}"`}</span></span></button>
          ))}</div></section>}
          {!!a.vicios.length && <section className="bloco"><h2>Expressões repetidas</h2>
            <table className="comparacao"><thead><tr><th>Expressão</th><th>Vezes</th><th>Por minuto</th></tr></thead><tbody>{a.vicios.map((v) => <tr key={v.expressao}><th>{v.expressao}</th><td>{v.total}</td><td>{decimal(v.porMinuto)}</td></tr>)}</tbody></table>
            <p className="pequeno suave">São marcas naturais da fala. Só vale mudar se elas estiverem tirando a atenção da sua mensagem.</p></section>}
          {(m.enfases.length > 0 || m.f0Mediana) && <section className="bloco"><h2>Detalhes da voz</h2><ul className="pontos" style={{ gap: 8 }}>
            {m.f0Mediana && <li style={{ display: 'block' }}>Tom médio de {Math.round(m.f0Mediana)} Hz. É uma característica sua e não entra em nenhuma nota.</li>}
            {m.enfases.length > 0 && <li style={{ display: 'block' }}>Palavras com mais destaque: {m.enfases.join(', ')}.</li>}
            {(m.finaisAscendentes + m.finaisDescendentes) > 0 && <li style={{ display: 'block' }}>Finais de frase: {m.finaisDescendentes} descendo e {m.finaisAscendentes} subindo.</li>}
          </ul></section>}
        </div>

        <section className="bloco"><h2>Próximos exercícios</h2><ul className="lista">{a.recomendados.map(obterExercicio).filter((e) => !!e).map((e) => (
          <li key={e.id}><a className="item" href={`#estudio-${e.id}`}><span><h3>{e.titulo}</h3><span className="suave">{e.modalidade}</span></span><MarcaNivel nivel={e.nivel} /></a></li>
        ))}</ul></section>

        <section className="bloco">
          <h2>Guardar ou apagar</h2>
          {audio && !s.temAudio && <p>A gravação está só na memória e some ao fechar ou recarregar a página. Guarde se quiser ouvir depois.</p>}
          {s.temAudio && <p>A gravação está guardada neste aparelho.</p>}
          {!audio && <p>O relatório está guardado neste aparelho, sem a gravação.</p>}
          {falha && <p role="alert">{falha}</p>}
          <div className="fila">
            {audio && !s.temAudio && <button className="botao cheio" onClick={() => void guardar()}>Guardar gravação</button>}
            {audio && <button className="botao" onClick={() => void baixarArquivo(audio, `retorica-${s.id}.${ext}`)}>Baixar áudio</button>}
            {s.temAudio && <button className="botao" onClick={() => void apagarGravacao(s.id).then(() => { som.pausar(); setAudio(null); esquecerUltimo(); setS({ ...s, temAudio: false }) })}>Apagar gravação</button>}
            <button className="botao leve" onClick={() => setApagando(true)}>Apagar sessão</button>
          </div>
          <p className="pequeno suave">A Retórica é uma ferramenta educativa. Não faz diagnóstico nem substitui um fonoaudiólogo. <a href="#metricas">Como calculamos</a></p>
        </section>
      </div>}
      <Dialogo aberto={apagando} aoFechar={() => setApagando(false)} titulo="Apagar esta sessão?">
        <p>O relatório, a transcrição e a gravação serão apagados deste aparelho.</p>
        <div className="acoes">
          <button className="botao cheio" onClick={() => void apagarSessao(s.id).then(() => { esquecerUltimo(); ir('evolucao') })}>Apagar sessão</button>
          <button className="botao leve" onClick={() => setApagando(false)}>Voltar</button>
        </div>
      </Dialogo>
    </>
  )
}
