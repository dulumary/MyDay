import { Icon } from './Icon'

const menu = [
  { id: 'home', label: '홈', href: '/' },
  { id: 'tasks', label: '할 일', href: '/tasks' },
  { id: 'diary', label: '일기', href: '/diary' },
  { id: 'calendar', label: '캘린더' },
] as const

export function SiteHeader({ currentPage }: { currentPage: (typeof menu)[number]['id'] }) {
  return (
    <header className="site-header">
      <div className="shell header-content">
        <div className="brand"><span className="brand-mark"><Icon name="sprout" /></span>나의 하루</div>
        <nav aria-label="상단 메뉴">
          <ul className="menu">
            {menu.map((item) => (
              <li key={item.id}>
                {'href' in item ? (
                  <a className="menu-item" href={item.href} aria-current={currentPage === item.id ? 'page' : undefined}>
                    {item.label}
                  </a>
                ) : (
                  <span className="menu-item" aria-current={currentPage === item.id ? 'page' : undefined}>
                    {item.label}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  )
}
