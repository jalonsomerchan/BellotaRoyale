// The same focus order drives keyboard arrows and the Steam Deck D-pad.
function navigate(key: string) {
  const modal = document.querySelectorAll<HTMLElement>('.veil')
  const root = modal[modal.length - 1] ?? document.querySelector('main')
  if (!root) return
  const active = document.activeElement
  const controls = Array.from(
    root.querySelectorAll<HTMLElement>('button:enabled,input,select,summary'),
  ).filter((el) => el.offsetWidth)
  if (!controls.length) return
  if (key === 'Escape') {
    if (root.classList.contains('battle')) return
    const exit =
      root.querySelector<HTMLElement>('[aria-label="Cerrar"]') ??
      controls.find((x) => ['Volver', 'Continuar'].includes(x.innerText))
    exit?.click()
    return
  }
  if (key === 'Enter') {
    ;(controls.find((el) => el === active) ?? controls[0]).click()
    return
  }
  const direction = key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1
  if (
    active instanceof HTMLSelectElement &&
    (key === 'ArrowLeft' || key === 'ArrowRight')
  ) {
    let n = active.selectedIndex + direction
    while (active.options[n]?.disabled) n += direction
    if (active.options[n]) {
      active.selectedIndex = n
      active.dispatchEvent(new Event('change', { bubbles: true }))
    }
    return
  }
  const i = controls.findIndex((el) => el === active)
  controls[
    i < 0 ? 0 : (i + direction + controls.length) % controls.length
  ].focus()
}
export function controls() {
  window.addEventListener('keydown', (e) => {
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLSelectElement
    )
      return
    if (
      e.key.startsWith('Arrow') ||
      (e.key === 'Escape' && !document.querySelector('.battle'))
    ) {
      e.preventDefault()
      navigate(e.key)
    }
  })
  let previous = new Set<number>()
  window.addEventListener('gamepadconnected', () => {
    if (previous.has(-1)) return
    previous.add(-1)
    const poll = setInterval(() => {
      const pad = navigator.getGamepads().find(Boolean)
      if (!pad) {
        clearInterval(poll)
        previous.clear()
        return
      }
      const inGame =
        !!document.querySelector('.battle') && !document.querySelector('.veil')
      const mapping: Record<number, string> = inGame
        ? { 0: '1', 1: '2', 2: '3', 3: '4', 5: '5', 9: 'Escape' }
        : {
            0: 'Enter',
            1: 'Escape',
            9: 'Escape',
            12: 'ArrowUp',
            13: 'ArrowDown',
            14: 'ArrowLeft',
            15: 'ArrowRight',
          }
      pad.buttons.forEach((v, i) => {
        if (!v.pressed) {
          previous.delete(i)
          return
        }
        if (previous.has(i)) return
        previous.add(i)
        const key = mapping[i]
        if (!key) return
        if (inGame) window.dispatchEvent(new KeyboardEvent('keydown', { key }))
        else navigate(key)
      })
    }, 40)
  })
}
