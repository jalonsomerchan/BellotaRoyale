import { cards } from './catalog'
import type { Game } from './engine'
export const levels =
  'Novato Aprendiz Recluta Soldado Veterano Capitán Estratega Comandante Maestro Leyenda'
    .split(' ')
    .map((name, i) => ({
      name,
      reaction: 4.5 - i * 0.43,
      quality: 0.12 + i * 0.096,
      reserve: i < 2 ? 0 : i < 7 ? 1 : 2,
      forecast: i * 0.23,
      combo: i * 0.52,
    }))
export const styles = [
  'Equilibrada',
  'Agresiva',
  'Defensiva',
  'En masa',
  'Control',
]
export function decide(g: Game, random: () => number) {
  const { reaction, quality, reserve, forecast, combo } = levels[g.level]
  g.think = reaction * (0.8 + random() * 0.4)
  const enemy = g.units.filter((u) => u.side === 0),
    friends = g.units.filter((u) => u.side === 1)
  const danger = enemy.some((u) => u.x + cards[u.id].speed * forecast > 65)
  const tank = friends.some((u) => u.hp > 400),
    push = friends.some((u) => u.x < 45)
  const counter =
    g.level === 9 &&
    g.used.reduce((n, x, i) => n + (cards[i].air ? x : 0), 0) > 1
  return g.decks[1]
    .slice(0, 5)
    .map((id, i) => {
      const c = cards[id],
        money = g.energy[1] - g.cost(id)
      let score =
        random() * 10 * (1 - quality) +
        [0, c.speed * 0.25, !c.speed ? 2 : 0, c.count, !c.hp ? 3 : 0][g.style]
      if (g.level && danger && c.damage) score += 2
      if (g.level >= 3 && (tank ? c.range > 13 : c.hp > 500)) score += combo
      if (g.level >= 4 && danger && !c.speed) score += 3
      if (g.level >= 5 && !danger && enemy.length === 0) score += c.speed * 0.32
      if (g.level >= 6 && enemy.length >= 3 && (!c.hp || c.skill === 'Área'))
        score += 4
      if (g.level >= 7 && money < reserve && !danger && !push) score -= 6
      if (g.level >= 8 && push && c.speed) score += 3
      if (counter && c.targets === 'Tierra y aire') score += 4
      return { i, score, money }
    })
    .filter(
      (a) =>
        a.money >= 0 &&
        (danger || a.money >= reserve || push || g.energy[1] >= 9),
    )
    .sort((a, b) => b.score - a.score)
}
