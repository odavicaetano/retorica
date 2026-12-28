/** Folha de treino em PDF (A4), montada no próprio aparelho. O jsPDF só é carregado no primeiro uso. */
import { baixarArquivo } from '../armazenamento/banco'
import { referencia } from '../armazenamento/preferencias'
import { NOME_NIVEL } from '../dados/exercicios'
import type { Exercicio } from '../dominio/tipos'
import { semAcento } from '../fonetica/portugues'

const ENDERECO = 'https://odavicaetano.github.io/retorica/'
const L = 210, A = 297, M = 22
const PT = 0.3528

const arquivo = async (c: string) => {
  const r = await fetch(new URL(c, document.baseURI))
  if (!r.ok) throw new Error(c)
  return new Uint8Array(await r.arrayBuffer())
}
function base64(b: Uint8Array) {
  let s = ''
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192))
  return btoa(s)
}

export async function criarPdf(ex: Exercicio): Promise<Blob> {
  const [{ jsPDF }, texto, titulo, logo, fecha] = await Promise.all([
    import('jspdf'), arquivo('fontes/manrope-texto.ttf'), arquivo('fontes/manrope-titulo.ttf'), arquivo('marca/logo.png'), arquivo('marca/aspas-fecha.png'),
  ])
  const d = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  d.addFileToVFS('t.ttf', base64(texto))
  d.addFont('t.ttf', 'Manrope', 'normal')
  d.addFileToVFS('b.ttf', base64(titulo))
  d.addFont('b.ttf', 'Manrope', 'bold')
  d.setProperties({ title: `Retórica: ${ex.titulo}`, subject: ex.modalidade, creator: 'Retórica' })
  d.setLanguage('pt-BR')
  const fonte = (peso: 'normal' | 'bold', tam: number, cor = 8) => { d.setFont('Manrope', peso); d.setFontSize(tam); d.setTextColor(cor) }
  const largura = L - 2 * M
  const fundo = A - 26
  let y = 0

  const novaPagina = () => { d.addPage(); d.addImage(logo, 'PNG', M, 12, 38, 12.07, 'logo', 'FAST'); y = 42 }
  const paragrafo = (t: string, peso: 'normal' | 'bold', tam: number, entre: number, cor = 8, larg = largura, x = M) => {
    fonte(peso, tam, cor)
    const passo = tam * PT * entre
    for (const linha of d.splitTextToSize(t, larg) as string[]) {
      if (y > fundo) { novaPagina(); fonte(peso, tam, cor) }
      d.text(linha, x, y)
      y += passo
    }
  }

  d.addImage(logo, 'PNG', M, 16, 62, 19.7, 'logo', 'FAST')
  y = 58
  paragrafo(ex.titulo, 'bold', 28, 1.12)
  y += 0.5
  const [min, max] = referencia(ex.ppm)
  paragrafo(ex.id === 'personalizado' ? ex.modalidade : `${ex.modalidade}, nível ${NOME_NIVEL[ex.nivel].toLowerCase()}`, 'normal', 11.5, 1.5, 85)
  y += 4
  d.setDrawColor(237, 22, 31)
  d.setLineWidth(1)
  d.line(M, y - 3, M + 18, y - 3)
  y += 6
  paragrafo(ex.instrucao, 'bold', 12.5, 1.45)
  y += 7

  if (ex.texto) {
    // Linhas abertas: sobra espaço para marcar pausas e ênfases à mão.
    const tam = ex.texto.length > 2500 ? 13 : 16.5
    for (const p of ex.texto.trim().split(/\n+/)) { paragrafo(p.trim(), 'normal', tam, 1.85); y += 1.5 }
  }
  if (ex.roteiro) for (const r of ex.roteiro) {
    if (y + 34 > fundo) novaPagina()
    paragrafo(r, 'bold', 16, 1.35)
    d.setDrawColor(200)
    d.setLineWidth(0.25)
    for (let i = 0; i < 2; i++) { y += 8; d.line(M, y - 4, L - M, y - 4) }
    y += 9
  }

  if (ex.texto && y + 16 <= fundo) { d.addImage(fecha, 'PNG', L - M - 20, y - 2, 20, 15.4, 'aspas', 'FAST'); y += 20 }
  if (y + 40 <= fundo) {
    fonte('bold', 11.5)
    d.text('Minhas anotações', M, y + 2)
    d.setDrawColor(200)
    d.setLineWidth(0.25)
    for (let ly = y + 12; ly <= fundo - 2; ly += 9) d.line(M, ly, L - M, ly)
  }

  const total = d.getNumberOfPages()
  const link = ex.id === 'personalizado' ? ENDERECO : `${ENDERECO}#estudio-${ex.id}`
  for (let i = 1; i <= total; i++) {
    d.setPage(i)
    fonte('normal', 9, 85)
    d.text(`Referência: ${min} a ${max} palavras por minuto`, M, A - 13)
    const t = 'Treinar com a voz na Retórica'
    fonte('bold', 9)
    const x = L - M - d.getTextWidth(t)
    d.textWithLink(t, x, A - 13, { url: link })
    d.setDrawColor(8)
    d.setLineWidth(0.2)
    d.line(x, A - 12, L - M, A - 12)
    if (total > 1) { fonte('normal', 9, 85); d.text(`${i} de ${total}`, L / 2, A - 13, { align: 'center' }) }
  }
  return d.output('blob')
}

export async function baixarPdf(ex: Exercicio) {
  const nome = semAcento(ex.titulo.toLowerCase()).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  await baixarArquivo(await criarPdf(ex), `retorica-${nome}.pdf`)
}
