import { Icone, marca } from '../componentes/basicos'

const ATALHOS = [
  ['#exercicios-diccao', 'Exercícios de dicção', 'Trava-línguas, sílabas e encontros consonantais'],
  ['#exercicios-locucao', 'Locução e interpretação', 'Notícias, histórias, rádio e publicidade'],
  ['#evolucao', 'Minha evolução', 'Suas sessões e metas, guardadas neste aparelho'],
]

export function Inicio() {
  return (
    <>
      <section className="abertura">
        <img src={marca('aspas-abre.png')} width={311} height={241} alt="" />
        <div>
          <h1><span>Sua voz.</span><span>Sua melhor expressão.</span></h1>
          <p>Treine sua comunicação, aperfeiçoe sua dicção e descubra o potencial da sua voz.</p>
        </div>
        <img className="fecha" src={marca('aspas-fecha.png')} width={311} height={240} alt="" />
      </section>
      <section className="caminhos" aria-label="Por onde começar">
        <a className="comecar escuro" href="#estudio">
          <span className="bolota"><Icone nome="microfone" /></span>
          <span><strong>Iniciar treinamento</strong><em>Fale sobre qualquer assunto e veja como sua voz se comporta.</em></span>
        </a>
        <ul className="atalhos">
          {ATALHOS.map(([h, t, d]) => <li key={h}><a href={h}><span><strong>{t}</strong><span className="suave">{d}</span></span><Icone nome="seguir" /></a></li>)}
        </ul>
      </section>
    </>
  )
}
