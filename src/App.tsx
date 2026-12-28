import { useEffect, useRef, useState } from 'react'
import { usePreferencias } from './armazenamento/preferencias'
import { Dialogo, Icone, marca } from './componentes/basicos'
import { ir, lerRota, useHash } from './rotas'
import { sessao } from './sessao/sessao'
import { Inicio } from './telas/Inicio'
import { Estudio } from './telas/Estudio'
import { Exercicios } from './telas/Exercicios'
import { Evolucao } from './telas/Evolucao'
import { Perfil } from './telas/Perfil'
import { Relatorio } from './telas/Relatorio'
import { Metricas } from './telas/Metricas'

const MENU = [
  { tela: 'estudio', nome: 'Estúdio', icone: 'microfone' },
  { tela: 'exercicios', nome: 'Exercícios', icone: 'lista' },
  { tela: 'evolucao', nome: 'Evolução', icone: 'grafico' },
  { tela: 'perfil', nome: 'Perfil', icone: 'pessoa' },
] as const

export function App() {
  const hash = useHash()
  const [visivel, setVisivel] = useState(hash)
  const [destino, setDestino] = useState<string | null>(null)
  const p = usePreferencias()
  const principal = useRef<HTMLElement>(null)
  const primeira = useRef(true)

  // Sair do estúdio com a gravação aberta pede uma decisão, para não perder a fala.
  useEffect(() => {
    if (hash === visivel) return
    if (sessao.emAndamento && lerRota(visivel).tela === 'estudio' && sessao.estado.fase !== 'finalizando') {
      sessao.pausar()
      setDestino(hash)
      history.replaceState(null, '', visivel || '#estudio')
      return
    }
    setVisivel(hash)
  }, [hash, visivel])

  useEffect(() => {
    document.documentElement.style.setProperty('--escala', String(p.tamanhoTexto))
    document.documentElement.classList.toggle('sem-movimento', p.reduzirAnimacoes || p.poucosEstimulos)
  }, [p.tamanhoTexto, p.reduzirAnimacoes, p.poucosEstimulos])

  const rota = lerRota(visivel)
  useEffect(() => {
    if (primeira.current) { primeira.current = false; return }
    scrollTo(0, 0)
    principal.current?.focus({ preventScroll: true })
  }, [visivel])

  const seguir = (h: string) => { setDestino(null); setVisivel(h); ir(h) }
  return (
    <>
      <header className="topo">
        <a href="#" aria-label="Retórica, início" onClick={(e) => { e.preventDefault(); ir('') }}><img src={marca('logo.png')} width={1483} height={471} alt="Retórica" /></a>
        <nav className="nav" aria-label="Principal">
          {MENU.map((m) => (
            <a key={m.tela} href={`#${m.tela}`} aria-current={rota.tela === m.tela || (m.tela === 'evolucao' && rota.tela === 'relatorio') || (m.tela === 'perfil' && rota.tela === 'metricas') ? 'page' : undefined}>
              <Icone nome={m.icone} />{m.nome}
            </a>
          ))}
        </nav>
      </header>
      <main ref={principal} tabIndex={-1} style={{ outline: 'none' }}>
        <div className="tela" key={visivel}>
          {rota.tela === 'inicio' && <Inicio />}
          {rota.tela === 'estudio' && <Estudio id={rota.id} />}
          {rota.tela === 'exercicios' && <Exercicios filtro={rota.id} />}
          {rota.tela === 'evolucao' && <Evolucao />}
          {rota.tela === 'perfil' && <Perfil />}
          {rota.tela === 'relatorio' && <Relatorio id={rota.id ?? ''} />}
          {rota.tela === 'metricas' && <Metricas />}
        </div>
      </main>
      <Dialogo aberto={destino !== null} aoFechar={() => setDestino(null)} titulo="Sua gravação está pausada">
        <p>Se sair agora, esta gravação não será guardada e o microfone será desligado.</p>
        <div className="acoes">
          <button className="botao cheio" onClick={() => { setDestino(null); void sessao.continuar() }}>Continuar gravando</button>
          <button className="botao" onClick={() => { setDestino(null); void sessao.finalizar().then((s) => s && seguir(`#relatorio-${s.id}`)) }}>Ver relatório</button>
          <button className="botao leve" onClick={() => { const d = destino!; sessao.descartar(); seguir(d) }}>Descartar e sair</button>
        </div>
      </Dialogo>
    </>
  )
}
