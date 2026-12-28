import { useState } from 'react'
import { mudar, usePreferencias } from '../armazenamento/preferencias'
import { Fichas, MarcaNivel } from '../componentes/basicos'
import { BotaoPdf } from '../componentes/BotaoPdf'
import { EXERCICIOS, NOME_AREA, textoPersonalizado } from '../dados/exercicios'
import type { Area, Nivel } from '../dominio/tipos'
import { separarPalavras } from '../fonetica/portugues'
import { ir } from '../rotas'

const AREAS: Exclude<Area, 'livre'>[] = ['diccao', 'locucao', 'oratoria']

export function Exercicios({ filtro }: { filtro?: string }) {
  const area = (AREAS as string[]).includes(filtro ?? '') ? (filtro as Area) : 'todas'
  const [nivel, setNivel] = useState<Nivel | 'todos'>('todos')
  const { textoProprio } = usePreferencias()
  const n = separarPalavras(textoProprio).length
  return (
    <>
      <div className="cabeca"><h1>Escolha o que treinar</h1></div>
      <div className="filtros">
        <Fichas rotulo="Área" valor={area} aoMudar={(a) => ir(a === 'todas' ? 'exercicios' : `exercicios-${a}`)} opcoes={[['todas', 'Tudo'], ...AREAS.map((a) => [a, NOME_AREA[a]] as [Area, string])]} />
        <Fichas rotulo="Nível" valor={nivel} aoMudar={setNivel} opcoes={[['todos', 'Todos os níveis'], ['iniciante', 'Iniciante'], ['intermediario', 'Intermediário'], ['avancado', 'Avançado']]} />
      </div>
      {AREAS.filter((a) => area === 'todas' || a === area).map((a) => {
        const lista = EXERCICIOS.filter((e) => e.area === a && (nivel === 'todos' || e.nivel === nivel))
        return (
          <section key={a} className="grupo">
            <h2>{NOME_AREA[a]}</h2>
            {lista.length ? <ul className="lista">{lista.map((e) => (
              <li key={e.id} className="com-pdf"><a className="item" href={`#estudio-${e.id}`}><span><h3>{e.titulo}</h3><span className="suave">{e.modalidade}</span></span><MarcaNivel nivel={e.nivel} /></a><BotaoPdf exercicio={e} curto /></li>
            ))}</ul> : <p className="suave">Nenhum exercício neste nível. Escolha outro nível para ver mais.</p>}
          </section>
        )
      })}
      <section className="proprio" id="proprio">
        <h2>Treine com o seu texto</h2>
        <label className="campo"><span className="suave" style={{ fontWeight: 500 }}>Cole um roteiro, um discurso ou qualquer texto que você vai ler em voz alta.</span>
          <textarea value={textoProprio} maxLength={12000} onChange={(e) => mudar({ textoProprio: e.target.value })} placeholder="Escreva ou cole aqui" /></label>
        <div className="fila" style={{ justifyContent: 'space-between' }}>
          <span className="suave">{n ? `${n} palavras, cerca de ${Math.max(1, Math.round(n / 135))} min de leitura` : 'O texto fica guardado só neste aparelho.'}</span>
          <span className="fila"><BotaoPdf exercicio={textoPersonalizado(textoProprio)} disabled={n < 3} />
            <button className="botao cheio" disabled={n < 3} onClick={() => ir('estudio-personalizado')}>Ler no estúdio</button></span>
        </div>
      </section>
      <section className="grupo"><h2>Livre</h2><ul className="lista"><li><a className="item" href="#estudio"><span><h3>Treinamento livre</h3><span className="suave">Fale sobre qualquer assunto e receba uma análise geral</span></span></a></li></ul></section>
    </>
  )
}
