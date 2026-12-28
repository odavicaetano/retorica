export type Nivel = 'iniciante' | 'intermediario' | 'avancado'
export type Area = 'diccao' | 'locucao' | 'oratoria' | 'livre'

export interface Exercicio {
  id: string
  titulo: string
  area: Area
  modalidade: string
  nivel: Nivel
  instrucao: string
  /** Texto a ser lido. Ausente em exercícios de fala espontânea. */
  texto?: string
  /** Sugestões de roteiro para fala espontânea. */
  roteiro?: string[]
  /** Referência editorial de velocidade, em palavras por minuto. */
  ppm: [number, number]
}

export type Marca = 'repetida' | 'vicio' | 'baixa-confianca' | 'atencao'

export interface Palavra {
  texto: string
  inicio: number
  fim: number
  /** 0 a 1, ou null quando o motor não informa. */
  confianca: number | null
  /** "aproximado" quando o motor só informa o tempo do trecho. */
  tempo: 'exato' | 'aproximado'
  marcas?: Marca[]
}

export interface Indicador {
  /** null = indisponível. Nunca é preenchido com valor estimado sem base. */
  valor: number | null
  /** Motivo da indisponibilidade ou leitura do valor. */
  leitura: string
}

export type NomeIndicador = 'diccao' | 'clareza' | 'ritmo' | 'entonacao'
export type Indicadores = Record<NomeIndicador, Indicador>

export interface Vicio {
  expressao: string
  total: number
  porMinuto: number
  indices: number[]
}

export type EstadoPalavra = 'reconhecida' | 'parecida' | 'diferente' | 'ausente' | 'nao-lida'

export interface PalavraEsperada {
  texto: string
  estado: EstadoPalavra
  ouvida?: string
  indiceOuvido?: number
}

export interface SomParaPraticar {
  som: string
  descricao: string
  ocorrencias: number
  divergentes: number
  exemplos: string[]
  exercicioId?: string
}

export interface Trecho {
  inicio: number
  fim: number
  tipo: 'aceleracao' | 'baixa-inteligibilidade'
  texto: string
}

export interface Metricas {
  duracao: number
  tempoFalado: number
  palavras: number | null
  ppm: number | null
  /** true quando a velocidade veio da contagem acústica de sílabas. */
  ppmEstimada: boolean
  pausas: number
  pausaMedia: number
  proporcaoPausas: number
  regularidade: number | null
  relacaoSinalRuido: number
  f0Mediana: number | null
  variacaoSemitons: number | null
  faixaSemitons: number | null
  variacaoIntensidade: number | null
  finaisAscendentes: number
  finaisDescendentes: number
  confiancaMedia: number | null
  enfases: string[]
}

export interface Contorno {
  /** Passo em segundos. */
  passo: number
  db: number[]
  f0: number[]
  fala: number[]
}

export interface Analise {
  indicadores: Indicadores
  metricas: Metricas
  vicios: Vicio[]
  trechos: Trecho[]
  sons: SomParaPraticar[]
  leitura: PalavraEsperada[] | null
  pontosPositivos: string[]
  sugestoes: string[]
  recomendados: string[]
  contorno: Contorno
}

export type IdMotor = 'local' | 'navegador' | 'nenhum'

export interface SessaoSalva {
  id: string
  data: number
  exercicioId: string
  titulo: string
  modalidade: string
  motor: IdMotor
  analise: Analise
  palavras: Palavra[]
  texto?: string
  temAudio: boolean
}
