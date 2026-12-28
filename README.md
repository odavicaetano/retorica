# Retórica

Estúdio digital de voz e comunicação. Treina dicção, locução e oratória usando o microfone do celular ou do computador, com gravação, transcrição em português brasileiro e análise calculada a partir do áudio real.

Funciona sem cadastro, sem servidor e sem API paga. Na configuração recomendada, o áudio não sai do aparelho.

## Publicar no GitHub Pages

1. Crie um repositório e envie todo o conteúdo desta pasta para a branch `main`.
2. No GitHub, abra **Settings > Pages** e, em **Source**, escolha **GitHub Actions**.
3. O fluxo `.github/workflows/publicar.yml` testa, compila e publica. O endereço aparece na aba **Actions**.

Sem compilar: envie o conteúdo do pacote `retorica-site-pronto` para um repositório e, em **Settings > Pages**, escolha **Deploy from a branch**.

A prévia do WhatsApp usa `public/compartilhar.jpg` e os endereços completos em `index.html`. Se o site mudar de endereço, atualize as linhas `og:url`, `og:image` e `canonical`.

O microfone só funciona em `https` (o GitHub Pages já oferece) ou em `localhost`. Abrir o `index.html` com dois cliques não funciona.

## Rodar no computador

Requer Node.js 22.12 ou mais recente.

```bash
npm install
npm run dev       # desenvolvimento
npm run build     # gera a pasta dist
npm run preview   # serve a pasta dist
npm test          # testes das análises
npm run e2e       # teste completo no Chrome (use CHROME=/caminho/do/chrome se preciso)
```

## O que está implementado

| Área | Situação |
| --- | --- |
| Captação, gravação, pausa, retomada, descarte e reprodução | Sim |
| Onda sonora e volume lidos do microfone | Sim |
| Transcrição no aparelho (Vosk), com tempo e confiança por palavra | Sim |
| Transcrição do navegador (Web Speech API), só com escolha da pessoa | Sim, tempo aproximado |
| Dicção, clareza, ritmo e entonação, ao vivo e no relatório | Sim, ver `docs/METRICAS.md` |
| Expressões de apoio e palavras repetidas | Sim. "Ahn" e "hum" podem escapar |
| Orientações durante a gravação | Sim, com quatro frequências |
| Teleprompter por voz, automático ou manual, com tela cheia | Sim |
| 23 exercícios em três níveis, treino livre e texto próprio | Sim |
| Folha de treino em PDF, em cada exercício e no texto próprio | Sim, gerada no aparelho |
| Relatório, histórico, metas e comparação entre sessões | Sim, em IndexedDB |
| Uso sem internet e instalação (PWA) | Sim, depois da primeira visita |
| Avaliação fonema a fonema direto no áudio | Não. Depende de serviço externo, ver `docs/ARQUITETURA.md` |

## Compatibilidade

| Navegador | Situação |
| --- | --- |
| Chrome para computador | Testado de ponta a ponta com áudio |
| Edge, Safari, Firefox, Android e iOS | Compatíveis por projeto. **Ainda precisam de teste em aparelho real** |

Cuidados conhecidos:

- **iPhone e iPad:** a tela cheia ocupa a janela, sem esconder a barra do navegador. Trocar de aplicativo pausa a gravação.
- **Android com transcrição do navegador:** alguns aparelhos não deixam gravar e transcrever ao mesmo tempo. Use a transcrição no aparelho.
- **Aparelhos antigos:** a transcrição pode atrasar em relação à fala. Nada se perde, a fila termina ao finalizar.
- **Limpeza do navegador:** o iOS pode apagar dados de sites pouco usados. Instalar na tela de início reduz o risco.

## Limitações

- O modelo local é compacto. Ele erra nomes próprios, palavras raras e alguns sotaques. Por isso o relatório fala em "ouvida de outra forma", não em erro.
- As referências de velocidade são editoriais, não normas científicas, e podem ser ajustadas em Perfil.
- Os testes automáticos usam voz sintética em português. Vale validar com vozes, idades e sotaques variados antes de uma divulgação ampla.
- Sessões param em 30 minutos.
- Ferramenta educativa. Não faz diagnóstico nem substitui um fonoaudiólogo.

## Privacidade

- Transcrição no aparelho: o áudio é processado no navegador e não é enviado.
- Transcrição do navegador: o áudio pode ir para a empresa do navegador. A tela avisa antes.
- A gravação fica só na memória até a pessoa escolher guardar.
- Em Perfil dá para apagar gravações, transcrições ou tudo, e baixar os próprios dados.
- O microfone é desligado ao finalizar, descartar ou sair do estúdio.

## Créditos e licenças

- [vosk-browser](https://github.com/ccoreilly/vosk-browser) e modelo `vosk-model-small-pt-0.3`, da Alpha Cephei. Apache 2.0, cópia em `public/vosk`.
- Fonte Manrope, SIL Open Font License.
- React, jsPDF, Vite, idb e vite-plugin-pwa, licenças de código aberto.
- Amostras de teste geradas com a voz Faber do Piper (CC0).
- A logomarca Retórica pertence ao seu titular.
