import { Icon } from './components/Icon'
import { SiteHeader } from './components/SiteHeader'
import { DiaryDetailPage } from './pages/DiaryDetailPage'
import { DiaryListPage } from './pages/DiaryListPage'
import { DiaryRegistrationPage } from './pages/DiaryRegistrationPage'
import { TaskListPage } from './pages/TaskListPage'
import { TaskRegistrationPage } from './pages/TaskRegistrationPage'
import { TaskDetailPage } from './pages/TaskDetailPage'
import { sampleTasks } from './tasks'
import { sampleDiaries } from './diaries'
import './App.css'

const today = '2026-12-01'
const weather = { temperature: 8, label: '맑음' }
const tasks = { total: 5, completed: 3 }
const diaries = [
  { date: '2026-11-30', title: '따뜻한 커피로 시작한 월요일', weather: '맑음', icon: 'sun' },
  { date: '2026-11-29', title: '느긋하게 보낸 주말', weather: '흐림', icon: 'cloud' },
] as const

const dateFormat = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
})
const weekdayFormat = new Intl.DateTimeFormat('ko-KR', { weekday: 'long', timeZone: 'UTC' })

function MoreButton({ section }: { section: string }) {
  return (
    <button className="more-button" type="button" aria-label={section + ' 더보기'} disabled>
      더보기 <Icon name="arrow" />
    </button>
  )
}

function App() {
  if (/^\/diary\/new\/?$/.test(window.location.pathname)) {
    return <DiaryRegistrationPage />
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
    return <TaskRegistrationPage />
  }

  if (/^\/tasks\/?$/.test(window.location.pathname)) {
    return <TaskListPage />
  }

  const taskRoute = /^\/tasks\/(\d+)(\/edit)?\/?$/.exec(window.location.pathname)
  if (taskRoute) {
    const task = sampleTasks.find(({ id }) => id === Number(taskRoute[1]))
    if (task && taskRoute[2]) return <TaskRegistrationPage task={task} />
    return <TaskDetailPage task={task} />
  }

  const completion = Math.round((tasks.completed / tasks.total) * 100)
  const date = new Date(today)

  return (
    <>
      <SiteHeader currentPage="home" />
      <main className="shell dashboard">
        <div className="page-heading">
          <h1>오늘의 하루</h1>
          <time dateTime={today}>
            {dateFormat.format(date)} {weekdayFormat.format(date)}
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
                <MoreButton section="할 일" />
              </div>
              <dl className="task-counts">
                <div><dt>오늘 할 일</dt><dd>{tasks.total}개</dd></div>
                <div><dt>완료한 할 일</dt><dd>{tasks.completed}개</dd></div>
              </dl>
              <div className="progress-label"><span id="progress-label">완료율</span><strong>{completion}%</strong></div>
              <progress aria-labelledby="progress-label" value={completion} max={100} />
            </section>
          </div>
          <section className="card diary-card" aria-labelledby="diary-title">
            <div className="card-heading">
              <h2 id="diary-title"><span className="section-icon"><Icon name="diary" /></span>최근 일기</h2>
              <MoreButton section="일기" />
            </div>
            <ul className="diary-list">
              {diaries.map((diary) => (
                <li key={diary.date}>
                  <div className="diary-meta">
                    <time dateTime={diary.date}>{dateFormat.format(new Date(diary.date))}</time>
                    <span className="weather-tag"><Icon name={diary.icon} />{diary.weather}</span>
                  </div>
                  <h3>{diary.title}</h3>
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
