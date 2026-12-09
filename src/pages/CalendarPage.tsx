import { useLayoutEffect, useRef, useState } from 'react'
import { Icon } from '../components/Icon'
import { SiteHeader } from '../components/SiteHeader'
import type { Diary } from '../diaries'
import { useDiaries } from '../useDiaries'
import { taskDateFormat, todayDate } from '../tasks'
import { type TodoListItem } from '../todoQueries'
import { useDatedTodos } from '../useDatedTodos'
import { useKoreanHolidays } from '../useKoreanHolidays'
import './CalendarPage.css'

const weekdays = ['일', '월', '화', '수', '목', '금', '토']
const filters = [
  { value: 'all', label: '전체' },
  { value: 'tasks', label: '할 일' },
  { value: 'diary', label: '일기' },
] as const
const monthFormat = new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long', timeZone: 'UTC' })
const previewLimit = 2

type CalendarRecord = { kind: 'tasks'; item: TodoListItem } | { kind: 'diary'; item: Diary }

function RecordLink({ record }: { record: CalendarRecord }) {
  const mood = record.kind === 'diary' ? record.item.mood : undefined
  const completed = record.kind === 'tasks' && record.item.is_completed
  const label = record.kind === 'diary' ? '일기' : completed ? '완료한 할 일' : '할 일'

  return (
    <a className={`calendar-record calendar-record-${record.kind}`} href={`/${record.kind}/${record.item.id}`}
      title={record.item.title} aria-label={[label, record.item.title, mood?.label].filter(Boolean).join(', ')}>
      <Icon name={record.kind} />
      {mood && <span aria-hidden="true">{mood.emoji}</span>}
      <span className={completed ? 'task-title-completed' : undefined}>{record.item.title}</span>
    </a>
  )
}

