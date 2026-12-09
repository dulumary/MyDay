import { useEffect, useRef, useState } from 'react'
import { searchDiaryPlaces, type DiaryPlaceReference, type DiaryPlaceResult } from '../kakaoMaps'

import { DiaryPlaceMap } from './DiaryPlaceMap'

export type DiaryPlaceSelection = DiaryPlaceResult & DiaryPlaceReference

export function DiaryPlaceField({ selected, onSelect, disabled }: {
  selected: DiaryPlaceSelection | null
  onSelect: (place: DiaryPlaceSelection | null) => void
  disabled: boolean
}) {
  const [input, setInput] = useState('')
  const [results, setResults] = useState<{ keyword: string; places: DiaryPlaceResult[] } | null>(null)
  const [status, setStatus] = useState<'idle' | 'loading' | 'empty' | 'error'>('idle')
  const request = useRef(0)

  useEffect(() => () => { request.current += 1 }, [])

  async function search() {
    const keyword = input.trim()
    if (!keyword || disabled || status === 'loading') return

    const currentRequest = ++request.current
    setResults(null)
    setStatus('loading')
    try {
      const places = await searchDiaryPlaces(keyword)
      if (currentRequest !== request.current) return
      setResults(places.length ? { keyword, places } : null)
      setStatus(places.length ? 'idle' : 'empty')
    } catch {
      if (currentRequest === request.current) setStatus('error')
    }
  }

  return (
    <div className="task-field diary-place-field">
      <label htmlFor="diary-place">장소</label>
      <div className="diary-place-row">
        <input id="diary-place" type="text" placeholder="장소명 또는 주소 입력" value={input}
          readOnly={disabled} onChange={(event) => {
            request.current += 1
            setInput(event.currentTarget.value)
            setResults(null)
            setStatus('idle')
          }} onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return
            event.preventDefault()
            void search()
          }} />
        <button className="more-button diary-form-button" type="button"
          disabled={disabled || !input.trim() || status === 'loading'} onClick={search}>장소 검색</button>
      </div>
      <div className="diary-place-status" role="status">
        {status === 'loading' && '장소를 검색하는 중입니다.'}
        {status === 'empty' && '검색 결과가 없습니다.'}
        {status === 'error' && '장소 검색에 실패했습니다. 다시 시도해 주세요.'}
      </div>
      {results && (
        <div>
          <p className="muted diary-place-status">검색 결과 제공 카카오맵</p>
          <ul className="diary-place-results" aria-label="장소 검색 결과">
            {results.places.map((place) => (
              <li key={place.id ?? `${place.address}:${place.x}:${place.y}`}>
                <button className="more-button diary-form-button" type="button" disabled={disabled} onClick={() => {
                  onSelect({ ...place, keyword: results.keyword })
                  setResults(null)
                }}>
                  {place.name && <strong>{place.name}</strong>}
                  <span>{place.address}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {selected && (
        <>
          <div className="diary-place-row diary-place-selected">
            <div>
              {selected.name && <strong>{selected.name}</strong>}
              <div>{selected.address}</div>
            </div>
            <button className="more-button diary-form-button" type="button" disabled={disabled} onClick={() => {
              request.current += 1
              setResults(null)
              setStatus('idle')
              setInput('')
              onSelect(null)
            }}>장소 제거</button>
          </div>
          <DiaryPlaceMap key={`${selected.x}:${selected.y}`} x={selected.x} y={selected.y} error={<p role="alert">지도를 불러오지 못했습니다. 장소를 제거하고 일기를 저장할 수 있습니다.</p>} />
        </>
      )}
    </div>
  )
}
