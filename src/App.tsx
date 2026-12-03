import { Icon } from './components/Icon'
import { SiteHeader } from './components/SiteHeader'
import { CalendarPage } from './pages/CalendarPage'
import { DiaryDetailPage } from './pages/DiaryDetailPage'
import { DiaryListPage } from './pages/DiaryListPage'
import { DiaryRegistrationPage } from './pages/DiaryRegistrationPage'
import { TaskListPage } from './pages/TaskListPage'
import { TaskRegistrationPage } from './pages/TaskRegistrationPage'
import { TaskDetailPage, TodoDetailRoute } from './pages/TaskDetailPage'
import { sampleTasks, taskDateFormat, todayDate } from './tasks'
import { sampleDiaries, sortDiaries } from './diaries'
import { useDatedTodos } from './useDatedTodos'
import './App.css'

const weather = { temperature: 8, label: '맑음' }
const weekdayFormat = new Intl.DateTimeFormat('ko-KR', { weekday: 'long', timeZone: 'UTC' })

function MoreLink({ section, href }: { section: string; href: string }) {
  return (
    <a className="more-button dashboard-link" href={href} aria-label={section + ' 더보기'}>
      더보기 <Icon name="arrow" />
    </a>
  )
}

function App() {
  if (/^\/calendar\/?$/.test(window.location.pathname)) {
    return <CalendarPage />
  }

  const dateParam = new URLSearchParams(window.location.search).get('date')
  const parsedDate = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? new Date(dateParam) : undefined
  const initialDate = parsedDate && Number.isFinite(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === dateParam ? dateParam : undefined

  if (/^\/diary\/new\/?$/.test(window.location.pathname)) {
    return <DiaryRegistrationPage presetDate={initialDate} />
  }

  if (/^\/diary\/?$/.test(window.location.pathname)) {
    return <DiaryListPage />
  }

  const diaryRoute = /^\/diary\/(\d+)(\/edit)?\/?$/.exec(window.location.pathname)
  if (diaryRoute) {
    const id = Number(diaryRoute[1])
    const diary = diaryRoute[2] && sampleDiaries.find((entry) => entry.id === id)
    if (diary) return <DiaryRegistrationPage diary={diary} />
    return <DiaryDetailPage id={id} />
  }

  if (/^\/tasks\/new\/?$/.test(window.location.pathname)) {
    return <TaskRegistrationPage presetDate={initialDate} />
  }

  if (/^\/tasks\/?$/.test(window.location.pathname)) {
    return <TaskListPage />
  }

  const todoRoute = /^\/tasks\/([\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12})(\/edit)?\/?$/i.exec(window.location.pathname)
  if (todoRoute) {
    return <TodoDetailRoute key={todoRoute[1]} id={todoRoute[1]} edit={Boolean(todoRoute[2])} />
  }

  const taskRoute = /^\/tasks\/(\d+)(\/edit)?\/?$/.exec(window.location.pathname)
  if (taskRoute) {
    const task = sampleTasks.find(({ id }) => id === Number(taskRoute[1]))
    if (task && taskRoute[2]) return <TaskRegistrationPage task={task} />
    return <TaskDetailPage task={task} />
  }

  if (/^\/tasks\/[^/]+(?:\/edit)?\/?$/.test(window.location.pathname)) {
    return <TaskDetailPage />
  }

  return <HomeDashboard />
}

function HomeDashboard() {
  const today = todayDate()
  const date = new Date(today)
  const result = useDatedTodos(today, today)
  const todayTasks = Array.isArray(result) ? result : null
  const completed = todayTasks?.filter((task) => task.is_completed).length ?? 0
  const completion = todayTasks?.length ? Math.round((completed / todayTasks.length) * 100) : 0
  const diaries = sortDiaries(sampleDiaries).slice(0, 3)

  return (
    <>
      <SiteHeader currentPage="home" />
      <main className="shell dashboard">
        <div className="page-heading dashboard-heading">
          <h1>오늘의 하루</h1>
          <time dateTime={today}>
            {taskDateFormat.format(date)} {weekdayFormat.format(date)}
          </time>
        </div>
        <div className="dashboard-grid">
          <div className="summary-column">
            <section className="card weather-card" aria-labelledby="weather-title">
              <h2 id="weather-title">오늘의 날씨</h2>
              <div className="weather-reading">
                <span className="weather-symbol"><Icon name="sun" /></span>
                <div>
                  <p className="temperature">{weather.temperature}°C</p>
                  <p className="muted">{weather.label}</p>
                </div>
              </div>
            </section>
            <section className="card" aria-labelledby="tasks-title">
              <div className="card-heading">
                <h2 id="tasks-title"><span className="section-icon"><Icon name="tasks" /></span>할 일 요약</h2>
                <MoreLink section="할 일" href="/tasks" />
              </div>
              <dl className="task-counts">
                <div><dt>오늘 할 일</dt><dd>{todayTasks ? `${todayTasks.length}개` : '—'}</dd></div>
                <div><dt>완료한 할 일</dt><dd>{todayTasks ? `${completed}개` : '—'}</dd></div>
              </dl>
              <div className="progress-label"><span id="progress-label">완료율</span><strong>{todayTasks ? `${completion}%` : '—'}</strong></div>
              <progress aria-labelledby="progress-label" value={result === null ? undefined : completion} max={100} />
              {result === null && <p className="muted" role="status">오늘 할 일을 불러오는 중입니다.</p>}
              {result === 'error' && <p className="muted" role="alert">오늘 할 일을 불러오지 못했습니다.</p>}
            </section>
          </div>
          <section className="card diary-card" aria-labelledby="diary-title">
            <div className="card-heading">
              <h2 id="diary-title"><span className="section-icon"><Icon name="diary" /></span>최근 일기</h2>
              <MoreLink section="일기" href="/diary" />
            </div>
            <ul className="diary-list">
              {diaries.map((diary) => (
                <li key={diary.id}>
                  <div className="diary-meta">
                    <time dateTime={diary.date}>{taskDateFormat.format(new Date(diary.date))}</time>
                    {diary.weather && <span className="weather-tag"><Icon name={diary.weather.icon} />{diary.weather.label}</span>}
                  </div>
                  <h3><a className="dashboard-link" href={`/diary/${diary.id}`}>{diary.title}</a></h3>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </>
  )
}

export default App
