import { useEffect, useRef } from 'react'
import type { Contorno, Trecho } from '../dominio/tipos'
import { percentil } from '../analise/estatistica'

/** Volume, pausas e melodia da sessão em uma única linha do tempo. */
export function MapaDaFala({ contorno: c, trechos, tempo, aoTocar }: { contorno: Contorno; trechos: Trecho[]; tempo: number; aoTocar?: (t: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const total = c.db.length * c.passo
  useEffect(() => {
    const el = ref.current!
    const g = el.getContext('2d')!
    const desenhar = () => {
      const dpr = Math.min(2, devicePixelRatio || 1)
      const w = el.clientWidth, h = el.clientHeight
      el.width = w * dpr
      el.height = h * dpr
      g.scale(dpr, dpr)
      const x = (t: number) => (t / total) * w
      const base = h - 18
      g.fillStyle = '#2c2c2c'
      for (const t of trechos) g.fillRect(x(t.inicio), 0, Math.max(3, x(t.fim) - x(t.inicio)), base)
      const n = Math.max(1, Math.min(c.db.length, Math.floor(w / 4)))
      const alto = Math.max(...c.db), piso = Math.min(alto - 30, percentil(c.db, 0.1))
      for (let i = 0; i < n; i++) {
        const a = Math.floor((i * c.db.length) / n), b = Math.max(a + 1, Math.floor(((i + 1) * c.db.length) / n))
        let m = -99, f = 0
        for (let k = a; k < b; k++) { m = Math.max(m, c.db[k]); f += c.fala[k] }
        const v = Math.max(0.02, Math.min(1, (m - piso) / (alto - piso))) ** 1.5
        const passou = (i / n) * total <= tempo && tempo > 0
        g.fillStyle = f ? (passou ? '#ff6b71' : '#ED161F') : '#4d4d4d'
        const alt = Math.max(2, v * base * 0.82)
        g.fillRect((i * w) / n, base - alt, Math.max(1.5, w / n - 1.5), alt)
      }
      // Melodia em semitons, relativa à mediana da própria voz.
      const fs = c.f0.filter(Boolean)
      if (fs.length > 5) {
        const med = percentil(fs, 0.5)
        g.strokeStyle = '#fff'
        g.lineWidth = 2
        g.lineJoin = g.lineCap = 'round'
        g.beginPath()
        let aberto = false
        c.f0.forEach((f, i) => {
          const st = f ? 12 * Math.log2(f / med) : 99
          if (Math.abs(st) > 10) { aberto = false; return }
          const px = x((i + 0.5) * c.passo), py = base * 0.42 - (st / 10) * base * 0.36
          if (aberto) g.lineTo(px, py)
          else { g.moveTo(px, py); g.lineTo(px + 0.5, py) }
          aberto = true
        })
        g.stroke()
      }
      g.fillStyle = '#b9b9b9'
      g.font = '600 12px "Manrope Variable", sans-serif'
      const passo = [5, 10, 15, 30, 60, 120, 300].find((p) => (total / p) * 54 < w) ?? 600
      for (let t = 0; t <= total; t += passo) { const r = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; if (x(t) + 26 < w) g.fillText(r, x(t), h - 2) }
      if (tempo > 0) { g.fillStyle = '#fff'; g.fillRect(x(tempo), 0, 2, base) }
    }
    desenhar()
    const ro = new ResizeObserver(desenhar)
    ro.observe(el)
    return () => ro.disconnect()
  }, [c, trechos, tempo, total])
  return <canvas ref={ref} role="img" aria-label="Mapa da fala: volume, pausas e melodia ao longo da sessão" style={aoTocar ? undefined : { cursor: 'default' }}
    onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); aoTocar?.(((e.clientX - r.left) / r.width) * total) }} />
}
