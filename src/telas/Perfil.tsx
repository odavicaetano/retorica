import { useEffect, useState } from 'react'
import { apagarGravacoes, apagarTranscricoes, apagarTudo, baixarArquivo, listarSessoes } from '../armazenamento/banco'
import { mudar, usePreferencias } from '../armazenamento/preferencias'
import { Dialogo, Fichas } from '../componentes/basicos'
import { OpcoesDeTranscricao } from '../componentes/EscolhaDeTranscricao'
import { esquecerUltimo } from '../sessao/sessao'
import { carregarModelo, modeloJaBaixado, removerModelo } from '../transcricao/local'

let convite: any = null
if (typeof window !== 'undefined') addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); convite = e })

const APAGAR = {
  gravacoes: { titulo: 'Apagar todas as gravações?', texto: 'Os relatórios continuam. Os áudios guardados serão apagados deste aparelho.', acao: apagarGravacoes, feito: 'Gravações apagadas.' },
  transcricoes: { titulo: 'Apagar todas as transcrições?', texto: 'Os números continuam no histórico. Tudo o que foi dito, em texto, será apagado.', acao: apagarTranscricoes, feito: 'Transcrições apagadas.' },
  tudo: { titulo: 'Apagar todo o histórico?', texto: 'Sessões, transcrições e gravações serão apagadas deste aparelho. Não é possível desfazer.', acao: apagarTudo, feito: 'Histórico apagado.' },
}

