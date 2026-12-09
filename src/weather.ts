export const weatherTypes = [
  { codes: [0], label: '맑음', icon: 'sun' },
  { codes: [1, 2], label: '구름조금', icon: 'partlyCloudy' },
  { codes: [3, 45, 48], label: '흐림', icon: 'cloud' },
  { codes: [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99], label: '비', icon: 'rain' },
  { codes: [71, 73, 75, 77, 85, 86], label: '눈', icon: 'snow' },
] as const

type Coordinates = { latitude: number; longitude: number }
type CurrentWeather = {
  temperature: number
  type: (typeof weatherTypes)[number]
}

const seoul = { latitude: 37.5665, longitude: 126.9780 }
const forecastUrl = 'https://api.open-meteo.com/v1/forecast'
const archiveUrl = 'https://archive-api.open-meteo.com/v1/archive'
const cacheDuration = 30 * 60 * 1000
const pendingRequests = new Map<string, Promise<CurrentWeather>>()

export function getWeatherType(code: number) {
  return weatherTypes.find(({ codes }) => (codes as readonly number[]).includes(code))
}

export function getWeatherCoordinates(): Promise<Coordinates> {
  return new Promise<Coordinates>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }),
      reject,
      { timeout: 10_000 },
    )
  })
}

export function getWeatherLocation(): Promise<{ coordinates: Coordinates; isSeoulFallback: boolean }> {
  return getWeatherCoordinates().then(
    (coordinates) => ({ coordinates, isSeoulFallback: false }),
    () => ({ coordinates: seoul, isSeoulFallback: true }),
  )
}

async function fetchWeather(url: string, { latitude, longitude }: Coordinates, options: Record<string, string>) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    ...options,
  })
  const response = await fetch(`${url}?${params}`, { signal: AbortSignal.timeout(10_000) })
  if (!response.ok) throw new Error(`Weather request failed: ${response.status}`)
  return response.json()
}

export async function getDiaryWeather(coordinates: Coordinates, date: string, today: string) {
  if (date < '1940-01-01') return undefined
  // The diary date input and today's date both use the browser's local calendar.
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
  let code: unknown
  if (date === today) {
    const { current } = await fetchWeather(forecastUrl, coordinates, { current: 'weather_code', timezone })
    if (current?.time?.slice(0, 10) === date) code = current.weather_code
  } else {
    const daysAgo = (Date.parse(today) - Date.parse(date)) / 86_400_000
    // Forecast covers recent days even when historical reanalysis is delayed.
    const { daily } = await fetchWeather(daysAgo <= 7 ? forecastUrl : archiveUrl, coordinates, {
      start_date: date,
      end_date: date,
      daily: 'weather_code',
      timezone,
    })
    const index = daily?.time?.indexOf(date) ?? -1
    if (index >= 0) code = daily.weather_code?.[index]
  }
  return typeof code === 'number' ? getWeatherType(code) : undefined
}

function parseWeather(data: unknown): CurrentWeather {
  if (data && typeof data === 'object' && 'temperature_2m' in data && 'weather_code' in data) {
    const { temperature_2m, weather_code } = data
    const type = typeof weather_code === 'number' ? getWeatherType(weather_code) : undefined
    if (type && typeof temperature_2m === 'number' && Number.isFinite(temperature_2m)) {
      return { temperature: Math.round(temperature_2m), type }
    }
  }
  throw new Error('Invalid current weather data')
}

export async function getCurrentWeather({ latitude, longitude }: Coordinates): Promise<CurrentWeather> {
  // Reuse weather across small variations in geolocation readings.
  const cacheKey = `my-day:weather:${latitude.toFixed(4)},${longitude.toFixed(4)}`
  try {
    const cached = JSON.parse(localStorage.getItem(cacheKey) ?? 'null')
    const age = Date.now() - cached?.savedAt
    if (Number.isFinite(cached?.savedAt) && age >= 0 && age < cacheDuration) {
      return parseWeather(cached.current)
    }
  } catch {
    // Storage may be unavailable or contain invalid data.
  }

  const pending = pendingRequests.get(cacheKey)
  if (pending) return pending

  const request = (async () => {
    const data = await fetchWeather(forecastUrl, { latitude, longitude }, {
      current: 'temperature_2m,weather_code',
      temperature_unit: 'celsius',
      timezone: 'auto',
    })
    const weather = parseWeather(data?.current)
    try {
      localStorage.setItem(cacheKey, JSON.stringify({ savedAt: Date.now(), current: data.current }))
    } catch {
      // Weather remains usable when storage is unavailable.
    }
    return weather
  })()

  pendingRequests.set(cacheKey, request)
  try {
    return await request
  } finally {
    pendingRequests.delete(cacheKey)
  }
}
