/**
 * Teste de ponta a ponta no Chrome, com o microfone alimentado por amostras de voz.
 * Uso: npm run build && node testes/e2e.mjs
 * Defina CHROME com o caminho do navegador, se necessário.
 */
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { mkdirSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const raiz = fileURLToPath(new URL('..', import.meta.url))
const fotos = path.join(raiz, 'testes/capturas')
mkdirSync(fotos, { recursive: true })
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }
const servidor = createServer(async (q, r) => {
  const p = new URL(q.url, 'http://x').pathname
  if (!p.startsWith('/retorica/')) { r.writeHead(404).end(); return }
  const f = path.join(raiz, 'dist', p.slice(10) || 'index.html')
  try { const d = await readFile(f); r.writeHead(200, { 'content-type': TIPOS[path.extname(f)] ?? 'application/octet-stream' }).end(d) } catch { r.writeHead(404).end() }
}).listen(4179)
const URL_BASE = 'http://localhost:4179/retorica/'
const falhas = []
const conferir = (nome, ok, extra = '') => { console.log(ok ? '  ok   ' : '  FALHA', nome, extra); if (!ok) falhas.push(nome) }

async function abrir({ audio, largura = 390, altura = 844, permitir = true, semMic = false, prep }) {
  const args = ['--autoplay-policy=no-user-gesture-required']
  if (!semMic) args.push('--use-fake-device-for-media-stream', ...(audio ? [`--use-file-for-fake-audio-capture=${path.join(raiz, 'testes/amostras', audio)}.wav%noloop`] : []))
  if (permitir) args.push('--use-fake-ui-for-media-stream')
  const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args })
  const c = await b.newContext({ viewport: { width: largura, height: altura }, deviceScaleFactor: 1.5, locale: 'pt-BR', permissions: permitir ? ['microphone'] : [] })
  const p = await c.newPage()
  p.erros = []
  p.on('pageerror', (e) => p.erros.push(e.message))
  p.on('console', (m) => m.type() === 'error' && p.erros.push(m.text()))
  if (prep) await p.addInitScript(prep)
  await p.goto(URL_BASE)
  p.foto = async (n, full = true) => { await p.waitForTimeout(300); await p.screenshot({ path: path.join(fotos, n + '.png'), fullPage: full }) }
  return { b, c, p }
}
const pref = (x) => `if(!localStorage.getItem('retorica:preferencias'))localStorage.setItem('retorica:preferencias', ${JSON.stringify(JSON.stringify(x))})`
const nota = async (p, n) => (await p.locator('.indicador', { hasText: n }).locator('.valor').innerText()).replace('/100', '').trim()

console.log('1. Leitura completa, transcrição no aparelho (celular)')
{
  const { b, p } = await abrir({ audio: 'normal' })
  await p.waitForTimeout(400); await p.foto('01-inicio-celular')
  await p.click('a[href="#exercicios"]'); await p.foto('02-exercicios-celular')
  await p.evaluate((t) => { location.hash = 'estudio' }, 0); await p.waitForSelector('.painel'); await p.foto('03-estudio-pronto')
  await p.click('a[href="#exercicios"] >> nth=0')
  await p.fill('textarea', 'O rato roeu a roupa do rei de Roma. A rainha, com raiva, resolveu remendar. A comunicação clara começa com uma respiração tranquila e termina com uma ideia bem contada.')
  await p.click('text=Ler no estúdio')
  await p.click('.redondo.principal'); await p.waitForSelector('dialog[open]'); await p.foto('04-escolha', false)
  await p.click('text=Começar a gravar')
  await p.waitForSelector('.gravando.ligado')
  await p.waitForTimeout(9500); await p.foto('05-gravando')
  const t1 = await p.locator('.tempo').innerText()
  await p.waitForTimeout(4000)
  conferir('teleprompter avançou com a voz', (await p.locator('.tele-texto .lida').count()) > 8, String(await p.locator('.tele-texto .lida').count()))
  const inds = await p.locator('.indicador .valor').allInnerTexts()
  conferir('indicadores ao vivo calculados', inds.some((x) => /\d/.test(x)), inds.join(' | '))
  console.log('        tempo', t1, '| orientação:', await p.locator('.orientacao p').innerText())
  await p.click('text=Finalizar')
  await p.waitForSelector('.mapa', { timeout: 60000 }); await p.waitForTimeout(500); await p.foto('06-relatorio-celular')
  const n = {}; for (const x of ['Dicção', 'Clareza', 'Ritmo', 'Entonação']) n[x] = await nota(p, x)
  conferir('relatório com os quatro indicadores', Object.values(n).every((v) => /^\d+$/.test(v)), JSON.stringify(n))
  console.log('        ouvido:', (await p.locator('.transcricao').innerText()).replace(/\s+/g, ' '))
  // Reprodução por palavra.
  const alvo = p.locator('button.palavra', { hasText: 'comunicação' })
  await alvo.click(); await p.waitForTimeout(350)
  const tocando = await p.locator('.palavra.tocando').allInnerTexts()
  conferir('tocar uma palavra leva ao ponto certo', tocando.some((x) => /comunica|^a$/.test(x)), tocando.join())
  await p.waitForTimeout(1500)
  conferir('a reprodução do trecho para sozinha', await p.locator('text=Ouvir gravação').isVisible())
  await p.click('text=Guardar gravação'); await p.waitForSelector('text=A gravação está guardada')
  await p.reload(); await p.waitForSelector('.mapa')
  conferir('gravação guardada volta depois de recarregar', await p.locator('text=Ouvir gravação').isVisible())
  await p.click('a[href="#evolucao"]'); await p.waitForSelector('.meta'); await p.foto('07-evolucao-uma')
  await p.click('a[href="#perfil"]'); await p.waitForSelector('.ajustes'); await p.foto('08-perfil-celular')
  await p.click('text=Apagar tudo'); await p.click('dialog[open] >> text="Apagar"'); await p.waitForSelector('text=Histórico apagado.')
  await p.click('a[href="#evolucao"]'); conferir('apagar tudo limpa o histórico', await p.waitForSelector('text=Fazer a primeira sessão', { timeout: 3000 }).then(() => true, () => false))
  conferir('sem erros no console', p.erros.length === 0, p.erros.join(' | ').slice(0, 300))
  await b.close()
}

