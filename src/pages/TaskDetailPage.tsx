import { useRef, useState } from 'react'
import { Icon } from '../components/Icon'
import { SiteHeader } from '../components/SiteHeader'
import { TaskPageHeading } from '../components/TaskPageHeading'
import { taskDateFormat, todayDate, type Task } from '../tasks'
import './TaskDetailPage.css'

function TaskDate({ date }: { date: string }) {
  return <time dateTime={date}>{taskDateFormat.format(new Date(date))}</time>
}

export function TaskDetailPage({ task }: { task?: Task }) {
  const [completedDate, setCompletedDate] = useState(task?.completedDate)
  const [showActions, setShowActions] = useState(false)
  const actionsButton = useRef<HTMLButtonElement>(null)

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
                checked={Boolean(completedDate)}
                aria-label={`${task.title} 완료 여부`}
                onChange={(event) => setCompletedDate(event.currentTarget.checked ? todayDate() : undefined)}
              />
              <h2 id="task-detail-title" className={completedDate ? 'task-title-completed' : undefined}>{task.title}</h2>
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
                  aria-label="더보기"
                  aria-expanded={showActions}
                  aria-controls="task-detail-options"
                  onClick={() => setShowActions(!showActions)}
                >
                  <Icon name="more" />
                </button>
                <div id="task-detail-options" className="task-detail-options" hidden={!showActions}>
                  <a href={`/tasks/${task.id}/edit`}>수정</a>
                  <button type="button" onClick={() => {
                    actionsButton.current?.focus()
                    setShowActions(false)
                    window.confirm('이 할 일을 삭제하시겠습니까?')
                  }}>삭제</button>
                </div>
              </div>
            </div>

            <dl className="task-detail-fields">
              <div className="task-detail-date">
                <dt>할 일 날짜</dt>
                <dd>{task.date ? <TaskDate date={task.date} /> : <span className="muted">날짜 미지정</span>}</dd>
              </div>
              {completedDate && (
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

          </section>
        ) : <p className="card muted">할 일을 찾을 수 없습니다.</p>}
      </main>
    </>
  )
}
