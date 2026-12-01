import { Icon } from './Icon'

export function TaskPageHeading({ title, backHref = '/tasks', backLabel = '할 일 목록으로 돌아가기' }: {
  title: string
  backHref?: string
  backLabel?: string
}) {
  return (
    <div className="page-heading task-page-heading task-page-heading-with-back">
      <a className="task-back-link" href={backHref} aria-label={backLabel}>
        <Icon name="back" />
      </a>
      <h1 id="task-page-title">{title}</h1>
    </div>
  )
}