console.log('2. Pausa, retomada, fala espontânea e microfone solto (computador)')
{
  const { b, p } = await abrir({ audio: 'vicios', largura: 1360, altura: 900, prep: pref({ motor: 'local' }) + `;const g=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async(c)=>(window.__f=await g(c))` })
  await p.waitForTimeout(400); await p.foto('09-inicio-computador')
  await p.click('text=Iniciar treinamento'); await p.click('.redondo.principal'); await p.waitForSelector('.gravando.ligado')
  await p.waitForTimeout(6000); await p.click('text=Pausar')
  const a = await p.locator('.tempo').innerText(); await p.waitForTimeout(1500)
  conferir('o tempo para na pausa', a === await p.locator('.tempo').innerText(), a)
  await p.click('.redondo.principal'); await p.waitForTimeout(8000); await p.foto('10-estudio-computador')
  await p.click('text=Finalizar'); await p.waitForSelector('.mapa', { timeout: 60000 }); await p.waitForTimeout(400); await p.foto('11-relatorio-computador')
  conferir('microfone desligado ao finalizar', await p.evaluate(() => window.__f.getTracks().every((t) => t.readyState === 'ended')))
  conferir('dicção sem nota na fala livre', (await nota(p, 'Dicção')) === '-')
  conferir('expressões contadas', await p.locator('text=Expressões repetidas').isVisible(), (await p.locator('.comparacao').first().innerText().catch(() => '')).replace(/\s+/g, ' '))
  const dur = await p.evaluate(async () => { const db = await new Promise((r) => { const q = indexedDB.open('retorica'); q.onsuccess = () => r(q.result) }); return new Promise((r) => { const q = db.transaction('sessoes').objectStore('sessoes').getAll(); q.onsuccess = () => r(q.result[0].analise.metricas.duracao) }) })
  conferir('duração exclui a pausa', dur > 12 && dur < 16, dur.toFixed(1))
  // Sair durante a gravação pede confirmação e solta o microfone.
  await p.click('text=Repetir exercício'); await p.click('.redondo.principal'); await p.waitForSelector('.gravando.ligado'); await p.waitForTimeout(800)
  await p.click('nav >> text=Perfil'); await p.waitForSelector('dialog[open]')
  conferir('sair gravando pede confirmação', await p.locator('text=Sua gravação está pausada').isVisible())
  await p.click('text=Descartar e sair'); await p.waitForSelector('.ajustes')
  conferir('microfone solto ao sair', await p.evaluate(() => window.__f.getTracks().every((t) => t.readyState === 'ended')))
  conferir('sem erros no console', p.erros.length === 0, p.erros.join(' | ').slice(0, 300))
  await b.close()
}

