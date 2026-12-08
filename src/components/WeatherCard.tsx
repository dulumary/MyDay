import { useEffect, useState } from 'react'
import { getCurrentWeather, getWeatherLocation } from '../weather'
import { Icon } from './Icon'

type WeatherState =
  | { status: 'loading' | 'error'; isSeoulFallback: boolean }
  | { status: 'ready'; isSeoulFallback: boolean; weather: Awaited<ReturnType<typeof getCurrentWeather>> }

export function WeatherCard() {
  const [state, setState] = useState<WeatherState>({ status: 'loading', isSeoulFallback: false })

  useEffect(() => {
    let active = true

    async function loadWeather() {
      const { coordinates, isSeoulFallback } = await getWeatherLocation()
      if (!active) return
      setState({ status: 'loading', isSeoulFallback })

      try {
        const weather = await getCurrentWeather(coordinates)
        if (active) setState({ status: 'ready', isSeoulFallback, weather })
      } catch {
        if (active) setState({ status: 'error', isSeoulFallback })
      }
    }

    void loadWeather()
    return () => { active = false }
  }, [])

  return (
    <section className="card weather-card" aria-labelledby="weather-title">
      <h2 id="weather-title">오늘의 날씨</h2>
      <div className="weather-reading" role="status">
        {state.status === 'ready' && (
          <span className="weather-symbol"><Icon name={state.weather.type.icon} /></span>
        )}
        <div>
          {state.status === 'ready' && (
            <>
              <p className="temperature">{state.weather.temperature}℃</p>
              <p className="muted">{state.weather.type.label}</p>
            </>
          )}
          {state.status === 'loading' && <p className="muted">날씨를 불러오는 중입니다.</p>}
          {state.status === 'error' && <p className="muted">날씨를 불러오지 못했습니다.</p>}
          {state.isSeoulFallback && <p className="muted">서울 기준</p>}
        </div>
      </div>
      <p className="muted weather-source">
        출처 <a href="https://open-meteo.com/">Open-Meteo</a>
        {' · '}<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
        {' · 날씨 코드를 5가지 유형으로 분류'}
      </p>
    </section>
  )
}
