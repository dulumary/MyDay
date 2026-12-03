import { useEffect, useRef, useState } from 'react'
import { Icon } from '../components/Icon'
import { SiteHeader } from '../components/SiteHeader'
import { TaskPageHeading } from '../components/TaskPageHeading'
import { taskDateFormat, todayDate, type Task } from '../tasks'
import { fetchTodo, watchTodoReads } from '../todoQueries'
import { deleteTodo, setTodoCompleted } from '../todoMutations'
import { TaskRegistrationPage } from './TaskRegistrationPage'
import './TaskDetailPage.css'

function TaskDate({ date }: { date: string }) {
  return <time dateTime={date}>{taskDateFormat.format(new Date(date))}</time>
}

export function TodoDetailRoute({ id, edit }: { id: string; edit: boolean }) {
  const [result, setResult] = useState<Awaited<ReturnType<typeof fetchTodo>> | 'error' | undefined>(undefined)

  useEffect(() => watchTodoReads((signal) => {
    fetchTodo(id, signal).then(
      (todo) => { if (!signal.aborted) setResult(todo) },
      () => { if (!signal.aborted) setResult('error') },
    )
  }), [id])

  if (result === undefined) return <TaskDetailPage state="loading" />
  if (result === 'error') return <TaskDetailPage state="error" />
  if (!result) return <TaskDetailPage />

  const task = {
    id: result.id,
    title: result.title,
    date: result.due_date ?? undefined,
    details: result.description ?? undefined,
    completedDate: result.completed_at ?? undefined,
  }

  if (edit) return <TaskRegistrationPage task={task} />
  return <TaskDetailPage task={task} isCompleted={result.is_completed} onCompletionChange={async (completed) => {
    const changes = await setTodoCompleted(id, completed)
    setResult((current) => current && current !== 'error' ? { ...current, ...changes } : current)
  }} />
}

export function TaskDetailPage({ task, isCompleted, state, onCompletionChange }: {
  task?: Task
  isCompleted?: boolean
  state?: 'loading' | 'error'
  onCompletionChange?: (completed: boolean) => Promise<void>
}) {
  const [sampleCompletedDate, setSampleCompletedDate] = useState(task?.completedDate)
  const completedDate = isCompleted === undefined ? sampleCompletedDate : task?.completedDate
  const completed = isCompleted ?? Boolean(completedDate)
  const [showActions, setShowActions] = useState(false)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string>()
  const mutating = useRef(false)
  const actionsButton = useRef<HTMLButtonElement>(null)

  async function runMutation(action: () => Promise<void>, errorMessage: string) {
    if (mutating.current) return

    mutating.current = true
    setBusy(true)
    setShowActions(false)
    setActionError(undefined)
    try {
      await action()
    } catch {
      setActionError(errorMessage)
    } finally {
      mutating.current = false
      setBusy(false)
    }
  }

  function changeCompletion(checked: boolean) {
    if (!onCompletionChange) {
      setSampleCompletedDate(checked ? todayDate() : undefined)
      return
    }
    void runMutation(() => onCompletionChange(checked), '완료 상태를 변경하지 못했습니다. 다시 시도해 주세요.')
  }

  function confirmDeletion() {
    if (mutating.current) return
    actionsButton.current?.focus()
    setShowActions(false)
    if (!window.confirm('이 할 일을 삭제하시겠습니까?')) return

    const id = task?.id
    if (typeof id !== 'string') return
    void runMutation(async () => {
      await deleteTodo(id)
      window.location.replace('/tasks')
    }, '할 일을 삭제하지 못했습니다. 다시 시도해 주세요.')
  }

  return (
    <>
      <SiteHeader currentPage="tasks" />
      <main className="shell dashboard">
        <TaskPageHeading title="할 일 상세" />
        {task ? (
          <section className="card" aria-labelledby="task-detail-title">
            <div className="task-detail-heading">
              <input
                className="task-checkbox"
                type="checkbox"
                checked={completed}
                aria-label={`${task.title} 완료 여부`}
                disabled={busy}
                onChange={(event) => changeCompletion(event.currentTarget.checked)}
              />
              <h2 id="task-detail-title" className={completed ? 'task-title-completed' : undefined}>{task.title}</h2>
              <div
                className="task-detail-actions"
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setShowActions(false)
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Escape' && showActions) {
                    actionsButton.current?.focus()
                    setShowActions(false)
                  }
                }}
              >
                <button
                  ref={actionsButton}
                  className="task-detail-more"
                  type="button"
                  disabled={busy}
                  aria-label="더보기"
                  aria-expanded={showActions}
                  aria-controls="task-detail-options"
                  onClick={() => setShowActions(!showActions)}
                >
                  <Icon name="more" />
                </button>
                <div id="task-detail-options" className="task-detail-options" hidden={!showActions}>
                  <a href={`/tasks/${task.id}/edit`}>수정</a>
                  <button type="button" onClick={confirmDeletion}>삭제</button>
                </div>
              </div>
            </div>

            <dl className="task-detail-fields">
              <div className="task-detail-date">
                <dt>할 일 날짜</dt>
                <dd>{task.date ? <TaskDate date={task.date} /> : <span className="muted">날짜 미지정</span>}</dd>
              </div>
              {completed && completedDate && (
                <div className="task-detail-date">
                  <dt>완료 날짜</dt>
                  <dd><TaskDate date={completedDate} /></dd>
                </div>
              )}
              {task.details?.trim() && (
                <div className="task-detail-notes">
                  <dt>세부 내용</dt>
                  <dd className="task-detail-description">{task.details}</dd>
                </div>
              )}
            </dl>
            {actionError && <p className="muted" role="alert">{actionError}</p>}

          </section>
        ) : state === 'loading' ? (
          <p className="card muted" role="status">할 일을 불러오는 중입니다.</p>
        ) : state === 'error' ? (
          <p className="card muted" role="alert">할 일을 불러오지 못했습니다.</p>
        ) : <p className="card muted" role="status">할 일을 찾을 수 없습니다.</p>}
      </main>
    </>
  )
}