console.log('3. Ambiente ruidoso, leitura rápida e leitura com trocas')
for (const [audio, ver] of [['ruido', (n) => n.Dicção === '-' && n.Clareza === '-' && n.Ritmo === '-'], ['rapido', (n) => +n.Ritmo < 75], ['errado', (n) => +n.Dicção < 88]]) {
  const { b, p } = await abrir({ audio, prep: pref({ motor: 'local', textoProprio: 'O rato roeu a roupa do rei de Roma. A rainha, com raiva, resolveu remendar. A comunicação clara começa com uma respiração tranquila e termina com uma ideia bem contada.' }) })
  await p.evaluate(() => { location.hash = 'estudio-personalizado' }); await p.click('.redondo.principal'); await p.waitForSelector('.gravando.ligado'); await p.waitForTimeout(audio === 'rapido' ? 8800 : 12500)
  const o = await p.locator('.orientacao p').innerText()
  await p.click('text=Finalizar'); await p.waitForSelector('.mapa', { timeout: 60000 })
  const n = {}; for (const x of ['Dicção', 'Clareza', 'Ritmo', 'Entonação']) n[x] = await nota(p, x)
  conferir(audio, ver(n), JSON.stringify(n) + ' | ' + o + ' | ' + (await p.locator('.numeros dd').nth(1).innerText()))
  await b.close()
}

console.log('4. Falhas e navegadores limitados')
{
  let x = await abrir({ permitir: false, prep: pref({ motor: 'nenhum' }) + `;navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('x','NotAllowedError')}` })
  await x.p.click('text=Iniciar treinamento'); await x.p.click('.redondo.principal'); await x.p.waitForSelector('.aviso')
  conferir('permissão negada', await x.p.locator('text=O microfone está bloqueado').isVisible()); await x.p.foto('12-negado'); await x.b.close()
  x = await abrir({ semMic: true, prep: pref({ motor: 'nenhum' }) })
  await x.p.click('text=Iniciar treinamento'); await x.p.click('.redondo.principal'); await x.p.waitForSelector('.aviso')
  conferir('sem microfone', await x.p.locator('.aviso h3').innerText() === 'Nenhum microfone encontrado', await x.p.locator('.aviso h3').innerText()); await x.b.close()
  x = await abrir({ prep: `delete window.AudioWorkletNode` })
  await x.p.click('text=Iniciar treinamento')
  conferir('navegador incompatível', await x.p.locator('text=Este navegador não grava áudio').isVisible() && await x.p.locator('.redondo.principal').isDisabled()); await x.b.close()
  x = await abrir({ prep: `delete window.SpeechRecognition; delete window.webkitSpeechRecognition` })
  await x.p.click('text=Iniciar treinamento'); await x.p.click('.redondo.principal')
  conferir('sem reconhecimento nativo, segue com o do aparelho', await x.p.locator('dialog input').nth(1).isDisabled() && await x.p.locator('dialog input').nth(0).isChecked()); await x.b.close()
  // Sem transcrição: acústica continua.
  x = await abrir({ audio: 'normal', prep: pref({ motor: 'nenhum' }) })
  await x.p.click('text=Iniciar treinamento'); await x.p.click('.redondo.principal'); await x.p.waitForTimeout(12500); await x.p.click('text=Finalizar'); await x.p.waitForSelector('.mapa')
  conferir('sem transcrição', /^\d+$/.test(await nota(x.p, 'Ritmo')) && (await nota(x.p, 'Clareza')) === '-', await x.p.locator('.numeros dd').nth(1).innerText()); await x.b.close()
  // Modelo indisponível: a sessão continua.
  x = await abrir({ audio: 'normal', prep: pref({ motor: 'local' }) }); await x.c.route('**/vosk/modelo*', (r) => r.abort())
  await x.p.click('text=Iniciar treinamento'); await x.p.click('.redondo.principal'); await x.p.waitForSelector('.aviso', { timeout: 15000 })
  conferir('queda no download não para a gravação', await x.p.locator('.gravando.ligado').isVisible(), await x.p.locator('.aviso').innerText())
  await x.p.waitForTimeout(6000); await x.p.click('text=Finalizar'); await x.p.waitForSelector('.mapa'); await x.b.close()
  // Microfone desconectado no meio.
  x = await abrir({ audio: 'normal', prep: pref({ motor: 'nenhum' }) + `;const g=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async(c)=>(window.__f=await g(c))` })
  await x.p.click('text=Iniciar treinamento'); await x.p.click('.redondo.principal'); await x.p.waitForTimeout(6000)
  await x.p.evaluate(() => { const t = window.__f.getAudioTracks()[0]; t.dispatchEvent(new Event('ended')) })
  conferir('microfone desconectado pausa e avisa', await x.p.locator('text=foi desconectado').isVisible()); await x.b.close()
}