export function Perfil() {
  const p = usePreferencias()
  const [mics, setMics] = useState<MediaDeviceInfo[]>([])
  const [apagar, setApagar] = useState<keyof typeof APAGAR | null>(null)
  const [recado, setRecado] = useState('')
  const [comoInstalar, setComoInstalar] = useState(false)
  const [baixado, setBaixado] = useState(modeloJaBaixado())
  const [progresso, setProgresso] = useState<number | null>(null)

  useEffect(() => { void navigator.mediaDevices?.enumerateDevices?.().then((d) => setMics(d.filter((x) => x.kind === 'audioinput' && x.deviceId && x.label))).catch(() => {}) }, [])
  const chave = (rotulo: string, campo: 'reduzirAnimacoes' | 'poucosEstimulos' | 'guardarGravacoes' | 'guardarTranscricoes', texto: string) => (
    <label className="chave"><span><strong>{rotulo}</strong><br /><span className="suave pequeno">{texto}</span></span>
      <input type="checkbox" role="switch" checked={p[campo]} onChange={(e) => mudar({ [campo]: e.target.checked })} /></label>
  )
  return (
    <>
      <div className="cabeca"><h1>Perfil</h1><p className="suave">Ajuste a Retórica ao seu jeito de falar. Tudo fica só neste aparelho.</p></div>
      <div className="ajustes">
        <section className="ajuste"><h2>Transcrição</h2><div>
          <OpcoesDeTranscricao valor={p.motor} aoMudar={(motor) => mudar({ motor })} />
          <div className="fila">
            {baixado
              ? <><span className="suave">Transcrição no aparelho baixada.</span><button className="botao" onClick={() => void removerModelo().then(() => { setBaixado(false); setRecado('Transcrição removida do aparelho.') })}>Liberar espaço</button></>
              : progresso !== null
                ? <span role="status">Baixando, {Math.round(progresso * 100)}%</span>
                : <button className="botao" onClick={() => { setProgresso(0); carregarModelo(setProgresso).then(() => { setBaixado(true); setRecado('Pronto. A transcrição já funciona sem internet.') }).catch(() => setRecado('Não foi possível baixar. Verifique a conexão e tente de novo.')).finally(() => setProgresso(null)) }}>Baixar agora (32 MB)</button>}
          </div>
        </div></section>

        <section className="ajuste"><h2>Orientações</h2><div>
          <div className="campo"><span>Durante a gravação</span><Fichas rotulo="Frequência das orientações" valor={p.orientacoes} aoMudar={(orientacoes) => mudar({ orientacoes })} opcoes={[['desligadas', 'Desligadas'], ['poucas', 'Poucas'], ['normais', 'Normais'], ['muitas', 'Frequentes']]} /></div>
        </div></section>

        <section className="ajuste"><h2>Voz e treino</h2><div>
          <div className="campo"><span>Meu ritmo de fala</span><Fichas rotulo="Ritmo de referência" valor={p.ritmo} aoMudar={(ritmo) => mudar({ ritmo })} opcoes={[['calmo', 'Mais calmo'], ['padrao', 'Padrão'], ['agil', 'Mais ágil']]} /><p className="suave pequeno">Muda a referência de velocidade usada nas notas e nas orientações. Não existe um ritmo certo para todo mundo.</p></div>
          <div className="campo"><span>Meta por semana</span><Fichas rotulo="Meta semanal" valor={p.metaMinutos} aoMudar={(metaMinutos) => mudar({ metaMinutos })} opcoes={[10, 20, 40, 60, 90].map((m) => [m, `${m} min`])} /></div>
          <label className="campo"><span>Microfone</span><select value={mics.some((m) => m.deviceId === p.microfone) ? p.microfone : ''} onChange={(e) => mudar({ microfone: e.target.value })}><option value="">Padrão do aparelho</option>{mics.filter((m) => m.deviceId !== 'default').map((m) => <option key={m.deviceId} value={m.deviceId}>{m.label}</option>)}</select>{!mics.length && <span className="suave pequeno" style={{ fontWeight: 500 }}>Outros microfones aparecem depois que você permitir o acesso no estúdio.</span>}</label>
        </div></section>

        <section className="ajuste"><h2>Conforto</h2><div>
          <div className="campo"><span>Tamanho do texto</span><Fichas rotulo="Tamanho do texto" valor={p.tamanhoTexto} aoMudar={(tamanhoTexto) => mudar({ tamanhoTexto })} opcoes={[[1, 'Normal'], [1.15, 'Grande'], [1.3, 'Maior']]} /></div>
          {chave('Reduzir animações', 'reduzirAnimacoes', 'A onda sonora atualiza mais devagar e as transições somem.')}
          {chave('Poucos estímulos', 'poucosEstimulos', 'No estúdio, ficam só o texto, o volume e os botões. A análise aparece no fim.')}
        </div></section>

        <section className="ajuste"><h2>Privacidade</h2><div>
          {chave('Guardar gravações', 'guardarGravacoes', 'Guarda o áudio de cada sessão neste aparelho. Desligado, você decide em cada relatório.')}
          {chave('Guardar transcrições', 'guardarTranscricoes', 'Desligado, o histórico fica só com os números.')}
          <div className="fila">
            <button className="botao" onClick={() => setApagar('gravacoes')}>Apagar gravações</button>
            <button className="botao" onClick={() => setApagar('transcricoes')}>Apagar transcrições</button>
            <button className="botao" onClick={() => setApagar('tudo')}>Apagar tudo</button>
            <button className="botao" onClick={() => void listarSessoes().then((s) => baixarArquivo(new Blob([JSON.stringify(s, null, 1)], { type: 'application/json' }), 'retorica-historico.json'))}>Baixar meus dados</button>
          </div>
          {recado && <p role="status">{recado}</p>}
        </div></section>

        <section className="ajuste"><h2>Sobre</h2><div>
          <p>A Retórica é uma ferramenta educativa de voz e comunicação. Ela não faz diagnóstico clínico e não substitui o acompanhamento de um fonoaudiólogo. Sotaques, timbres e ritmos diferentes são bem-vindos.</p>
          <div className="fila"><a className="botao" href="#metricas">Como calculamos</a>
            <button className="botao" onClick={() => { if (convite) { void convite.prompt(); convite = null } else setComoInstalar(true) }}>Instalar no aparelho</button></div>
          {comoInstalar && <p role="status">No iPhone e no iPad, toque em Compartilhar e depois em Adicionar à Tela de Início. No Android e no computador, procure Instalar no menu do navegador.</p>}
        </div></section>
      </div>
      <Dialogo aberto={apagar !== null} aoFechar={() => setApagar(null)} titulo={apagar ? APAGAR[apagar].titulo : ''}>
        <p>{apagar && APAGAR[apagar].texto}</p>
        <div className="acoes">
          <button className="botao cheio" onClick={() => { const a = APAGAR[apagar!]; setApagar(null); esquecerUltimo(); a.acao().then(() => setRecado(a.feito)).catch(() => setRecado('Não foi possível apagar agora. Feche outras abas da Retórica e tente de novo.')) }}>Apagar</button>
          <button className="botao leve" onClick={() => setApagar(null)}>Voltar</button>
        </div>
      </Dialogo>
    </>
  )
}
