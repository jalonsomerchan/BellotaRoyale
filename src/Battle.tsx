import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { Game, step } from './engine'
import type { render } from './render'
import { ui, table, matchKey, save } from './save'
import { Card, Detail, LastPlayedCard } from './Card'
import { sound } from './audio'
import { art, clock } from './art'
import { modes, cards, unlocked } from './catalog'

function finish(g: Game) {
  if (g.mode >= 4) return
  const p = structuredClone(ui.getState().p),
    win = g.result === 'Victoria'
  if (win) {
    p.wins++
    p.trophies += 10
    p.best = Math.max(p.best, ++p.streak)
    p.records[g.level]++
    if (g.mode === 1 && p.stage === g.stage) p.stage++
    if (g.mode === 3 && p.challenge === g.stage) p.challenge++
  } else {
    p.streak = 0
    if (g.result === 'Empate') p.draws++
    else p.losses++
  }
  p.seconds += Math.floor(g.time)
  p.used = p.used.map((n, i) => n + g.used[i])
  if (g.mode === 2) {
    p.waves = Math.max(p.waves, g.wave - 1)
    p.survival = Math.max(p.survival, Math.floor(g.time))
    p.score = Math.max(p.score, (g.wave - 1) * 100 + Math.floor(g.time))
  }
  p.history = [
    modes[g.mode] + ' · ' + g.result + ' · ' + clock(g.time),
    ...p.history,
  ].slice(0, 50)
  save(p)
}
export default function Battle({
  g,
  restart,
}: {
  g: Game
  restart: () => void
}) {
  const host = useRef<HTMLDivElement>(null),
    [pause, setPause] = useState(false),
    [detail, inspect] = useState(-1),
    [toast, msg] = useState(''),
    [, update] = useState(0),
    [tutorial, teach] = useState(g.lesson)
  const stopped = useRef(false),
    timer = useRef(0),
    p = ui((s) => s.p)
  useEffect(() => {
    stopped.current = pause || detail >= 0
    g.setLesson(tutorial)
  })
  const home = () => {
    void table.delete(matchKey())
    ui.setState({ page: 'Inicio' })
  }
  function play(i: number) {
    if (stopped.current || g.result) return
    const id = g.decks[0][i]
    if (g.mode === 5 && tutorial < 4 && id !== [0, 2, -1, 11][tutorial]) return
    const err = g.play(i)
    clearTimeout(timer.current)
    msg(err)
    timer.current = window.setTimeout(() => msg(''), 1500)
    if (!err) {
      sound(0)
      if (p.motion) {
        const el = document.querySelectorAll('.hand .card')[i],
          r = el.getBoundingClientRect(),
          box = host.current!.getBoundingClientRect(),
          tall = innerHeight > innerWidth
        const icon = document.createElement('i')
        icon.className = 'art fly'
        Object.assign(icon.style, art(id), {
          left: r.left + 'px',
          top: r.top + 'px',
          width: r.width + 'px',
          height: r.width + 'px',
        })
        document.body.append(icon)
        icon.animate(
          [
            { transform: 'scale(1)' },
            {
              transform:
                'translate(' +
                (box.width * (tall ? 0.5 : 0.15) - r.left - r.width / 2) +
                'px,' +
                (box.top +
                  box.height * (tall ? 0.83 : 0.5) -
                  r.top -
                  r.width / 2) +
                'px) scale(.5)',
              opacity: 0,
            },
          ],
          350,
        ).onfinish = () => icon.remove()
      }
      if (g.mode === 5)
        teach((x) =>
          x === 0 && id === 0
            ? 1
            : x === 1 && id === 2
              ? 2
              : x === 3 && id === 11
                ? 4
                : x,
        )
    }
    update((x) => x + 1)
  }
  useEffect(() => {
    let dead = false,
      view: Awaited<ReturnType<typeof render>> | undefined,
      last = performance.now(),
      acc = 0,
      frame = 0,
      lastUI = 0,
      lastDraw = 0,
      old = g.hp[0]
    const checkpoint = () => {
      if (!g.result) void table.put(structuredClone(g), matchKey())
    }
    const visibility = () => {
      if (document.hidden) {
        setPause(true)
        checkpoint()
      }
    }
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', checkpoint)
    const interval = setInterval(checkpoint, 3000)
    function loop(now: number) {
      frame = requestAnimationFrame(loop)
      if (!view || stopped.current || g.result) {
        last = now
        return
      }
      acc += Math.min(0.25, (now - last) / 1000) * g.speed
      last = now
      while (acc >= step && !g.result) {
        g.tick()
        acc -= step
      }
      if (g.hp[0] < old) {
        sound(2)
        old = g.hp[0]
      } else if (
        g.fx.some((e) => e.time === g.time && e.text.startsWith('−')) &&
        now - lastUI >= 100
      )
        sound(1)
      if (now - lastDraw >= 30 || g.result) {
        view.draw(p.motion)
        lastDraw = now
      }
      if (now - lastUI >= 100 || g.result) {
        update((x) => x + 1)
        lastUI = now
      }
      if (g.result) {
        cancelAnimationFrame(frame)
        finish(g)
        void table.delete(matchKey())
        sound(g.result === 'Victoria' ? 3 : 2)
      }
    }
    const field = host.current!
    import('./render')
      .then(({ render }) => render(field, g))
      .then((v) => {
        if (dead) v.destroy()
        else {
          view = v
          v.draw(p.motion)
          frame = requestAnimationFrame(loop)
        }
      })
      .catch(() => msg('Error gráfico. Comprueba WebGL.'))
    return () => {
      dead = true
      window.removeEventListener('pagehide', checkpoint)
      clearInterval(interval)
      cancelAnimationFrame(frame)
      view?.destroy()
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [g, p.motion])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.repeat || g.result) return
      if (e.key === 'Escape') {
        if (detail >= 0) inspect(-1)
        else setPause(!pause)
      }
      if (/^[1-5]$/.test(e.key)) play(+e.key - 1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const seconds =
    g.mode === 2 ? g.time : Math.ceil((g.time >= 180 ? 210 : 180) - g.time)
  return (
    <main className="battle">
      <header>
        <span>♜ {g.hp[0]}</span>
        <b>
          {g.mode === 2
            ? 'Oleada ' + g.wave + ' · '
            : g.time >= 180
              ? 'Prórroga '
              : ''}
          {clock(seconds)}
        </b>
        <span>{g.mode === 2 ? '∞' : g.hp[1]} ♜</span>
        <button aria-label="Pausa" onClick={() => setPause(true)}>
          <Pause />
        </button>
      </header>
      <div ref={host} className="field">
        <LastPlayedCard
          id={g.lastPlayed[0]}
          side={0}
          cost={g.lastPlayed[0] === null ? undefined : g.cost(g.lastPlayed[0])}
        />
        {g.mode !== 2 && (
          <LastPlayedCard
            id={g.lastPlayed[1]}
            side={1}
            cost={
              g.lastPlayed[1] === null ? undefined : g.cost(g.lastPlayed[1])
            }
          />
        )}
      </div>
      {g.mode === 5 && tutorial < 5 && (
        <button
          className="guide"
          onClick={() => {
            if (tutorial === 4) teach(5)
          }}
        >
          {
            [
              'Pulsa el cerdo para enviarlo por el camino.',
              'Espera a que se llenen las bellotas y manda al pastor detrás.',
              'Mantén una carta pulsada para ver sus poderes. ',
              'Usa la picota contra un grupo. Sin objetivo no gastas nada.',
              'Destruye la fortaleza o conserva más vida. El último minuto recargas al doble.',
            ][tutorial]
          }
        </button>
      )}
      {toast && <aside>{toast}</aside>}
      <footer>
        <div className={g.rate >= 2 ? 'energy double' : 'energy'}>
          <b>×{g.rate}</b>
          {Array.from({ length: 10 }, (_, i) => (
            <i key={i} className={g.energy[0] >= i + 1 ? 'charged' : ''}>
              <em
                style={{
                  clipPath:
                    'inset(' +
                    Math.max(0, Math.min(100, (1 + i - g.energy[0]) * 100)) +
                    '% 0 0)',
                }}
              />
            </i>
          ))}
          <span>Después</span>
          <i className="art next" style={art(g.decks[0][5])} />
        </div>
        <div className="hand">
          {g.decks[0].slice(0, 5).map((id, i) => (
            <Card
              id={id}
              key={id}
              cost={g.cost(id)}
              dim={g.energy[0] < g.cost(id)}
              inspect={(id) => {
                inspect(id)
                if (tutorial === 2) teach(3)
              }}
              onPlay={() => play(i)}
            />
          ))}
        </div>
      </footer>
      {(detail >= 0 || pause || g.result) && (
        <div className="veil">
          <section>
            {detail >= 0 ? (
              <>
                <Detail id={detail} />
                <button onClick={() => inspect(-1)}>Volver</button>
              </>
            ) : (
              <>
                {g.result && (
                  <div className="outcome">
                    <i
                      className="art"
                      style={art(g.result === 'Victoria' ? 47 : 23)}
                    />
                  </div>
                )}
                <h2>{g.result || 'Pausa'}</h2>
                {g.result && (
                  <p>
                    {g.mode === 2
                      ? g.wave -
                        1 +
                        ' oleadas · ' +
                        clock(g.time) +
                        ' · ' +
                        ((g.wave - 1) * 100 + Math.floor(g.time)) +
                        ' puntos'
                      : g.result === 'Victoria'
                        ? '¡Qué arte, jefe! ' +
                          (g.mode < 4 ? '+10 trofeos' : '')
                        : '¡Otra y a por el jamón!'}
                  </p>
                )}
                {g.mode === 1 && g.result === 'Victoria' && g.stage < 36 && (
                  <p>
                    Recompensa · {cards[unlocked(g.stage + 1).at(-1)!].name}
                  </p>
                )}
                {!g.result && (
                  <button onClick={() => setPause(false)}>
                    <Play /> Continuar
                  </button>
                )}
                {g.mode === 4 && (
                  <>
                    <select
                      value={g.speed}
                      onChange={(e) => {
                        g.setSpeed(+e.target.value)
                        update((x) => x + 1)
                      }}
                    >
                      {[0.5, 1, 2, 4].map((v) => (
                        <option key={v} value={v}>
                          ×{v}
                        </option>
                      ))}
                    </select>
                    <button onClick={restart}>Reiniciar</button>
                    <button
                      onClick={() => {
                        home()
                        ui.setState({ page: modes[4] })
                      }}
                    >
                      Cambiar mazo
                    </button>
                  </>
                )}
                <button onClick={home}>
                  {g.result ? 'Inicio' : 'Abandonar'}
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  )
}
