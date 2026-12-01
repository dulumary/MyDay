import { Icon } from './Icon'

const menu = [
  { id: 'home', label: '홈' },
  { id: 'tasks', label: '할 일' },
  { id: 'diary', label: '일기' },
  { id: 'calendar', label: '캘린더' },
] as const

export function SiteHeader({ currentPage }: { currentPage: (typeof menu)[number]['id'] }) {
  return (
    <header className="site-header">
      <div className="shell header-content">
        <div className="brand"><span className="brand-mark"><Icon name="sprout" /></span>나의 하루</div>
        <nav aria-label="상단 메뉴">
          <ul className="menu">
            {menu.map(({ id, label }) => (
              <li key={id}>
                <span className="menu-item" aria-current={currentPage === id ? 'page' : undefined}>
                  {label}
                </span>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  )
}
