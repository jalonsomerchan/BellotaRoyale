import { reconcile } from './conflict'
import Dexie from 'dexie'
import { create } from 'zustand'
import { initializeApp } from 'firebase/app'
import {
  getAuth,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import { starter, cards } from './catalog'
import { Game } from './engine'
export const fresh = () => ({
  decks: [{ name: 'Los de la dehesa', ids: starter }],
  active: 0,
  volume: 0.45,
  motion: true,
  stage: 0,
  challenge: 0,
  wins: 0,
  losses: 0,
  draws: 0,
  seconds: 0,
  streak: 0,
  best: 0,
  trophies: 0,
  waves: 0,
  score: 0,
  survival: 0,
  records: Array<number>(10).fill(0),
  used: cards.map(() => 0),
  history: [] as string[],
})
export type Profile = ReturnType<typeof fresh>
const db = new Dexie('BellotaRoyale')
db.version(1).stores({ data: '' })
export const table = db.table('data')
export const ui = create(() => ({
  p: fresh(),
  page: 'Inicio',
  account: 'Invitado',
  status: '',
  ready: false,
}))
const set = ui.setState
const env = import.meta.env,
  root = env.VITE_API_URL
const auth =
  env.VITE_FIREBASE_API_KEY && root
    ? getAuth(
        initializeApp({
          projectId: 'alonsoftware',
          authDomain: 'alonsoftware.firebaseapp.com',
          apiKey: env.VITE_FIREBASE_API_KEY,
          appId: env.VITE_FIREBASE_APP_ID,
        }),
      )
    : null
let offerImport = false
let owner = 'guest',
  revision = 0,
  dirty = false,
  busy = false,
  epoch = 0
export const matchKey = () => owner + ':game'
export async function resume() {
  const key = matchKey(),
    data = await table.get(key)
  return data && key === matchKey()
    ? (Object.assign(new Game(), data) as Game)
    : null
}
function persist() {
  return table.put({ p: ui.getState().p, revision, dirty }, owner)
}
export function save(p: Profile) {
  dirty = true
  set({ p })
  void persist().then(() => sync())
}
async function request(path: string, body?: unknown) {
  const user = auth?.currentUser
  if (!user || user.uid !== owner) throw Error()
  const response = await fetch(root + path, {
    method: body
      ? path.endsWith('login') || path.endsWith('logout')
        ? 'POST'
        : 'PUT'
      : 'GET',
    headers: {
      Authorization: 'Bearer ' + (await user.getIdToken()),
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(9000),
  })
  if (!response.ok) throw Error(String(response.status))
  return response.json()
}
export async function sync(importGuest = false) {
  if (importGuest) offerImport = true
  if (busy || owner === 'guest' || ui.getState().page === 'Combate') return
  busy = true
  const e = epoch
  try {
    const remote = await request('/bellotaroyale/v1/profile')
    if (epoch !== e || ui.getState().page === 'Combate') return
    const local = { revision, p: ui.getState().p, dirty }
    const next = reconcile<Profile>(local, remote, () =>
      confirm(
        'Hay cambios en otro dispositivo. Aceptar reemplaza la nube por este dispositivo. Cancelar carga la nube y archiva la copia local.',
      ),
    )
    if (local.dirty && !next.dirty) await table.put(local.p, owner + ':backup')
    if (epoch !== e || local.p !== ui.getState().p) return
    set({ p: next.p })
    dirty = next.dirty
    revision = next.revision
    if (offerImport) {
      offerImport = false
      const guest = await table.get('guest')
      if (epoch !== e) return
      if (
        guest?.dirty &&
        confirm(
          '¿Importar el progreso invitado? Sustituirá el de la cuenta. Se conservará una copia local anterior.',
        )
      ) {
        await table.put(ui.getState().p, owner + ':backup')
        if (epoch !== e) return
        set({ p: guest.p })
        dirty = true
      }
    }
    await persist()
    if (epoch !== e) return
    if (dirty) {
      const profile = ui.getState().p
      const r = await request('/bellotaroyale/v1/profile', {
        revision,
        profile,
      })
      if (epoch !== e) return
      revision = r.revision
      dirty = profile !== ui.getState().p
      await persist()
    }
    set({ status: dirty ? 'Pendiente' : 'Sincronizado' })
  } catch {
    if (epoch === e) set({ status: 'Pendiente de sincronizar' })
  } finally {
    busy = false
  }
}
async function load(uid = 'guest', name = 'Invitado') {
  const current = ++epoch
  owner = uid
  offerImport = false
  set({ ready: false, page: 'Inicio' })
  const cached = await table.get(uid)
  if (epoch !== current) return
  revision = cached?.revision ?? 0
  dirty = cached?.dirty ?? false
  set({ ready: true, account: name, p: cached?.p ?? fresh(), status: '' })
}
export async function restore() {
  const e = epoch,
    stored = await table.get(owner + ':backup')
  if (e !== epoch) return
  if (!stored) return alert('No hay copia archivada en este dispositivo.')
  if (
    confirm(
      '¿Recuperar la copia archivada? Sustituirá el progreso actual y se sincronizará.',
    )
  )
    save(stored)
}
export async function login() {
  if (!auth)
    return alert(
      'Falta configurar Firebase y la URL de AlonAPI en el despliegue.',
    )
  try {
    if (auth.currentUser) {
      await request('/alonapi/v1/auth/logout', {}).catch(() => {})
      await signOut(auth)
    } else await signInWithPopup(auth, new GoogleAuthProvider())
  } catch {
    alert('No se pudo completar el acceso con Google.')
  }
}
export function boot() {
  let initial = true
  if (auth)
    onAuthStateChanged(auth, async (user) => {
      if (ui.getState().page === 'Combate') {
        location.reload()
        return
      }
      await load(user?.uid, user?.displayName ?? (user ? 'Google' : 'Invitado'))
      const first = initial
      initial = false
      if (user) {
        if (!first) await request('/alonapi/v1/auth/login', {}).catch(() => {})
        await sync(!first)
        if (offerImport && !busy) await sync()
      }
    })
  else void load()
  window.addEventListener('online', () => void sync())
  setInterval(() => void sync(), 30000)
}
