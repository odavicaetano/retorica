import { useEffect, useRef } from 'react'
import { sessao, useSessao } from '../sessao/sessao'
import { usePreferencias } from '../armazenamento/preferencias'

/** Onda sonora real: cada barra é o volume lido do microfone naquele instante. */
export function Onda() {
  const tela = useRef<HTMLCanvasElement>(null)
  const { fase } = useSessao()
  const { reduzirAnimacoes } = usePreferencias()
  const barras = useRef<number[]>([])

  useEffect(() => { if (fase === 'abrindo') barras.current = [] }, [fase])
  useEffect(() => {
    const c = tela.current!
    const g = c.getContext('2d')!
    const calmo = reduzirAnimacoes || matchMedia('(prefers-reduced-motion: reduce)').matches
    const passo = calmo ? 220 : 55
    const amostras = new Float32Array(2048)
    let quadro = 0
    let ultimo = 0
    let pico = 0
    const desenhar = () => {
      const dpr = Math.min(2, devicePixelRatio || 1)
      const w = c.clientWidth, h = c.clientHeight
      if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr) }
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, w, h)
      const larg = 4, vao = 3
      const cabem = Math.floor(w / (larg + vao))
      barras.current = barras.current.slice(-cabem)
      const b = barras.current
      g.fillStyle = '#2f2f2f'
      for (let i = 0; i < cabem - b.length; i++) g.fillRect(i * (larg + vao), h / 2 - 1, larg, 2)
      g.fillStyle = '#ED161F'
      g.beginPath()
      b.forEach((v, i) => {
        const alt = Math.max(3, v * (h - 4))
        g.roundRect((cabem - b.length + i) * (larg + vao), (h - alt) / 2, larg, alt, 2)
      })
      g.fill()
    }
    const ciclo = (t: number) => {
      quadro = requestAnimationFrame(ciclo)
      const a = sessao.analisador
      if (!a) return
      a.getFloatTimeDomainData(amostras)
      for (const v of amostras) { const m = Math.abs(v); if (m > pico) pico = m }
      if (t - ultimo < passo) return
      ultimo = t
      // Expoente abaixo de 1 deixa visível também a voz baixa.
      barras.current.push(Math.min(1, pico) ** 0.6)
      pico = 0
      desenhar()
    }
    desenhar()
    if (fase === 'gravando') quadro = requestAnimationFrame(ciclo)
    const ro = new ResizeObserver(desenhar)
    ro.observe(c)
    return () => { cancelAnimationFrame(quadro); ro.disconnect() }
  }, [fase, reduzirAnimacoes])

  return <canvas ref={tela} className="onda" role="img" aria-label="Onda sonora do microfone" />
}
