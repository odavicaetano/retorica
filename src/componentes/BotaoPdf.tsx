import { useState } from 'react'
import type { Exercicio } from '../dominio/tipos'
import { Icone } from './basicos'

export function BotaoPdf({ exercicio, curto, disabled }: { exercicio: Exercicio; curto?: boolean; disabled?: boolean }) {
  const [estado, setEstado] = useState<'pronto' | 'gerando' | 'falhou'>('pronto')
  const baixar = async () => {
    setEstado('gerando')
    try { const { baixarPdf } = await import('../exportar/pdf'); await baixarPdf(exercicio); setEstado('pronto') } catch { setEstado('falhou') }
  }
  const texto = estado === 'gerando' ? 'Gerando' : estado === 'falhou' ? 'Tentar de novo' : curto ? 'PDF' : 'Baixar em PDF'
  return (
    <button type="button" className={`botao ${curto ? 'pdf' : ''}`} disabled={disabled || estado === 'gerando'} onClick={() => void baixar()}
      aria-label={curto ? `${estado === 'falhou' ? 'Não foi possível gerar. Tentar de novo' : 'Baixar em PDF'}: ${exercicio.titulo}` : undefined}>
      <Icone nome="baixar" tamanho={18} />{texto}
    </button>
  )
}
