import type { Exercicio } from '../dominio/tipos'

/** Textos originais da Retórica, exceto trava-línguas da tradição oral brasileira. */
const DIC: [number, number] = [80, 150]

export const EXERCICIOS: Exercicio[] = [
  // Dicção
  { id: 'vogais', titulo: 'Vogais bem abertas', area: 'diccao', modalidade: 'Articulação de sílabas', nivel: 'iniciante', ppm: DIC,
    instrucao: 'Abra bem a boca em cada vogal, sem forçar a voz.',
    texto: 'A casa amarela fica ao lado da praça. Ela espera o eco da festa. Aqui, o dia é lindo e tranquilo. O povo todo ouve o som do sino. Uma nuvem escura cruzou o muro.' },
  { id: 'explosivas', titulo: 'P e B, T e D', area: 'diccao', modalidade: 'Articulação de sílabas', nivel: 'iniciante', ppm: DIC,
    instrucao: 'Solte o ar com firmeza no começo de cada palavra.',
    texto: 'Pedro bateu na porta de tábua. Beto pediu pão, bolo e batata. O pote da pipoca tombou no tapete. Todo dia, Dora toma dois dedos de leite e deita depois da tarde.' },
  { id: 'palavras-lh-nh', titulo: 'Palavras com LH e NH', area: 'diccao', modalidade: 'Pronúncia de palavras', nivel: 'iniciante', ppm: DIC,
    instrucao: 'Encoste o meio da língua no céu da boca. Se na sua região o som é outro, tudo bem: use este treino quando quiser a forma escrita.',
    texto: 'O filho trabalha na cozinha da vizinha. A velha colheu milho, alho e folhas de repolho. Amanhã, a minha irmã caminha na montanha. O coelho olhou o espelho e escolheu o caminho vermelho.' },
  { id: 'rato', titulo: 'O rato e o rei', area: 'diccao', modalidade: 'Trava-línguas', nivel: 'iniciante', ppm: DIC,
    instrucao: 'Comece devagar. Só acelere quando todas as palavras saírem inteiras.',
    texto: 'O rato roeu a roupa do rei de Roma. A rainha, com raiva, resolveu remendar.' },
  { id: 'encontros-r', titulo: 'Encontros com R', area: 'diccao', modalidade: 'Encontros consonantais', nivel: 'intermediario', ppm: DIC,
    instrucao: 'Faça as duas consoantes aparecerem: pra, bre, tri, cro, dru, gre, fri.',
    texto: 'Três pratos de trigo para três tigres tristes. O grilo grita na grama fria. Bruna quebrou o prato de cristal e procurou outro na gaveta. O professor escreveu um grande livro sobre criatividade.' },
  { id: 'encontros-l', titulo: 'Encontros com L', area: 'diccao', modalidade: 'Encontros consonantais', nivel: 'intermediario', ppm: DIC,
    instrucao: 'Cuide para o L não virar R. Vá sem pressa: pla, ble, cli, glo, flu.',
    texto: 'A planta floresceu no clube. Cláudia explicou o problema com clareza. O atleta completou a prova e recebeu aplausos. O público aplaudiu a dupla de flautas no planalto.' },
  { id: 'sibilantes', titulo: 'Sossego do S', area: 'diccao', modalidade: 'Trava-línguas', nivel: 'intermediario', ppm: DIC,
    instrucao: 'Deixe o ar sair fino e contínuo, sem apertar os dentes.',
    texto: 'O sapo sossegado saiu cedo da casa de Cecília. Se o sábio soubesse assobiar, assobiaria seis assobios suaves. A princesa acendeu as luzes, dançou na praça e desceu a serra sem pressa.' },
  { id: 'chiado', titulo: 'Chuva, xícara e jeito', area: 'diccao', modalidade: 'Pronúncia de palavras', nivel: 'intermediario', ppm: DIC,
    instrucao: 'Arredonde os lábios e compare os sons de CH e J.',
    texto: 'A chuva encheu a caixa de chá. O jovem gentil achou a chave na gaveta. Na janela, a gata ruge baixinho e o peixe foge. Já é hora de deixar a mochila no chão e ajeitar a roupa suja.' },
  { id: 'leitura-pausada', titulo: 'Leitura com pausas', area: 'diccao', modalidade: 'Leitura progressiva', nivel: 'iniciante', ppm: [100, 150],
    instrucao: 'Pare um instante em cada ponto. Respire antes de recomeçar.',
    texto: 'Respire.\nFale.\nEscute a sua voz.\nEla ocupa o espaço aos poucos.\nCada pausa abre um lugar para a próxima ideia.\nQuando você fala com calma, quem ouve acompanha o caminho.\nE quando a frase termina, o silêncio também conta uma parte da história.' },
  { id: 'constantinopla', titulo: 'Palavras compridas', area: 'diccao', modalidade: 'Leitura progressiva', nivel: 'avancado', ppm: [80, 140],
    instrucao: 'Não corte o meio das palavras. Marque todas as sílabas.',
    texto: 'A responsabilidade da administração é comunicar com transparência. A internacionalização exige planejamento, disponibilidade e desenvolvimento. O paralelepípedo da rua principal foi cuidadosamente recolocado. Inconstitucionalmente é uma palavra extraordinariamente comprida.' },
  { id: 'aranha', titulo: 'A aranha e a rã', area: 'diccao', modalidade: 'Trava-línguas', nivel: 'avancado', ppm: [90, 170],
    instrucao: 'Repita três vezes. Na terceira, experimente ir um pouco mais rápido.',
    texto: 'A aranha arranha a rã. A rã arranha a aranha. Nem a aranha arranha a rã, nem a rã arranha a aranha.' },
  // Locução
  { id: 'institucional', titulo: 'Boas-vindas institucionais', area: 'locucao', modalidade: 'Locução institucional', nivel: 'iniciante', ppm: [115, 155],
    instrucao: 'Tom próximo e seguro, como quem recebe alguém na porta.',
    texto: 'Seja bem-vindo. Aqui, cada projeto começa pela escuta. Há muitos anos trabalhamos para aproximar pessoas, serviços e oportunidades. Nossa equipe está pronta para orientar você em cada etapa. Conte com a gente para construir, juntos, os próximos passos.' },
  { id: 'publicidade-cafe', titulo: 'Anúncio de café', area: 'locucao', modalidade: 'Locução publicitária', nivel: 'intermediario', ppm: [130, 180],
    instrucao: 'Sorria ao falar. Escolha uma palavra de cada frase para destacar.',
    texto: 'Sabe aquele cheiro que acorda a casa inteira? É café fresco, passado na hora. Grãos escolhidos, torra no ponto e um sabor que abraça. Chame a família, puxe a cadeira e aproveite. Porque o melhor momento do dia cabe em uma xícara.' },
  { id: 'narracao-documental', titulo: 'O rio que desenha a cidade', area: 'locucao', modalidade: 'Narração documental', nivel: 'intermediario', ppm: [105, 145],
    instrucao: 'Narre com calma, deixando a imagem aparecer antes da próxima frase.',
    texto: 'Antes das ruas, havia o rio. Ele descia a serra em silêncio, abrindo caminho entre as pedras. Com o tempo, as primeiras casas chegaram perto da água. Vieram as pontes, o mercado e o barulho das manhãs. Hoje, a cidade cresceu. Mas, quando a chuva cai forte, o rio ainda lembra a todos quem chegou primeiro.' },
  { id: 'noticia', titulo: 'Boletim da manhã', area: 'locucao', modalidade: 'Leitura de notícias', nivel: 'intermediario', ppm: [140, 180],
    instrucao: 'Informe sem pressa de terminar. O fim da frase desce.',
    texto: 'Bom dia. A biblioteca municipal reabre hoje, depois de seis meses de reforma. O prédio ganhou rampas, novas salas de leitura e um espaço para crianças. A entrada é gratuita e o atendimento vai das oito da manhã às sete da noite. Segundo a direção, mais de dez mil livros já estão disponíveis para empréstimo.' },
  { id: 'historia', titulo: 'A menina e o farol', area: 'locucao', modalidade: 'Narração de histórias', nivel: 'iniciante', ppm: [105, 155],
    instrucao: 'Mude a voz quando a personagem fala. Vale exagerar.',
    texto: 'Era uma vez uma menina que morava perto de um farol. Toda noite, ela perguntava: quem acende essa luz? A avó sorria e respondia: alguém que espera. Um dia, a menina subiu a escada inteira. Lá em cima, encontrou uma lâmpada, um livro e uma janela enorme. Então entendeu. O farol não esperava os barcos. Ele chamava por eles.' },
  { id: 'radio', titulo: 'Abertura de programa', area: 'locucao', modalidade: 'Locução de rádio', nivel: 'avancado', ppm: [145, 190],
    instrucao: 'Energia alta do começo ao fim, sem gritar.',
    texto: 'Muito boa tarde! Está no ar o seu encontro com a boa música. Hoje tem lançamento, tem clássico e tem pedido do ouvinte. Você que está no trânsito, no trabalho ou preparando o jantar, aumente o volume e fique comigo. A primeira da tarde vem direto dos anos oitenta. Aproveite!' },
  // Oratória
  { id: 'apresentacao-pessoal', titulo: 'Quem é você em um minuto', area: 'oratoria', modalidade: 'Apresentação pessoal', nivel: 'iniciante', ppm: [110, 165],
    instrucao: 'Fale como se conhecesse alguém agora. Um minuto basta.',
    roteiro: ['Seu nome e o que você faz', 'Algo que você gosta de fazer bem', 'O que você procura neste momento'] },
  { id: 'conte-uma-historia', titulo: 'Conte algo que aconteceu', area: 'oratoria', modalidade: 'Comunicação espontânea', nivel: 'iniciante', ppm: [110, 175],
    instrucao: 'Escolha um momento simples do seu dia e conte com começo, meio e fim.',
    roteiro: ['Onde você estava', 'O que mudou de repente', 'Como terminou e o que ficou'] },
  { id: 'apresentar-projeto', titulo: 'Apresente um projeto', area: 'oratoria', modalidade: 'Apresentações profissionais', nivel: 'intermediario', ppm: [110, 160],
    instrucao: 'Dois minutos. Comece pelo problema, não pela solução.',
    roteiro: ['Qual problema existe hoje', 'O que o projeto propõe', 'Um resultado concreto', 'O que você precisa de quem ouve'] },
  { id: 'entrevista', titulo: 'Perguntas de entrevista', area: 'oratoria', modalidade: 'Entrevistas', nivel: 'intermediario', ppm: [110, 165],
    instrucao: 'Responda uma pergunta por vez, com uma pausa antes de cada resposta.',
    roteiro: ['Conte um desafio que você superou no trabalho', 'O que as pessoas costumam elogiar em você?', 'Por que esta vaga interessa a você agora?'] },
  { id: 'discurso', titulo: 'Discurso de abertura', area: 'oratoria', modalidade: 'Discursos', nivel: 'avancado', ppm: [95, 145],
    instrucao: 'Fale para a última fileira. Sustente o silêncio depois das frases importantes.',
    texto: 'Senhoras e senhores, boa noite. Estamos aqui porque alguém, um dia, decidiu começar. Não havia garantia, nem aplauso. Havia uma ideia e a coragem de dizê-la em voz alta. Toda mudança nasce assim: primeiro na voz, depois nas mãos. Por isso, hoje, eu não peço que concordem comigo. Peço que falem. Que perguntem. Que participem. Porque o futuro também se constrói com palavras.' },
  { id: 'improviso', titulo: 'Improviso com três palavras', area: 'oratoria', modalidade: 'Comunicação espontânea', nivel: 'avancado', ppm: [110, 170],
    instrucao: 'Pense por dez segundos e fale por um minuto usando as três palavras.',
    roteiro: ['Janela', 'Coragem', 'Terça-feira'] },
]

export const LIVRE: Exercicio = {
  id: 'livre', titulo: 'Treinamento livre', area: 'livre', modalidade: 'Treinamento livre', nivel: 'iniciante', ppm: [110, 175],
  instrucao: 'Fale sobre qualquer assunto, do seu jeito.',
}
export const textoPersonalizado = (texto: string): Exercicio => ({
  id: 'personalizado', titulo: 'Seu texto', area: 'livre', modalidade: 'Texto personalizado', nivel: 'iniciante', ppm: [110, 165],
  instrucao: 'Leia no seu ritmo.', texto,
})
export const obterExercicio = (id: string) => (id === 'livre' ? LIVRE : EXERCICIOS.find((e) => e.id === id))
export const NOME_NIVEL = { iniciante: 'Iniciante', intermediario: 'Intermediário', avancado: 'Avançado' } as const
export const NOME_AREA = { diccao: 'Dicção', locucao: 'Locução', oratoria: 'Oratória', livre: 'Livre' } as const
