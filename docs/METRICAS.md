# Métricas

Código em `src/analise/avaliacao.ts`. Nenhum valor é aleatório ou fixo. Sem base suficiente, o indicador é `null` e a tela mostra o motivo.

## Medidas de base

- **Quadros:** a cada 10 ms, intensidade em dB (janela de 25 ms) e frequência fundamental pelo método YIN, de 65 a 500 Hz.
- **Piso de ruído:** percentil 8 da intensidade da própria gravação.
- **Fala:** quadros acima do piso mais uma margem de 4 a 11 dB. Silêncios menores que 150 ms não separam a fala.
- **Pausa:** silêncio de 250 ms ou mais entre dois trechos de fala.
- **Relação sinal-ruído:** nível da fala menos o piso.

## Dicção

Exige texto de referência, transcrição, seis palavras lidas e 12 dB de sinal-ruído.

O texto e a transcrição são alinhados palavra a palavra, com custo pela proximidade dos sons. Variações como "comer" e "comê" contam como iguais.

| Situação | Peso |
| --- | --- |
| Reconhecida | 1 |
| Som parecido (proximidade de 0,68 ou mais) | 0,9 |
| Diferente, com reconhecimento em dúvida (confiança abaixo de 0,6) | 0,5 |
| Diferente | 0,2 |
| Não ouvida | 0 |
| Não lida (depois do ponto em que a pessoa parou) | Fora da conta |

Palavras de até duas letras têm peso 0,4. Texto repetido várias vezes é detectado.

"Sons para praticar" só aparece com duas ou mais divergências e pelo menos 25% das ocorrências daquele som.

## Clareza

`0,7 x confiança média + 0,3 x proporção de palavras com confiança de 0,7 ou mais`

Exige seis palavras com mais de duas letras e 12 dB de sinal-ruído. É uma medida indireta de inteligibilidade.

## Ritmo

| Parte | Peso | Nota cheia |
| --- | --- | --- |
| Velocidade | 55% | Dentro da referência do exercício |
| Regularidade entre blocos de fala | 25% | Coeficiente de variação de até 0,12 |
| Tempo em pausas (só acima de 12 s) | 20% | Entre 8% e 32% |

Partes sem dados saem da conta e os pesos são redistribuídos. Exige 5 s, 8 palavras e 12 dB de sinal-ruído.

Sem transcrição, a velocidade vem dos picos de intensidade em trechos sonoros. Nas amostras de teste o erro médio foi de cerca de 15%, maior em fala muito rápida.

## Entonação

`0,8 x variação melódica + 0,2 x variação de intensidade`

- Variação melódica: desvio padrão da F0 em semitons, relativo à mediana da pessoa. 1 semitom equivale a 40, 2 a 70 e 3 a 92.
- Variação de intensidade: desvio padrão em dB.

Voz grave ou aguda não altera a nota (há teste automático para isso). Exige 2,5 s de voz sonora e 8 dB de sinal-ruído.

## Expressões de apoio

Conta "né", "tipo", "assim", "então", "é..." alongado, "ahn" e "hum" por posição e contexto. "Um tipo de material" e "até então" não contam. Palavras que estavam no texto de leitura também não.
