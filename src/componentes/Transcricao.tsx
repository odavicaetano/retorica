import { useEffect, useRef } from 'react'
import type { Marca, Palavra } from '../dominio/tipos'

const TITULO: Record<Marca, string> = {
  vicio: 'Expressão de apoio', repetida: 'Palavra repetida', 'baixa-confianca': 'Reconhecimento incerto', atencao: 'Ouvida de forma diferente do texto',
}

export function Transcricao({ palavras, parcial = '', vazio, aoTocar, tocando = -1, acompanhar }: {
  palavras: Palavra[]; parcial?: string; vazio: string; aoTocar?: (i: number) => void; tocando?: number; acompanhar?: boolean
}) {
  const caixa = useRef<HTMLDivElement>(null)
  useEffect(() => { if (acompanhar && caixa.current) caixa.current.scrollTop = caixa.current.scrollHeight }, [palavras, parcial, acompanhar])
  return (
    <div className="transcricao" ref={caixa} tabIndex={0} aria-label="Transcrição">
      {!palavras.length && !parcial && <p className="vazio">{vazio}</p>}
      {palavras.map((p, i) => {
        const classe = `palavra ${p.marcas?.join(' ') ?? ''} ${i === tocando ? 'tocando' : ''}`
        const titulo = p.marcas?.map((m) => TITULO[m]).join('. ')
        return aoTocar
          ? <span key={i}><button type="button" className={classe} title={titulo} aria-label={titulo ? `${p.texto}. ${titulo}. Ouvir` : `Ouvir ${p.texto}`} onClick={() => aoTocar(i)}>{p.texto}</button> </span>
          : <span key={i}><span className={classe} title={titulo}>{p.texto}</span> </span>
      })}
      {parcial && <span className="palavra parcial">{parcial}</span>}
    </div>
  )
}

export function LegendaMarcas({ palavras }: { palavras: Palavra[] }) {
  const usadas = (Object.keys(TITULO) as Marca[]).filter((m) => palavras.some((p) => p.marcas?.includes(m)))
  if (!usadas.length) return null
  return <div className="legenda">{usadas.map((m) => <span key={m}><span className={`palavra ${m}`}>{TITULO[m]}</span></span>)}</div>
}
