import { useEffect, useRef, useState, type FormEvent } from 'react'
import { DiaryPlaceField, type DiaryPlaceSelection } from '../components/DiaryPlaceField'
import { SiteHeader } from '../components/SiteHeader'
import { TaskPageHeading } from '../components/TaskPageHeading'
import { diaryMoods, type Diary } from '../diaries'
import { saveDiary } from '../diaryRecords'
import { useAuthUserId } from '../authSession'
import { todayDate } from '../tasks'
import { getDiaryWeather, getWeatherCoordinates, weatherTypes } from '../weather'
import './TaskRegistrationPage.css'
import './DiaryRegistrationPage.css'

export function DiaryRegistrationPage({ diary, presetDate }: { diary?: Diary; presetDate?: string }) {
  const userId = useAuthUserId()
  const [initialDate] = useState(() => diary?.date ?? presetDate ?? todayDate())
  const [title, setTitle] = useState(diary?.title ?? '')
  const [date, setDate] = useState(initialDate)
  const [content, setContent] = useState(diary?.content ?? '')
  const [weather, setWeather] = useState(diary?.weather)
  const [weatherLoading, setWeatherLoading] = useState(false)
  const [weatherError, setWeatherError] = useState('')
  const weatherRequest = useRef<{ stale: boolean } | null>(null)
  const [mood, setMood] = useState(diary?.mood?.label ?? '')
  const [place, setPlace] = useState(diary?.place ?? '')
  const [selectedPlace, setSelectedPlace] = useState<DiaryPlaceSelection | null>(null)
  const [attemptedSubmit, setAttemptedSubmit] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'error'>('idle')
  const saving = useRef(false)
  const completedEdit = useRef(false)
  const detailHref = diary ? `/diary/${diary.id}` : undefined

  const titleError = attemptedSubmit && !title.trim()
  const dateError = attemptedSubmit && !date
  const isFutureDate = date > todayDate()
  const hasChanges = title !== (diary?.title ?? '') || date !== initialDate ||
    content !== (diary?.content ?? '') || weather?.icon !== diary?.weather?.icon ||
    weather?.label !== diary?.weather?.label || mood !== (diary?.mood?.label ?? '') ||
    place !== (diary?.place ?? '') || selectedPlace !== null

  useEffect(() => {
    if (!hasChanges) return

    function confirmLeaving(event: BeforeUnloadEvent) {
      if (completedEdit.current) return
      event.preventDefault()
      event.returnValue = true
    }

    window.addEventListener('beforeunload', confirmLeaving)
    return () => window.removeEventListener('beforeunload', confirmLeaving)
  }, [hasChanges])

  function discardWeatherResult() {
    if (weatherRequest.current) weatherRequest.current.stale = true
    setWeatherError('')
  }

  async function loadWeather() {
    if (!date || date > todayDate() || weatherRequest.current || saving.current) return

    const request = { stale: false }
    weatherRequest.current = request
    setWeatherLoading(true)
    setWeatherError('')
    let locationResolved = false

    try {
      const coordinates = await getWeatherCoordinates()
      locationResolved = true
      if (request.stale) return
      const result = await getDiaryWeather(coordinates, date, todayDate())
      if (request.stale) return
      if (result) {
        setWeather(result)
        setSaveStatus('idle')
      } else {
        setWeatherError('선택한 날짜의 날씨 데이터가 없습니다.')
      }
    } catch (error) {
      if (request.stale) return
      if (locationResolved) {
        setWeatherError('날씨를 불러오지 못했습니다. 다시 시도해 주세요.')
      } else if ((error as GeolocationPositionError | undefined)?.code === 1) {
        setWeatherError('위치 권한이 거부되었습니다. 브라우저에서 위치 접근을 허용해 주세요.')
      } else {
        setWeatherError('현재 위치를 확인할 수 없습니다. 브라우저의 위치 설정을 확인해 주세요.')
      }
    } finally {
      weatherRequest.current = null
      setWeatherLoading(false)
    }
  }

  async function submitDiary(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving.current) return

    setAttemptedSubmit(true)
    const trimmedTitle = title.trim()
    if (!trimmedTitle || !date) {
      event.currentTarget.querySelector<HTMLInputElement>(trimmedTitle ? '#diary-date' : '#diary-title')?.focus()
      return
    }

    saving.current = true
    discardWeatherResult()
    setSaveStatus('saving')
    try {
      const id = await saveDiary(userId, diary?.id, {
        title: trimmedTitle,
        date,
        content,
        place: place.trim() || null,
        placeReference: selectedPlace,
        weather: weather ?? null,
        mood: diaryMoods.find(({ label }) => label === mood) ?? (diary?.mood?.label === mood ? diary.mood : null),
      })
      completedEdit.current = true
      window.location.replace(`/diary/${id}`)
    } catch {
      saving.current = false
      setSaveStatus('error')
    }
  }

  return (
    <>
      <SiteHeader currentPage="diary" />
      <main className="shell dashboard">
        <TaskPageHeading title={diary ? '일기 수정' : '일기 작성'} backHref={detailHref ?? '/diary'}
          backLabel={diary ? '일기 상세로 돌아가기' : '일기 목록으로 돌아가기'} />
        <form className="card task-registration-form diary-registration-form" aria-labelledby="task-page-title" noValidate
          onSubmit={submitDiary} onChange={() => setSaveStatus('idle')} aria-busy={saveStatus === 'saving'}>
          <div className="task-field">
            <label htmlFor="diary-title">일기 제목 <span aria-hidden="true">*</span></label>
            <input id="diary-title" name="title" type="text" required readOnly={saveStatus === 'saving'} value={title}
              aria-invalid={titleError || undefined} aria-describedby={titleError ? 'diary-title-error' : undefined}
              onChange={(event) => setTitle(event.currentTarget.value)} />
            {titleError && <p id="diary-title-error" role="alert">일기 제목을 입력해 주세요.</p>}
          </div>

          <div className="task-field">
            <label htmlFor="diary-date">날짜 <span aria-hidden="true">*</span></label>
            <input id="diary-date" name="date" type="date" required readOnly={saveStatus === 'saving'} value={date}
              aria-invalid={dateError || undefined} aria-describedby={dateError ? 'diary-date-error' : undefined}
              onChange={(event) => {
                discardWeatherResult()
                setDate(event.currentTarget.value)
              }} />
            {dateError && <p id="diary-date-error" role="alert">날짜를 선택해 주세요.</p>}
          </div>

          <div className="task-field">
            <label htmlFor="diary-content">일기 내용</label>
            <textarea id="diary-content" name="content" rows={9} readOnly={saveStatus === 'saving'} value={content}
              onChange={(event) => setContent(event.currentTarget.value)} />
          </div>

          <div className="diary-side-fields">
            <div className="task-field" role="group" aria-labelledby="diary-weather-label">
              <label className="diary-field-label" id="diary-weather-label" htmlFor="diary-weather">날씨</label>
              <div className="diary-weather-row">
                <select id="diary-weather" value={weather?.label ?? ''} disabled={saveStatus === 'saving'}
                  onChange={(event) => {
                    const label = event.currentTarget.value
                    discardWeatherResult()
                    setWeather(weatherTypes.find((type) => type.label === label))
                  }}>
                  <option value="">날씨 선택</option>
                  {weather && !weatherTypes.some(({ label }) => label === weather.label) &&
                    <option value={weather.label}>{weather.label}</option>}
                  {weatherTypes.map(({ label }) => <option key={label}>{label}</option>)}
                </select>
                <button className="more-button diary-form-button" type="button"
                  disabled={!date || isFutureDate || weatherLoading || saveStatus === 'saving'} onClick={loadWeather}>
                  날씨 불러오기
                </button>
              </div>
              <p className="muted diary-weather-status" role="status">
                {isFutureDate ? '미래 날짜의 날씨는 불러올 수 없습니다.' :
                  weatherLoading ? '날씨를 불러오는 중입니다.' : ''}
              </p>
              {weatherError && <p role="alert">{weatherError}</p>}
            </div>

            <fieldset className="diary-mood-field">
              <legend className="diary-field-label">기분</legend>
              <div className="diary-moods">
                {diaryMoods.map(({ emoji, label }) => (
                  <button key={label} className="more-button diary-form-button diary-mood" type="button"
                    disabled={saveStatus === 'saving'} aria-pressed={mood === label} onClick={() => {
                      setMood(mood === label ? '' : label)
                      setSaveStatus('idle')
                    }}>
                    <span aria-hidden="true">{emoji}</span>{label}
                  </button>
                ))}
              </div>
            </fieldset>

            {diary ? <div className="task-field">
              <label htmlFor="diary-place">장소</label>
              <div className="diary-place-row">
                <input id="diary-place" name="place" type="text" placeholder="장소 이름 입력" readOnly={saveStatus === 'saving'} value={place}
                  onChange={(event) => setPlace(event.currentTarget.value)} />
                <button className="more-button diary-form-button" type="button" disabled>장소 검색</button>
              </div>
            </div> : <DiaryPlaceField selected={selectedPlace} disabled={saveStatus === 'saving'} onSelect={(selection) => {
              setSelectedPlace(selection)
              setSaveStatus('idle')
            }} />}
          </div>

          <div className="diary-submit-row">
            {saveStatus === 'error' && <p role="alert">일기를 저장하지 못했습니다. 다시 시도해 주세요.</p>}
            <button className="task-action" type="submit" disabled={saveStatus === 'saving'}>
              {saveStatus === 'saving' ? '저장 중…' : diary ? '수정 완료' : '저장'}
            </button>
          </div>
        </form>
      </main>
    </>
  )
}
