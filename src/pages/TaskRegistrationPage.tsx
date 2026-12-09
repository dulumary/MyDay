import { useRef, useState, type FormEvent } from 'react'
import { SiteHeader } from '../components/SiteHeader'
import { TaskPageHeading } from '../components/TaskPageHeading'
import { supabase } from '../supabase'
import type { Task } from '../tasks'
import { updateTodo } from '../todoMutations'
import { useAuthUserId } from '../authSession'
import './TaskRegistrationPage.css'

export function TaskRegistrationPage({ task, presetDate }: { task?: Task; presetDate?: string }) {
  const userId = useAuthUserId()
  const [title, setTitle] = useState(task?.title ?? '')
  const [showTitleError, setShowTitleError] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle')
  const saving = useRef(false)

  async function saveTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving.current) return

    const trimmedTitle = title.trim()
    setShowTitleError(!trimmedTitle)
    setSaveStatus('idle')
    if (!trimmedTitle) return

    if (!supabase) {
      setSaveStatus('error')
      return
    }

    const form = event.currentTarget
    const fields = new FormData(form)
    const details = String(fields.get('details') ?? '')
    saving.current = true
    setSaveStatus('saving')

    try {
      const values = {
        title: trimmedTitle,
        due_date: String(fields.get('date') ?? '') || null,
        description: details.trim() ? details : null,
      }
      if (task) {
        await updateTodo(userId, task.id, values)
        window.location.replace(`/tasks/${task.id}`)
        return
      }

      const { error } = await supabase.from('todos').insert({
        ...values,
        user_id: userId,
        is_completed: false,
        completed_at: null,
      })

      if (error) throw error

      form.reset()
      setTitle('')
      setSaveStatus('success')
    } catch {
      setSaveStatus('error')
    } finally {
      saving.current = false
    }
  }

  return (
    <>
      <SiteHeader currentPage="tasks" />
      <main className="shell dashboard">
        {task ? (
          <TaskPageHeading title="할 일 수정" backHref={`/tasks/${task.id}`} backLabel="할 일 상세로 돌아가기" />
        ) : <TaskPageHeading title="할 일 등록" />}

        <form className="card task-registration-form" aria-labelledby="task-page-title" noValidate onSubmit={saveTask}>
          <div className="task-field">
            <label htmlFor="task-title">할 일 제목 <span aria-hidden="true">*</span></label>
            <input
              id="task-title"
              name="title"
              type="text"
              required
              readOnly={saveStatus === 'saving'}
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
            <input id="task-date" name="date" type="date" defaultValue={task ? task.date : presetDate} readOnly={saveStatus === 'saving'} />
          </div>

          <div className="task-field">
            <label htmlFor="task-details">할 일 세부 내용</label>
            <textarea id="task-details" name="details" rows={5} defaultValue={task?.details} readOnly={saveStatus === 'saving'} />
          </div>

          <button className="task-action" type="submit" disabled={saveStatus === 'saving'}>
            {saveStatus === 'saving' ? '저장 중…' : '저장'}
          </button>
          {saveStatus === 'success' && <p role="status">할 일을 저장했습니다.</p>}
          {saveStatus === 'error' && <p role="alert">할 일을 저장하지 못했습니다. 다시 시도해 주세요.</p>}
        </form>
      </main>
    </>
  )
}
