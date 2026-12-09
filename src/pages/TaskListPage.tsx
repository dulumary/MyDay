import { watchRecordReads } from '../watchRecordReads'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '../components/Icon'
import { SiteHeader } from '../components/SiteHeader'
import { taskDateFormat } from '../tasks'
import { fetchTodos, type TodoListItem } from '../todoQueries'
import { setTodoCompleted } from '../todoMutations'
import { useAuthUserId } from '../authSession'
import './TaskListPage.css'

const filters = [
  { id: 'all', label: '전체' },
  { id: 'pending', label: '미완료' },
  { id: 'completed', label: '완료' },
] as const

export function TaskListPage() {
  const userId = useAuthUserId()
  const [result, setResult] = useState<TodoListItem[] | 'error' | null>(null)
  const [filter, setFilter] = useState<(typeof filters)[number]['id']>('all')
  const updating = useRef(new Set<string>())
  const [pendingIds, setPendingIds] = useState(new Set<string>())
  const [completionError, setCompletionError] = useState(false)
  useEffect(() => watchRecordReads((signal) => {
    fetchTodos(userId, signal).then(
      (tasks) => { if (!signal.aborted) setResult(tasks) },
      () => { if (!signal.aborted) setResult('error') },
    )
  }), [userId])

  async function changeCompletion(id: string, completed: boolean) {
    if (updating.current.has(id)) return

    updating.current.add(id)
    setPendingIds(new Set(updating.current))
    setCompletionError(false)
    try {
      const { is_completed } = await setTodoCompleted(userId, id, completed)
      setResult((current) => Array.isArray(current)
        ? current.map((task) => task.id === id ? { ...task, is_completed } : task)
        : current)
    } catch {
      setCompletionError(true)
    } finally {
      updating.current.delete(id)
      setPendingIds(new Set(updating.current))
    }
  }

  const tasks = Array.isArray(result) ? result : []
  const total = tasks.length
  const completed = tasks.filter((task) => task.is_completed).length
  const completion = total ? Math.round((completed / total) * 100) : 0
  const counts = { all: total, pending: total - completed, completed }
  const visibleTasks = tasks.filter((task) => filter === 'all' || task.is_completed === (filter === 'completed'))
  const progressLabel = Array.isArray(result)
    ? `전체 ${total}개 중 ${completed}개 완료`
    : result === 'error' ? '진행률을 표시할 수 없습니다.' : '진행률 집계 중'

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
            <span id="task-progress-count">{progressLabel}</span>
            <strong>{Array.isArray(result) ? `${completion}%` : '—'}</strong>
          </p>
          <progress aria-labelledby="task-progress-title task-progress-count" value={result === null ? undefined : completion} max={100} />
        </section>

        <section className="card" aria-label="할 일 목록">
          <div className="task-filters" role="group" aria-label="상태별 필터">
            {filters.map(({ id, label }) => (
              <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>
                {label} <span>{Array.isArray(result) ? counts[id] : '—'}</span>
              </button>
            ))}
          </div>
          <ul className="task-list">
            {visibleTasks.map((task) => (
              <li className="task-row" key={task.id}>
                <input
                  className="task-checkbox"
                  type="checkbox"
                  checked={task.is_completed}
                  aria-label={task.title + ' 완료 여부'}
                  disabled={pendingIds.has(task.id)}
                  onChange={(event) => void changeCompletion(task.id, event.currentTarget.checked)}
                />
                <h3 className={task.is_completed ? 'task-title-completed' : undefined}>
                  <a href={`/tasks/${task.id}`}>{task.title}</a>
                </h3>
                {task.due_date && <time dateTime={task.due_date}>{taskDateFormat.format(new Date(task.due_date))}</time>}
              </li>
            ))}
          </ul>
          {completionError && <p className="muted" role="alert">완료 상태를 변경하지 못했습니다. 다시 시도해 주세요.</p>}
          {result === null && <p className="muted" role="status">할 일을 불러오는 중입니다.</p>}
          {result === 'error' && <p className="muted" role="alert">할 일을 불러오지 못했습니다.</p>}
          {Array.isArray(result) && visibleTasks.length === 0 && <p className="muted" role="status">표시할 할 일이 없습니다.</p>}
        </section>
      </main>
    </>
  )
}
