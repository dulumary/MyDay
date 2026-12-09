import { Icon } from '../components/Icon'
import { SiteHeader } from '../components/SiteHeader'
import { diaryDateFormat } from '../diaries'
import { useDiaries } from '../useDiaries'
import './DiaryListPage.css'

export function DiaryListPage() {
  const diaries = useDiaries()

  return (
    <>
      <SiteHeader currentPage="diary" />
      <main className="shell dashboard">
        <div className="page-heading task-page-heading">
          <h1 id="diary-list-title">일기 목록</h1>
          <a className="task-action" href="/diary/new">일기 작성</a>
        </div>

        {Array.isArray(diaries) && <p className="diary-count muted">전체 일기 {diaries.length}개</p>}
        {diaries === null ? (
          <p className="muted" role="status">일기를 불러오는 중입니다.</p>
        ) : diaries === 'error' ? (
          <p className="muted" role="alert">일기를 불러오지 못했습니다.</p>
        ) : diaries.length === 0 ? (
          <section className="card diary-empty" aria-labelledby="diary-empty-title">
            <span className="section-icon"><Icon name="diary" /></span>
            <h2 id="diary-empty-title">등록된 일기가 없습니다</h2>
            <p className="muted">오늘의 이야기를 첫 일기로 남겨 보세요.</p>
          </section>
        ) : (
          <ul className="diary-entries" aria-labelledby="diary-list-title">
            {diaries.map(({ id, date, title, content, weather, mood }) => (
              <li key={id}>
                <a className="card diary-entry" href={`/diary/${id}`} aria-labelledby={`diary-title-${id}`}>
                  <div className="diary-meta">
                    <time dateTime={date}>{diaryDateFormat.format(new Date(date))}</time>
                    {weather && <span className="weather-tag"><Icon name={weather.icon} />{weather.label}</span>}
                    {mood && <span className="weather-tag"><span aria-hidden="true">{mood.emoji}</span>{mood.label}</span>}
                  </div>
                  <h2 id={`diary-title-${id}`}>{title}</h2>
                  <p className="diary-preview muted">{content}</p>
                </a>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  )
}
