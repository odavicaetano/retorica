import { useCallback, useEffect, useRef, useState } from 'react'

/** Reprodução da gravação, inteira ou por trecho. */
export function useGravacao(audio: Blob | null) {
  const el = useRef<HTMLAudioElement | null>(null)
  const limite = useRef<number | null>(null)
  const quadro = useRef(0)
  const [tempo, setTempo] = useState(0)
  const [tocando, setTocando] = useState(false)

  useEffect(() => {
    if (!audio) return
    const url = URL.createObjectURL(audio)
    const a = new Audio(url)
    a.preload = 'auto'
    el.current = a
    // Gravações do Chrome não trazem duração: ir ao fim uma vez faz o navegador calcular.
    a.onloadedmetadata = () => { if (!Number.isFinite(a.duration)) { a.ondurationchange = () => { if (Number.isFinite(a.duration)) { a.ondurationchange = null; a.currentTime = 0 } }; a.currentTime = 1e7 } }
    const ciclo = () => {
      setTempo(a.currentTime)
      if (limite.current !== null && a.currentTime >= limite.current) a.pause()
      if (!a.paused) quadro.current = requestAnimationFrame(ciclo)
    }
    a.onplay = () => { setTocando(true); cancelAnimationFrame(quadro.current); quadro.current = requestAnimationFrame(ciclo) }
    a.onpause = () => { setTocando(false); limite.current = null }
    return () => { cancelAnimationFrame(quadro.current); a.onpause = null; a.pause(); a.removeAttribute('src'); URL.revokeObjectURL(url); el.current = null }
  }, [audio])

  const tocar = useCallback((de?: number, ate?: number) => {
    const a = el.current
    if (!a) return
    if (de !== undefined) a.currentTime = Math.max(0, de)
    else if (a.ended) a.currentTime = 0
    limite.current = ate ?? null
    void a.play().catch(() => {})
  }, [])
  const pausar = useCallback(() => el.current?.pause(), [])
  return { tempo, tocando, tocar, pausar, disponivel: !!audio }
}