export function CalendarPage() {
  const today = todayDate()
  const [month, setMonth] = useState(() => new Date(`${today.slice(0, 7)}-01`))
  const [filter, setFilter] = useState<(typeof filters)[number]['value']>('all')
  const [selectedDate, setSelectedDate] = useState<string>()
  const dialog = useRef<HTMLDialogElement>(null)
  const year = month.getUTCFullYear()
  const monthIndex = month.getUTCMonth()
  const firstWeekday = month.getUTCDay()
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate()
  const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7
  const monthStart = month.toISOString().slice(0, 10)
  const monthEnd = `${monthStart.slice(0, 8)}${daysInMonth}`
  const todos = useDatedTodos(monthStart, monthEnd)
  const diaries = useDiaries(monthStart, monthEnd)
  const holidays = useKoreanHolidays(year)
  const records = new Map<string, CalendarRecord[]>()

  function addRecord(date: string, record: CalendarRecord) {
    const dayRecords = records.get(date)
    if (dayRecords) dayRecords.push(record)
    else records.set(date, [record])
  }

  if (Array.isArray(todos)) {
    for (const item of todos) {
      if (item.due_date) addRecord(item.due_date, { kind: 'tasks', item })
    }
  }
  if (Array.isArray(diaries)) {
    for (const item of diaries) addRecord(item.date, { kind: 'diary', item })
  }

  const selectedRecords = selectedDate ? records.get(selectedDate) ?? [] : []
  const loadingMessage = todos === null ? (
    <p className="muted" role="status">할 일을 불러오는 중입니다.</p>
  ) : todos === 'error' ? (
    <p className="muted" role="alert">할 일을 불러오지 못했습니다.</p>
  ) : null
  const diaryMessage = diaries === null ? (
    <p className="muted" role="status">일기를 불러오는 중입니다.</p>
  ) : diaries === 'error' ? (
    <p className="muted" role="alert">일기를 불러오지 못했습니다.</p>
  ) : null
  const selectedDateInMonth = selectedDate && selectedDate >= monthStart && selectedDate <= monthEnd

  useLayoutEffect(() => {
    if (selectedDate) dialog.current?.showModal()
  }, [selectedDate])

  function moveMonth(offset: number) {
    setMonth(new Date(Date.UTC(year, monthIndex + offset, 1)))
  }

  return (
    <>
      <SiteHeader currentPage="calendar" />
      <main className="shell dashboard">
        <section className="card calendar-card" aria-labelledby="calendar-month">
          <div className="calendar-toolbar">
            <div className="calendar-navigation">
              <div className="calendar-month-control">
                <button className="more-button calendar-previous" type="button" aria-label="이전 달"
                  onClick={() => moveMonth(-1)}><Icon name="arrow" /></button>
                <h1 id="calendar-month" aria-live="polite">{monthFormat.format(month)}</h1>
                <button className="more-button" type="button" aria-label="다음 달"
                  onClick={() => moveMonth(1)}><Icon name="arrow" /></button>
              </div>
              <button className="more-button" type="button"
                onClick={() => setMonth(new Date(`${todayDate().slice(0, 7)}-01`))}>오늘</button>
            </div>
            <div className="calendar-filters" role="group" aria-label="기록 필터">
              {filters.map(({ value, label }) => (
                <button key={value} className="more-button" type="button" aria-pressed={filter === value}
                  onClick={() => setFilter(value)}>{label}</button>
              ))}
            </div>
          </div>
          {filter !== 'diary' && loadingMessage}
          {filter !== 'tasks' && diaryMessage}
          <div className="calendar-scroll" tabIndex={0} role="region" aria-labelledby="calendar-month">
            <div className="calendar-grid">
              {weekdays.map((day) => <div className="calendar-weekday" key={day}>{day}</div>)}
              {Array.from({ length: cellCount }, (_, index) => {
                const day = new Date(Date.UTC(year, monthIndex, index - firstWeekday + 1))
                const date = day.toISOString().slice(0, 10)
                const dateLabel = taskDateFormat.format(day)
                const holidayNames = day.getUTCMonth() === monthIndex ? holidays.get(date) : undefined
                const allDayRecords = records.get(date) ?? []
                const hasRecords = allDayRecords.length > 0
                const dayRecords = allDayRecords.filter(({ kind }) => filter === 'all' || kind === filter)
                const remaining = dayRecords.length - previewLimit

                return (
                  <div className="calendar-day" key={date} data-outside={day.getUTCMonth() !== monthIndex}
                    data-today={date === today} data-holiday={Boolean(holidayNames)}>
                    <button className="calendar-date" type="button" data-has-records={hasRecords}
                      aria-describedby={holidayNames ? `calendar-holiday-${date}` : undefined}
                      aria-label={hasRecords ? `${dateLabel}, 기록 있음` : dateLabel} aria-haspopup="dialog"
                      aria-current={date === today ? 'date' : undefined} onClick={() => setSelectedDate(date)}>
                      {day.getUTCDate()}
                    </button>
                    {holidayNames && (
                      <span className="calendar-holiday" id={`calendar-holiday-${date}`}>
                        {holidayNames.join(', ')}
                      </span>
                    )}
                    {dayRecords.slice(0, previewLimit).map((record) => (
                      <RecordLink key={`${record.kind}-${record.item.id}`} record={record} />
                    ))}
                    {remaining > 0 && (
                      <button className="calendar-more" type="button" aria-haspopup="dialog"
                        aria-label={`${dateLabel} 기록 ${remaining}개 더보기`} onClick={() => setSelectedDate(date)}>
                        +{remaining}개 더보기
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        <dialog ref={dialog} className="card calendar-dialog" aria-labelledby="calendar-dialog-title"
          onClose={() => setSelectedDate(undefined)}>
          <div className="card-heading">
            <h2 id="calendar-dialog-title">{selectedDate && taskDateFormat.format(new Date(selectedDate))}</h2>
            <form method="dialog"><button className="more-button" type="submit">닫기</button></form>
          </div>
          {selectedRecords.length ? (
            <ul className="calendar-dialog-records">
              {selectedRecords.map((record) => (
                <li key={`${record.kind}-${record.item.id}`}><RecordLink record={record} /></li>
              ))}
            </ul>
          ) : (!selectedDateInMonth || (!loadingMessage && !diaryMessage)) && <p className="muted">이 날짜에 기록이 없습니다.</p>}
          {selectedDateInMonth && loadingMessage}
          {selectedDateInMonth && diaryMessage}
          {selectedDate && (
            <div className="calendar-quick-actions">
              <a className="task-action" href={`/tasks/new?date=${selectedDate}`}>할 일 등록</a>
              <a className="task-action" href={`/diary/new?date=${selectedDate}`}>일기 작성</a>
            </div>
          )}
        </dialog>
      </main>
    </>
  )
}
