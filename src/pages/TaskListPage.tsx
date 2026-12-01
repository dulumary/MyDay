import { useState } from 'react'
import { Icon } from '../components/Icon'
import { SiteHeader } from '../components/SiteHeader'
import { sampleTasks, taskDateFormat, todayDate } from '../tasks'
import './TaskListPage.css'

const filters = [
  { id: 'all', label: '전체' },
  { id: 'pending', label: '미완료' },
  { id: 'completed', label: '완료' },
] as const

export function TaskListPage() {
  const [tasks, setTasks] = useState(sampleTasks)
  const [filter, setFilter] = useState<(typeof filters)[number]['id']>('all')
  const total = tasks.length
  const completed = tasks.filter((task) => task.completedDate).length
  const completion = total ? Math.round((completed / total) * 100) : 0
  const counts = { all: total, pending: total - completed, completed }
  const visibleTasks = tasks.filter((task) => filter === 'all' || Boolean(task.completedDate) === (filter === 'completed'))

  function setTaskCompleted(id: number, completed: boolean) {
    const completedDate = completed ? todayDate() : undefined
    setTasks((currentTasks) =>
      currentTasks.map((task) => task.id === id ? { ...task, completedDate } : task),
    )
  }

  return (
    <>
      <SiteHeader currentPage="tasks" />
      <main className="shell dashboard task-page">
        <div className="page-heading task-page-heading">
          <h1>할 일 목록</h1>
          <a className="task-action" href="/tasks/new">할 일 등록</a>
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
              <li className="task-row" key={task.id}>
                <input
                  className="task-checkbox"
                  type="checkbox"
                  checked={Boolean(task.completedDate)}
                  aria-label={task.title + ' 완료 여부'}
                  onChange={(event) => setTaskCompleted(task.id, event.currentTarget.checked)}
                />
                <h3 className={task.completedDate ? 'task-title-completed' : undefined}>
                  <a href={`/tasks/${task.id}`}>{task.title}</a>
                </h3>
                {task.date && <time dateTime={task.date}>{taskDateFormat.format(new Date(task.date))}</time>}
              </li>
            ))}
          </ul>
          {visibleTasks.length === 0 && <p className="muted" role="status">표시할 할 일이 없습니다.</p>}
        </section>
      </main>
    </>
  )
}
