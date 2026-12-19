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
