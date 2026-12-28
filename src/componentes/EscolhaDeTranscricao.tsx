import { useId } from 'react'
import type { IdMotor } from '../dominio/tipos'
import { suportaMotorLocal } from '../transcricao/local'
import { suportaMotorNavegador } from '../transcricao/navegador'

export function OpcoesDeTranscricao({ valor, aoMudar }: { valor: IdMotor | null; aoMudar: (m: IdMotor) => void }) {
  const nome = useId()
  const opcoes: { id: IdMotor; titulo: string; texto: string; ok: boolean }[] = [
    { id: 'local', titulo: 'No aparelho (recomendado)', ok: suportaMotorLocal(),
      texto: 'Seu áudio não sai daqui. Baixa 32 MB na primeira vez e depois funciona até sem internet. Permite ouvir palavra por palavra.' },
    { id: 'navegador', titulo: 'Do navegador', ok: suportaMotorNavegador(),
      texto: suportaMotorNavegador() ? 'Não baixa nada, mas o áudio pode ser enviado à empresa do navegador, como Google, Microsoft ou Apple. O tempo de cada palavra é aproximado.' : 'Este navegador não oferece reconhecimento de fala.' },
    { id: 'nenhum', titulo: 'Sem transcrição', ok: true, texto: 'Grava e analisa ritmo e entonação. Dicção e clareza ficam indisponíveis.' },
  ]
  return (
    <div className="pilha" role="radiogroup" aria-label="Transcrição" style={{ gap: 8 }}>
      {opcoes.map((o) => (
        <label key={o.id} className="opcao" style={o.ok ? undefined : { opacity: 0.55, cursor: 'default' }}>
          <input type="radio" name={nome} checked={valor === o.id} disabled={!o.ok} onChange={() => aoMudar(o.id)} />
          <span><strong>{o.titulo}</strong><p>{o.texto}</p></span>
        </label>
      ))}
    </div>
  )
}
