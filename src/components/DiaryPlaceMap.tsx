import { useEffect, useRef, useState, type ReactNode } from 'react'
import { loadKakaoMaps, type DiaryPlaceResult } from '../kakaoMaps'
import './DiaryPlaceMap.css'

export function DiaryPlaceMap({ x, y, error }: Pick<DiaryPlaceResult, 'x' | 'y'> & { error: ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    let active = true
    let disposeMap: (() => void) | undefined

    loadKakaoMaps().then((maps) => {
      if (!active) return
      const latitude = Number(y)
      const longitude = Number(x)
      if (!y || !x || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        throw new Error('Invalid place coordinates')
      }
      const position = new maps.LatLng(latitude, longitude)
      const map = new maps.Map(container, { center: position, level: 4 })
      const marker = new maps.Marker({ map, position })
      const timer = window.setTimeout(() => setFailed(true), 10_000)
      const tilesLoaded = () => {
        window.clearTimeout(timer)
        setFailed(false)
      }
      disposeMap = () => {
        window.clearTimeout(timer)
        maps.event.removeListener(map, 'tilesloaded', tilesLoaded)
        marker.setMap(null)
      }
      maps.event.addListener(map, 'tilesloaded', tilesLoaded)
    }).catch(() => {
      if (active) setFailed(true)
    })

    return () => {
      active = false
      disposeMap?.()
      container.replaceChildren()
    }
  }, [x, y])

  return (
    <>
      <div className="diary-place-map" ref={containerRef} role="region" aria-label="선택한 장소 지도" />
      {failed && error}
    </>
  )
}
