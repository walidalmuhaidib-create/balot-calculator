export type Team = 0 | 1
export type Pair = [number, number]
export const TARGET = 152
export const MAX_POINTS = 999

export function readPoints(input: string) {
  const digits = input.trim().replace(/[٠-٩۰-۹]/g, d => String(d.charCodeAt(0) & 15))
  if (!/^\d*$/.test(digits) || Number(digits) > MAX_POINTS) return null
  return Number(digits)
}

export function totals(rounds: Pair[]): Pair {
  return rounds.reduce<Pair>(([a, b], [us, them]) => [a + us, b + them], [0, 0])
}

export function winner([us, them]: Pair): Team | null {
  if (us === them || Math.max(us, them) < TARGET) return null
  return us > them ? 0 : 1
}

export function addRound(rounds: Pair[], points: Pair): Pair[] {
  if (winner(totals(rounds)) !== null || !points.some(Boolean)) return rounds
  return [...rounds, points]
}

export function isPair(row: unknown): row is Pair {
  return Array.isArray(row) && row.length === 2 &&
    row.every(n => Number.isInteger(n) && n >= 0 && n <= MAX_POINTS)
}

export const limits = {sun: 130, hukm: 162}
export type Contract = keyof typeof limits

// Convert the counted team's raw cards, including the last trick, before bonuses.
export function splitCards(raw: number, contract: Contract, team: Team): Pair {
  if (!Number.isInteger(raw) || raw < 0 || raw > limits[contract]) {
    throw new RangeError('Invalid card total')
  }
  const sun = contract === 'sun'
  const points = sun
    ? (raw % 10 === 5 ? raw / 5 : 2 * Math.round(raw / 10))
    : Math.floor((raw + 4) / 10)
  const rest = (sun ? 26 : 16) - points
  return team === 0 ? [points, rest] : [rest, points]
}
