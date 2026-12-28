# Arquitetura

```
src/
  audio/         captação do microfone e conversão para 16 kHz
  analise/       acústica, indicadores, expressões e textos do relatório
  transcricao/   contrato comum, motor local (Vosk) e motor do navegador
  fonetica/      sons do português, alinhamento com o texto e teleprompter por voz
  orientacao/    regras e intervalos das mensagens ao vivo
  sessao/        coordena uma gravação do começo ao fim
  armazenamento/ IndexedDB e preferências
  dados/         exercícios
  componentes/   telas/   interface
public/vosk/     reconhecedor e modelo em quatro partes
```

Análise acústica, transcrição e avaliação fonética não dependem uma da outra. Se a transcrição falhar, a gravação e a análise acústica continuam.

## Escolha do reconhecimento de fala

| Opção | Privacidade | Custo | Tempo por palavra | Decisão |
| --- | --- | --- | --- | --- |
| Vosk no navegador | No aparelho | Zero | Exato, com confiança | **Padrão.** 32 MB, ao vivo, funciona offline |
| Web Speech API | Depende do navegador | Zero | Não informa | **Opcional**, com aviso |
| Whisper no navegador | No aparelho | Zero | Aproximado | Não incluído. Processa em blocos, o que prejudica o acompanhamento ao vivo, e pesa mais em celulares |
| Whisper ou outro serviço em nuvem | Envia áudio | Por uso | Sim | Não incluído. Exige servidor para proteger a chave |

A Web Speech API ganhou uma opção de processamento local (`processLocally`), ainda experimental. Vale reavaliar quando houver suporte amplo a português.

## Avaliação fonética avançada (opcional, não incluída)

O Azure Speech oferece avaliação de pronúncia com notas por palavra e fonema. Confirme na documentação da Microsoft quais recursos estão disponíveis para `pt-BR` e o preço atual antes de contratar.

Para integrar:

1. Crie uma função de servidor (Cloudflare Workers, Supabase Edge Functions ou similar) que guarde a chave e emita um token de curta duração. **Nunca coloque a chave no código do site.**
2. Implemente `MotorTranscricao` (`src/transcricao/motor.ts`) para o serviço.
3. Peça consentimento antes de enviar o áudio, como já ocorre com a transcrição do navegador.

## Modelo local

`public/vosk/vosk-worker.js` é o worker original do vosk-browser 0.0.8 com um cabeçalho que junta as partes do modelo e informa o progresso. As partes têm menos de 10 MB para caber no envio pelo site do GitHub. O modelo fica em IndexedDB depois do primeiro uso.

O worker usa WebAssembly e `new Function`. Se o site tiver uma política de segurança de conteúdo, ela precisa permitir `'unsafe-eval'` e workers do próprio domínio.
