import { useEffect, useState } from 'react'

type Holidays = ReadonlyMap<string, readonly string[]>
type CachedHolidays = { expiresAt: number; holidays: Holidays }

const cacheDuration = 24 * 60 * 60 * 1000
const emptyHolidays: Holidays = new Map()
const cache = new Map<number, CachedHolidays>()
const requests = new Map<number, Promise<Holidays>>()
const koreanNames = new Map([
  ["New Year's Day", '신정'],
  ['Lunar New Year', '설날'],
  ['Independence Movement Day', '삼일절'],
  ['Labour Day', '노동절'],
  ["Children's Day", '어린이날'],
  ["Buddha's Birthday", '부처님오신날'],
  ['Local Election Day', '전국동시지방선거일'],
  ['Presidential Election Day', '대통령선거일'],
  ['National Assembly Election Day', '국회의원선거일'],
  ['Memorial Day', '현충일'],
  ['Constitution Day', '제헌절'],
  ['Liberation Day', '광복절'],
  ['Chuseok', '추석'],
  ['National Foundation Day', '개천절'],
  ['Hangul Day', '한글날'],
  ['Christmas Day', '성탄절'],
  ['Temporary Public Holiday', '임시공휴일'],
])

function koreanName(name: string) {
  if (/[가-힣]/.test(name)) return name
  if (/\b(substitute|alternative|observed)\b/i.test(name)) return '대체공휴일'
  return koreanNames.get(name) ?? '공휴일'
}

function parseHolidays(data: unknown, year: number): Holidays {
  if (!Array.isArray(data)) throw new Error('Invalid holiday response')

  const holidays = new Map<string, string[]>()
  for (const item of data) {
    if (!item || item.countryCode !== 'KR' || item.nationalHoliday !== true ||
      !Array.isArray(item.holidayTypes) || !item.holidayTypes.includes('Public') ||
      typeof item.name !== 'string' || typeof item.date !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(item.date) || item.date.slice(0, 4) !== String(year)) continue

    const name = koreanName(item.name.trim())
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
  const key = `my-day:holidays:v4:KR:${year}`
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
    const response = await fetch(`https://nagerholidays.com/api/v4/Holidays/KR/${year}`, {
      cache: 'no-cache',
    })
    // The API returns 400 for unsupported years.
    if (!response.ok && response.status !== 400) return emptyHolidays
    const data: unknown = response.ok ? await response.json() : []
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
