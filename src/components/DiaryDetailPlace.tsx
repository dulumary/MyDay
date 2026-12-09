import { useEffect, useState } from 'react'
import { fetchDiaryPlace } from '../diaryRecords'
import { findDiaryPlace, type DiaryPlaceResult } from '../kakaoMaps'
import { DiaryPlaceMap } from './DiaryPlaceMap'

type PlaceState =
  | { status: 'loading' | 'none' }
  | { status: 'unavailable' | 'error'; href?: string }
  | { status: 'found'; place: DiaryPlaceResult; href?: string }

function getKakaoPlaceLink(value: string | null | undefined, id: string | null) {
  if (value) {
    try {
      const url = new URL(value)
      if ((url.protocol === 'https:' || url.protocol === 'http:') &&
          (url.hostname === 'place.map.kakao.com' || url.hostname === 'map.kakao.com') &&
          !url.username && !url.password) {
        url.protocol = 'https:'
        return url.href
      }
    } catch {
      // The place ID can still provide the Kakao Maps link.
    }
  }
  return id && /^\d+$/.test(id) ? `https://map.kakao.com/link/map/${id}` : undefined
}

export function DiaryDetailPlace({ userId, diaryId, legacyPlace }: {
  userId: string
  diaryId: string
  legacyPlace?: string
}) {
  const [state, setState] = useState<PlaceState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    let href: string | undefined

    async function loadPlace() {
      const reference = await fetchDiaryPlace(userId, diaryId, signal)
      if (signal.aborted) return
      if (!reference || !(reference.place_id || reference.place_url || reference.place_keyword)) {
        setState({ status: 'none' })
        return
      }

      const { place_id: id, place_url: url, place_keyword: keyword } = reference
      href = getKakaoPlaceLink(url, id)
      const place = id && keyword?.trim() ? await findDiaryPlace(keyword.trim(), id, signal) : null
      if (signal.aborted) return
      setState(place
        ? { status: 'found', place, href: href ?? getKakaoPlaceLink(place.url, id) }
        : { status: 'unavailable', href })
    }

    void loadPlace().catch(() => {
      if (!signal.aborted) setState({ status: 'error', href })
    })
    return () => controller.abort()
  }, [userId, diaryId, attempt])

  function retry() {
    setState({ status: 'loading' })
    setAttempt((value) => value + 1)
  }

  if (state.status === 'none' && !legacyPlace) return null
  const href = 'href' in state ? state.href : undefined
  const retryButton = (
    <button className="more-button diary-detail-button" type="button" onClick={retry}>다시 시도</button>
  )

  return (
    <section className="diary-detail-place" aria-labelledby="diary-place-title">
      <h3 id="diary-place-title">장소</h3>
      {legacyPlace && state.status !== 'found' && <p>{legacyPlace}</p>}
      {state.status === 'loading' && <p className="muted" role="status">장소 정보를 불러오는 중입니다.</p>}
      {state.status === 'unavailable' && <p className="muted" role="status">장소 정보를 불러올 수 없습니다.</p>}
      {state.status === 'error' && (
        <>
          <p role="alert">장소 조회에 실패했습니다.</p>
          <div className="diary-detail-place-actions">{retryButton}</div>
        </>
      )}
      {state.status === 'found' && (
        <>
          <p><strong>{state.place.name}</strong></p>
          <p>{state.place.address}</p>
          <DiaryPlaceMap x={state.place.x} y={state.place.y} error={
            <>
              <p role="alert">지도를 불러오지 못했습니다.</p>
              <div className="diary-detail-place-actions">{retryButton}</div>
            </>
          } />
        </>
      )}
      {href && (
        <div className="diary-detail-place-actions">
          <a className="more-button diary-detail-button" href={href} target="_blank" rel="noopener noreferrer">
            카카오맵에서 보기
          </a>
        </div>
      )}
    </section>
  )
}
