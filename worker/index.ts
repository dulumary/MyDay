import { XMLParser, XMLValidator } from 'fast-xml-parser'

type Env = {
  KASI_SERVICE_KEY?: string
  ASSETS: { fetch(request: Request): Promise<Response> }
}

type Holiday = { date: string; name: string }

const endpoint = 'https://apis.data.go.kr/B090041/openapi/service/SpcdeInfoService/getRestDeInfo'
const parser = new XMLParser({ parseTagValue: false })
const cacheSeconds = 6 * 60 * 60
const requests = new Map<string, Promise<Holiday[]>>()

async function loadMonth(year: string, month: string, serviceKey: string) {
  const url = new URL(endpoint)
  url.search = new URLSearchParams({ ServiceKey: serviceKey, solYear: year, solMonth: month, numOfRows: '100' }).toString()
  const holidays: Holiday[] = []
  let received = 0

  for (let page = 1; ; page++) {
    url.searchParams.set('pageNo', String(page))
    const response = await fetch(url, { cache: 'no-store', redirect: 'manual', signal: AbortSignal.timeout(8000) })
    if (!response.ok) throw new Error('Holiday request failed')
    const xml = await response.text()
    if (xml.includes('<!DOCTYPE') || XMLValidator.validate(xml) !== true) {
      throw new Error('Invalid holiday XML')
    }
    const result = parser.parse(xml).response
    const body = result?.body
    if (result?.header?.resultCode !== '00' || !/^\d+$/.test(body?.totalCount ?? '') ||
        (body.pageNo != null && Number(body.pageNo) !== page)) {
      throw new Error('Invalid holiday response')
    }

    const total = Number(body.totalCount)
    const item = body.items?.item
    const items = item == null ? [] : Array.isArray(item) ? item : [item]
    if (!Number.isSafeInteger(total) || (total > 0 && items.length === 0)) {
      throw new Error('Invalid holiday page')
    }

    for (const entry of items) {
      const { locdate, dateName, isHoliday } = entry
      if (typeof locdate !== 'string' || !/^\d{8}$/.test(locdate) ||
          !locdate.startsWith(year + month) || typeof dateName !== 'string' ||
          !dateName.trim() || (isHoliday !== 'Y' && isHoliday !== 'N')) {
        throw new Error('Invalid holiday entry')
      }
      if (isHoliday === 'Y') {
        holidays.push({ date: `${year}-${month}-${locdate.slice(6)}`, name: dateName.trim() })
      }
    }

    received += items.length
    if (received === total) return holidays
    if (received > total) throw new Error('Invalid holiday count')
  }
}

async function loadYear(year: string, serviceKey: string) {
  const holidays: Holiday[] = []
  // Stay below the Workers limit on simultaneous upstream connections.
  for (let firstMonth = 1; firstMonth <= 12; firstMonth += 4) {
    const months = Array.from({ length: 4 }, (_, index) => String(firstMonth + index).padStart(2, '0'))
    const pages = await Promise.all(months.map((month) => loadMonth(year, month, serviceKey)))
    holidays.push(...pages.flat())
  }
  return holidays
}

function errorResponse(status: number, error: string) {
  return Response.json({ error }, { status, headers: { 'Cache-Control': 'no-store' } })
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname !== '/api/holidays') return env.ASSETS.fetch(request)
    if (request.method !== 'GET') return errorResponse(405, 'Method not allowed')
    const year = url.searchParams.get('year')
    if (!year || !/^[1-9]\d{3}$/.test(year)) return errorResponse(400, 'Invalid year')
    if (!env.KASI_SERVICE_KEY) return errorResponse(503, 'Holiday service unavailable')

    const cache = (caches as CacheStorage & { default: Cache }).default
    const cacheKey = new Request(new URL(`/api/holidays?year=${year}`, url.origin))
    const cached = await cache.match(cacheKey).catch(() => undefined)
    if (cached) return cached

    let pending = requests.get(year)
    if (!pending) {
      pending = loadYear(year, env.KASI_SERVICE_KEY)
      requests.set(year, pending)
    }
    try {
      const response = Response.json(await pending, {
        headers: { 'Cache-Control': `public, max-age=${cacheSeconds}` },
      })
      await cache.put(cacheKey, response.clone()).catch(() => undefined)
      return response
    } catch {
      return errorResponse(502, 'Holiday service request failed')
    } finally {
      if (requests.get(year) === pending) requests.delete(year)
    }
  },
}
