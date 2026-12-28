import { useEffect, useMemo, useRef, useState } from 'react'
import { mudar, usePreferencias } from '../armazenamento/preferencias'
import { prepararTexto } from '../dominio/texto'
import { useSessao } from '../sessao/sessao'
import { Icone } from './basicos'

export function Teleprompter({ texto, cheia, alternarCheia }: { texto: string; cheia: boolean; alternarCheia: () => void }) {
  const { teleprompter: t, motor } = usePreferencias()
  const { fase, posicao, motorPronto } = useSessao()
  const p = useMemo(() => prepararTexto(texto), [texto])
  const janela = useRef<HTMLDivElement>(null)
  const alvo = useRef(0)
  const [auto, setAuto] = useState(0)
  const [parado, setParado] = useState(false)
  const ajustar = (x: Partial<typeof t>) => mudar({ teleprompter: { ...t, ...x } })
  const podeVoz = !!motor && motor !== 'nenhum'
  const modo = t.modo === 'voz' && !podeVoz ? 'automatico' : t.modo
  const rodando = fase === 'gravando' && !parado

  useEffect(() => { if (fase === 'abrindo') { setAuto(0); setParado(false); janela.current?.scrollTo(0, 0) } }, [fase])

  // Rolagem automática: avança na velocidade escolhida, em palavras por minuto.
  useEffect(() => {
    if (modo !== 'automatico' || !rodando) return
    const i = setInterval(() => setAuto((a) => Math.min(p.palavras.length, a + t.ppm / 60 / 5)), 200)
    return () => clearInterval(i)
  }, [modo, rodando, t.ppm, p])

  const lidas = modo === 'voz' ? posicao : modo === 'automatico' ? Math.floor(auto) : -1
  const i = lidas < 0 ? -1 : p.fichas.findIndex((f) => f.ate > lidas)
  const atual = lidas < 0 ? -1 : i < 0 ? p.fichas.length - 1 : i
  const frase = atual < 0 ? -1 : p.fichas[atual].frase

  useEffect(() => {
    const j = janela.current
    if (!j || atual < 0 || fase === 'pronta') return
    const el = j.querySelector<HTMLElement>(`[data-i="${atual}"]`)
    if (!el) return
    const topo = Math.max(0, el.offsetTop - j.clientHeight * 0.32)
    if (Math.abs(topo - alvo.current) > 4) { alvo.current = topo; j.scrollTo({ top: topo, behavior: 'smooth' }) }
  }, [atual, fase, t.fonte, cheia])

  return (
    <div className="tele">
      <div className="tele-janela" ref={janela} tabIndex={0} aria-label="Texto para leitura">
        <p className="tele-texto" style={{ fontSize: `${cheia ? t.fonte * 1.35 : t.fonte}px` }}>
          {p.fichas.map((f, k) => (
            <span key={k} data-i={k} className={`${f.frase === frase || lidas < 0 ? 'na-frase' : ''} ${lidas >= 0 && f.ate <= lidas ? 'lida' : ''}`}>{f.quebra && <br />}{f.texto} </span>
          ))}
        </p>
      </div>
      <div className="tele-barra">
        <label><span className="oculto">Rolagem</span>
          <select value={modo} onChange={(e) => ajustar({ modo: e.target.value as typeof t.modo })}>
            {podeVoz && <option value="voz">Acompanhar minha voz</option>}
            <option value="automatico">Rolagem automática</option>
            <option value="manual">Rolar com a mão</option>
          </select>
        </label>
        {modo === 'voz' && fase === 'gravando' && !motorPronto && <span className="suave" style={{ color: 'var(--claro-no-preto)' }}>Preparando a escuta</span>}
        {modo === 'automatico' && (
          <div className="fila">
            <button type="button" className="icone-botao" onClick={() => ajustar({ ppm: Math.max(60, t.ppm - 10) })} aria-label="Rolar mais devagar">-</button>
            <span>{t.ppm} palavras/min</span>
            <button type="button" className="icone-botao" onClick={() => ajustar({ ppm: Math.min(240, t.ppm + 10) })} aria-label="Rolar mais rápido">+</button>
            {fase === 'gravando' && <button type="button" className="icone-botao" onClick={() => setParado(!parado)} aria-label={parado ? 'Continuar a rolagem' : 'Pausar a rolagem'}><Icone nome={parado ? 'tocar' : 'pausa'} tamanho={18} /></button>}
          </div>
        )}
        <div className="fila">
          <button type="button" className="icone-botao" disabled={t.fonte <= 18} onClick={() => ajustar({ fonte: t.fonte - 4 })} aria-label="Diminuir o texto" style={{ fontSize: 14 }}>A</button>
          <button type="button" className="icone-botao" disabled={t.fonte >= 50} onClick={() => ajustar({ fonte: t.fonte + 4 })} aria-label="Aumentar o texto" style={{ fontSize: 21 }}>A</button>
          <button type="button" className="icone-botao" onClick={alternarCheia} aria-label={cheia ? 'Sair da tela cheia' : 'Tela cheia'}><Icone nome={cheia ? 'recolher' : 'expandir'} tamanho={20} /></button>
        </div>
      </div>
    </div>
  )
}
