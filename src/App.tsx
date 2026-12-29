import { useState, useEffect } from 'react'
import { motion } from 'motion/react'
import {
  Settings,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Swords,
  ChevronRight,
  UserRound,
  ArrowLeft,
  BookOpen,
} from 'lucide-react'
import { Game } from './engine'
import { levels, styles } from './ai'
import {
  cards,
  arenas,
  modes,
  starter,
  challenges,
  unlocked,
  regions,
  rulesText,
} from './catalog'
import { ui, login, restore, save, resume, table, matchKey, sync } from './save'
import { Card, Detail } from './Card'
import { art, clock } from './art'
import Battle from './Battle'
import { sound } from './audio'
const go = (page: string) => ui.setState({ page })
const nav = ['Mazos', 'Colección', 'Campaña', 'Desafíos', 'Historial']
const logo = (
  <div className="logo">
    <img src="/nut.svg" />
    <div>Bellota</div>
    <div>Royale</div>
  </div>
)
export default function App() {
  const { p, page, ready, account, status } = ui()
  const [game, setGame] = useState<Game | null>(null),
    [old, setOld] = useState<Game | null>(null),
    [level, setLevel] = useState(0),
    [arena, setArena] = useState(0),
    [style, setStyle] = useState(0),
    [detail, inspect] = useState(-1),
    [cost, setCost] = useState(0),
    [role, setRole] = useState(''),
    [draft, setDraft] = useState(starter),
    [creating, setCreating] = useState(false),
    [editing, setEditing] = useState(false),
    [name, setName] = useState(''),
    [robot, setRobot] = useState(true)
  const mode = modes.indexOf(page),
    deck = p.decks[p.active],
    available = unlocked(p.stage)
  useEffect(() => {
    if (ready && page === 'Inicio') {
      void resume().then(setOld)
      void sync()
    }
  }, [ready, page, account])
  useEffect(() => {
    document.body.classList.toggle('still', !p.motion)
  }, [p.motion])
  if (!ready) return <main>{logo}</main>
  const run = (g: Game) => {
    setGame(g)
    go('Combate')
    setOld(null)
    void table.put(structuredClone(g), matchKey())
    sound(0)
  }
  function start(stage = 0) {
    const campaign = mode === 1
    const g = new Game(
      mode === 5 ? starter : mode === 4 ? draft : deck.ids,
      mode,
      campaign
        ? Math.floor(stage / 5)
        : mode === 4
          ? arena
          : Math.min(arena, regions(p.stage) - 1),
      campaign ? Math.floor(stage / 4) : level,
      stage,
      campaign ? stage + 123 : Date.now() >>> 0,
      campaign ? stage % 5 : style,
    )
    if (mode === 4) g.ai = robot
    if (mode === 5) {
      g.think = 10
      g.decks[1] = [...starter]
      g.level = 0
    }
    run(g)
  }
  if (page === 'Combate' && game)
    return (
      <Battle
        key={game.seed}
        g={game}
        restart={() => {
          const g = new Game(draft, 4, arena, level, 0, Date.now() >>> 0, style)
          g.ai = robot
          run(g)
        }}
      />
    )
  const change = (v: Partial<typeof p>) => save({ ...p, ...v })
  function edit(ids: number[], newName: string) {
    setCreating(!ids.length)
    setDraft([...ids])
    setName(newName)
    setEditing(true)
  }
  const choose = (
    <label>
      Mazo
      <select
        value={p.active}
        onChange={(e) => change({ active: +e.target.value })}
      >
        {p.decks.map((d, i) => (
          <option key={i} value={i}>
            {d.name}
          </option>
        ))}
      </select>
    </label>
  )
  const training = mode === 4
  function grid(build: boolean) {
    return (
      <>
        <div className="filters">
          <select value={cost} onChange={(e) => setCost(+e.target.value)}>
            <option value={0}>Todo coste</option>
            {[2, 3, 4, 5, 6, 7].map((x) => (
              <option key={x} value={x}>
                {x} bellotas
              </option>
            ))}
          </select>
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">Toda función</option>
            {[
              'Ataque',
              'Defensa',
              'Apoyo',
              'Hechizo',
              'Terrestre',
              'Construcción',
              'Aérea',
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </div>
        <div className="grid">
          {cards
            .filter(
              (c) =>
                (!cost || c.cost === cost) &&
                (!role || c.role === role || c.kind === role),
            )
            .map((c) => {
              const locked = !training && !available.includes(c.id),
                active = draft.includes(c.id)
              return (
                <Card
                  key={c.id}
                  id={c.id}
                  dim={locked}
                  locked={locked}
                  selected={build && active}
                  inspect={inspect}
                  onPlay={() => {
                    if (!build || locked) inspect(c.id)
                    else if (active) setDraft(draft.filter((v) => v !== c.id))
                    else if (draft.length < 12) setDraft([...draft, c.id])
                    else inspect(c.id)
                  }}
                />
              )
            })}
        </div>
      </>
    )
  }
  const composition = (ids: number[]) => (
    <p>
      {ids.length}/12 · Media{' '}
      {(ids.reduce((a, i) => a + cards[i].cost, 0) / (ids.length || 1)).toFixed(
        1,
      )}{' '}
      ·{' '}
      {['Ataque', 'Defensa', 'Apoyo']
        .map((r) => r + ' ' + ids.filter((i) => cards[i].role === r).length)
        .join(' · ')}
    </p>
  )
  const list = (items: string[], icons: number[]) => (
    <div className="list">
      {items.map((item, i) => (
        <button
          key={i}
          onClick={() => {
            if (item === modes[4]) setDraft([...deck.ids])
            if (item !== modes[4])
              setArena(Math.min(arena, regions(p.stage) - 1))
            go(item)
          }}
        >
          <i className="art" style={art(icons[i])} />
          {item}
          <ChevronRight />
        </button>
      ))}
    </div>
  )
  return (
    <main>
      <div className="top">
        <button className="player" onClick={() => go('Perfil')}>
          <i className="art" style={art(0)} />
          <span>
            {account}
            <small>
              <Trophy size={15} />
              {p.trophies}
            </small>
          </span>
        </button>
        <button
          aria-label="Sonido"
          onClick={() => change({ volume: p.volume ? 0 : 0.45 })}
        >
          {p.volume ? <Volume2 /> : <VolumeX />}
        </button>
        <button aria-label="Ajustes" onClick={() => go('Ajustes')}>
          <Settings />
        </button>
      </div>
      {logo}
      <div className="actions">
        {old && (
          <button onClick={() => run(old)}>Reanudar · {clock(old.time)}</button>
        )}
        <motion.button
          whileTap={{ scale: 0.95 }}
          className="gold play"
          onClick={() => go('Jugar')}
        >
          <Swords /> Jugar
        </motion.button>
        <button className="how" onClick={() => go('Tutorial')}>
          <BookOpen size={18} /> Cómo jugar
        </button>
      </div>
      <nav>
        {nav.map((v, i) => (
          <button
            key={v}
            onClick={() => {
              setEditing(false)
              go(v)
            }}
          >
            <i className="art" style={art([5, 45, 12, 33, 10][i])} />
            {v}
          </button>
        ))}
      </nav>
      {page !== 'Inicio' && (
        <div className="veil">
          <motion.section
            initial={{ scale: p.motion ? 0.93 : 1, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            key={page}
          >
            <div className="title">
              {mode >= 0 && (
                <button aria-label="Volver" onClick={() => go('Jugar')}>
                  <ArrowLeft />
                </button>
              )}
              <h2>{page}</h2>
              <button aria-label="Cerrar" onClick={() => go('Inicio')}>
                <X />
              </button>
            </div>
            {page === 'Jugar' && (
              <>
                {old && (
                  <p>Al empezar otra partida se sustituye la anterior.</p>
                )}
                {list(modes, [0, 12, 8, 33, 27, 2])}
              </>
            )}
            {page === 'Ajustes' && (
              <>
                <label>
                  Volumen
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step=".05"
                    value={p.volume}
                    onChange={(e) => change({ volume: +e.target.value })}
                  />
                </label>
                <label>
                  Animaciones
                  <input
                    type="checkbox"
                    checked={p.motion}
                    onChange={() => change({ motion: !p.motion })}
                  />
                </label>
                <button onClick={() => go('Perfil')}>
                  <UserRound /> Cuenta
                </button>
                <p>
                  Teclado · 1–5 para jugar, Esc para pausa. Mando · A, B, X, Y y
                  RB para las cartas, Start para pausa. Cruceta para navegar.
                </p>
              </>
            )}
            {page === 'Perfil' && (
              <>
                <h3>{account}</h3>
                <p>{status || 'Progreso local · Sin clasificación online'}</p>
                <button onClick={login}>
                  {account === 'Invitado'
                    ? 'Entrar con Google'
                    : 'Cerrar sesión'}
                </button>
                {account !== 'Invitado' && (
                  <>
                    <button onClick={() => sync(true)}>
                      Importar invitado
                    </button>
                    <button onClick={restore}>Recuperar copia</button>
                  </>
                )}
              </>
            )}
            {page === 'Historial' && (
              <>
                <h3>
                  {p.trophies} trofeos · {clock(p.seconds)} jugados
                </h3>
                <p>
                  {p.wins} victorias · {p.losses} derrotas · {p.draws} empates ·
                  Mejor racha {p.best}
                </p>
                <p>
                  Supervivencia · {p.waves} oleadas · {clock(p.survival)} ·{' '}
                  {p.score} puntos
                </p>
                <p>Cartas jugadas · {p.used.reduce((a, b) => a + b, 0)}</p>
                <details>
                  <summary>Victorias por dificultad</summary>
                  {levels.map((l, i) => (
                    <p key={i}>
                      {l.name} · {p.records[i]}
                    </p>
                  ))}
                </details>
                {p.history.map((v, i) => (
                  <p key={i}>{v}</p>
                ))}
              </>
            )}
            {page === 'Colección' && (
              <>
                <p>
                  {available.length} de 48 · Pulsa para consultar la
                  enciclopedia
                </p>
                {grid(false)}
              </>
            )}
            {page === 'Mazos' &&
              (!editing ? (
                <>
                  {choose}
                  {composition(deck.ids)}
                  <button onClick={() => edit(deck.ids, deck.name)}>
                    Editar
                  </button>
                  <button
                    disabled={p.decks.length >= 32}
                    onClick={() => edit([], '')}
                  >
                    Crear
                  </button>
                  <button
                    disabled={p.decks.length >= 32}
                    onClick={() =>
                      change({
                        active: p.decks.length,
                        decks: [
                          ...p.decks,
                          {
                            name: (deck.name + ' II').slice(0, 40),
                            ids: deck.ids,
                          },
                        ],
                      })
                    }
                  >
                    Duplicar
                  </button>
                  <button
                    disabled={p.decks.length === 1}
                    onClick={() => {
                      if (confirm('¿Eliminar este mazo?'))
                        change({
                          active: 0,
                          decks: p.decks.filter((_, i) => i !== p.active),
                        })
                    }}
                  >
                    Eliminar
                  </button>
                  <div className="grid">
                    {deck.ids.map((id) => (
                      <Card
                        key={id}
                        id={id}
                        inspect={inspect}
                        onPlay={() => inspect(id)}
                      />
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <input
                    placeholder="Nombre del mazo"
                    maxLength={40}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                  {composition(draft)}
                  <button
                    disabled={!name.trim() || draft.length !== 12}
                    onClick={() => {
                      const decks = [...p.decks],
                        idx = creating ? p.decks.length : p.active
                      decks[idx] = { name: name.trim(), ids: draft }
                      change({ decks, active: idx })
                      setEditing(false)
                    }}
                  >
                    Guardar
                  </button>
                  <button onClick={() => setEditing(false)}>Cancelar</button>
                  {grid(true)}
                </>
              ))}
            {mode >= 0 && mode !== 5 && !training && choose}
            {mode === 1 &&
              arenas.map((a, i) => (
                <div key={a}>
                  <h3>{a}</h3>
                  {Array.from({ length: 5 }, (_, j) => {
                    const n = i * 5 + j
                    return (
                      <button
                        key={j}
                        disabled={n > p.stage}
                        onClick={() => start(n)}
                      >
                        {n < p.stage ? '✓ ' : ''}
                        {n + 1}
                      </button>
                    )
                  })}
                </div>
              ))}
            {mode === 3 &&
              challenges.map((c, i) => (
                <button
                  key={i}
                  disabled={i > p.challenge}
                  onClick={() => start(i)}
                >
                  {i + 1} · {c.name} ·{' '}
                  {c.rules.map((r) => rulesText[r]).join(' + ')}
                </button>
              ))}
            {[0, 2, 3, 4].includes(mode) && (
              <label>
                Escenario
                <select
                  value={
                    training ? arena : Math.min(arena, regions(p.stage) - 1)
                  }
                  onChange={(e) => setArena(+e.target.value)}
                >
                  {arenas.map((v, i) => (
                    <option
                      value={i}
                      key={i}
                      disabled={!training && i >= regions(p.stage)}
                    >
                      {v}
                      {!training && i >= regions(p.stage)
                        ? ' · Campaña ' + i * 5
                        : ''}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {[0, 3, 4].includes(mode) && (
              <>
                <label>
                  Dificultad
                  <select
                    value={level}
                    onChange={(e) => setLevel(+e.target.value)}
                  >
                    {levels.map((v, i) => (
                      <option value={i} key={i}>
                        {i + 1} · {v.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Personalidad
                  <select
                    value={style}
                    onChange={(e) => setStyle(+e.target.value)}
                  >
                    {styles.map((v, i) => (
                      <option key={v} value={i}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
            {mode === 5 && (
              <p>
                En tres minutos, derriba la fortaleza rival o termina con más
                vida. Pulsa una carta para jugarla. Las tropas avanzan solas. El
                empate da 30 segundos de muerte súbita.
              </p>
            )}
            {training && (
              <>
                <label>
                  Rival activo
                  <input
                    type="checkbox"
                    checked={robot}
                    onChange={() => setRobot(!robot)}
                  />
                </label>
                {composition(draft)}
                <p>
                  Pulsa para quitar y añadir cartas. Mazo de prueba sin
                  progreso.
                </p>
              </>
            )}
            {[0, 2, 4, 5].includes(mode) && (
              <button
                className="gold"
                disabled={training && draft.length !== 12}
                onClick={() => start()}
              >
                ¡A la batalla!
              </button>
            )}
            {training && grid(true)}
          </motion.section>
        </div>
      )}
      {detail >= 0 && (
        <div className="veil">
          <section>
            <Detail id={detail} />
            <p>Jugadas · {p.used[detail]}</p>
            <button onClick={() => inspect(-1)}>Volver</button>
          </section>
        </div>
      )}
    </main>
  )
}
