export interface Dated {
  id: string
  createdAt: number
}

const dayKey = (t: number): string => new Date(t).toISOString().slice(0, 10)

function weekKey(t: number): string {
  const d = new Date(t)
  const utc = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
  const day = new Date(utc).getUTCDay() || 7
  const thursday = new Date(utc + (4 - day) * 86400000)
  const yearStart = Date.UTC(thursday.getUTCFullYear(), 0, 1)
  const week = Math.ceil(((thursday.getTime() - yearStart) / 86400000 + 1) / 7)
  return `${thursday.getUTCFullYear()}-W${week}`
}

export function selectExpired(entries: Dated[], keepDaily: number, keepWeekly: number): string[] {
  const sorted = [...entries].sort((a, b) => b.createdAt - a.createdAt)
  const keep = new Set<string>()
  const days = new Set<string>()
  const weeks = new Set<string>()
  for (const e of sorted) {
    const d = dayKey(e.createdAt)
    if (!days.has(d) && days.size < keepDaily) {
      days.add(d)
      keep.add(e.id)
    }
  }
  for (const e of sorted) {
    const w = weekKey(e.createdAt)
    if (!weeks.has(w) && weeks.size < keepWeekly) {
      weeks.add(w)
      keep.add(e.id)
    }
  }
  return sorted.filter((e) => !keep.has(e.id)).map((e) => e.id)
}
