export function Metricas() {
  return (
    <>
      <div className="cabeca"><h1>Como calculamos</h1><p className="suave">Todo número vem da sua gravação. Quando falta base para calcular, o indicador fica sem nota e diz o motivo.</p></div>
      <div className="artigo">
        <section><h2>Dicção</h2>
          <p>Só existe em exercícios com texto. Comparamos cada palavra esperada com a palavra ouvida, pelos sons e não pela escrita.</p>
          <ul><li>Palavra reconhecida vale 1. Som parecido vale 0,9, para não punir sotaque.</li><li>Palavra ouvida de outra forma vale 0,2, ou 0,5 quando o próprio reconhecimento estava em dúvida.</li><li>Palavra não ouvida vale 0. O que você não chegou a ler fica fora da conta.</li><li>Palavras de até duas letras pesam menos.</li></ul>
          <p>O reconhecimento erra. Por isso, uma diferença é um convite para ouvir de novo, não uma prova de erro. A comparação de sons usa regras do português a partir do texto reconhecido, não mede cada fonema direto no áudio.</p></section>
        <section><h2>Clareza</h2>
          <p>Usa a confiança que o reconhecimento teve em cada palavra: 70% da média e 30% da proporção de palavras com confiança de 0,7 ou mais. É uma medida indireta de quanto sua fala é fácil de entender.</p></section>
        <section><h2>Ritmo</h2>
          <ul><li>Velocidade em palavras por minuto, do começo ao fim da fala, comparada com a referência do exercício (55%).</li><li>Regularidade entre um trecho e outro (25%).</li><li>Parte do tempo em pausas de 0,25 s ou mais. Entre 8% e 32% recebe a nota cheia (20%).</li></ul>
          <p>Sem transcrição, estimamos a velocidade contando as sílabas pelo som, com margem de erro em torno de 15%, maior em falas muito rápidas. As referências são editoriais e você pode ajustá-las em Perfil.</p></section>
        <section><h2>Entonação</h2>
          <p>Mede quanto a melodia da sua voz variou, em semitons, em relação ao seu próprio tom médio (80%), e a variação de intensidade (20%). Voz grave ou aguda não muda a nota. Um número baixo descreve uma fala mais estável, não uma fala errada.</p></section>
        <section><h2>Ruído do ambiente</h2>
          <p>Medimos a distância entre sua voz e o ruído de fundo. Abaixo de 12 decibéis, dicção, clareza e ritmo ficam sem nota. Abaixo de 8, a entonação também.</p></section>
        <section><h2>O que a Retórica não faz</h2>
          <p>Não faz diagnóstico, não avalia a saúde da voz e não substitui um fonoaudiólogo. Hesitações como "ahn" e "hum" podem escapar, porque o reconhecimento costuma ignorá-las.</p></section>
        <div><a className="botao cheio" href="#estudio">Ir para o estúdio</a></div>
      </div>
    </>
  )
}
