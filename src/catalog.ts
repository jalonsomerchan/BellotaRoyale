export type Target = 'Edificios' | 'Aliados' | 'Tierra' | 'Tierra y aire'
export type Kind = 'Aérea' | 'Construcción' | 'Terrestre' | 'Hechizo'
export type Card = {
  id: number
  name: string
  cost: number
  hp: number
  damage: number
  speed: number
  range: number
  delay: number
  skill: Skill
  power: number
  duration: number
  count: number
  kind: Kind
  air: boolean
  targets: Target
  role: 'Ataque' | 'Defensa' | 'Apoyo'
}
type Row = [
  string,
  number,
  number,
  number,
  number,
  number,
  number,
  string,
  number?,
  number?,
  number?,
  Target?,
]
// Nombre, coste, vida, daño, velocidad, alcance, intervalo, habilidad, potencia, duración, cantidad y objetivo.
const rows = [
  ['Cerdo ibérico', 5, 890, 69, 6, 3, 1.3, 'Asedio', 0, 0, 1, 'Edificios'],
  ['Cigüeña soldado', 3, 210, 41, 10, 5, 0.85, 'Vuelo'],
  ['Pastor', 3, 185, 51, 5, 21, 1.2, 'Honda'],
  ['Jarramplas', 4, 680, 38, 5, 3, 1, 'Provocar', 16, 7],
  ['Pero Palo', 5, 640, 155, 4, 4, 1.6, 'Mazazo'],
  ['Legionarios de Mérida', 3, 100, 24, 6, 3, 1, 'Escudo', 55, 0, 3],
  ['Abuela zapatillera', 3, 165, 66, 5, 18, 1.25, 'Zapatillazo'],
  ['Cabra montesa', 3, 305, 47, 7, 3, 1, 'Carga', 97],
  ['Lobos de Monfragüe', 4, 146, 33, 10, 3, 0.8, 'Manada', 0, 0, 3],
  ['Toro bravo', 6, 790, 103, 7, 3, 1.35, 'Carga', 171, 0, 1, 'Edificios'],
  ['Conquistador', 4, 475, 65, 6, 4, 0.9, 'Estocada'],
  ['Picota explosiva', 2, 0, 115, 0, 8, 0, 'Explosión'],
  ['Torre de la Alcazaba', 4, 600, 62, 0, 23, 1.2, 'Saeta', 0, 32],
  ['Chozo', 3, 400, 0, 0, 0, 6, 'Guardias', 5, 24],
  ['Molino', 4, 480, 0, 0, 25, 1, 'Freno', 45, 30],
  ['Corral ibérico', 5, 510, 0, 0, 0, 6, 'Lechones', 0, 30],
  ['Fuente curativa', 3, 365, 0, 0, 23, 2, 'Sanar', 55, 24],
  ['Lluvia de nabos', 3, 0, 152, 0, 14, 0, 'Bombardeo'],
  ['Tormenta del Jerte', 4, 0, 168, 0, 16, 0, 'Ralentizar', 45, 5],
  ['Nube de pimentón', 3, 0, 39, 0, 13, 1, 'Quemar', 0, 6],
  ['Estampida ibérica', 5, 225, 47, 12, 3, 1, 'Carga', 45, 12, 4],
  ['Lince ibérico', 4, 286, 58, 10, 3, 0.72, 'Salto', 10],
  ['Jabalí', 4, 468, 67, 8, 3, 1, 'Embestida', 10],
  ['Burro', 3, 733, 30, 3, 3, 1.5, 'Aguante'],
  ['Buitre de Monfragüe', 4, 322, 69, 8, 6, 1, 'Vuelo'],
  ['Ovejas merinas', 2, 64, 14, 7, 3, 1, 'Rebaño', 0, 0, 5],
  ['Mastín extremeño', 3, 395, 39, 7, 3, 0.9, 'Proteger', 35],
  ['Arquero de Trujillo', 3, 120, 54, 5, 29, 1.1, 'Tiro largo'],
  ['Legionario veterano', 5, 498, 91, 5, 4, 1.15, 'Escudo', 260],
  ['Tamborilero', 3, 240, 26, 6, 9, 3, 'Ritmo', 40, 0],
  ['Curandera', 4, 260, 0, 5, 18, 1.65, 'Sanar', 73],
  ['Merodeador', 2, 104, 61, 13, 3, 0.65, 'Cuchillada'],
  ['Gigante de la Vera', 7, 1360, 153, 3, 4, 2.1, 'Mazazo'],
  ['Catapulta romana', 5, 245, 114, 4, 26, 2.4, 'Área', 9, 0, 1, 'Tierra'],
  ['Ariete', 4, 540, 95, 8, 3, 1.2, 'Asedio', 0, 0, 1, 'Edificios'],
  ['Carro de refuerzos', 5, 484, 39, 5, 3, 1, 'Refuerzos', 5],
  ['Torre de vigilancia', 4, 395, 36, 0, 30, 0.7, 'Vigía', 0, 30],
  ['Empalizada', 3, 850, 0, 0, 0, 1, 'Barrera', 0, 22],
  ['Colmena', 3, 320, 0, 0, 0, 5, 'Abejas', 40, 22],
  ['Granero', 5, 340, 0, 0, 0, 5, 'Cosecha', 1, 36],
  ['Enjambre de avispas', 3, 0, 65, 0, 0, 1, 'Picaduras', 0, 6],
  ['Niebla del Tajo', 3, 0, 0, 0, 24, 0, 'Debilitar', 50, 8],
  ['Riada del Guadiana', 5, 0, 85, 0, 28, 0, 'Empujar', 23],
  ['Helada del Jerte', 4, 0, 0, 0, 17, 0, 'Congelar', 100, 4],
  ['Viento de la Sierra', 2, 0, 0, 0, 30, 0, 'Acelerar', 60, 7],
  ['Lluvia de bellotas', 2, 0, 0, 0, 0, 0, 'Recargar', 4],
  ['Refuerzo de murallas', 4, 0, 0, 0, 0, 0, 'Reparar', 315],
  ['Fiesta del pueblo', 4, 0, 0, 0, 32, 0, 'Potenciar', 50, 8],
] as const satisfies readonly Row[]
type Skill = (typeof rows)[number][7]
const data: readonly (readonly [
  string,
  number,
  number,
  number,
  number,
  number,
  number,
  Skill,
  number?,
  number?,
  number?,
  Target?,
])[] = rows
export const cards: Card[] = data.map(
  (
    [
      name,
      cost,
      hp,
      damage,
      speed,
      range,
      delay,
      skill,
      power = 0,
      duration = 0,
      count = 1,
      target,
    ],
    id,
  ) => {
    const air = skill === 'Vuelo' || skill === 'Abejas'
    return {
      id,
      name,
      cost,
      hp,
      damage,
      speed,
      range,
      delay,
      skill,
      power,
      duration,
      count,
      air,
      targets:
        target ??
        (['Sanar', 'Acelerar', 'Potenciar', 'Reparar', 'Recargar'].includes(
          skill,
        )
          ? 'Aliados'
          : air || range > 10 || !hp
            ? 'Tierra y aire'
            : 'Tierra'),
      kind: !hp
        ? 'Hechizo'
        : !speed
          ? 'Construcción'
          : air
            ? 'Aérea'
            : 'Terrestre',
      role:
        !damage && skill !== 'Barrera'
          ? 'Apoyo'
          : hp > 500 || (hp && !speed)
            ? 'Defensa'
            : 'Ataque',
    }
  },
)
export const arenas = [
  'Dehesa extremeña',
  'Cáceres monumental',
  'Teatro romano de Mérida',
  'Valle del Jerte',
  'Alcazaba de Badajoz',
  'Monfragüe',
  'Trujillo medieval',
  'Garganta de los Infiernos',
]
export const starter = [0, 2, 1, 5, 11, 12, 7, 6, 8, 16, 18, 3]
export const animals = [0, 1, 7, 8, 9, 20, 21, 22, 23, 24, 25, 26]
export const modes = [
  'Batalla rápida',
  'Campaña',
  'Supervivencia',
  'Desafíos',
  'Entrenamiento',
  'Tutorial',
]
export const challenges = [
  'Doble cosecha',
  'Solo animales',
  'Baraja loca',
  'Murallas de papel',
  'Rebajas en la feria',
  'Sin hechizos',
  'Legión romana',
  'A paso ligero',
  'Torres de hierro',
  'Secano',
  'Rebaño veloz',
  'Asedio fugaz',
  'Feria sin magia',
  'Bestias de cristal',
  'Caos doble',
  'Tropa relámpago',
  'Legión blindada',
  'Hambre de lobos',
  'Último bastión',
  'Gran fiesta',
].map((name, i) => ({
  name,
  rules: [
    'doble',
    'animal',
    'azar',
    'débil',
    'oferta',
    'sin',
    'roma',
    'rápido',
    'fuerte',
    'lento',
    'animal rápido',
    'débil rápido',
    'sin oferta',
    'animal débil',
    'azar doble',
    'oferta rápido',
    'roma fuerte',
    'animal lento',
    'débil lento',
    'rápido doble oferta',
  ][i].split(' '),
}))

export const unlocked = (stage: number) => [
  ...starter,
  ...cards
    .map((c) => c.id)
    .filter((i) => !starter.includes(i))
    .slice(0, stage),
]
export const regions = (stage: number) => Math.min(8, 1 + Math.floor(stage / 5))
export const rulesText: Record<string, string> = {
  doble: 'Doble recarga',
  animal: 'Solo animales',
  azar: 'Mazos al azar',
  débil: '1200 de vida',
  oferta: 'Tropas por una menos',
  sin: 'Sin hechizos',
  roma: 'Mazo romano',
  rápido: 'Marcha ×1,5',
  fuerte: '4200 de vida',
  lento: 'Recarga ×0,65',
}
