import {
  Application,
  Assets,
  Sprite,
  Texture,
  Rectangle,
  Graphics,
  Text,
} from 'pixi.js'
import { sheets } from './art'
import { cards } from './catalog'
import type { Game } from './engine'
export function point(
  x: number,
  lane: number,
  w: number,
  h: number,
  tall = h > w,
) {
  const f = 0.105 + (0.79 * x) / 100
  return tall
    ? [w * 0.5 + lane * Math.min(29, w * 0.074), h * (1 - f)]
    : [w * f, h * 0.54 + lane * Math.min(27, h * 0.078)]
}
export async function render(host: HTMLElement, g: Game, demo = false) {
  const app = new Application()
  await app.init({
    width: 10,
    height: 10,
    resolution: Math.min(devicePixelRatio, 2),
    autoDensity: true,
    autoStart: false,
    background: 0x9dab48,
  })
  const textures: Texture[] = await Promise.all(
    [
      ...sheets,
      '/ceb6.webp',
      '/vertical.webp',
      '/aa4e.webp',
      '/1f6c.webp',
      '/750e.webp',
    ].map((s) => Assets.load<Texture>(s)),
  )
  const cut = (t: Texture, i: number, n: number, m: number) =>
    new Texture({
      source: t.source,
      frame: new Rectangle(
        ((i % n) * t.width) / n,
        (Math.floor(i / n) * t.height) / m,
        t.width / n,
        t.height / m,
      ),
    })
  const atlas = cards.map((c) =>
    cut(textures[Math.floor(c.id / 16)], c.id % 16, 4, 4),
  )
  const fields = [
    cut(textures[3], g.arena, 2, 4),
    cut(textures[4], g.arena, 4, 2),
  ]
  const fortress = cut(textures[5], g.arena, 4, 2)
  const directions = [7, 6].map(
    (k) =>
      new Map(
        [
          0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 21, 22, 23, 24, 25, 26, 27, 28,
          29, 30, 31, 32, 40,
        ].map((id, i) => [id, cut(textures[k], i, 5, 5)]),
      ),
  )
  const map = new Sprite(fields[0])
  map.anchor.set(0.5)
  const shadow = new Graphics(),
    bars = new Graphics()
  app.stage.addChild(map, shadow, bars)
  const sprites: Sprite[] = [],
    texts: Text[] = []
  let si = 0,
    ti = 0
  function sprite(
    id: number,
    x: number,
    y: number,
    size: number,
    left = false,
  ) {
    let s = sprites[si++]
    if (!s) {
      s = new Sprite()
      sprites.push(s)
      s.anchor.set(0.5)
      app.stage.addChildAt(s, app.stage.getChildIndex(bars))
    }
    s.texture = atlas[id]
    s.visible = true
    s.position.set(x, y)
    s.width = size
    s.height = size
    s.scale.x = Math.abs(s.scale.x) * (left ? -1 : 1)
    s.tint = 0xffffff
    s.rotation = 0
    s.alpha = 1
    return s
  }
  function label(
    value: string,
    x: number,
    y: number,
    color: number,
    size = 14,
  ) {
    let a = texts[ti++]
    if (!a) {
      a = new Text({
        style: {
          fontFamily: 'Lilita One',
          stroke: { width: 3, color: 0x321f18 },
        },
      })
      texts.push(a)
      a.anchor.set(0.5)
      app.stage.addChild(a)
    }
    a.visible = true
    a.style.fill = color
    a.style.fontSize = size
    a.text = value
    a.position.set(x, y)
  }
  host.append(app.canvas)
  return {
    destroy() {
      app.destroy(true, { children: true })
    },
    draw(motion: boolean) {
      const w = host.clientWidth,
        h = host.clientHeight
      if (!w || !h) return
      if (w !== app.screen.width || h !== app.screen.height)
        app.renderer.resize(w, h)
      const tall = !demo && innerHeight > innerWidth,
        t = g.time,
        size = Math.min(
          82,
          Math.max(32, Math.min(w, h) * 0.15),
          Math.max(w, h) * 0.083,
        )
      map.position.set(w / 2, h / 2)
      map.texture = fields[Number(tall)]
      map.width = w
      map.height = h
      si = ti = 0
      shadow.clear()
      bars.clear()
      function bar(
        x: number,
        y: number,
        width: number,
        ratio: number,
        side: number,
        height = 5,
      ) {
        bars
          .roundRect(x - width / 2 - 2, y - 2, width + 4, height + 4, 3)
          .fill(0x291e28)
        if (ratio > 0)
          bars
            .roundRect(x - width / 2, y, width * ratio, height, 2)
            .fill(side ? 0xff5353 : 0x33c8ff)
      }
      for (const side of [0, 1]) {
        const [x, y] = point(side * 100, 0, w, h, tall),
          hp = g.hp[side],
          r = hp / g.max,
          b = Math.min(size * 1.95, (tall ? h : w) * 0.17)
        shadow
          .ellipse(x, y + b * 0.38, b * 0.48, b * 0.11)
          .fill({ color: 0x311704, alpha: 0.4 })
        const tower = sprite(
          [12, 36, 12, 38, 12, 36, 12, 36][g.arena],
          x,
          y,
          b,
          !!side,
        )
        tower.texture = fortress
        tower.width = b
        tower.height = b
        tower.tint = [
          0xffffff, 0xdfd5c9, 0xffd49f, 0xffbdd6, 0xe89b75, 0xacc7ad, 0xeec59f,
          0xaecbff,
        ][g.arena]
        if (g.fx.some((e) => e.x === side * 100 && t - e.time < 0.18))
          tower.tint = 0xff7766
        if (r < 0.55)
          bars
            .moveTo(x, y - b * 0.2)
            .lineTo(x - 8, y)
            .lineTo(x + 4, y + 4)
            .lineTo(x - 6, y + b * 0.3)
            .stroke({ width: 3, color: 0x422924 })
        if (!hp) {
          tower.height = b * 0.36
          tower.y += b * 0.28
        }
        const by = tall ? y + (side ? 1 : -1) * b * 0.44 : y - b * 0.58
        bar(x, by, b, r, side, 12)
        label(g.mode === 2 && side ? '∞' : String(hp), x, by + 5, 0xffffff, 16)
      }
      for (const z of g.zones) {
        const victim = g.units.find((v) => v.key === z.key)
        if (!victim && z.key > 0) continue
        const [x, y] = point(victim?.x ?? z.x, victim?.lane ?? 0, w, h, tall)
        const radius = ((tall ? h : w) * 0.79 * cards[z.id].range) / 100
        shadow
          .ellipse(x, y, tall ? size : radius, tall ? radius : size)
          .fill({ color: 0xff7022, alpha: 0.23 })
        const mark = sprite(z.id, x, y - size * 0.5, size * 0.72)
        mark.alpha = 0.77
      }
      for (const u of g.units) {
        const c = cards[u.id],
          b =
            size *
            (u.mini
              ? 0.62
              : !c.speed
                ? 1.26
                : c.hp > 600
                  ? 1.15
                  : c.count > 1
                    ? 0.8
                    : 1)
        const [x, y] = point(u.x, u.lane, w, h, tall)
        const walk =
          motion && c.speed && u.cd <= 0 && u.freeze < t
            ? Math.sin(t * 13 + u.key)
            : 0
        const attack = motion && u.attack > t ? (u.side ? -1 : 1) * b * 0.19 : 0
        const sy =
          y -
          (c.air ? b * 0.63 : 0) -
          Math.abs(walk) * 3 +
          (motion && !walk ? Math.sin(t * 4 + u.key) * 1.3 : 0)
        if (u.first && ['Carga', 'Embestida'].includes(c.skill) && motion) {
          for (let i = 1; i <= 3; i++) {
            const [px, py] = point(
              u.x + (u.side ? 1 : -1) * i * 1.6,
              u.lane,
              w,
              h,
              tall,
            )
            shadow
              .circle(px, py + b * 0.32, 3 + i)
              .fill({ color: 0xffe6ae, alpha: 0.6 - i * 0.1 })
          }
        }

        shadow
          .ellipse(x, y + b * 0.39, b * 0.39, b * 0.105)
          .fill({ color: 0x2a1610, alpha: 0.34 })
        const s = sprite(
          u.id,
          x + (tall ? 0 : attack),
          sy - (tall ? attack : 0),
          b * (motion ? Math.min(1, 0.4 + (t - u.born) * 5) : 1),
          !!u.side,
        )
        s.rotation = walk * 0.07 + attack * 0.018
        if (tall && c.speed) {
          const image = directions[u.side].get(u.id)
          if (image) {
            s.texture = image
            s.scale.x = (Math.abs(s.scale.x) * atlas[u.id].width) / image.width
            s.scale.y *= atlas[u.id].height / image.height
          }
        }
        s.tint =
          u.freeze > t
            ? 0x72ddff
            : u.hit > t
              ? 0xff8989
              : u.slow > t
                ? 0xaaaaff
                : u.boost > t
                  ? 0xffd146
                  : 0xffffff
        bar(x, sy - b * 0.57, b * 0.74, u.hp / u.max, u.side)
        if (u.shield || u.fast > t || u.weak > t)
          label(
            u.shield ? '♦' : u.fast > t ? '»' : '↓',
            x + b * 0.44,
            sy - b * 0.45,
            0xffec6b,
          )
      }
      for (const p of g.shots) {
        const victim = g.units.find((v) => v.key === p.key)
        const a = (p.end - t) / 0.3,
          [x, y] = point(
            p.from * a + (victim?.x ?? p.to) * (1 - a),
            p.lane * a + (victim?.lane ?? 0) * (1 - a),
            w,
            h,
            tall,
          )
        bars
          .circle(x, y - Math.sin(a * Math.PI) * 24, 5)
          .fill(0xffda49)
          .stroke({ width: 2, color: 0x5c300e })
      }
      for (const e of g.fx.slice(-15)) {
        const [x, y] = point(e.x, e.lane, w, h, tall),
          age = t - e.time
        if (motion && age < 0.45) {
          const heal = e.text.startsWith('+')
          for (let i = 0; i < 6; i++) {
            const angle = i * 1.047 + e.time
            bars
              .circle(
                x + Math.cos(angle) * age * size * 1.6,
                y + Math.sin(angle) * age * size * 1.6 + age * age * 28,
                Math.max(1, 3 - age * 5),
              )
              .fill({ color: heal ? 0x84ff99 : 0xffdd66, alpha: 1 - age * 2 })
          }
        }
        if (e.id >= 0) {
          const death = e.text === '✦'
          const s = sprite(
            e.id,
            x,
            y,
            size * (death ? Math.max(0.05, 1 - age * 1.6) : 1.35),
          )
          s.alpha = 1 - age
          if (death && motion) s.rotation = age * 3
        } else if (motion)
          label(
            e.text,
            x,
            y - size * 0.45 - age * 38,
            e.text.startsWith('+') ? 0x79ff8e : 0xffedd4,
          )
      }
      if (demo)
        label('Bellotas ' + Math.floor(g.energy[0]), w / 2, 13, 0xffdb62)
      for (let i = si; i < sprites.length; i++) sprites[i].visible = false
      for (let i = ti; i < texts.length; i++) texts[i].visible = false
      app.render()
    },
  }
}
