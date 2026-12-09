import { useRef, useState } from 'react'
import { Icon } from '../components/Icon'
import { SiteHeader } from '../components/SiteHeader'
import { TaskPageHeading } from '../components/TaskPageHeading'
import { diaryDateFormat, type Diary } from '../diaries'
import { deleteDiary } from '../diaryRecords'
import { useAuthUserId } from '../authSession'
import { useDiaries } from '../useDiaries'
import { DiaryRegistrationPage } from './DiaryRegistrationPage'
import './TaskDetailPage.css'
import './DiaryDetailPage.css'

export function DiaryDetailRoute({ id, edit }: { id: string; edit: boolean }) {
  const diaries = useDiaries()
  const index = Array.isArray(diaries) ? diaries.findIndex((diary) => diary.id === id) : -1

  if (Array.isArray(diaries) && index !== -1) {
    const diary = diaries[index]
    if (edit) return <DiaryRegistrationPage key={diary.id} diary={diary} />
    return <DiaryDetailPage key={diary.id} diary={diary} previous={diaries[index + 1]} next={diaries[index - 1]} />
  }

  return (
    <>
      <SiteHeader currentPage="diary" />
      <main className="shell dashboard">
        <TaskPageHeading title={edit ? '일기 수정' : '일기 상세'} backHref="/diary" backLabel="일기 목록으로 돌아가기" />
        <div className="card diary-detail-missing">
          {diaries === null ? (
            <p className="muted" role="status">일기를 불러오는 중입니다.</p>
          ) : diaries === 'error' ? (
            <p className="muted" role="alert">일기를 불러오지 못했습니다.</p>
          ) : <p className="muted">일기를 찾을 수 없습니다.</p>}
          <a className="more-button diary-detail-button" href="/diary">목록으로</a>
        </div>
      </main>
    </>
  )
}

function DiaryDetailPage({ diary, previous, next }: { diary: Diary; previous?: Diary; next?: Diary }) {
  const userId = useAuthUserId()
  const [showActions, setShowActions] = useState(false)
  const [deleteStatus, setDeleteStatus] = useState<'idle' | 'deleting' | 'error'>('idle')
  const deleting = useRef(false)
  const actionsButton = useRef<HTMLButtonElement>(null)
  const deleteDialog = useRef<HTMLDialogElement>(null)

  async function confirmDelete() {
    if (deleting.current) return
    deleting.current = true
    setDeleteStatus('deleting')
    try {
      await deleteDiary(userId, diary.id)
      window.location.replace('/diary')
    } catch {
      deleting.current = false
      setDeleteStatus('error')
    }
  }

  return (
    <>
      <SiteHeader currentPage="diary" />
      <main className="shell dashboard">
        <TaskPageHeading title="일기 상세" backHref="/diary" backLabel="일기 목록으로 돌아가기" />

        <article className="card" aria-labelledby="diary-detail-title">
          <div className="diary-detail-heading">
            <h2 id="diary-detail-title">{diary.title}</h2>
            <div className="task-detail-actions"
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setShowActions(false)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && showActions) {
                  actionsButton.current?.focus()
                  setShowActions(false)
                }
              }}>
              <button ref={actionsButton} className="task-detail-more" type="button" aria-label="더보기"
                aria-expanded={showActions} aria-controls="diary-detail-options"
                onClick={() => setShowActions(!showActions)}>
                <Icon name="more" />
              </button>
              <div id="diary-detail-options" className="task-detail-options" hidden={!showActions}>
                <a href={`/diary/${diary.id}/edit`}>수정</a>
                <button type="button" onClick={() => {
                  actionsButton.current?.focus()
                  setShowActions(false)
                  setDeleteStatus('idle')
                  deleteDialog.current?.showModal()
                }}>삭제</button>
              </div>
            </div>
          </div>
          <div className={diary.place ? 'diary-detail-columns' : undefined}>
            <div className="diary-detail-main">
              <div className="diary-meta">
                <time dateTime={diary.date}>{diaryDateFormat.format(new Date(diary.date))}</time>
                {diary.weather && <span className="weather-tag"><Icon name={diary.weather.icon} />{diary.weather.label}</span>}
                {diary.mood && <span className="weather-tag"><span aria-hidden="true">{diary.mood.emoji}</span>{diary.mood.label}</span>}
              </div>
              <div className="diary-detail-body">
                <p className={diary.content.trim() ? undefined : 'muted'}>
                  {diary.content.trim() ? diary.content : '작성한 일기 내용이 없습니다.'}
                </p>
              </div>
            </div>

            {diary.place && (
              <section className="diary-detail-place" aria-labelledby="diary-place-title">
                <h3 id="diary-place-title">장소</h3>
                <p>{diary.place}</p>
                <div className="diary-map-placeholder muted">지도 표시 영역</div>
              </section>
            )}
          </div>

        </article>

        <nav className="diary-detail-navigation" aria-label="일기 이동">
          <a className="diary-navigation-previous" href={previous ? `/diary/${previous.id}` : undefined}
            aria-disabled={!previous || undefined}>
            <Icon name="arrow" /> 이전 일기
          </a>
          <a className="diary-navigation-list" href="/diary">목록으로</a>
          <a className="diary-navigation-next" href={next ? `/diary/${next.id}` : undefined}
            aria-disabled={!next || undefined}>
            다음 일기 <Icon name="arrow" />
          </a>
        </nav>

        <dialog className="card diary-delete-dialog" ref={deleteDialog}
          onCancel={(event) => { if (deleting.current) event.preventDefault() }}
          aria-labelledby="diary-delete-title" aria-describedby="diary-delete-description">
          <h2 id="diary-delete-title">일기 삭제</h2>
          <p id="diary-delete-description">이 일기를 삭제하시겠습니까?</p>
          {deleteStatus === 'error' && <p role="alert">일기를 삭제하지 못했습니다. 다시 시도해 주세요.</p>}
          <form method="dialog" className="diary-detail-actions">
            <button className="more-button diary-detail-button" disabled={deleteStatus === 'deleting'} autoFocus>취소</button>
            <button className="more-button diary-detail-button diary-delete-button" type="button"
              disabled={deleteStatus === 'deleting'} onClick={confirmDelete}>
              {deleteStatus === 'deleting' ? '삭제 중…' : '삭제'}
            </button>
          </form>
        </dialog>
      </main>
    </>
  )
}
