import { cards, starter, challenges, animals } from './catalog'
import { decide } from './ai'
export const step = 0.05
export function unit(
  id: number,
  side: number,
  x: number,
  key: number,
  time: number,
) {
  const c = cards[id]
  return {
    id,
    side,
    x,
    key,
    born: time,
    hp: c.hp,
    max: c.hp,
    cd: 0,
    shield: c.skill === 'Escudo' ? c.power : 0,
    first: true,
    slow: 0,
    freeze: 0,
    weak: 0,
    boost: 0,
    fast: 0,
    hit: 0,
    attack: 0,
    mini: false,
    lane: (key % 5) - 2,
    until:
      !c.speed || (c.skill === 'Carga' && c.duration) ? time + c.duration : 1e9,
  }
}
export type Unit = ReturnType<typeof unit>
const clamp = (x: number) => Math.max(0, Math.min(100, x))
type Shot = {
  lane: number
  from: number
  to: number
  side: number
  key: number
  damage: number
  radius: number
  end: number
}
export class Game {
  lesson = 0
  time = 0
  seed = 1
  mode = 0
  arena = 0
  level = 0
  style = 0
  stage = 0
  rules: string[] = []
  decks: number[][] = []
  energy = [6, 6]
  max = 2600
  hp = [2600, 2600]
  units: Unit[] = []
  uid = 0
  think = 2
  result = ''
  used = cards.map(() => 0)
  lastPlayed: [number | null, number | null] = [null, null]
  wave = 0
  next = 0
  speed = 1
  ai = true
  fx: { x: number; lane: number; text: string; time: number; id: number }[] = []
  zones: {
    side: number
    x: number
    key: number
    id: number
    next: number
    left: number
  }[] = []
  shots: Shot[] = []
  spareShots: Shot[] = []
  launch(
    lane: number,
    from: number,
    to: number,
    key: number,
    damage: number,
    radius: number,
    side: number,
    end: number,
  ) {
    const shot = this.spareShots.pop() ?? ({} as Shot)
    shot.lane = lane
    shot.from = from
    shot.to = to
    shot.key = key
    shot.damage = damage
    shot.radius = radius
    shot.side = side
    shot.end = end
    this.shots.push(shot)
  }
  constructor(
    deck = starter,
    mode = 0,
    arena = 0,
    level = 0,
    stage = 0,
    seed = 1,
    style = 0,
  ) {
    Object.assign(this, { mode, arena, level, stage, seed, style })
    if (mode === 3) this.rules = challenges[stage].rules
    const pick = (ids: number[]) =>
      ids
        .map((id) => ({ id, r: this.random() }))
        .sort((a, b) => a.r - b.r)
        .slice(0, 12)
        .map((v) => v.id)
    const pool = cards.filter((c) => !this.has('sin') || c.hp).map((c) => c.id)
    const build = (ids: number[]) =>
      this.has('animal')
        ? [...animals]
        : this.has('roma')
          ? [5, 28, 33, 34, 35, 27, 10, 37, 29, 30, 17, 46]
          : this.has('azar')
            ? pick(pool)
            : [
                ...new Set([...ids.filter((i) => pool.includes(i)), ...pool]),
              ].slice(0, 12)
    const rival = pick(pool)
    if (rival.filter((id) => cards[id].speed && cards[id].damage).length < 4) {
      const attackers = pool.filter(
        (id) => cards[id].speed && cards[id].damage && !rival.includes(id),
      )
      for (
        let i = 0;
        i < rival.length &&
        attackers.length &&
        rival.filter((id) => cards[id].speed && cards[id].damage).length < 4;
        i++
      )
        if (!cards[rival[i]].speed) rival[i] = attackers.pop()!
    }
    this.decks = [build(deck), build(rival)]
    this.max = this.has('débil') ? 1200 : this.has('fuerte') ? 4200 : 2600
    this.hp = [this.max, this.max]
  }
  setLesson(value: number) {
    this.lesson = value
  }
  setSpeed(value: number) {
    this.speed = value
  }
  has(r: string) {
    return this.rules.includes(r)
  }
  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  cost(id: number) {
    return Math.max(
      1,
      cards[id].cost - Number(this.has('oferta') && !!cards[id].speed),
    )
  }
  get rate() {
    return (
      (this.has('doble') ? 2 : this.has('lento') ? 0.65 : 1) *
      (this.time >= 120 && this.mode !== 2 ? 2 : 1)
    )
  }
  effect(x: number, text: string, lane = 0, id = -1) {
    this.fx.push({ x, text, time: this.time, lane, id })
  }
  spawn(id: number, s: number, x: number, mini = false) {
    if (this.units.filter((u) => u.side === s).length >= 50) return
    const u = unit(id, s, x, ++this.uid, this.time)
    if (mini) {
      u.mini = true
      u.max = u.hp = 95
      u.shield = 0
      u.until = this.time + 15
    }
    this.units.push(u)
  }
  hurt(u: Unit, n: number) {
    if (
      n > 0 &&
      this.units.some(
        (v) =>
          v.hp > 0 &&
          v.side === u.side &&
          v !== u &&
          cards[v.id].skill === 'Proteger' &&
          Math.abs(v.x - u.x) < 12,
      )
    )
      n = Math.round(n * 0.65)
    const block = Math.min(u.shield, Math.max(0, n))
    u.shield -= block
    u.hp = Math.min(u.max, u.hp - n + block)
    u.hit = this.time + 0.16
    this.effect(u.x, n < 0 ? '+' + -n : '−' + n, u.lane)
  }
  play(i: number, s = 0) {
    const deck = this.decks[s],
      id = deck[i],
      c = cards[id],
      dir = s ? -1 : 1,
      base = s * 100,
      t = this.time
    if (!c || i < 0 || i > 4 || this.result) return 'Carta no disponible'
    const price = this.cost(id)
    if (this.energy[s] < price) return '¡Faltan bellotas!'
    const none = 'Sin objetivo válido'
    if (c.hp) {
      if (this.units.filter((u) => u.side === s).length + c.count > 50)
        return 'Campo lleno'
      const slot = [19, 10, 29]
        .map((d) => base + dir * d)
        .find((x) => !this.units.some((u) => !cards[u.id].speed && u.x === x))
      if (!c.speed && slot === undefined) return 'Sin solar libre'
      for (let j = 0; j < c.count; j++)
        this.spawn(id, s, c.speed ? base + dir * (5 - j) : slot!)
    } else if (c.skill === 'Recargar') {
      if (this.energy[s] >= 9) return none
      this.energy[s] = Math.min(10 + price, this.energy[s] + c.power)
      this.effect(base, '+' + (c.power - price), 0, id)
    } else if (c.skill === 'Reparar') {
      if (this.hp[s] >= this.max) return none
      this.hp[s] = Math.min(this.max, this.hp[s] + c.power)
      this.effect(base, '+' + c.power)
    } else {
      const ally = c.targets === 'Aliados'
      const list = this.units.filter(
        (u) =>
          u.hp > 0 &&
          (u.side === s) === ally &&
          (!(ally || ['Empujar', 'Ralentizar', 'Congelar'].includes(c.skill)) ||
            cards[u.id].speed) &&
          (!['Debilitar', 'Potenciar'].includes(c.skill) || cards[u.id].damage),
      )
      if (!list.length) return none
      const group = (x: number) =>
        list.filter((v) => Math.abs(v.x - x) <= c.range)
      const score = (u: Unit) =>
        group(u.x).reduce(
          (a, v) =>
            a +
            (c.damage
              ? Math.min(v.hp, c.damage * (c.delay ? c.duration : 1))
              : cards[v.id].damage + 10),
          0,
        )
      const center = list.sort((a, b) => score(b) - score(a))[0]
      this.effect(center.x, '', 0, id)
      if (c.delay)
        this.zones.push({
          side: s,
          x: center.x,
          key: c.range ? -1 : center.key,
          id,
          next: t,
          left: c.duration,
        })
      else
        for (const v of group(center.x)) {
          if (c.damage) this.hurt(v, c.damage)
          switch (c.skill) {
            case 'Acelerar':
              v.fast = t + c.duration
              break
            case 'Potenciar':
              v.boost = t + c.duration
              break
            case 'Congelar':
              v.freeze = t + c.duration
              break
            case 'Debilitar':
              v.weak = t + c.duration
              break
            case 'Ralentizar':
              v.slow = t + c.duration
              break
            case 'Empujar':
              v.x = clamp(v.x + dir * c.power)
          }
        }
    }
    this.energy[s] -= price
    deck.push(...deck.splice(i, 1))
    if (!s) this.used[id]++
    this.lastPlayed[s] = id
    return ''
  }
  strike(s: number, key: number, n: number, radius: number) {
    if (!key) {
      if (this.mode === 2 && !s) return
      this.hp[1 - s] = Math.max(0, this.hp[1 - s] - n)
      this.effect((1 - s) * 100, '−' + n)
      return
    }
    const target = this.units.find((u) => u.key === key)
    if (target)
      for (const v of this.units)
        if (
          v === target ||
          (radius &&
            v.side !== s &&
            !cards[v.id].air &&
            Math.abs(target.x - v.x) <= radius)
        )
          this.hurt(v, n)
  }
  act(u: Unit) {
    const t = this.time,
      c = cards[u.id],
      s = u.side,
      d = s ? -1 : 1,
      dist = (v: Unit) => Math.abs(u.x - v.x),
      goal = s ? 0 : 100
    if (u.hp <= 0 || u.freeze > t || t >= u.until) return
    const skill = u.mini ? '' : c.skill
    u.cd -= step
    if (['Cosecha', 'Lechones', 'Guardias', 'Abejas'].includes(skill)) {
      if (u.cd <= 0) {
        u.cd = c.delay
        if (skill === 'Cosecha') {
          if (t - u.born > 1) this.energy[s] = Math.min(10, this.energy[s] + 1)
        } else
          for (let i = 0; i < (skill === 'Abejas' ? 3 : 1); i++)
            this.spawn(c.power, s, u.x + i * d, true)
      }
      return
    }
    if (skill === 'Freno' || skill === 'Ritmo')
      for (const v of this.units)
        if (dist(v) < c.range) {
          if (skill === 'Freno' && v.side !== s) v.slow = t + 0.2
          if (skill === 'Ritmo' && v.side === s) v.fast = t + 1
        }
    if (skill === 'Sanar') {
      const v = this.units
        .filter(
          (v) =>
            v.side === s &&
            v !== u &&
            cards[v.id].speed &&
            dist(v) <= c.range &&
            v.hp > 0 &&
            v.hp < v.max,
        )
        .sort((a, b) => a.hp / a.max - b.hp / b.max)[0]
      if (v) {
        if (u.cd <= 0) {
          this.hurt(v, -c.power)
          u.cd = c.delay
        }
        return
      }
    }
    if (!c.damage && !c.speed) return
    let target: Unit | undefined,
      best = Infinity
    for (const v of this.units) {
      const b = cards[v.id]
      if (
        v.side === s ||
        v.hp <= 0 ||
        (b.air && c.targets === 'Tierra') ||
        (c.targets === 'Edificios' && b.speed)
      )
        continue
      const distance = dist(v)
      if (distance > c.range) continue
      const score =
        b.skill === 'Provocar' && t - v.born < b.duration ? -1 : distance
      if (score < best) {
        best = score
        target = v
      }
    }
    if (skill === 'Salto' && target && u.first) {
      u.x = clamp(target.x + d * c.power)
      u.first = false
      return
    }
    if (c.damage && (target || Math.abs(goal - u.x) <= c.range)) {
      if (u.cd > 0) return
      u.attack = t + 0.22
      u.cd = c.delay
      let n = Math.round(
        c.damage *
          (u.mini ? 0.45 : 1) *
          (u.weak > t ? 0.5 : 1) *
          (u.boost > t ? 1.5 : 1),
      )
      if (u.first && skill === 'Carga') n += c.power
      if (u.first && skill === 'Embestida' && target && cards[target.id].speed)
        target.x = clamp(target.x + d * c.power)
      u.first = false
      const key = target?.key ?? 0,
        radius = skill === 'Área' ? c.power : 0
      if (c.range > 10)
        this.launch(u.lane, u.x, target?.x ?? goal, key, n, radius, s, t + 0.3)
      else this.strike(s, key, n, radius)
    } else if (c.speed) {
      const pace =
        (u.fast > t ? 1.6 : 1) *
        (u.slow > t ? 0.55 : 1) *
        (this.has('rápido') ? 1.5 : 1) *
        (u.first && ['Carga', 'Embestida'].includes(skill) ? 1.65 : 1)
      const occupied = (lane: number) =>
        this.units.some(
          (v) =>
            v !== u &&
            v.side === s &&
            v.lane === lane &&
            cards[v.id].speed &&
            ((v.x - u.x) * d > 0 || (v.x === u.x && v.key < u.key)) &&
            (v.x - u.x) * d < 4,
        )
      if (occupied(u.lane)) {
        const spare = [u.lane - 1, u.lane + 1].find(
          (l) => Math.abs(l) <= 2 && !occupied(l),
        )
        if (spare === undefined) return
        u.lane = spare
      }
      u.x = clamp(u.x + d * c.speed * pace * step)
    }
  }
  tick() {
    if (this.result) return
    this.time = Math.round((this.time + step) * 100) / 100
    const t = this.time
    this.fx = this.fx.filter((e) => t - e.time < 0.72)
    this.energy = this.energy.map((n) =>
      Math.min(10, Math.round((n + (step * this.rate) / 2.5) * 1e5) / 1e5),
    )
    if (this.mode === 2) {
      if (t >= this.next) {
        this.wave++
        this.next = t + Math.max(4, 18 - this.wave * 0.25)
        for (let i = 0; i < Math.min(50, this.wave + 1); i++)
          this.spawn(
            animals[Math.floor(this.random() * animals.length)],
            1,
            96 - (i % 6),
          )
      }
    } else if (this.ai && (this.think -= step) <= 0)
      for (const a of decide(this, () => this.random()))
        if (!this.play(a.i, 1)) break
    this.zones = this.zones.filter((z) => {
      if (t >= z.next) {
        const c = cards[z.id]
        z.next += 1
        z.left--
        for (const u of this.units)
          if (
            u.side !== z.side &&
            (z.key === u.key || (z.key < 0 && Math.abs(u.x - z.x) <= c.range))
          )
            this.hurt(u, c.damage)
      }
      return z.left > 0
    })
    this.shots = this.shots.filter((p) => {
      if (p.end > t) return true
      this.strike(p.side, p.key, p.damage, p.radius)
      this.spareShots.push(p)
      return false
    })
    for (const u of [...this.units]) this.act(u)
    const dead = this.units.filter((u) => u.hp <= 0 || t >= u.until)
    this.units = this.units.filter((u) => u.hp > 0 && t < u.until)
    for (const u of dead) {
      this.effect(u.x, '✦', u.lane, u.id)
      if (cards[u.id].skill === 'Refuerzos')
        for (let i = 0; i < 3; i++) this.spawn(cards[u.id].power, u.side, u.x)
    }
    const diff = this.hp[0] - this.hp[1]
    if (
      !Math.min(...this.hp) ||
      (this.mode !== 2 && t >= 180 && (diff || t >= 210))
    )
      this.result = diff > 0 ? 'Victoria' : diff < 0 ? 'Derrota' : 'Empate'
  }
}
