/** Dados locais em IndexedDB. Nada aqui é enviado para fora do aparelho. */
import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { SessaoSalva } from '../dominio/tipos'

interface Esquema extends DBSchema {
  sessoes: { key: string; value: SessaoSalva; indexes: { data: number } }
  gravacoes: { key: string; value: Blob }
}
let banco: Promise<IDBPDatabase<Esquema>> | null = null
const abrir = () => (banco ??= openDB<Esquema>('retorica', 1, {
  upgrade(db) {
    db.createObjectStore('sessoes', { keyPath: 'id' }).createIndex('data', 'data')
    db.createObjectStore('gravacoes')
  },
}).catch((e) => { banco = null; throw e }))

export const listarSessoes = async () => (await (await abrir()).getAllFromIndex('sessoes', 'data')).reverse()
export const obterSessao = async (id: string) => (await abrir()).get('sessoes', id)
export const salvarSessao = async (s: SessaoSalva) => { await (await abrir()).put('sessoes', s) }
export const obterGravacao = async (id: string) => (await abrir()).get('gravacoes', id)

export async function salvarGravacao(id: string, audio: Blob) {
  const t = (await abrir()).transaction(['sessoes', 'gravacoes'], 'readwrite')
  const s = await t.objectStore('sessoes').get(id)
  if (s) await t.objectStore('sessoes').put({ ...s, temAudio: true })
  await t.objectStore('gravacoes').put(audio, id)
  await t.done
}
export async function apagarGravacao(id: string) {
  const t = (await abrir()).transaction(['sessoes', 'gravacoes'], 'readwrite')
  const s = await t.objectStore('sessoes').get(id)
  if (s) await t.objectStore('sessoes').put({ ...s, temAudio: false })
  await t.objectStore('gravacoes').delete(id)
  await t.done
}
export async function apagarSessao(id: string) {
  const t = (await abrir()).transaction(['sessoes', 'gravacoes'], 'readwrite')
  await Promise.all([t.objectStore('sessoes').delete(id), t.objectStore('gravacoes').delete(id), t.done])
}
export async function apagarGravacoes() {
  for (const s of await listarSessoes()) if (s.temAudio) await apagarGravacao(s.id)
}
export async function apagarTranscricoes() {
  const db = await abrir()
  for (const s of await listarSessoes()) await db.put('sessoes', semTranscricao(s))
}
export async function apagarTudo() {
  const t = (await abrir()).transaction(['sessoes', 'gravacoes'], 'readwrite')
  await Promise.all([t.objectStore('sessoes').clear(), t.objectStore('gravacoes').clear(), t.done])
}
/** Mantém apenas números: remove tudo o que revela o que foi dito. */
export const semTranscricao = (s: SessaoSalva): SessaoSalva => ({
  ...s, palavras: [], texto: s.exercicioId === 'personalizado' ? undefined : s.texto,
  analise: {
    ...s.analise, leitura: null, trechos: s.analise.trechos.map((t) => ({ ...t, texto: '' })), metricas: { ...s.analise.metricas, enfases: [] },
    vicios: s.analise.vicios.map((v) => ({ ...v, indices: [] })), sons: s.analise.sons.map((x) => ({ ...x, exemplos: [] })),
  },
})

export async function baixarArquivo(dados: Blob, nome: string) {
  const claude = (window as any).claude
  if (claude?.use) {
    const d = await claude.use('downloads')
    if (d) { await d.save({ filename: nome, data: dados }).catch(() => {}); return }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(dados)
  a.download = nome
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
