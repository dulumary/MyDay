import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Icon } from '../components/Icon'
import { SiteHeader } from '../components/SiteHeader'
import { TaskPageHeading } from '../components/TaskPageHeading'
import { diaryMoods, type Diary } from '../diaries'
import { todayDate } from '../tasks'
import './TaskRegistrationPage.css'
import './DiaryRegistrationPage.css'

const sampleWeather = { icon: 'sun', label: '맑음' } as const

export function DiaryRegistrationPage({ diary, presetDate }: { diary?: Diary; presetDate?: string }) {
  const [initialDate] = useState(() => diary?.date ?? presetDate ?? todayDate())
  const [title, setTitle] = useState(diary?.title ?? '')
  const [date, setDate] = useState(initialDate)
  const [content, setContent] = useState(diary?.content ?? '')
  const [weather, setWeather] = useState(diary?.weather)
  const [mood, setMood] = useState(diary?.mood?.label ?? '')
  const [place, setPlace] = useState(diary?.place ?? '')
  const [attemptedSubmit, setAttemptedSubmit] = useState(false)
  const [validated, setValidated] = useState(false)
  const completedEdit = useRef(false)
  const detailHref = diary ? `/diary/${diary.id}` : undefined

  const titleError = attemptedSubmit && !title.trim()
  const dateError = attemptedSubmit && !date
  const hasChanges = title !== (diary?.title ?? '') || date !== initialDate ||
    content !== (diary?.content ?? '') || weather?.icon !== diary?.weather?.icon ||
    weather?.label !== diary?.weather?.label || mood !== (diary?.mood?.label ?? '') ||
    place !== (diary?.place ?? '')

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

  function validateDiary(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAttemptedSubmit(true)
    setValidated(Boolean(title.trim() && date))
    if (!title.trim()) event.currentTarget.querySelector<HTMLInputElement>('#diary-title')?.focus()
    else if (!date) event.currentTarget.querySelector<HTMLInputElement>('#diary-date')?.focus()
    else if (detailHref) {
      completedEdit.current = true
      window.location.replace(detailHref)
    }
  }

  return (
    <>
      <SiteHeader currentPage="diary" />
      <main className="shell dashboard">
        <TaskPageHeading title={diary ? '일기 수정' : '일기 작성'} backHref={detailHref ?? '/diary'}
          backLabel={diary ? '일기 상세로 돌아가기' : '일기 목록으로 돌아가기'} />
        <form className="card task-registration-form diary-registration-form" aria-labelledby="task-page-title" noValidate
          onSubmit={validateDiary} onChange={() => setValidated(false)}>
          <div className="task-field">
            <label htmlFor="diary-title">일기 제목 <span aria-hidden="true">*</span></label>
            <input id="diary-title" name="title" type="text" required value={title}
              aria-invalid={titleError || undefined} aria-describedby={titleError ? 'diary-title-error' : undefined}
              onChange={(event) => setTitle(event.currentTarget.value)} />
            {titleError && <p id="diary-title-error" role="alert">일기 제목을 입력해 주세요.</p>}
          </div>

          <div className="task-field">
            <label htmlFor="diary-date">날짜 <span aria-hidden="true">*</span></label>
            <input id="diary-date" name="date" type="date" required value={date}
              aria-invalid={dateError || undefined} aria-describedby={dateError ? 'diary-date-error' : undefined}
              onChange={(event) => setDate(event.currentTarget.value)} />
            {dateError && <p id="diary-date-error" role="alert">날짜를 선택해 주세요.</p>}
          </div>

          <div className="task-field">
            <label htmlFor="diary-content">일기 내용</label>
            <textarea id="diary-content" name="content" rows={9} value={content}
              onChange={(event) => setContent(event.currentTarget.value)} />
          </div>

          <div className="diary-side-fields">
            <div className="task-field" role="group" aria-labelledby="diary-weather-label">
              <p className="diary-field-label" id="diary-weather-label">날씨</p>
              <div className="diary-weather-row">
                <p className="muted" role="status">
                  {weather ? <span className="weather-tag"><Icon name={weather.icon} />{weather.label}</span> : '불러온 날씨가 없습니다.'}
                </p>
                <button className="more-button diary-form-button" type="button" onClick={() => {
                  if (weather?.icon !== sampleWeather.icon || weather?.label !== sampleWeather.label) setValidated(false)
                  setWeather(sampleWeather)
                }}>날씨 불러오기</button>
              </div>
            </div>

            <fieldset className="diary-mood-field">
              <legend className="diary-field-label">기분</legend>
              <div className="diary-moods">
                {diaryMoods.map(({ emoji, label }) => (
                  <button key={label} className="more-button diary-form-button diary-mood" type="button"
                    aria-pressed={mood === label} onClick={() => {
                      setMood(mood === label ? '' : label)
                      setValidated(false)
                    }}>
                    <span aria-hidden="true">{emoji}</span>{label}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="task-field">
              <label htmlFor="diary-place">장소</label>
              <div className="diary-place-row">
                <input id="diary-place" name="place" type="text" placeholder="장소 이름 입력" value={place}
                  onChange={(event) => setPlace(event.currentTarget.value)} />
                <button className="more-button diary-form-button" type="button" disabled>장소 검색</button>
              </div>
            </div>
          </div>

          <div className="diary-submit-row">
            {validated && <p className="muted" role="status">필수 항목을 모두 입력했습니다. 입력 내용은 저장되지 않습니다.</p>}
            <button className="task-action" type="submit">{diary ? '수정 완료' : '저장'}</button>
          </div>
        </form>
      </main>
    </>
  )
}
