export const sheets = ['/d575.webp', '/61d0.webp', '/11b6.webp']
export function art(i: number) {
  return {
    backgroundImage: 'url(' + sheets[Math.floor(i / 16)] + ')',
    backgroundPosition:
      ((i % 4) * 100) / 3 + '% ' + ((Math.floor(i / 4) % 4) * 100) / 3 + '%',
  }
}
export const clock = (n: number) =>
  Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0')
