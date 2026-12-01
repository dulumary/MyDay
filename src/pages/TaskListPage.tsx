import { useState } from 'react'
import { Icon } from '../components/Icon'
import { SiteHeader } from '../components/SiteHeader'
import './TaskListPage.css'

const sampleTasks = [
  { id: 1, title: '주간 일정 정리하기', date: '2026-12-01', completed: false },
  { id: 2, title: '도서관 책 반납하기', date: '2026-12-03', completed: false },
  { id: 3, title: '아침 산책하기', date: '2026-12-01', completed: true },
  { id: 4, title: '다음 주 장보기 목록 작성하기', date: '2026-12-05', completed: false },
  { id: 5, title: '11월 지출 정리하기', date: '2026-11-30', completed: true },
]

const filters = [
  { id: 'all', label: '전체' },
  { id: 'pending', label: '미완료' },
  { id: 'completed', label: '완료' },
] as const

const dateFormat = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
})

export function TaskListPage() {
  const [tasks, setTasks] = useState(sampleTasks)
  const [filter, setFilter] = useState<(typeof filters)[number]['id']>('all')
  const total = tasks.length
  const completed = tasks.filter((task) => task.completed).length
  const completion = total ? Math.round((completed / total) * 100) : 0
  const counts = { all: total, pending: total - completed, completed }
  const visibleTasks = tasks.filter((task) => filter === 'all' || task.completed === (filter === 'completed'))

  function setTaskCompleted(id: number, completed: boolean) {
    setTasks((currentTasks) =>
      currentTasks.map((task) => task.id === id ? { ...task, completed } : task),
    )
  }

  return (
    <>
      <SiteHeader currentPage="tasks" />
      <main className="shell dashboard task-page">
        <div className="page-heading task-page-heading">
          <h1>할 일 목록</h1>
          <button className="task-register" type="button" disabled>할 일 등록</button>
        </div>

        <section className="card" aria-labelledby="task-progress-title">
          <h2 id="task-progress-title"><span className="section-icon"><Icon name="tasks" /></span>할 일 진행률</h2>
          <p className="progress-label">
            <span id="task-progress-count">전체 {total}개 중 {completed}개 완료</span>
            <strong>{completion}%</strong>
          </p>
          <progress aria-labelledby="task-progress-title task-progress-count" value={completion} max={100} />
        </section>

        <section className="card" aria-label="할 일 목록">
          <div className="task-filters" role="group" aria-label="상태별 필터">
            {filters.map(({ id, label }) => (
              <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>
                {label} <span>{counts[id]}</span>
              </button>
            ))}
          </div>
          <ul className="task-list">
            {visibleTasks.map((task) => (
              <li className={task.completed ? 'task-row task-row-completed' : 'task-row'} key={task.id}>
                <input
                  type="checkbox"
                  checked={task.completed}
                  aria-label={task.title + ' 완료 여부'}
                  onChange={(event) => setTaskCompleted(task.id, event.currentTarget.checked)}
                />
                <h3>{task.title}</h3>
                <time dateTime={task.date}>{dateFormat.format(new Date(task.date))}</time>
              </li>
            ))}
          </ul>
          {visibleTasks.length === 0 && <p className="muted" role="status">표시할 할 일이 없습니다.</p>}
        </section>
      </main>
    </>
  )
}
