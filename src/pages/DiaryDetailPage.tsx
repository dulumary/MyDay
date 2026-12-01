import { useRef, useState } from 'react'
import { Icon } from '../components/Icon'
import { SiteHeader } from '../components/SiteHeader'
import { TaskPageHeading } from '../components/TaskPageHeading'
import { diaryDateFormat, sampleDiaries, sortDiaries } from '../diaries'
import './TaskDetailPage.css'
import './DiaryDetailPage.css'

const diaries = sortDiaries(sampleDiaries)
export function DiaryDetailPage({ id }: { id: number }) {
  const [showActions, setShowActions] = useState(false)
  const actionsButton = useRef<HTMLButtonElement>(null)
  const deleteDialog = useRef<HTMLDialogElement>(null)
  const index = diaries.findIndex((diary) => diary.id === id)
  const diary = diaries[index]
  const previous = diaries[index + 1]
  const next = diaries[index - 1]

  return (
    <>
      <SiteHeader currentPage="diary" />
      <main className="shell dashboard">
        <TaskPageHeading title="일기 상세" backHref="/diary" backLabel="일기 목록으로 돌아가기" />

        {diary ? (
          <>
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
              aria-labelledby="diary-delete-title" aria-describedby="diary-delete-description">
              <h2 id="diary-delete-title">일기 삭제</h2>
              <p id="diary-delete-description">이 일기를 삭제하시겠습니까? 샘플 일기는 그대로 유지됩니다.</p>
              <form method="dialog" className="diary-detail-actions">
                <button className="more-button diary-detail-button" value="cancel" autoFocus>취소</button>
                <button className="more-button diary-detail-button diary-delete-button" value="confirm">삭제</button>
              </form>
            </dialog>
          </>
        ) : (
          <div className="card diary-detail-missing">
            <p className="muted">일기를 찾을 수 없습니다.</p>
            <a className="more-button diary-detail-button" href="/diary">목록으로</a>
          </div>
        )}
      </main>
    </>
  )
}
