import { expect, test } from 'vitest'
import { cards, starter, challenges } from './catalog'
import { Game, step } from './engine'
import { levels } from './ai'
function setup() {
  const g = new Game()
  g.ai = false
  return g
}
for (const c of cards)
  test(c.name, () => {
    const g = setup()
    g.decks[0] = [
      c.id,
      ...cards
        .map((x) => x.id)
        .filter((i) => i !== c.id)
        .slice(0, 11),
    ]
    g.spawn(0, 1, 60)
    g.spawn(2, 0, 40)
    g.hp[0] -= 600
    const next = g.decks[0][5]
    g.energy[0] = 0
    expect(g.play(0)).toBeTruthy()
    expect(g.lastPlayed).toEqual([null, null])
    g.energy[0] = 8
    expect(g.play(0)).toBe('')
    expect(g.lastPlayed).toEqual([c.id, null])
    expect(g.energy[0]).toBe(c.skill === 'Recargar' ? 10 : 8 - c.cost)
    expect(g.decks[0][4]).toBe(next)
    expect(g.decks[0].at(-1)).toBe(c.id)
    if (c.hp) expect(g.units.slice(2)).toHaveLength(c.count)
    for (let i = 0; i < 400; i++) g.tick()
    expect(
      g.units.every((u) => Number.isFinite(u.hp) && u.x >= 0 && u.x <= 100),
    ).toBe(true)
  })
test('sin blanco, área y aire', () => {
  const g = setup()
  expect(g.play(4)).toBeTruthy()
  expect(g.energy[0]).toBe(6)
  for (const x of [25, 75, 77]) g.spawn(1, 1, x)
  g.play(4)
  expect(g.units.map((u) => u.hp)).toEqual([210, 95, 95])
  g.spawn(4, 0, 25)
  g.tick()
  expect(g.units[0].hp).toBe(210)
})
test('regeneración, prórroga, muerte súbita y empate', () => {
  const g = setup()
  g.tick()
  expect(g.energy[0]).toBeCloseTo(6 + step / 2.5)
  g.time = 120
  expect(g.rate).toBe(2)
  g.time = 180
  g.tick()
  expect(g.result).toBe('')
  const saved = Object.assign(new Game(), JSON.parse(JSON.stringify(g)))
  saved.hp[1]--
  saved.tick()
  expect(saved.result).toBe('Victoria')
  g.time = 210
  g.tick()
  expect(g.result).toBe('Empate')
})
test('combate y destrucción', () => {
  const g = setup()
  g.hp[0] = 1
  g.spawn(0, 1, 2)
  g.tick()
  expect(g.result).toBe('Derrota')
})
test('IA reproducible y sin bonificaciones', () => {
  expect(new Set(levels.map((v) => v.reaction)).size).toBe(10)
  for (let i = 0; i < 10; i++) {
    const a = new Game(starter, 0, 0, i),
      b = new Game(starter, 0, 0, i)
    expect(a.energy[0]).toBe(a.energy[1])
    for (let j = 0; j < 800; j++) {
      a.tick()
      b.tick()
    }
    expect(a).toEqual(b)
  }
})
test('20 desafíos distintos con mazos válidos', () => {
  expect(new Set(challenges.map((c) => c.rules.join())).size).toBe(20)
  challenges.forEach((_, i) =>
    new Game(starter, 3, 0, 0, i).decks.forEach((d) =>
      expect(new Set(d).size).toBe(12),
    ),
  )
})
import { reconcile } from './conflict'
test('sincronización limpia, cambios pendientes y resolución explícita', () => {
  const remote = { revision: 2, profile: 'nube' },
    local = { revision: 1, p: 'local', dirty: true }
  expect(reconcile(local, remote, () => true)).toEqual({
    ...local,
    revision: 2,
  })
  expect(reconcile(local, remote, () => false)).toEqual({
    revision: 2,
    p: 'nube',
    dirty: false,
  })
  expect(reconcile({ ...local, dirty: false }, remote, () => true).p).toBe(
    'nube',
  )
  expect(reconcile(local, { ...remote, revision: 1 }, () => false)).toBe(local)
})
test('un generador no supera su límite y no reemplaza edificios', () => {
  const g = setup()
  g.decks[0] = [39, 13, 15, 37, 12]
  g.energy[0] = 10
  for (let i = 0; i < 3; i++) {
    g.energy[0] = 10
    expect(g.play(i)).toBe('')
  }
  g.energy[0] = 10
  expect(g.play(0)).toBe('Sin solar libre')
  for (let i = 0; i < 850; i++) g.tick()
  expect(g.units.every((u) => cards[u.id].speed)).toBe(true)
  expect(g.energy[0]).toBe(10)
})
test('escudo y carga se consumen al impactar', () => {
  const g = setup()
  g.spawn(7, 0, 49)
  g.spawn(28, 1, 51)
  g.tick()
  expect(g.units[1].shield).toBe(116)
  expect(g.units[0].first).toBe(false)
})
test('proyectil retardado y curación prioritaria', () => {
  const g = setup()
  g.spawn(2, 0, 40)
  g.spawn(0, 1, 55)
  g.tick()
  expect(g.units[1].hp).toBe(890)
  for (let i = 0; i < 7; i++) g.tick()
  expect(g.units[1].hp).toBe(839)
  g.spawn(30, 0, 39)
  g.units[0].hp = 30
  g.tick()
  expect(g.units[0].hp).toBe(103)
})
test('una partida recuperada conserva el azar y los tiempos de impacto', () => {
  const g = new Game()
  g.play(0)
  for (let i = 0; i < 500; i++) g.tick()
  const loaded = Object.assign(new Game(), JSON.parse(JSON.stringify(g)))
  for (let i = 0; i < 600; i++) {
    g.tick()
    loaded.tick()
  }
  expect(loaded).toEqual(g)
})
test('40 combates reproducibles con rivales diferentes y final válido', () => {
  const decks = new Set<string>()
  for (let stage = 0; stage < 40; stage++) {
    const g = new Game(
      starter,
      1,
      Math.floor(stage / 5),
      Math.floor(stage / 4),
      stage,
      stage + 123,
      stage % 5,
    )
    decks.add(g.decks[1].join())
    for (let i = 0; i < 4201 && !g.result; i++) {
      if (i % 10 === 0)
        for (let slot = 0; slot < 5; slot++) if (!g.play(slot)) break
      g.tick()
    }
    expect(['Victoria', 'Derrota', 'Empate']).toContain(g.result)
    expect(g.energy.every((v) => v >= 0 && v <= 10)).toBe(true)
    expect(g.units.length).toBeLessThanOrEqual(100)
  }
  expect(decks.size).toBe(40)
})
test('supervivencia no concluye al minuto tres', () => {
  const g = new Game(starter, 2)
  g.time = 180
  g.tick()
  expect(g.result).toBe('')
  expect(g.wave).toBe(1)
})

