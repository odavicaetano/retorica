import { useEffect, useRef, useState } from 'react'
import { mudar, preferencias, referencia, usePreferencias } from '../armazenamento/preferencias'
import { MENSAGENS, verificarSuporte } from '../audio/captura'
import { CartaoIndicador, Dialogo, Icone, marca, ORDEM, relogio } from '../componentes/basicos'
import { BotaoPdf } from '../componentes/BotaoPdf'
import { OpcoesDeTranscricao } from '../componentes/EscolhaDeTranscricao'
import { Onda } from '../componentes/Onda'
import { Teleprompter } from '../componentes/Teleprompter'
import { Transcricao } from '../componentes/Transcricao'
import { LIVRE, obterExercicio, textoPersonalizado } from '../dados/exercicios'
import type { IdMotor } from '../dominio/tipos'
import { ir } from '../rotas'
import { sessao, useSessao } from '../sessao/sessao'
import { suportaMotorLocal } from '../transcricao/local'

export function Estudio({ id }: { id?: string }) {
  const s = useSessao()
  const p = usePreferencias()
  const [ex] = useState(() => (id === 'personalizado' && preferencias().textoProprio.trim() ? textoPersonalizado(preferencias().textoProprio) : obterExercicio(id ?? 'livre')) ?? LIVRE)
  const [escolhendo, setEscolhendo] = useState(false)
  const [escolha, setEscolha] = useState<IdMotor>(suportaMotorLocal() ? 'local' : 'nenhum')
  const [descartando, setDescartando] = useState(false)
  const [cheia, setCheia] = useState(false)
  const painel = useRef<HTMLElement>(null)
  const suporte = verificarSuporte()
  const erro = s.erro ?? (suporte && s.fase === 'pronta' ? suporte : null)
  const ativo = s.fase === 'gravando' || s.fase === 'pausada'
  const [min, max] = referencia(ex.ppm)

  // Sair do estúdio sempre desliga o microfone.
  useEffect(() => () => { if (sessao.emAndamento && sessao.estado.fase !== 'finalizando') sessao.descartar(); sessao.dispensarErro() }, [])
  useEffect(() => {
    const f = () => setCheia(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', f)
    return () => document.removeEventListener('fullscreenchange', f)
  }, [])

  const alternarCheia = async () => {
    if (cheia) { if (document.fullscreenElement) await document.exitFullscreen(); setCheia(false); return }
    setCheia(true)
    // No iPhone não há tela cheia para elementos: o painel ocupa a janela inteira.
    try { await painel.current?.requestFullscreen?.() } catch { /* segue ocupando a janela */ }
  }
  const comecar = () => { if (p.motor === null) setEscolhendo(true); else void sessao.iniciar(ex) }
  const finalizar = async () => {
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => {})
    setCheia(false)
    const r = await sessao.finalizar()
    if (r) ir(`relatorio-${r.id}`)
  }

  const recado = s.fase === 'pronta' ? (ex.texto ? 'Toque para gravar e leia em voz alta.' : 'Toque para gravar e fale naturalmente.')
    : s.fase === 'abrindo' ? 'Abrindo o microfone. Se o navegador perguntar, toque em permitir.'
    : s.fase === 'finalizando' ? 'Concluindo a análise da sua fala.'
    : s.baixando !== null ? 'Baixando a transcrição. Pode falar, nada se perde.'
    : s.fase === 'pausada' ? 'Gravação pausada.' : 'Fale naturalmente. Estamos acompanhando você.'

  return (
    <div className="estudio">
      <div className="coluna">
        {erro && (
          <div className="aviso o1" role="alert">
            <Icone nome="alerta" />
            <div><h3>{MENSAGENS[erro].titulo}</h3><p>{MENSAGENS[erro].texto}</p></div>
            {s.erro && <button className="fechar" aria-label="Fechar aviso" onClick={() => sessao.dispensarErro()}><Icone nome="fechar" tamanho={18} /></button>}
          </div>
        )}
        <section ref={painel} className={`painel escuro o1 ${ex.texto ? 'com-texto' : ''} ${cheia ? 'cheia' : ''}`} aria-label="Gravação">
          <div className="painel-topo">
            <div><h1>{ex.titulo}</h1>{!cheia && <p>{ex.instrucao}</p>}</div>
            <div>
              <div className="tempo" role="timer" aria-label="Duração" style={{ textAlign: 'right' }}>{relogio(s.tempo)}</div>
              <div className={`gravando ${s.fase === 'gravando' ? 'ligado' : ''}`}><i />{s.fase === 'gravando' ? 'Gravando' : s.fase === 'pausada' ? 'Em pausa' : 'Desligado'}</div>
            </div>
          </div>
          {ex.texto && <Teleprompter texto={ex.texto} cheia={cheia} alternarCheia={() => void alternarCheia()} />}
          {ex.roteiro && <ul className="roteiro">{ex.roteiro.map((r) => <li key={r}>{r}</li>)}</ul>}
          {!p.poucosEstimulos && <Onda />}
          <div className="nivel" style={p.poucosEstimulos ? { marginTop: 24 } : undefined}>
            <span>Volume</span>
            <div role="meter" aria-label="Volume do microfone" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(s.volume * 100)}><i style={{ transform: `scaleX(${s.volume})` }} /></div>
          </div>
          <div className="controles">
            {ativo && <button className="redondo" onClick={() => setDescartando(true)}><span><Icone nome="descartar" /></span>Descartar</button>}
            {!ativo
              ? <button className="redondo principal" onClick={comecar} disabled={s.fase !== 'pronta' || !!suporte}><span><Icone nome="microfone" /></span>{s.fase === 'pronta' ? 'Gravar' : 'Aguarde'}</button>
              : s.fase === 'gravando'
                ? <button className="redondo principal" onClick={() => sessao.pausar()}><span><Icone nome="pausa" /></span>Pausar</button>
                : <button className="redondo principal" onClick={() => void sessao.continuar()}><span><Icone nome="microfone" /></span>Continuar</button>}
            {ativo && <button className="redondo" onClick={() => void finalizar()}><span><Icone nome="parar" /></span>Finalizar</button>}
          </div>
          <div className="recado" role="status"><span className="fixo">{recado}</span>{s.fase === 'gravando' && s.orientacao && s.baixando === null && !p.poucosEstimulos && p.orientacoes !== 'desligadas' && <span className="dica" aria-hidden="true">{s.orientacao.texto}</span>}{s.baixando !== null && <progress value={s.baixando} max={1} aria-label="Download da transcrição" />}</div>
          {cheia && s.orientacao && p.orientacoes !== 'desligadas' && <p style={{ textAlign: 'center', fontWeight: 700 }}>{s.orientacao.texto}</p>}
        </section>
        {s.aviso && (
          <div className="aviso o2" role="alert"><Icone nome="alerta" /><div>{s.aviso}</div>
            <button className="fechar" aria-label="Fechar aviso" onClick={() => sessao.dispensarAviso()}><Icone nome="fechar" tamanho={18} /></button></div>
        )}
        <section className="bloco o5">
          <h2>Transcrição</h2>
          <Transcricao palavras={s.palavras} parcial={s.parcial} acompanhar
            vazio={p.motor === 'nenhum' ? 'A transcrição está desligada. Você pode ligar em Perfil.' : 'O que você disser aparece aqui.'} />
        </section>
      </div>
      <div className="coluna">
        {!p.poucosEstimulos && (
          <section className="bloco o3" aria-label="Seu desempenho">
            <div className="indicadores">{ORDEM.map((n) => <CartaoIndicador key={n} nome={n} dado={s.indicadores?.[n]} />)}</div>
          </section>
        )}
        <section className="bloco o4">
          {!p.poucosEstimulos && (
            <div className="orientacao" aria-live="polite">
              <img src={marca('aspas-abre.png')} alt="" width={311} height={241} />
              {p.orientacoes === 'desligadas' ? <p className="suave">Orientações desligadas.</p>
                : s.orientacao ? <p key={s.orientacao.chave} className="tela">{s.orientacao.texto}</p>
                : <p className="suave">As orientações aparecem aqui, de vez em quando e sem interromper.</p>}
            </div>
          )}
          {!p.poucosEstimulos && <label className="chave"><span>Orientações durante a gravação</span>
            <input type="checkbox" role="switch" checked={p.orientacoes !== 'desligadas'} onChange={(e) => mudar({ orientacoes: e.target.checked ? 'normais' : 'desligadas' })} /></label>}
          <p className="pequeno suave">Referência de velocidade para este treino: {min} a {max} palavras por minuto.</p>
          {!ativo && s.fase === 'pronta' && <div className="fila"><a className="botao" href="#exercicios">Escolher um exercício</a>{(ex.texto || ex.roteiro) && <BotaoPdf exercicio={ex} />}</div>}
        </section>
      </div>

      <Dialogo aberto={escolhendo} aoFechar={() => setEscolhendo(false)} titulo="Como você quer a transcrição?">
        <div className="pilha">
          <p>Ela transforma sua fala em texto para avaliar dicção e clareza. Dá para trocar depois, em Perfil.</p>
          <OpcoesDeTranscricao valor={escolha} aoMudar={setEscolha} />
          <p className="pequeno suave">Os resultados e a transcrição ficam guardados só neste aparelho. A gravação só é guardada se você pedir.</p>
        </div>
        <div className="acoes">
          <button className="botao cheio" onClick={() => { mudar({ motor: escolha }); setEscolhendo(false); void sessao.iniciar(ex) }}>Começar a gravar</button>
          <button className="botao leve" onClick={() => setEscolhendo(false)}>Agora não</button>
        </div>
      </Dialogo>
      <Dialogo aberto={descartando} aoFechar={() => setDescartando(false)} titulo="Descartar esta gravação?">
        <p>O áudio e a transcrição desta sessão serão apagados.</p>
        <div className="acoes">
          <button className="botao cheio" onClick={() => { setDescartando(false); sessao.descartar() }}>Descartar gravação</button>
          <button className="botao leve" onClick={() => setDescartando(false)}>Voltar</button>
        </div>
      </Dialogo>
    </div>
  )
}
