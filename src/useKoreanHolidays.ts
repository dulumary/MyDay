import { useEffect, useState } from 'react'

type Holidays = ReadonlyMap<string, readonly string[]>
type CachedHolidays = { expiresAt: number; holidays: Holidays }

const cacheDuration = 60 * 60 * 1000
const emptyHolidays: Holidays = new Map()
const cache = new Map<number, CachedHolidays>()
const requests = new Map<number, Promise<Holidays>>()

function parseHolidays(data: unknown, year: number): Holidays {
  if (!Array.isArray(data)) throw new Error('Invalid holiday response')

  const holidays = new Map<string, string[]>()
  for (const item of data) {
    if (!item || typeof item.name !== 'string' || !item.name.trim() ||
      typeof item.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(item.date) ||
      !item.date.startsWith(`${year}-`)) throw new Error('Invalid holiday entry')

    const name = item.name.trim()
    const names = holidays.get(item.date)
    if (!names) holidays.set(item.date, [name])
    else if (!names.includes(name)) names.push(name)
  }
  return holidays
}

function readCache(key: string, year: number): CachedHolidays | undefined {
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (typeof stored?.expiresAt === 'number' && stored.expiresAt > Date.now()) {
      return { expiresAt: stored.expiresAt, holidays: parseHolidays(stored.data, year) }
    }
  } catch {
    // Fetch again if storage is unavailable or the saved data is invalid.
  }
}

export async function loadKoreanHolidays(year: number): Promise<Holidays> {
  const key = `my-day:holidays:kasi:KR:${year}`
  const cached = cache.get(year)
  if (cached && cached.expiresAt > Date.now()) return cached.holidays

  const stored = readCache(key, year)
  if (stored) {
    cache.set(year, stored)
    return stored.holidays
  }

  const pending = requests.get(year)
  if (pending) return pending

  const request = (async () => {
    const response = await fetch(`/api/holidays?year=${year}`, { cache: 'no-cache' })
    if (!response.ok) return emptyHolidays
    const data: unknown = await response.json()
    const holidays = parseHolidays(data, year)
    const expiresAt = Date.now() + cacheDuration
    cache.set(year, { expiresAt, holidays })
    try {
      localStorage.setItem(key, JSON.stringify({ expiresAt, data }))
    } catch {
      // The in-memory cache also works when storage is unavailable.
    }
    return holidays
  })().catch(() => emptyHolidays).finally(() => requests.delete(year))

  requests.set(year, request)
  return request
}

export function useKoreanHolidays(year: number): Holidays {
  const [result, setResult] = useState<{ year: number; holidays: Holidays }>()

  useEffect(() => {
    let active = true
    void loadKoreanHolidays(year).then((holidays) => {
      if (active) setResult({ year, holidays })
    })
    return () => { active = false }
  }, [year])

  return result?.year === year ? result.holidays : emptyHolidays
}
