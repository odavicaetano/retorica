import type { IdMotor, Palavra } from '../dominio/tipos'

export interface EventosMotor {
  aoParcial: (texto: string) => void
  aoFinal: (palavras: Palavra[]) => void
  aoProgresso?: (fracao: number) => void
  aoPronto?: () => void
  /** Falha que não impede a gravação nem a análise acústica. */
  aoFalhar: (mensagem: string) => void
}

/** Contrato comum aos motores. Um serviço externo pode ser ligado implementando esta interface. */
export interface MotorTranscricao {
  readonly id: IdMotor
  iniciar(ev: EventosMotor, agora: () => number): void
  /** Áudio em 16 kHz. Motores que captam por conta própria ignoram. */
  alimentar(audio: Float32Array): void
  pausar(): void
  retomar(): void
  /** Resolve quando não há mais nada a reconhecer. */
  finalizar(): Promise<void>
  descartar(): void
}
