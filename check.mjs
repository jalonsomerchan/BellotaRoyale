import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--enable-unsafe-swiftshader', '--no-sandbox'],
})
try {
  const p = await b.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const click = (name) =>
    p.getByRole('button', { name, exact: true }).click({ timeout: 5000 })
  const snap = async (name) => {
    await p.waitForTimeout(420)
    await p.screenshot({ path: 'test-results/' + name + '.png' })
  }
  await mkdir('test-results', { recursive: true })
  await p.goto(process.env.URL || 'http://localhost:4219')
  await p.waitForSelector('nav', { timeout: 15000 })
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await p.context().setOffline(true)
  await p.reload()
  await p.waitForSelector('nav')
  const sizes = [
    [390, 844],
    [844, 390],
    [768, 1024],
    [1366, 768],
  ]
  for (const scene of ['home', 'game']) {
    if (scene === 'game') {
      for (const name of ['Jugar', 'Batalla rápida', '¡A la batalla!'])
        await click(name)
      await p.waitForSelector('canvas')
      assert.equal(await p.locator('.last-played.side-0').count(), 0)
      await p.locator('.hand button').first().click()
      await p.waitForSelector('.last-played.side-0[data-card-id="0"]')
      await p.waitForSelector('.last-played.side-1', { timeout: 20000 })
      assert.match(
        await p.locator('.last-played.side-0').innerText(),
        /Cerdo ibérico/,
      )
    }
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height })
      await snap(scene + width)
      if (scene === 'game') {
        assert.equal(await p.locator('.hand button').count(), 5)
        assert.equal(
          await p.locator('.last-played.side-0').getAttribute('data-card-id'),
          '0',
        )
        assert.ok(
          await p.locator('.last-played.side-0').evaluate((own) => {
            const field = own.parentElement.getBoundingClientRect()
            const rival = own.parentElement
              .querySelector('.side-1')
              .getBoundingClientRect()
            const player = own.getBoundingClientRect()
            const inside = (r) =>
              r.left >= field.left &&
              r.right <= field.right &&
              r.top >= field.top &&
              r.bottom <= field.bottom
            return (
              inside(player) &&
              inside(rival) &&
              (innerHeight > innerWidth
                ? player.top > rival.bottom &&
                  player.left > field.left + field.width / 2
                : player.right <= field.left + field.width / 2 &&
                  rival.left >= field.left + field.width / 2)
            )
          }),
        )
        assert.match(
          await p.locator('.hand button').first().innerText(),
          /Pastor/,
        )
        assert.ok(
          await p
            .locator('.hand')
            .evaluate((e) => e.getBoundingClientRect().bottom <= innerHeight),
        )
      }
    }
  }
  await p.waitForTimeout(3200)
  await p.reload()
  await p.getByRole('button', { name: /Reanudar/ }).click()
  await p.waitForSelector('canvas')
  assert.match(await p.locator('.hand button').first().innerText(), /Pastor/)
  assert.equal(
    await p.locator('.last-played.side-0').getAttribute('data-card-id'),
    '0',
  )
  await click('Pausa')
  await click('Abandonar')
  await click('Colección')
  assert.equal(await p.locator('.card').count(), 48)
  await snap('collection')
  await p.locator('.grid .card').first().click()
  await p.waitForSelector('.demo canvas')
  await snap('demo')
  await click('Volver')
  await click('Cerrar')
  await click('Mazos')
  await click('Duplicar')
  await click('Editar')
  await p.locator('input').fill('La Vera')
  await click('Guardar')
  await click('Cerrar')
  await p.reload()
  await click('Mazos')
  assert.equal(await p.locator('option:checked').innerText(), 'La Vera')
  await p.keyboard.press('Escape')
  await p.waitForSelector('.veil', { state: 'hidden' })

  for (let i = 0; i < 8; i++) {
    await p.setViewportSize({
      width: i % 2 ? 844 : 390,
      height: i % 2 ? 390 : 844,
    })
    await click('Jugar')
    await click('Entrenamiento')
    await p.locator('select').first().selectOption(String(i))
    await click('¡A la batalla!')
    await p.waitForSelector('canvas')
    await snap('arena' + i)
    await click('Pausa')
    await click('Abandonar')
  }
  assert.deepEqual(errors, [])
  console.log('PWA offline, recovery, rotation, collection and 8 arenas OK')
} finally {
  await b.close()
}
