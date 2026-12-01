import { useState, type FormEvent } from 'react'
import { SiteHeader } from '../components/SiteHeader'
import { TaskPageHeading } from '../components/TaskPageHeading'
import type { Task } from '../tasks'
import './TaskRegistrationPage.css'

export function TaskRegistrationPage({ task, presetDate }: { task?: Task; presetDate?: string }) {
  const [title, setTitle] = useState(task?.title ?? '')
  const [showTitleError, setShowTitleError] = useState(false)

  function validateTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setShowTitleError(title.trim() === '')
  }

  return (
    <>
      <SiteHeader currentPage="tasks" />
      <main className="shell dashboard">
        {task ? (
          <TaskPageHeading title="할 일 수정" backHref={`/tasks/${task.id}`} backLabel="할 일 상세로 돌아가기" />
        ) : <TaskPageHeading title="할 일 등록" />}

        <form className="card task-registration-form" aria-labelledby="task-page-title" noValidate onSubmit={validateTask}>
          <div className="task-field">
            <label htmlFor="task-title">할 일 제목 <span aria-hidden="true">*</span></label>
            <input
              id="task-title"
              name="title"
              type="text"
              required
              value={title}
              aria-invalid={showTitleError || undefined}
              aria-describedby={showTitleError ? 'task-title-error' : undefined}
              onChange={(event) => {
                const nextTitle = event.currentTarget.value
                setTitle(nextTitle)
                if (nextTitle.trim()) setShowTitleError(false)
              }}
            />
            {showTitleError && <p id="task-title-error" role="alert">할 일 제목을 입력해 주세요.</p>}
          </div>

          <div className="task-field">
            <label htmlFor="task-date">날짜</label>
            <input id="task-date" name="date" type="date" defaultValue={task ? task.date : presetDate} />
          </div>

          <div className="task-field">
            <label htmlFor="task-details">할 일 세부 내용</label>
            <textarea id="task-details" name="details" rows={5} defaultValue={task?.details} />
          </div>

          <button className="task-action" type="submit">저장</button>
        </form>
      </main>
    </>
  )
}
