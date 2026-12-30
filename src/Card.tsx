import { useEffect, useRef } from 'react'
import { Game } from './engine'
import { ui } from './save'
import { art } from './art'
import { cards } from './catalog'
import {
  Heart,
  Swords,
  LockKeyhole,
  ShieldPlus,
  Shield,
  Wind,
  Flame,
  Zap,
  Users,
  Target,
  Castle,
  Leaf,
} from 'lucide-react'
const symbols: Record<string, string> = {
  Terrestre: '⚔',
  Construcción: '♜',
  Aérea: '➹',
  Hechizo: '✦',
}
export function Card({
  id,
  onPlay,
  inspect,
  dim = false,
  locked = false,
  cost,
  selected = false,
}: {
  id: number
  onPlay: () => void
  inspect: (id: number) => void
  dim?: boolean
  locked?: boolean
  cost?: number
  selected?: boolean
}) {
  const c = cards[id],
    timer = useRef(0),
    held = useRef(false)
  const clear = () => clearTimeout(timer.current)
  useEffect(() => clear, [])
  const Symbol =
    c.count > 1
      ? Users
      : c.targets === 'Edificios'
        ? Castle
        : c.targets === 'Aliados'
          ? ShieldPlus
          : c.skill === 'Cosecha'
            ? Leaf
            : c.air
              ? Wind
              : !c.hp
                ? Flame
                : c.hp > 450
                  ? Shield
                  : c.range > 10
                    ? Target
                    : Zap
  return (
    <button
      className={
        'card ' + c.kind + (dim ? ' dim' : '') + (selected ? ' selected' : '')
      }
      onContextMenu={(e) => {
        e.preventDefault()
        inspect(id)
      }}
      onPointerDown={() => {
        held.current = false
        timer.current = window.setTimeout(() => {
          held.current = true
          inspect(id)
        }, 470)
      }}
      onPointerLeave={clear}
      onPointerCancel={clear}
      onPointerUp={clear}
      onClick={() => {
        if (!held.current) onPlay()
        held.current = false
      }}
    >
      <i className="art" style={art(id)} />
      <b className="cost">{cost ?? c.cost}</b>
      <span className="type">
        {locked ? <LockKeyhole size={15} /> : symbols[c.kind]}
      </span>
      <span className="badge" title={c.skill}>
        <Symbol />
      </span>
      <strong>{c.name}</strong>
      <small>
        {c.hp ? (
          <>
            <Heart />
            {c.hp} <Swords />
            {c.damage || c.skill}
          </>
        ) : (
          c.skill +
          ' ' +
          (c.damage || c.power) +
          (c.duration ? ' · ' + c.duration + 's' : '')
        )}
      </small>
    </button>
  )
}
export function LastPlayedCard({
  id,
  side,
  cost,
}: {
  id: number | null
  side: 0 | 1
  cost?: number
}) {
  if (id === null || !cards[id]) return null
  const c = cards[id]
  const owner = side === 0 ? 'Tú' : 'Rival'
  return (
    <div
      className={'last-played side-' + side}
      role="group"
      aria-label={owner + ' · Última carta: ' + c.name}
      data-card-id={id}
    >
      <small>{owner}</small>
      <div className="last-played-art" key={id}>
        <i className="art" style={art(id)} aria-hidden="true" />
        <b>{cost ?? c.cost}</b>
      </div>
      <strong>{c.name}</strong>
    </div>
  )
}
function Demo({ id }: { id: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const motion = ui((s) => s.p.motion)
  useEffect(() => {
    if (!motion) return
    let dead = false,
      interval = 0,
      dispose: (() => void) | undefined
    const g = new Game()
    function reset() {
      Object.assign(g, new Game())
      g.ai = false
      g.energy[0] = 10
      g.hp[0] = 1500
      g.decks[0][0] = id
      const c = cards[id]
      if (
        !c.hp ||
        !c.speed ||
        c.targets === 'Aliados' ||
        ['Ritmo', 'Proteger'].includes(c.skill)
      ) {
        g.spawn(2, 0, 23)
        g.units[0].hp = 70
        g.spawn(5, 0, 27)
      }
      for (let n = 0; n < 3; n++)
        g.spawn(n ? 5 : 23, 1, c.speed ? 54 + n * 4 : 38 + n * 4)
      g.energy[0] = c.skill === 'Recargar' ? 4 : 10
      g.play(0)
    }
    reset()
    const host = ref.current!
    void import('./render').then(async ({ render }) => {
      if (dead) return
      const view = await render(host, g, true)
      if (dead) {
        view.destroy()
        return
      }
      dispose = view.destroy
      interval = window.setInterval(() => {
        if (document.hidden) return
        if (g.time > 8 || g.result) reset()
        g.tick()
        view.draw(true)
      }, 50)
    })
    return () => {
      dead = true
      clearInterval(interval)
      dispose?.()
    }
  }, [id, motion])
  return (
    <div ref={ref} className="demo">
      {!motion && <i className="art" style={art(id)} />}
    </div>
  )
}
export function Detail({ id }: { id: number }) {
  const c = cards[id]
  return (
    <>
      <Demo id={id} />
      <h2>{c.name}</h2>
      <p>
        {c.kind} · {c.role} · {c.cost} bellotas
      </p>
      <h3>
        {c.skill}{' '}
        {c.power &&
        !['Guardias', 'Lechones', 'Abejas', 'Refuerzos'].includes(c.skill)
          ? c.power
          : ''}{' '}
        {c.duration ? ' · ' + c.duration + ' s' : ''}
      </h3>
      <p>
        {c.count > 1 ? c.count + ' unidades · ' : ''}
        {c.hp ? c.hp + ' vida · ' : ''}
        {c.damage ? c.damage + ' daño' : ''}
        {c.delay ? ' cada ' + c.delay + ' s' : ''}
      </p>
      <p>
        Alcance {c.range} · Velocidad {c.speed} · {c.targets}
      </p>
      <p>{tips[id]}</p>
    </>
  )
}
const tips =
  'Aguanta hasta la muralla. Ignora a los defensores.|Cruza la línea por el aire. Cuidado con los arqueros.|Lanza piedras desde atrás. Necesita escolta.|Provoca a los atacantes a su alcance durante siete segundos. Después pierde prioridad.|Un golpe tremendo, pero tarda en levantar el palo.|Tres escudos frenan golpes. Vulnerables al área.|La zapatilla alcanza incluso al buitre. Poca vida.|Primer golpe reforzado. Las ovejas pueden desperdiciarlo.|Rodean muy deprisa. Una picota los deja temblando.|Carga contra edificios. Las tropas lo atacan gratis.|Buen duelo en tierra. No llega al aire.|Barata contra grupos juntos. Poco radio.|Cubre tierra y aire. Caduca y ocupa solar.|Saca guardias pequeños. Destrúyelo pronto.|Frena el avance cercano. No causa daño.|Suelta lechones de vida limitada. Caro de proteger.|Cura a la tropa más herida. No repara edificios.|Castiga grupos. Floja contra tanques.|Frena y daña tropas. No afecta a edificios.|Quema la zona cada segundo. Se puede escapar.|Cuatro cargas. Desaparecen a los doce segundos.|Salta la primera línea una vez. Frágil tras saltar.|Empuja en el primer choque. No mueve edificios.|Mucha vida a bajo coste. Va sin prisa.|Vuela y caza otras aves. Sufre ante torres.|Cinco distracciones por dos bellotas. Frágiles en grupo.|Reduce el daño de aliados cercanos. No se protege a sí mismo.|Dispara desde lejos. Muy poca vida.|Escudo extra. Lento contra grupos.|Acelera aliados cercanos. Ataca despacio.|Busca heridos cercanos. No puede curarse a sí misma.|Mucho daño rápido. Cae de un golpe fuerte.|Enorme resistencia. Sufre ante el aire.|Daño de área terrestre. Recarga larga.|Va directo a edificios. No se defiende.|Libera tres legionarios al caer. Poco daño propio.|Gran alcance. Menos resistente que la Alcazaba.|Detiene ataques terrestres. No dispara.|Suelta tres abejas de vida corta. Vulnerables al área.|Una bellota cada cinco segundos. Necesita sobrevivir para rentar.|Sigue a una presa seis segundos. Mal contra grupos.|Reduce daño en área. No detiene el avance.|Aleja tropas. No mueve torres.|Inmoviliza tropas. No causa daño.|Acelera el avance. No aumenta el daño.|Devuelve cuatro por dos. No se juega con nueve o más.|Repara hasta el máximo. Requiere daños.|Aumenta el daño. Necesita atacantes activos.'.split(
    '|',
  )