console.log('5. Sem internet depois da primeira visita')
{
  const { b, c, p } = await abrir({ audio: 'normal', prep: pref({ motor: 'local' }) })
  await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForTimeout(500)
  await p.click('nav >> text=Perfil'); await p.click('text=Baixar agora'); await p.waitForSelector('text=Pronto. A transcrição', { timeout: 60000 }); await p.waitForTimeout(800)
  servidor.closeAllConnections(); await c.setOffline(true); await p.reload()
  await p.click('text=Iniciar treinamento >> nth=0').catch(() => {}); await p.evaluate(() => { location.hash = 'estudio' })
  await p.click('.redondo.principal'); await p.waitForTimeout(9000)
  const t = await p.locator('.transcricao').innerText()
  conferir('abre, grava e transcreve sem conexão', /rato|rainha/.test(t), t.slice(0, 80)); await b.close()
}

console.log('5b. Tela cheia, evolução com várias sessões e poucos estímulos')
{
  const { b, p } = await abrir({ audio: 'normal', prep: pref({ motor: 'local' }) })
  await p.evaluate(() => { location.hash = 'estudio-rato' }); await p.click('.redondo.principal'); await p.waitForSelector('.gravando.ligado')
  await p.click('[aria-label="Tela cheia"]'); await p.waitForTimeout(3500); await p.foto('14-tela-cheia', false)
  conferir('tela cheia segue gravando', await p.locator('.painel.cheia .gravando.ligado').isVisible())
  await p.waitForTimeout(3000); await p.click('text=Finalizar'); await p.waitForSelector('.mapa', { timeout: 60000 })
  // Multiplica a sessão real para conferir gráfico e comparação (somente neste teste).
  await p.evaluate(async () => { const db = await new Promise((r) => { const q = indexedDB.open('retorica'); q.onsuccess = () => r(q.result) }); const st = () => db.transaction('sessoes', 'readwrite').objectStore('sessoes'); const s = await new Promise((r) => { const q = st().getAll(); q.onsuccess = () => r(q.result[0]) }); [61, 70, 66, 78, 84].forEach((v, i) => { const c = structuredClone(s); c.id = 't' + i; c.data -= (6 - i) * 864e5; c.analise.indicadores.ritmo.valor = v; c.analise.metricas.duracao = 200; st().put(c) }) })
  await p.click('a[href="#evolucao"]'); await p.waitForSelector('.grafico'); await p.foto('15-evolucao')
  conferir('comparação entre sessões equivalentes', await p.locator('text=a última e a primeira vez').isVisible())
  await b.close()
}

console.log('5c. Folhas em PDF')
{
  const { b, p } = await abrir({ prep: pref({ motor: 'nenhum', textoProprio: 'Atenção: coração, pão, "aspas" e números 25%. '.repeat(90) }) })
  await p.evaluate(() => { location.hash = 'exercicios' }); await p.waitForSelector('.pdf')
  const n = await p.locator('.pdf').count()
  let certos = 0
  for (let i = 0; i < n; i++) {
    const [d] = await Promise.all([p.waitForEvent('download'), p.locator('.pdf').nth(i).click()])
    await d.saveAs(path.join(fotos, 'pdf', d.suggestedFilename())); certos++
  }
  conferir('um PDF por exercício', certos === 23 && n === 23, `${certos} de ${n}`)
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('text=Baixar em PDF')]); await d.saveAs(path.join(fotos, 'pdf', d.suggestedFilename()))
  await p.foto('16-exercicios-pdf')
  await p.evaluate(() => { location.hash = 'estudio-discurso' }); const [e] = await Promise.all([p.waitForEvent('download'), p.click('text=Baixar em PDF')])
  conferir('PDF pelo estúdio e do texto próprio', e.suggestedFilename() === 'retorica-discurso-de-abertura.pdf' && d.suggestedFilename() === 'retorica-seu-texto.pdf')
  conferir('sem erros no console', p.erros.length === 0, p.erros.join(' | ').slice(0, 300)); await b.close()
}

console.log('6. Larguras')
for (const [w, h] of [[320, 640], [768, 1024], [1920, 1080]]) {
  const { b, p } = await abrir({ largura: w, altura: h })
  for (const t of ['', 'estudio-rato', 'estudio-entrevista', 'exercicios', 'evolucao', 'perfil', 'metricas']) {
    await p.evaluate((x) => { location.hash = x }, t); await p.waitForTimeout(120)
    const sobra = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    if (sobra > 0) conferir(`${w}px ${t || 'inicio'}`, false, `sobra ${sobra}px`)
    if ((w === 768 && t === '') || (w === 320 && t === 'estudio-rato')) await p.foto(`13-${w}-${t || 'inicio'}`)
  }
  conferir(`${w}px sem rolagem lateral`, true); await b.close()
}
servidor.close()
console.log(falhas.length ? `\n${falhas.length} falha(s): ${falhas.join('; ')}` : '\nTudo certo.')
process.exit(falhas.length ? 1 : 0)