test('última carta de cada lado: solo jugadas válidas y sin confundir invocaciones', () => {
  const g = setup()
  expect(g.lastPlayed).toEqual([null, null])
  g.decks = [
    [0, 2, 11, 1, 3],
    [2, 3, 0, 1, 4],
  ]
  expect(g.play(0)).toBe('')
  expect(g.lastPlayed).toEqual([0, null])
  expect(g.play(0, 1)).toBe('')
  expect(g.lastPlayed).toEqual([0, 2])
  g.energy[0] = 0
  expect(g.play(0)).toBeTruthy()
  expect(g.lastPlayed).toEqual([0, 2])
  g.spawn(5, 1, 50)
  expect(g.lastPlayed).toEqual([0, 2])
  g.energy[0] = 10
  expect(g.play(0)).toBe('')
  expect(g.lastPlayed).toEqual([2, 2])
  const loaded = Object.assign(new Game(), JSON.parse(JSON.stringify(g)))
  expect(loaded.lastPlayed).toEqual([2, 2])
  const legacy = JSON.parse(JSON.stringify(g))
  delete legacy.lastPlayed
  expect(Object.assign(new Game(), legacy).lastPlayed).toEqual([null, null])
  expect(new Game().lastPlayed).toEqual([null, null])
})

test('la IA real registra su última carta y las oleadas no fingen jugadas', () => {
  const g = new Game()
  for (let i = 0; i < 400 && g.lastPlayed[1] === null; i++) g.tick()
  expect(g.lastPlayed[0]).toBeNull()
  expect(g.lastPlayed[1]).not.toBeNull()
  const wave = new Game(starter, 2)
  wave.tick()
  expect(wave.units.length).toBeGreaterThan(0)
  expect(wave.lastPlayed).toEqual([null, null])
})
